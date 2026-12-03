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
