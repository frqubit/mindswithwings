import { RepoWorkflow } from '../repoworkflow';

export abstract class RepoAction {
  private _steps: RepoAction[];
  private _display: string;

  constructor(display: string) {
    this._steps = [];
    this._display = display;
  }

  set_display(display: string): this {
    this._display = display;

    return this;
  }

  add_step(action: RepoAction) {
    this._steps.push(action);
  }

  abstract doit(workflow: RepoWorkflow): void | Promise<void>;

  async doit_all(workflow: RepoWorkflow) {
    console.log(`${this._display}:`);

    for (const step of this._steps) {
      await step.doit_all(workflow);
    }

    await this.doit(workflow);
  }
}

export abstract class RepoService {
  static serviceName: string;

  abstract teardown(): void | Promise<void>;
}
