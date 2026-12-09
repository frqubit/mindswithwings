import { Logger } from '@nestjs/common';
import { Serde, SerdeT, SerFailure } from './serde_utils';
import { MS_IN } from './session_utils';

interface CacheRecord<V> {
  value: V;
  exp: number; // timestamp
}

export class Cache<V, KS extends Serde<any>> {
  private readonly key_serde: KS;
  private cache_data: Record<string, CacheRecord<V>>;
  private logger: Logger = new Logger('_Cache');
  private dependents: Cache<any, KS>[];

  public constructor(key_serde: KS) {
    this.key_serde = key_serde;
    this.cache_data = {};
    this.dependents = [];
  }

  public affected_by<C extends Cache<any, KS>>(dependency: C) {
    dependency.dependents.push(this);
  }

  public static gen<V>(): <_KS extends Serde<any>>(
    key_serde: _KS,
  ) => Cache<V, _KS> {
    return (key_serde) => new Cache(key_serde);
  }

  private serialize_key(k: SerdeT<KS>): string | null {
    const serialized = this.key_serde.ser(k);
    if (serialized instanceof SerFailure) {
      this.logger.warn(
        `Key serialization failed in cache: ${serialized.reason}`,
      );

      return null;
    }

    return serialized;
  }

  public get(k: SerdeT<KS>): V | null {
    const serialized = this.serialize_key(k);
    if (serialized === null) return null;

    const val = this.cache_data[serialized];
    if (val && val.exp > Date.now()) {
      this.logger.log('cache hit');

      return val.value;
    } else {
      return null;
    }
  }

  public set(k: SerdeT<KS>, v: V) {
    const serialized = this.serialize_key(k);
    if (serialized === null) return null;

    for (const dep of this.dependents) {
      dep.invalidate(k);
    }

    this.cache_data[serialized] = {
      value: v,
      // Cache values expire after 3 minutes
      exp: Date.now() + MS_IN.minute * 3,
    };
  }

  public invalidate(k: SerdeT<KS>) {
    const serialized = this.serialize_key(k);
    if (serialized === null) return null;

    for (const dep of this.dependents) {
      dep.invalidate(k);
    }

    delete this.cache_data[serialized];
  }
}

export class CacheDirectory<
  const CM extends Record<string, CacheDirectory<any> | Cache<any, any>>,
> {
  private readonly _caches: CM;

  private constructor(caches: CM) {
    this._caches = caches;
  }

  public sub<K extends keyof CM>(key: K) {
    return this._caches[key];
  }

  public static gen<
    const CM extends Record<string, CacheDirectory<any> | Cache<any, any>>,
  >(caches: CM) {
    return new CacheDirectory(caches);
  }
}

export type ChildCachesOf<D extends CacheDirectory<any>> =
  D extends CacheDirectory<infer CC> ? CC : never;
