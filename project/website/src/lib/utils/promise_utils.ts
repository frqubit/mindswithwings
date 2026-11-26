import { browser } from "$app/environment";

export class NotOnClient {}

export class ClientPromise<P extends Promise<any>> {
  private _promise_fn: () => P;
  private _promise: P | undefined = undefined;
  private _deps_fn: () => string[];
  private _deps_cache: string[] | undefined = undefined;

  constructor(promise: () => P) {
    this._promise_fn = promise;
    this._deps_fn = () => [];
  }

  async resolve(): Promise<Awaited<P> | NotOnClient> {
    if (!browser) return new NotOnClient();

    let use_cached = true;

    const deps_calc = this._deps_fn();
    if (deps_calc.length !== 0) {
      if (this._deps_cache !== undefined) {
        if (deps_calc.length !== this._deps_cache.length) {
          use_cached = false;
        }

        for (let i = 0; i < deps_calc.length; i++) {
          if (deps_calc[i] !== this._deps_cache[i]) {
            use_cached = false;
            break;
          }
        }
      }
    }

    if (use_cached && this._promise) {
      return await this._promise;
    }

    const promise = this._promise_fn();
    this._promise = promise;
    this._deps_cache = deps_calc;

    return await promise;
  }

  get resolver(): ReturnType<typeof this.resolve> {
    return this.resolve();
  }

  affected_by(deps_fn: () => string[]): ClientPromise<P> {
    this._deps_fn = deps_fn;

    return this;
  }

  else(v: Awaited<P>): InfallibleClientPromise<P> {
    const newone = new InfallibleClientPromise(this._promise_fn, v);
    newone._deps_fn = this._deps_fn;

    return newone;
  }

  derived_from(...vals: any[]): this {
    return this;
  }
}

class InfallibleClientPromise<P extends Promise<any>> extends ClientPromise<P> {
  private else_: Awaited<P>;

  constructor(promise: () => P, else_: Awaited<P>) {
    super(promise);

    this.else_ = else_;
  }

  override async resolve(): Promise<Awaited<P>> {
    try {
      const original = await super.resolve();
      return original instanceof NotOnClient ? this.else_ : original;
    } catch (e) {
      console.error(`InfallibleClientPromise error log\n\n${e}`);
      return this.else_;
    }
  }

  override get resolver(): Promise<Awaited<P>> {
    return this.resolve();
  }
}
