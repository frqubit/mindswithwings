import { Session, SessionCompletion } from '@/src/entities/Session';
import { Injectable, Logger, Module } from '@nestjs/common';
import { InjectRepository, TypeOrmModule } from '@nestjs/typeorm';
import {
  IsNull,
  LessThan,
  LessThanOrEqual,
  MoreThan,
  MoreThanOrEqual,
  Not,
  Or,
  Repository,
} from 'typeorm';
import {
  StudentService,
  StudentServiceModule,
} from '../student/Student.service';
import { Error, NodeError, gen_error } from '../Error';
import { Student } from '@/src/entities/Student';
import {
  get_n_occurrences,
  get_next_session,
  repeat_dates_until,
  reversed_repeat_dates_until,
} from '@/src/utils/session_utils';
import dayjs from 'dayjs';
import { MmSessionStudent } from '@/src/entities/MmSessionStudent';
import { ClientServiceModule } from '../client/Client.service';
import {
  WebDataService,
  WebDataServiceModule,
} from '../webdata/WebData.service';
import {
  AnyVersion as AnySessionNoteVersion,
  LatestVersion as LatestSessionNoteVersion,
  LatestFormat as LatestSessionNoteFormat,
} from '@/src/webdata/session_note';
import { SessionSummaryWebdata } from '@/src/webdata/session_summary';
import { C_ALLPRESENT, C_ASCENDING, C_DESCENDING } from '@/src/utils/constants';
import {
  CacheService,
  CacheServiceModule,
  RootCache,
  SubCache,
} from '../cache/Cache.service';
import { LatestWebdataSchemaT } from '@/src/utils/webdata_utils';

const MS_IN_WEEK = 1000 * 60 * 60 * 24 * 7;

type SessionServiceCreateData = {
  student_id: number;
  date: Date;
  minutes: number;
  completed: SessionCompletion;
  every: number;
  ends?: Date;
};

@Injectable()
export class SessionService {
  private logger: Logger = new Logger('SessionService');
  private cache_Client: SubCache<RootCache, 'Client'>;

  constructor(
    @InjectRepository(Session)
    private sessionRepository: Repository<Session>,
    @InjectRepository(MmSessionStudent)
    private mmSessionStudentRepository: Repository<MmSessionStudent>,
    private studentService: StudentService,
    private webdataService: WebDataService,
    private cacheService: CacheService,
  ) {
    this.cache_Client = this.cacheService.rootCache().sub('Client');
  }

  async create(data: SessionServiceCreateData): Promise<Session | Error> {
    const student = await this.studentService.findOne(data.student_id);

    if (student === null) {
      return gen_error("This student doesn't exist!");
    }

    const session = await this.sessionRepository.save(Session.create(data));

    await this.mmSessionStudentRepository.save(
      MmSessionStudent.create({
        student,
        session,
      }),
    );

    const loaded_session = await this.sessionRepository.findOne({
      where: { id: session.id },
      relations: { students_r: { student: { client: true } } },
    });

    if (loaded_session === null) {
      throw new NodeError('Session just created is somehow null when loaded');
    }

    return loaded_session;
  }

  async remove(id: number): Promise<void> {
    const session = await this.sessionRepository.findOne({
      where: { id },
      relations: { students_r: { student: { client: true } } },
    });

    if (session) {
      for (const mm of session.students_r) {
        this.cache_Client.sub('Balance').invalidate(mm.student.client.id);
        await this.mmSessionStudentRepository.remove(mm);
      }
      await this.sessionRepository.delete(id);
    }
  }

  async findAll(): Promise<Session[]> {
    return await this.sessionRepository.find({
      relations: { students_r: { student: { client: true } } },
    });
  }

  async findOne(id: number): Promise<Session | null> {
    const val = await this.sessionRepository.findOne({
      where: { id },
      relations: { students_r: { student: { client: true } } },
    });

    return val;
  }

  async findAllCompletedOfStudent(student_id: number): Promise<Session[]> {
    const relations = await this.mmSessionStudentRepository.find({
      where: {
        student: { id: student_id },
        session: {
          completed: Not(SessionCompletion.NONE),
        },
      },
      relations: { session: { students_r: { student: { client: true } } } },
    });

    const sessions = relations.map((v) => v.session);

    return sessions;
  }

