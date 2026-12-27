import {
  Controller,
  Logger,
  NotFoundException,
  type RawBodyRequest,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import Handlers, { PATH } from './Practice.handlers';
import { AuthGuard } from '../auth/Auth.guard';
import { Decorate } from '@/src/utils/controller_utils';
import { type ControllerType } from '@/src/utils/handler_utils';
import { execute_if_authorized } from '@/src/utils/auth_utils';
import { Request, type Response } from 'express';
import { join } from 'path';
import { readFile } from 'fs/promises';

@Controller(PATH)
@UseGuards(AuthGuard)
export class PracticeController {
  private logger: Logger = new Logger('PracticeController');

  @Decorate(Handlers.GetPracticeScript)
  async getPracticeScript(
    @Req() req: RawBodyRequest<Request>,
    @Res() res: Response,
  ): ControllerType<typeof Handlers.GetPracticeScript> {
    return await Handlers.GetPracticeScript.ControllerCall(
      req,
      res,
      async (data) => {
        const filePath = join(
          process.cwd(),
          'src',
          'practicescripts',
          `${data.params.id}.lua`,
        );

        this.logger.log(filePath);

        const content = await readFile(filePath, 'utf-8');

        return content;
      },
    );
  }
}
