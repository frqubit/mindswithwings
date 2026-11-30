import { CacheDirectory, ChildCachesOf } from '@/src/utils/cache_utils';
import { Injectable, Module } from '@nestjs/common';
import ClientCaches from '../client/Client.cache';

const AllCaches = {
  Client: ClientCaches,
} as const;

export type SubCache<
  D extends CacheDirectory<any>,
  K extends keyof ChildCachesOf<D>,
> = ChildCachesOf<D>[K];

export type RootCache = CacheDirectory<typeof AllCaches>;

@Injectable()
export class CacheService {
  private _rootCache = CacheDirectory.gen(AllCaches);

  constructor() {}

  public rootCache(): typeof this._rootCache {
    return this._rootCache;
  }
}

@Module({
  imports: [],
  providers: [CacheService],
  exports: [CacheService],
})
export class CacheServiceModule {}