  async findAllCompletedOfClient(client_id: number): Promise<Session[]> {
    const relations = await this.mmSessionStudentRepository.find({
      where: {
        student: { client: { id: client_id } },
        session: {
          completed: Not(SessionCompletion.NONE),
        },
      },
      relations: { session: { students_r: { student: { client: true } } } },
    });

    const sessions = relations.map((v) => v.session);

    return sessions;
  }

  async findRecentCompletedOfClient(client_id: number): Promise<Session[]> {
    const relations = await this.mmSessionStudentRepository.find({
      where: {
        student: { client: { id: client_id } },
        session: {
          completed: Not(SessionCompletion.NONE),
        },
      },
      relations: { session: { students_r: { student: { client: true } } } },
      order: { session: { date: 'DESC' } },
      take: 10,
    });

    const sessions = relations.map((v) => v.session);

    return sessions;
  }

  async findAllFutureOfStudent(student_id: number): Promise<Session[]> {
    const relations = await this.mmSessionStudentRepository.find({
      where: {
        student: { id: student_id },
        session: {
          completed: SessionCompletion.NONE,
        },
      },
      relations: { session: { students_r: { student: { client: true } } } },
    });

    const sessions = relations.map((v) => v.session);

    return sessions;
  }

  async findAllFutureOfClient(client_id: number): Promise<Session[]> {
    const relations = await this.mmSessionStudentRepository.find({
      where: {
        student: { client: { id: client_id } },
        session: {
          completed: SessionCompletion.NONE,
        },
      },
      relations: { session: { students_r: { student: { client: true } } } },
    });

    const sessions = relations.map((v) => v.session);

    return sessions;
  }

  async findNextOfClient(client_id: number): Promise<Session | null> {
    const relation = await this.mmSessionStudentRepository
      .find({
        where: {
          student: { client: { id: client_id } },
          session: {
            completed: SessionCompletion.NONE,
            date: MoreThan(new Date()),
          },
        },
        relations: { session: { students_r: { student: { client: true } } } },
        order: {
          session: { date: 'ASC' },
        },
        take: 1,
      })
      .then((rs) => (rs.length > 0 ? rs[0] : undefined));

    if (!relation) return null;

    const session = {
      ...relation.session,
      students: relation.session.students_r.map((sr) => sr.student),
    };

    return session;
  }

  async add_events_to_session(
    session_id: number,
    student_id: number,
    events: string[],
  ) {
    const note = await this.get_note_for_session(student_id, session_id).then(
      async (n) => {
        if (n) return n;

        const session = await this.sessionRepository.findOneBy({
          id: session_id,
        });
        if (!session) return;

        return {
          session_date: session.date,
          session_id,
          subject: '',
          tutor_plan: [],
          event_summary: [],
        };
      },
    );

    if (!note) return;

    note.event_summary = events;
    await this.add_note_to_session(session_id, student_id, note);
  }

  async set_summary_for_session(
    id: number,
    summary: LatestWebdataSchemaT<typeof SessionSummaryWebdata>,
  ): Promise<undefined | Error> {
    const session = await this.sessionRepository.findOne({
      where: { id },
      relations: { students_r: { student: { client: true } } },
    });

    if (session === null) {
      return gen_error("This session doesn't exist!");
    }

    if (session.completed == SessionCompletion.NONE) {
      return gen_error("This session isn't completed!");
    }

    await this.webdataService.saveWebdataToFile(
      SessionSummaryWebdata,
      `/session_summaries/${id}`,
      summary,
    );
  }

  async get_summary_for_session(
    id: number,
  ): Promise<undefined | LatestWebdataSchemaT<typeof SessionSummaryWebdata>> {
    const session = await this.sessionRepository.findOne({
      where: { id },
      relations: { students_r: { student: { client: true } } },
    });

    if (session === null) {
      return;
    }

    if (session.completed == SessionCompletion.NONE) {
      return;
    }

    const output = await this.webdataService.readWebdataFromFile(
      SessionSummaryWebdata,
      `/session_summaries/${id}`,
    );

    if ('error' in output) {
      return;
    }

    return {
      _version: 2,
      subject: output.subject,
      event_summary:
        '_version' in output
          ? output.event_summary
          : output.event_summary.map((v) => ({
              note: v,
              student: C_ALLPRESENT,
            })),
    };
  }

