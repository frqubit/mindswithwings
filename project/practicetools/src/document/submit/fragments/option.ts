import { DebugContent } from '../../_utils/debug_utils';

export class DocSubmitOption {
  public display: string;
  public correct: boolean;

  private _selectlisteners: ((correct: boolean) => void)[] = [];

  constructor(display: string, correct: boolean) {
    this.display = display;
    this.correct = correct;
  }

  debug(): DebugContent {
    return {
      display: this.display,
      correct: this.correct.toString(),
    };
  }

  onselect(fn: (correct: boolean) => void) {
    this._selectlisteners.push(fn);
  }

  _select() {
    for (const fn of this._selectlisteners) {
      fn(this.correct);
    }
  }
}
