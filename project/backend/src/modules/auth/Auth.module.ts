import { Module } from '@nestjs/common';
import { AuthController } from './Auth.controller';
import { AuthServiceModule } from './Auth.service';
import { AuthGuard } from './Auth.guard';
import { AwsCognitoServiceModule } from './AwsCognito.service';

@Module({
  imports: [AuthServiceModule, AwsCognitoServiceModule],
  controllers: [AuthController],
  providers: [AuthGuard],
  exports: [AuthGuard, AuthServiceModule, AwsCognitoServiceModule],
})
export class AuthModule {}