  async submit(
    id: number,
    variant: SessionCompletion,
    summary: LatestWebdataSchemaT<typeof SessionSummaryWebdata>,
  ): Promise<undefined | Error> {
    const session = await this.sessionRepository.findOne({
      where: { id },
      relations: { students_r: { student: { client: true } } },
    });
    if (session === null) {
      return gen_error("This session doesn't exist!");
    }

    if (session.date.getTime() > Date.now()) {
      return gen_error('This session is in the future!');
    }

    if (session.completed == SessionCompletion.NONE) {
      const nextSession = get_next_session(session);

      Logger.log('MARKING COMPLETE');
      session.completed = variant;
      session.every = 0;
      await this.sessionRepository.save(session);
      for (const student of session.students_r.map((sr) => sr.student)) {
        this.cache_Client.sub('Balance').invalidate(student.client.id);
      }

      if (nextSession != null) {
        Logger.log('MAKING NEXT');

        const newSession = Session.create(nextSession);
        newSession.completed = SessionCompletion.NONE;

        await this.sessionRepository.save(newSession);

        for (const student of session.students_r.map((sr) => sr.student)) {
          await this.mmSessionStudentRepository.save(
            MmSessionStudent.create({
              student,
              session: newSession,
            }),
          );
        }

        Logger.warn(newSession);
      }

      await this.set_summary_for_session(id, summary);
    } else {
      return gen_error('This session is already completed!');
    }
  }

  async removeOneInSeries(id: number, index: number, after_too?: boolean) {
    const session = await this.sessionRepository.findOne({
      where: { id },
      relations: { students_r: { student: { client: true } } },
    });
    if (session === null) {
      return gen_error("This session doesn't exist!");
    }

    for (const student of session.students_r.map((sr) => sr.student)) {
      this.cache_Client.sub('Balance').invalidate(student.client.id);
    }

    if (session.every > 0) {
      const occurrences =
        Math.floor(
          (session.ends
            ? (session.ends.getTime() - session.date.getTime()) / MS_IN_WEEK
            : Infinity) / session.every,
        ) + 1;
      // If the index is higher than the number of recurrences, don't even try
      if (index >= occurrences) {
        return gen_error('The session index does not exist!');
      }

      // Find future session of student
      const nextSession = get_n_occurrences(session, index + 2)[index + 1];

      if (nextSession != undefined && !after_too) {
        const newRecurrings = Session.create({
          date: nextSession.date,
          minutes: session.minutes,
          ends: session.ends,
          completed: SessionCompletion.NONE,
          every: occurrences < 2 ? 0 : session.every,
        });

        await this.sessionRepository.save(newRecurrings);

        for (const student of session.students_r.map((sr) => sr.student)) {
          await this.mmSessionStudentRepository.save(
            MmSessionStudent.create({
              student,
              session: newRecurrings,
            }),
          );
        }
      }

      if (index == 0) {
        // remove the links first
        console.log('should remove');
        const mmSessionStudents = session.students_r;
        Logger.warn('REMOVING');
        for (const mm of mmSessionStudents) {
          await this.mmSessionStudentRepository.remove(mm);
        }
        await this.remove(id);
      } else if (index == 1) {
        session.every = 0;
        session.ends = null;
        await this.sessionRepository.save(session);
      } else {
        const date_before = get_n_occurrences(session, index)[index - 1].date;
        session.ends = date_before;
        await this.sessionRepository.save(session);
      }
    } else if (index == 0) {
      // Just remove as normal
      await this.remove(id);
      return null;
    } else {
      return gen_error('This session is not recurring!');
    }
  }

  async findAllFutureOfActiveStudents(): Promise<Session[]> {
    const relations = await this.mmSessionStudentRepository.find({
      where: {
        student: { active: true },
        session: { completed: SessionCompletion.NONE },
      },
      relations: { session: { students_r: { student: { client: true } } } },
    });

    const sessions = relations
      .map((v) => v.session)
      .map((v) => ({
        ...v,
        students: v.students_r.map((v2) => v2.student),
      }));

    return sessions;
  }

