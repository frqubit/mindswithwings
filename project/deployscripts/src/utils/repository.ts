import { RepoWorkflow } from '../repoworkflow';

export class OutputOf<T> {
  private fn: () => T;

  constructor(fn: () => T) {
    this.fn = fn;
  }

  get(): T {
    return this.fn();
  }
}

export abstract class RepoAction<Out = void> {
  private _steps: RepoAction<any>[];
  private _display: string;
  private _output: { value: Out } | { none: true } = { none: true };

  constructor(display: string) {
    this._steps = [];
    this._display = display;
  }

  set_display(display: string): this {
    this._display = display;

    return this;
  }

  output_of(): OutputOf<Out> {
    return new OutputOf(() => this.get_output());
  }

  get_output(): Out {
    if ('value' in this._output) {
      return this._output.value;
    }

    throw new Error('action not run yet but tried to get output');
  }

  add_step<T extends RepoAction<any>>(action: T): T {
    this._steps.push(action);

    return action;
  }

  abstract doit(workflow: RepoWorkflow): Out | Promise<Out>;

  async doit_all(workflow: RepoWorkflow) {
    console.log(`${this._display}:`);

    for (const step of this._steps) {
      await step.doit_all(workflow);
    }

    const output = await this.doit(workflow);

    this._output = { value: output };
  }
}

export abstract class RepoService {
  static serviceName: string;

  abstract teardown(): void | Promise<void>;
}
