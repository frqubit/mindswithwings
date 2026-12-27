import { ConstantValue } from './constants';
import {
  BuiltinSerdeType,
  DeFailure,
  gen_serde,
  Serde,
  SerdeT,
  SerFailure,
} from './serde_utils';

export class ErrorCode<N extends number> extends ConstantValue<N> {
  private _repr: string;

  constructor(code: N, repr: string) {
    super(code);

    this._repr = repr;
  }

  get repr(): string {
    return this._repr;
  }

  override serde(): Serde<ErrorCode<N>> {
    return gen_serde(
      (v) => {
        if (v instanceof ErrorCode && v.code == this._code)
          return `%EC?${this._code}`;

        return new SerFailure('Not specified error code');
      },
      (v) => {
        if (v === `%EC${this._code}`)
          return new ErrorCode(this._code, this._repr);

        return new DeFailure('Not specified error code');
      },
    );
  }

  override matches(v: any): v is ErrorCode<N> {
    if (!(v instanceof ErrorCode)) return false;
    if (v.code == this._code) return true;

    return false;
  }
}

interface StatefulErrorCode_ForExport<N extends number, T extends Serde<T>> {
  __instanceof(): StatefulErrorCode<N, T>;
  gen(data: SerdeT<T>): StatefulErrorCode<N, T>;
  matches(v: any): v is StatefulErrorCode<N, T>;
}

export class StatefulErrorCode<
  N extends number,
  T extends Serde<any>,
> extends ErrorCode<N> {
  private _state: SerdeT<T> | undefined = undefined;
  private _serde: T;

  private constructor(code: N, repr: string, data_serde: T) {
    super(code, repr);
    this._serde = data_serde;
  }

  public static for_export<N extends number, T extends Serde<any>>(
    code: N,
    repr: string,
    serde: T,
  ): StatefulErrorCode_ForExport<N, T> {
    return {
      __instanceof: () => new StatefulErrorCode(code, repr, serde),
      gen: (data) => {
        const out = new StatefulErrorCode(code, repr, serde);
        out._state = data;
        return out;
      },
      matches: (v) => new StatefulErrorCode(code, repr, serde).matches(v),
    };
  }

  get repr(): string {
    return super.repr.replace('$$', `${this._state}`);
  }

  get state(): SerdeT<T> {
    if (this._state === undefined) {
      throw new Error(
        'Do not interact with non-instanceof call representation',
      );
    }

    return this._state;
  }

  override matches(v: any): v is StatefulErrorCode<N, T> {
    return super.matches(v);
  }

  override serde(): Serde<StatefulErrorCode<N, T>> {
    return gen_serde(
      (v) => {
        if (v instanceof StatefulErrorCode && v.code == this._code) {
          const serialized = this._serde.ser(v._state);

          if (serialized instanceof SerFailure)
            return new SerFailure(
              `Cannot serialize state: ${serialized.reason}`,
            );

          return `%EC?${this._code}!!${serialized}`;
        }
        return new SerFailure('Not specified error code');
      },
      (v) => {
        if (v.startsWith(`%EC?${this._code}!!`)) {
          const stripped = v.slice(`%EC?${this._code}!!`.length);
          // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
          const deserialized: any = this._serde.de(stripped);

          if (deserialized instanceof DeFailure)
            return new DeFailure(
              `Cannot deserialize state: ${deserialized.reason}`,
            );

          const out = new StatefulErrorCode<N, T>(
            this._code,
            this.repr,
            this._serde,
          );
          out._state = deserialized as SerdeT<T>;

          return out;
        }

        return new DeFailure('Not specified error code [stateful]');
      },
    );
  }
}

export function serde_error_code<const E extends readonly ErrorCode<any>[]>(
  ...codes: E
) {
  return gen_serde<E[number]>(
    (v) => {
      if (typeof v !== 'object' || !(v instanceof ErrorCode)) {
        return new SerFailure('not an errorcode');
      }

      for (let i = 0; i < codes.length; i++) {
        if (v.code == codes[i].code) {
          if (v instanceof StatefulErrorCode) {
            const serialized = codes[i].serde().ser(v);

            if (serialized instanceof SerFailure) return serialized;

            return `%ECEnum%${i}!!${serialized}`;
          } else {
            return `%ECEnum%${i}`;
          }
        }
      }
      return new SerFailure('Not in error code set');
    },
    (v) => {
      if (!v.startsWith('%ECEnum%')) return new DeFailure('Not an error code');

      const rest_str = v.slice(8);
      if (!/^[0-9]+/.test(rest_str))
        return new DeFailure('Not an indexed error code');

      const idx_match = rest_str.match(/^([0-9]+)(!!(.+))?$/);
      if (!idx_match) return new DeFailure('Not an indexed error code');

      const idx = +idx_match[1];
      // slice(2) for the !!
      const rest = idx_match[3] ? idx_match[3] : undefined;

      if (idx < 0 || idx >= codes.length)
        return new DeFailure('Error code index out of range, got ' + idx);

      if (!rest || !(codes[idx] instanceof StatefulErrorCode)) {
        return codes[idx];
      } else {
        return codes[idx].serde().de(rest);
      }
    },
  );
}

export const EC_SUCCESS = new ErrorCode(0x1_f000_0000, 'success');
export const EC_TOO_MANY_REQUESTS = new ErrorCode(
  0x1_f000_0001,
  'Too many attempts, please wait and try again',
);
export const EC_PASSWORD_RESET_REQUIRED = StatefulErrorCode.for_export(
  0x1_f000_0002,
  'A password reset is required',
  BuiltinSerdeType.string,
);
export const EC_PASSWORD_INCORRECT = new ErrorCode(
  0x1_f000_0003,
  'Email or password incorrect',
);
export const EC_INTERNAL_ERROR = new ErrorCode(
  0x1_f000_0004,
  'Something went wrong on our end, please try again later',
);
export const EC_ACCOUNT_EXISTS = new ErrorCode(
  0x1_f000_0005,
  'This account already exists',
);
export const EC_INVALID_REGISTERCODE = new ErrorCode(
  0x1_f000_0006,
  'Invalid email or register code',
);
export const EC_EXPIRED_SESSION = new ErrorCode(
  0x1_f000_0007,
  'Your current session expired, please try again',
);
export const EC_PASSWORD_POLICY_VIOLATION = new ErrorCode(
  0x1_f000_0008,
  "You can't use this password, pick a different one",
);
export const EC_INVALID_EMAIL = new ErrorCode(0x1_f000_0009, 'Invalid email');
export const EC_CANNOT_SERIALIZE = StatefulErrorCode.for_export(
  0x1_f000_000a,
  'Cannot serialize object: $$',
  BuiltinSerdeType.string,
);

export const EC_CANNOT_DESERIALIZE = StatefulErrorCode.for_export(
  0x1_f000_000b,
  'Cannot deserialize object: $$',
  BuiltinSerdeType.string,
);

export const EC_NOT_AUTHORIZED = new ErrorCode(0x1_f000_000c, 'Not authorized');