  async findAllByFilter(filter: {
    student_id?: number;
    client_id?: number;
    start?: Date;
    end?: Date;
    completed?: boolean;
    max_count?: number;
    order?: typeof C_ASCENDING | typeof C_DESCENDING;
  }): Promise<Session[] | Error> {
    if (filter.order !== undefined && filter.end === undefined) {
      return gen_error('Descending but no end point?!');
    }

    const completed_filter =
      filter.completed === true
        ? Not(SessionCompletion.NONE)
        : filter.completed === false
          ? SessionCompletion.NONE
          : undefined;

    const relations = await this.mmSessionStudentRepository.find({
      where: {
        student: { id: filter.student_id, client: { id: filter.client_id } },
        session: {
          date: filter.end ? LessThanOrEqual(filter.end) : undefined,
          ends: filter.start
            ? Or(IsNull(), MoreThanOrEqual(filter.start))
            : undefined,
          completed: completed_filter,
        },
      },
      relations: { session: { students_r: { student: { client: true } } } },
    });

    let sessions = relations
      .map((v) => v.session)
      .map((v) => ({
        ...v,
        students: v.students_r.map((v2) => v2.student),
      }));

    // Duplicates will appear when students share sessions, remove them
    const dedupedSessions: typeof sessions = [];
    const dedupedIds: number[] = [];
    for (const session of sessions) {
      if (dedupedIds.indexOf(session.id) == -1) {
        dedupedIds.push(session.id);
        dedupedSessions.push(session);
      }
    }
    sessions = dedupedSessions;

    const output: Session[] = [];
    for (let i = 0; i < sessions.length; i++) {
      const current = sessions[i];

      if (
        !C_DESCENDING.matches(filter.order) &&
        filter.start &&
        current.date < filter.start
      ) {
        // Cannot get future session
        if (current.every == 0) continue;

        const weeks_away =
          Math.ceil(
            (filter.start.getTime() - current.date.getTime()) /
              MS_IN_WEEK /
              current.every,
          ) * current.every;

        // TODO Make timezone not matter
        current.date = dayjs(current.date)
          .tz('America/New_York')
          .add(weeks_away, 'weeks')
          .toDate();

        current.index += weeks_away / current.every;

        if (filter.end && current.date > filter.end) continue;
      } else if (
        C_DESCENDING.matches(filter.order) &&
        filter.end &&
        current.every > 0
      ) {
        const weeks_away =
          Math.floor(
            (filter.end.getTime() - current.date.getTime()) /
              MS_IN_WEEK /
              current.every,
          ) * current.every;

        // TODO Make timezone not matter
        current.date = dayjs(current.date)
          .tz('America/New_York')
          .add(weeks_away, 'weeks')
          .toDate();

        current.index += weeks_away / current.every;
      }

      output.push(current);
    }

    if (C_DESCENDING.matches(filter.order)) {
      // [latest, second latest, ...., earliest] going backwards
      return reversed_repeat_dates_until(
        output,
        filter.max_count || 20,
        filter.end,
      );
    } else {
      // [earliest, second earliest, ...., latest]
      return repeat_dates_until(output, filter.max_count || 20, filter.end);
    }
  }

  async reschedule(
    id: number,
    index: number,
    data: {
      date: Date;
      minutes: number;
      all: boolean;
    },
  ) {
    const session = await this.sessionRepository.findOne({
      where: { id },
      relations: { students_r: { student: { client: true } } },
    });
    if (!session) {
      return gen_error('session does not exist');
    }

    if (session.every == 0) {
      if (index > 0)
        return gen_error(
          'supplied future index to non-repeating session reschedule',
        );

      session.date = data.date;
      session.minutes = data.minutes;

      await this.sessionRepository.save(session);
    } else {
      const occurrences =
        Math.floor(
          (session.ends
            ? (session.ends.getTime() - session.date.getTime()) / MS_IN_WEEK
            : Infinity) / session.every,
        ) + 1;

      if (index >= occurrences) {
        return gen_error('this index does not exist');
      }

      const moved_session = Session.create({
        date: data.date,
        minutes: data.minutes,
        completed: SessionCompletion.NONE,
        every: data.all ? session.every : 0,
      });

      await this.removeOneInSeries(id, index, data.all);
      await this.sessionRepository.save(moved_session);

      for (const student of session.students_r.map((sr) => sr.student)) {
        await this.mmSessionStudentRepository.save(
          MmSessionStudent.create({
            student,
            session: moved_session,
          }),
        );
      }
    }
  }

