import { Session } from '@/src/entities/Session';
import { Cache, CacheDirectory } from '@/src/utils/cache_utils';
import { BuiltinSerdeType, SerdeT } from '@/src/utils/serde_utils';
import Handlers from './Client.handlers';

const Cache_Balance = Cache.gen<number>()(BuiltinSerdeType.number);
const Cache_Invoice = Cache.gen<
  NonNullable<SerdeT<typeof Handlers.GetNextInvoiceOf.output>>
>()(BuiltinSerdeType.number);

const Caches = CacheDirectory.gen({
  Balance: Cache_Balance,
  Invoice: Cache_Invoice,
});

export default Caches;
