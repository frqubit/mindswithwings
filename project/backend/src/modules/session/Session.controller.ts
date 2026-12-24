import {
  Controller,
  HttpException,
  HttpStatus,
  Logger,
  type RawBodyRequest,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import { SessionService } from './Session.service';
import { AuthGuard } from '../auth/Auth.guard';
import {
  get_n_occurrences,
  get_next_session,
  repeat_dates_weekly,
} from '../../utils/session_utils';
import { type ControllerType } from '../../utils/handler_utils';
import { Request, type Response } from 'express';
import Handlers, { PATH } from './Session.handlers';
import { Decorate } from '@/src/utils/controller_utils';
import { gen_error } from '../Error';
import { SessionCompletion } from '@/src/entities/Session';
import { AuthService } from '../auth/Auth.service';
import { ClientService } from '../client/Client.service';
import {
  execute_if_administrator,
  execute_if_authorized,
  execute_if_clientid_in_authtkn,
} from '@/src/utils/auth_utils';
import { StudentService } from '../student/Student.service';
import { C_ALLPRESENT, C_MYSELF } from '@/src/utils/constants';

const MAX_RECURS = 20;

@Controller(PATH)
@UseGuards(AuthGuard)
export class SessionController {
  private logger: Logger = new Logger('SessionController');

  constructor(
    private readonly sessionService: SessionService,
    private readonly authService: AuthService,
    private readonly clientService: ClientService,
    private readonly studentService: StudentService,
  ) {}

  @Decorate(Handlers.FindAll)
  async findAll(
    @Req() req: RawBodyRequest<Request>,
    @Res() res: Response,
  ): ControllerType<typeof Handlers.FindAll> {
    return await Handlers.FindAll.ControllerCall(req, res, async (_data) => {
      return execute_if_administrator(this.authService, req, res, async () => {
        const sessions = await this.sessionService.findAll();

        return sessions;
      });
    });
  }

  @Decorate(Handlers.FindAllUpcoming)
  async findAllUpcoming(
    @Req() req: RawBodyRequest<Request>,
    @Res() res: Response,
  ): ControllerType<typeof Handlers.FindAllUpcoming> {
    return await Handlers.FindAllUpcoming.ControllerCall(
      req,
      res,
      async (_data) => {
        return execute_if_administrator(
          this.authService,
          req,
          res,
          async () => {
            const sessions =
              await this.sessionService.findAllFutureOfActiveStudents();
            const next_sessions = repeat_dates_weekly(sessions, 20);

            return next_sessions;
          },
        );
      },
    );
  }

  @Decorate(Handlers.FindOne)
  async findOne(
    @Req() req: RawBodyRequest<Request>,
    @Res() res: Response,
  ): ControllerType<typeof Handlers.FindOne> {
    return await Handlers.FindOne.ControllerCall(req, res, async (data) => {
      return execute_if_administrator(
        this.authService,
        req,
        res,
        async () => {
          const session = await this.sessionService.findOne(data.params.id);

          if (session == null) {
            throw new HttpException('Not Found', HttpStatus.NOT_FOUND);
          }

          return session;
        },
        async () => {
          const myClient = await this.clientService.findOneOfTokens(req);

          if (myClient == null)
            throw new HttpException('Not Found', HttpStatus.NOT_FOUND);

          const session = await this.sessionService.findOne(data.params.id);
          if (session == null)
            throw new HttpException('Not Found', HttpStatus.NOT_FOUND);

          // Check if any student has this client
          for (const student of session.students) {
            if (student.client.id == myClient.id) {
              return session;
            }
          }

          throw new HttpException('Not Found', HttpStatus.NOT_FOUND);
        },
      );
    });
  }

  @Decorate(Handlers.FindNextOfClient)
  async findNextOfClient(
    @Req() req: RawBodyRequest<Request>,
    @Res() res: Response,
  ): ControllerType<typeof Handlers.FindNextOfClient> {
    return await Handlers.FindNextOfClient.ControllerCall(
      req,
      res,
      async (data) => {
        return execute_if_authorized(
          this.authService,
          req,
          res,
          async (authTkn) => {
            const client_id = C_MYSELF.matches(data.params.id)
              ? authTkn?.user?.userid
              : data.params.id;

            if (!client_id) return null;

            const session =
              await this.sessionService.findNextOfClient(client_id);

            return session;
          },
          (authTkn) => {
            return (
              C_MYSELF.matches(data.params.id) ||
              data.params.id == authTkn?.user?.userid
            );
          },
        );
      },
    );
  }

  @Decorate(Handlers.FindFutureDatesOf)
  async findFutureDatesOf(
    @Req() req: RawBodyRequest<Request>,
    @Res() res: Response,
  ): ControllerType<typeof Handlers.FindFutureDatesOf> {
    return await Handlers.FindFutureDatesOf.ControllerCall(
      req,
      res,
      async (data) => {
        return execute_if_authorized(
          this.authService,
          req,
          res,
          async () => {
            const session = await this.sessionService.findOne(data.params.id);

            if (session == null) {
              throw new HttpException('Not Found', HttpStatus.NOT_FOUND);
            }

            if (
              session.completed != SessionCompletion.NONE ||
              session.every == 0
            ) {
              throw new HttpException('Not recurring', HttpStatus.CONFLICT);
            }

            const sessions = get_n_occurrences(session, MAX_RECURS);

            return sessions;
          },
          async (authTkn) => {
            const session = await this.sessionService.findOne(data.params.id);

            const student_match =
              session?.students.find(
                (s) => s.client.id == authTkn?.user?.userid,
              ) ?? null;

            return student_match !== null;
          },
        );
      },
    );
  }

  @Decorate(Handlers.Submit)
  async submit(
    @Req() req: RawBodyRequest<Request>,
    @Res() res: Response,
  ): ControllerType<typeof Handlers.Submit> {
    return await Handlers.Submit.ControllerCall(req, res, async (data) => {
      return execute_if_administrator(this.authService, req, res, async () => {
        const result = await this.sessionService.submit(
          data.params.id,
          data.params.variant,
          data.body,
        );
        if (result != undefined) return result;
        return null;
      });
    });
  }

  @Decorate(Handlers.Create)
  async create(
    @Req() req: RawBodyRequest<Request>,
    @Res() res: Response,
  ): ControllerType<typeof Handlers.Create> {
    return await Handlers.Create.ControllerCall(req, res, async (data) => {
      return execute_if_administrator(this.authService, req, res, async () => {
        const now = Date.now();

        if (now > data.body.date.getTime()) {
          const session = await this.sessionService.create({
            ...data.body,
            completed: SessionCompletion.NONE,
            every: 0,
            ends: undefined,
          });

          if ('error' in session) return session;

          if (data.body.every > 0) {
            const next_session = get_next_session({
              date: session.date,
              every: data.body.every,
              ends: data.body.ends || null,
              index: 0,
            });
            if (!next_session) return gen_error('no next session on every > 0');

            await this.sessionService.removeOneInSeries(session.id, 1, true);
            await this.sessionService.create({
              ...data.body,
              date: next_session.date,
              completed: SessionCompletion.NONE,
            });
          }

          return session;
        } else {
          const session = await this.sessionService.create({
            ...data.body,
            completed: SessionCompletion.NONE,
          });

          return session;
        }
      });
    });
  }

  @Decorate(Handlers.Remove)
  async remove(
    @Req() req: RawBodyRequest<Request>,
    @Res() res: Response,
  ): ControllerType<typeof Handlers.Remove> {
    return await Handlers.Remove.ControllerCall(req, res, async (data) => {
      return execute_if_administrator(this.authService, req, res, async () => {
        await this.sessionService.remove(data.params.id);
        return null;
      });
    });
  }

  @Decorate(Handlers.RemoveOneInSeries)
  async removeOneInSeries(
    @Req() req: RawBodyRequest<Request>,
    @Res() res: Response,
  ): ControllerType<typeof Handlers.RemoveOneInSeries> {
    return await Handlers.RemoveOneInSeries.ControllerCall(
      req,
      res,
      async (data) => {
        return execute_if_administrator(
          this.authService,
          req,
          res,
          async () => {
            const result = await this.sessionService.removeOneInSeries(
              data.params.id,
              data.params.index,
            );
            return result || null;
          },
        );
      },
    );
  }

  @Decorate(Handlers.FindAllByFilter)
  async findAllByFilter(
    @Req() req: RawBodyRequest<Request>,
    @Res() res: Response,
  ): ControllerType<typeof Handlers.FindAllByFilter> {
    return await Handlers.FindAllByFilter.ControllerCall(
      req,
      res,
      async (data) => {
        return execute_if_authorized(
          this.authService,
          req,
          res,
          async () => {
            if (
              !data.body.start &&
              !data.body.end &&
              !data.body.student_id &&
              !data.body.client_id &&
              !data.body.completed
            ) {
              throw new HttpException(
                'No Filters Applied',
                HttpStatus.BAD_REQUEST,
              );
            }

            const result = await this.sessionService.findAllByFilter(data.body);

            if ('error' in result) {
              throw new HttpException(result.message, HttpStatus.BAD_REQUEST);
            }

            return result;
          },
          async (authTkn) => {
            const clientid = authTkn?.user?.userid;
            if (!clientid) return false;

            if (data.body.student_id) {
              const myStudents =
                await this.studentService.findAllOfClient(clientid);

              const allowed = myStudents.reduce((agg: boolean, next) => {
                if (agg == true) return agg;

                return next.client.id == clientid;
              }, false);

              if (!allowed) {
                return false;
              }
            }

            if (data.body.client_id) {
              if (data.body.client_id != clientid) return false;
            }

            if (!data.body.client_id && !data.body.student_id) return false;

            // At this point it's definitely allowed
            return true;
          },
        );
      },
    );
  }

  @Decorate(Handlers.Reschedule)
  async Reschedule(
    @Req() req: RawBodyRequest<Request>,
    @Res() res: Response,
  ): ControllerType<typeof Handlers.Reschedule> {
    return await Handlers.Reschedule.ControllerCall(req, res, async (data) => {
      return execute_if_administrator(this.authService, req, res, async () => {
        const result = await this.sessionService.reschedule(
          data.params.id,
          data.params.index,
          data.body,
        );
        return result || null;
      });
    });
  }

  @Decorate(Handlers.AddStudentToSession)
  async addStudentToSession(
    @Req() req: RawBodyRequest<Request>,
    @Res() res: Response,
  ): ControllerType<typeof Handlers.AddStudentToSession> {
    return await Handlers.AddStudentToSession.ControllerCall(
      req,
      res,
      async (data) => {
        return execute_if_administrator(
          this.authService,
          req,
          res,
          async () => {
            const res = await this.sessionService.add_student_to_session(
              data.params.studentId,
              data.params.sessionId,
            );

            return res || null;
          },
        );
      },
    );
  }

  @Decorate(Handlers.RemoveStudentFromSession)
  async removeStudentFromSession(
    @Req() req: RawBodyRequest<Request>,
    @Res() res: Response,
  ): ControllerType<typeof Handlers.AddStudentToSession> {
    return await Handlers.AddStudentToSession.ControllerCall(
      req,
      res,
      async (data) => {
        return execute_if_administrator(
          this.authService,
          req,
          res,
          async () => {
            const res = await this.sessionService.remove_student_from_session(
              data.params.studentId,
              data.params.sessionId,
            );

            return res || null;
          },
        );
      },
    );
  }

  @Decorate(Handlers.AddNoteToSession)
  async addNoteToSession(
    @Req() req: RawBodyRequest<Request>,
    @Res() res: Response,
  ): ControllerType<typeof Handlers.AddNoteToSession> {
    return Handlers.AddNoteToSession.ControllerCall(req, res, async (data) => {
      return execute_if_administrator(this.authService, req, res, async () => {
        const result = await this.sessionService.add_note_to_session(
          data.params.studentId,
          data.params.sessionId,
          data.body,
        );

        return result || null;
      });
    });
  }

  @Decorate(Handlers.GetNoteForSession)
  async getNoteForSession(
    @Req() req: RawBodyRequest<Request>,
    @Res() res: Response,
  ): ControllerType<typeof Handlers.GetNoteForSession> {
    return Handlers.GetNoteForSession.ControllerCall(req, res, async (data) => {
      return execute_if_authorized(
        this.authService,
        req,
        res,
        async (authTkn) => {
          const result = await this.sessionService.get_note_for_session(
            data.params.studentId,
            data.params.sessionId,
          );

          if (!result) return null;

          if (!authTkn?.groups.administrator) {
            // Not administrator, do not send tutor_plan
            result.tutor_plan = [];
          }

          return result;
        },
        async (authTkn) => {
          const student = await this.studentService.findOne(
            data.params.studentId,
          );
          return student?.client.id == authTkn?.user?.userid;
        },
      );
    });
  }

  @Decorate(Handlers.GetSessionSummary)
  async getSessionSummary(
    @Req() req: RawBodyRequest<Request>,
    @Res() res: Response,
  ): ControllerType<typeof Handlers.GetSessionSummary> {
    return Handlers.GetSessionSummary.ControllerCall(req, res, async (data) => {
      return execute_if_authorized(
        this.authService,
        req,
        res,
        async (authTkn) => {
          const userid = authTkn?.user?.userid;

          const result = await this.sessionService.get_summary_for_session(
            data.params.sessionId,
          );

          if (!result) return null;

          const studentIds = (
            userid ? await this.studentService.findAllOfClient(userid) : []
          ).map((v) => v.id);

          return {
            subject: result.subject,
            event_summary: result.event_summary
              .map((v) => {
                if (
                  C_ALLPRESENT.matches(v.student) ||
                  authTkn?.groups.administrator
                ) {
                  // Either visible to everyone or admin is asking
                  return v.note;
                }

                if (studentIds.indexOf(v.student) !== -1) {
                  return v.note;
                } else {
                  return null;
                }
              })
              .filter((v) => v !== null),
          };
        },
        async (authTkn) => {
          const session = await this.sessionService.findOne(
            data.params.sessionId,
          );

          const students = session?.students ?? [];

          for (const student of students) {
            if (student.client.id === authTkn?.user?.userid) {
              return true;
            }
          }

          return false;
        },
      );
    });
  }

  @Decorate(Handlers.GetCalendarPage)
  async getCalendarPage(
    @Req() req: RawBodyRequest<Request>,
    @Res() res: Response,
  ): ControllerType<typeof Handlers.GetCalendarPage> {
    return Handlers.GetCalendarPage.ControllerCall(req, res, async (data) =>
      execute_if_clientid_in_authtkn(
        this.authService,
        req,
        res,
        async (clientid) => {
          const res = await this.sessionService.get_calendar_page(
            clientid,
            data.params.page_code,
          );

          if ('error' in res) return res;

          const { sessions, next_pagecode, prev_pagecode } = res;

          return {
            sessions,
            page_codes: {
              previous: prev_pagecode,
              next: next_pagecode,
            },
          };
        },
      ),
    );
  }
}
