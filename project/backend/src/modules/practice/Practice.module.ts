import { SITE_ENV_NAME } from '@/src/config';
import { MiddlewareConsumer, Module } from '@nestjs/common';
import { AuthMiddleware } from '../auth/Auth.guard';
import { PracticeController } from './Practice.controller';
import { PracticeServiceModule } from './Practice.service';
import { AuthModule } from '../auth/Auth.module';

@Module({
  imports: [PracticeServiceModule, AuthModule],
  controllers: [PracticeController],
})
export class PracticeModule {
  configure(consumer: MiddlewareConsumer) {
    if (SITE_ENV_NAME !== 'e2e') {
      consumer.apply(AuthMiddleware).forRoutes(PracticeController);
    }
  }
}
