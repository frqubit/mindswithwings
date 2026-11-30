import { Session } from '@/src/entities/Session';
import { Cache, CacheDirectory } from '@/src/utils/cache_utils';
import { BuiltinSerdeType } from '@/src/utils/serde_utils';

const Cache_Balance = Cache.gen<number>()(BuiltinSerdeType.number);

const Caches = CacheDirectory.gen({
  Balance: Cache_Balance,
});

export default Caches;
