import { RepoWorkflow } from '@/src/repoworkflow';
import { OutputOf, RepoAction } from '../repository';

type Stringifiable = {
  toString(): string;
};

export class Concat<
  A extends Stringifiable,
  B extends Stringifiable,
> extends RepoAction<string> {
  private a: A | OutputOf<A>;
  private b: B | OutputOf<B>;

  constructor(a: A | OutputOf<A>, b: B | OutputOf<B>) {
    super('concat');

    this.a = a;
    this.b = b;
  }

  doit(_workflow: RepoWorkflow): string {
    const aval =
      this.a instanceof OutputOf ? this.a.get().toString() : this.a.toString();
    const bval =
      this.b instanceof OutputOf ? this.b.get().toString() : this.b.toString();

    return `${aval}${bval}`;
  }
}

export class StrReplace<
  A extends Stringifiable,
  B extends Stringifiable,
  With extends Stringifiable,
> extends RepoAction<string> {
  private a: A | OutputOf<A>;
  private b: B | OutputOf<B>;
  private with: With | OutputOf<With>;

  constructor(
    original: A | OutputOf<A>,
    search: B | OutputOf<B>,
    _with: With | OutputOf<With>,
  ) {
    super('concat');

    this.a = original;
    this.b = search;
    this.with = _with;
  }

  doit(_workflow: RepoWorkflow): string {
    const aval =
      this.a instanceof OutputOf ? this.a.get().toString() : this.a.toString();
    const bval =
      this.b instanceof OutputOf ? this.b.get().toString() : this.b.toString();
    const withval =
      this.with instanceof OutputOf
        ? this.with.get().toString()
        : this.with.toString();

    return aval.replaceAll(bval, withval);
  }
}
