import { ConstantValue } from './constants';
import { DeFailure, gen_serde, Serde, SerFailure } from './serde_utils';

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

interface StatefulErrorCode_ForExport<N extends number, T> {
  __instanceof(): StatefulErrorCode<N, T>;
  gen(data: T): StatefulErrorCode<N, T>;
  matches(v: any): v is StatefulErrorCode<N, T>;
}

export class StatefulErrorCode<N extends number, T> extends ErrorCode<N> {
  private _state: T | undefined = undefined;

  private constructor(code: N, repr: string) {
    super(code, repr);
  }

  public static for_export<N extends number, T>(
    code: N,
    repr: string,
  ): StatefulErrorCode_ForExport<N, T> {
    return {
      __instanceof: () => new StatefulErrorCode<N, T>(code, repr),
      gen: (data) => {
        const out = new StatefulErrorCode<N, T>(code, repr);
        out._state = data;
        return out;
      },
      matches: (v) => new StatefulErrorCode<N, T>(code, repr).matches(v),
    };
  }

  get state(): T {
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
}

export const EC_SUCCESS = new ErrorCode(0x1_f000_0000, 'success');
export const EC_TOO_MANY_REQUESTS = new ErrorCode(
  0x1_f000_0001,
  'Too many attempts, please wait and try again',
);
export const EC_PASSWORD_RESET_REQUIRED = StatefulErrorCode.for_export<
  0x1_f000_0002,
  string
>(0x1_f000_0002, 'A password reset is required');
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
