import { FetcherGenerator } from '../../utils/fetcher_utils';
import { HandlerInfo } from '../../utils/handler_utils';
import { BuiltinSerdeType } from '../../utils/serde_utils';

export const PATH = 'practice';

export const Handlers = {
  GetPracticeScript: new HandlerInfo({
    dev_key: 'get_practice_script',
    call_variant: 'GET',
    params: {
      id: BuiltinSerdeType.number,
    },
    output: BuiltinSerdeType.string,
  }),
};

export const PracticeFetcher = FetcherGenerator(PATH, Handlers);

export default Handlers;
