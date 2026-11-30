import { Module } from '@nestjs/common';
import { CacheServiceModule } from './Cache.service';

@Module({
  imports: [CacheServiceModule],
})
export class CacheModule {}
