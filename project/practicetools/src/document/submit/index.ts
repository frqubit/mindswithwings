import { DocSubmitField } from '../element';
import { DebugContent } from '../_utils/debug_utils';

export class DocumentSubmit {
  private set_submit: (val: DocSubmitField) => void;

  constructor(set_submit: (val: DocSubmitField) => void) {
    this.set_submit = set_submit;
  }

  multiplechoice(opt1: DocSubmitOption, opt2: DocSubmitOption) {
    this.set_submit(new DocSubmitMultipleChoice(opt1, opt2));
  }

  option(display: { toString(): string }, correct: boolean) {
    return new DocSubmitOption(display.toString(), correct);
  }
}

export class DocSubmitMultipleChoice extends DocSubmitField {
  public _opt1: DocSubmitOption;
  public _opt2: DocSubmitOption;

  constructor(opt1: DocSubmitOption, opt2: DocSubmitOption) {
    super();

    this._opt1 = opt1;
    this._opt2 = opt2;
  }

  debug(): DebugContent {
    return {
      type: 'DocSubmitMultipleChoice',
      option1: this._opt1.debug(),
      option2: this._opt2.debug(),
    };
  }
}

class DocSubmitOption {
  public display: string;
  public correct: boolean;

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
}
