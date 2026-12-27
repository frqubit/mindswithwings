import { Injectable, Module } from '@nestjs/common';

@Injectable()
export class PracticeService {}

@Module({
  providers: [PracticeService],
  exports: [PracticeService],
})
export class PracticeServiceModule {}