  async add_student_to_session(
    student_id: number,
    session_id: number,
  ): Promise<undefined | Error> {
    const session = await this.sessionRepository.findOneBy({ id: session_id });
    const student = await this.studentService.findOne(student_id);

    if (!session || !student) {
      return gen_error("student or session doesn't exist");
    }

    this.cache_Client.sub('Balance').invalidate(student.client.id);

    const mmSessionStudent = MmSessionStudent.create({ session, student });
    await this.mmSessionStudentRepository.save(mmSessionStudent);
  }

  async remove_student_from_session(
    student_id: number,
    session_id: number,
  ): Promise<undefined | Error> {
    const session = await this.sessionRepository.findOne({
      where: { id: session_id },
      relations: { students_r: { student: { client: true } } },
    });

    if (!session) {
      return gen_error("session doesn't exist");
    }

    const mm = session.students_r.find((r) => r.student.id == student_id);

    if (!mm) {
      return gen_error('student is not assigned to session!');
    }

    if (session.students_r.length == 1) {
      return gen_error('cannot remove last student!');
    }

    this.cache_Client.sub('Balance').invalidate(mm.student.client.id);

    await this.mmSessionStudentRepository.remove(mm);
  }

  async add_note_to_session(
    student_id: number,
    session_id: number,
    note: {
      subject: string;
      tutor_plan: string[];
      event_summary: string[];
    },
  ): Promise<undefined | Error> {
    const mm = await this.mmSessionStudentRepository.findOne({
      where: {
        session: {
          id: session_id,
        },
        student: {
          id: student_id,
        },
      },
      relations: {
        session: true,
        student: true,
      },
    });

    if (!mm) return gen_error('Student is not in session');

    const webdata_id = `/session_notes/${mm.student.id}`;
    const notes = await this.webdataService
      .readSerdeFromFile(AnySessionNoteVersion, webdata_id)
      .then((v) => {
        if ('error' in v) {
          return { sessions: [] };
        }
        return v;
      });

    const index = notes.sessions.findIndex((v) => v.session_id == session_id);
    if (index == -1) {
      notes.sessions.push({
        session_id,
        session_date: mm.session.date,
        ...note,
      });
    } else {
      notes.sessions[index] = {
        session_id,
        session_date: mm.session.date,
        ...note,
      };
    }

    await this.webdataService.saveSerdeToFile(
      AnySessionNoteVersion,
      webdata_id,
      notes,
    );
  }

  async get_note_for_session(
    student_id: number,
    session_id: number,
  ): Promise<LatestSessionNoteFormat['sessions'][number] | undefined> {
    const webdata_id = `/session_notes/${student_id}`;

    const notes = await this.webdataService
      .readSerdeFromFile(AnySessionNoteVersion, webdata_id)
      .then((v) => ('error' in v ? [] : v.sessions));

    return notes.find((n) => n.session_id == session_id);
  }

  get_filter_from_pagecode(page_code: string) {
    if (page_code === '') {
      const start_point = dayjs().subtract(1, 'day');
      return MoreThan(start_point.toDate());
    }

    const number_re = /^[0-9]+$/;

    if (page_code.startsWith('--')) {
      const unix = page_code.slice(2);
      if (number_re.test(unix)) {
        return LessThan(new Date(+unix));
      } else {
        return null;
      }
    }

    if (number_re.test(page_code)) {
      return MoreThan(new Date(+page_code));
    } else {
      return null;
    }
  }

