import { C_ALLPRESENT } from '../utils/constants';
import { BuiltinSerdeType } from '../utils/serde_utils';
import { WebdataSchema } from '../utils/webdata_utils';

export const SessionSummaryWebdata = new WebdataSchema([
  {
    subject: BuiltinSerdeType.string,
    event_summary: BuiltinSerdeType.array(BuiltinSerdeType.string),
  },
  {
    _version: BuiltinSerdeType.constant(2),
    subject: BuiltinSerdeType.string,
    event_summary: BuiltinSerdeType.array(
      BuiltinSerdeType.object({
        note: BuiltinSerdeType.string,
        student: BuiltinSerdeType.a_or_b(
          BuiltinSerdeType.number,
          C_ALLPRESENT.serde(),
        ),
      }),
    ),
  },
] as const);
