import { BuiltinSerdeType } from '../utils/serde_utils';
import { WebdataSchema } from '../utils/webdata_utils';

export const SessionSummaryWebdata = new WebdataSchema([
  {
    subject: BuiltinSerdeType.string,
    event_summary: BuiltinSerdeType.array(BuiltinSerdeType.string),
  },
] as const);