  async get_calendar_page(
    clientid: number,
    page_code: string,
  ): Promise<
    | {
        sessions: Session[];
        prev_pagecode: string;
        next_pagecode: string;
      }
    | Error
  > {
    const number_re = /^[0-9]+$/;
    let sessions: Session[] = [];
    let beyond_otherside: Session | null;

    if (page_code === '') {
      const result = await this.findAllByFilter({
        client_id: clientid,
        start: dayjs().subtract(1, 'day').toDate(),
        max_count: 6,
      });
      const otherside = await this.findAllByFilter({
        client_id: clientid,
        end: dayjs().subtract(1, 'day').subtract(1, 'millisecond').toDate(),
        max_count: 1,
        order: C_DESCENDING,
      });

      if ('error' in result || 'error' in otherside)
        return gen_error(
          `get_calendar_page illogically failed with empty page code`,
        );
      sessions = result;
      beyond_otherside = otherside.length > 0 ? otherside[0] : null;
    } else if (page_code.startsWith('--')) {
      const digits = page_code.slice(2);

      if (number_re.test(digits)) {
        const result = await this.findAllByFilter({
          client_id: clientid,
          end: dayjs(+digits).toDate(),
          max_count: 6,
          order: C_DESCENDING,
        });
        const otherside = await this.findAllByFilter({
          client_id: clientid,
          start: dayjs(+digits).add(1, 'millisecond').toDate(),
          max_count: 1,
        });

        if ('error' in result || 'error' in otherside)
          return gen_error(
            `get_calendar_page illogically failed with empty page code`,
          );
        sessions = result;
        beyond_otherside = otherside.length > 0 ? otherside[0] : null;
      } else {
        return gen_error('invalid page code');
      }
    } else {
      const digits = page_code;

      if (number_re.test(digits)) {
        const result = await this.findAllByFilter({
          client_id: clientid,
          start: dayjs(+digits).toDate(),
          max_count: 6,
        });
        const otherside = await this.findAllByFilter({
          client_id: clientid,
          end: dayjs(+digits).subtract(1, 'millisecond').toDate(),
          max_count: 1,
          order: C_DESCENDING,
        });

        if ('error' in result || 'error' in otherside)
          return gen_error(
            `get_calendar_page illogically failed with empty page code`,
          );
        sessions = result;
        beyond_otherside = otherside.length > 0 ? otherside[0] : null;
      } else {
        return gen_error('invalid page code');
      }
    }

    if (sessions.length == 0) {
      if (page_code === '') {
        // Get the last five sessions and get the earliest of those, set that to the page code
        const result = await this.findAllByFilter({
          client_id: clientid,
          end: dayjs().toDate(),
          order: C_DESCENDING,
          max_count: 5,
        });
        if ('error' in result) {
          return gen_error(
            `get_calendar_page illogically failed with empty page code #2`,
          );
        }

        const earliest = result[0];
        return await this.get_calendar_page(
          clientid,
          `${earliest.date.getTime() - 1}`,
        );
      } else {
        return {
          sessions: [],
          prev_pagecode: '',
          next_pagecode: '',
        };
      }
    }

    if (page_code.startsWith('--')) {
      // First session is not in actual set
      // Check for length <2 solely there to prevent a theoretical crash
      let prev_pagecode = `--${sessions[sessions.length < 2 ? 0 : 1].date.getTime() - 1}`;
      if (sessions.length <= 5) {
        // No more sessions
        prev_pagecode = '';
      }

      let next_pagecode = `${sessions[sessions.length - 1].date.getTime() + 1}`;
      if (beyond_otherside === null) {
        // No more sessions
        next_pagecode = '';
      }

      sessions = sessions.toReversed().slice(0, 5).toReversed();

      return {
        sessions,
        prev_pagecode,
        next_pagecode,
      };
    } else {
      let prev_pagecode = `--${sessions[0].date.getTime() - 1}`;
      if (beyond_otherside === null) {
        // No more sessions
        prev_pagecode = '';
      }

      let next_pagecode = `${sessions[sessions.length == 6 ? 4 : sessions.length - 1].date.getTime() + 1}`;
      if (sessions.length <= 5) {
        // No more sessions
        next_pagecode = '';
      }

      sessions = sessions.slice(0, 5);

      return {
        sessions,
        prev_pagecode,
        next_pagecode,
      };
    }
  }
}

@Module({
  imports: [
    TypeOrmModule.forFeature([Session, Student, MmSessionStudent]),
    StudentServiceModule,
    ClientServiceModule,
    WebDataServiceModule,
    CacheServiceModule,
  ],
  providers: [SessionService],
  exports: [SessionService],
})
export class SessionServiceModule {}
