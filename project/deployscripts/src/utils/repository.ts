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

  abstract doit(): void | Promise<void>;

  async doit_all() {
    console.log(`${this._display}:`);

    for (const step of this._steps) {
      await step.doit_all();
    }

    await this.doit();
  }
}
