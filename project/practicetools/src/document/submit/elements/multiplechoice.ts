import { DebugContent } from '../../_utils/debug_utils';
import { DocSubmitField } from '../../element';
import { DocSubmitOption } from '../fragments/option';

export class DocSubmitMultipleChoice extends DocSubmitField {
  public _opt1: DocSubmitOption;
  public _opt2: DocSubmitOption;

  constructor(opt1: DocSubmitOption, opt2: DocSubmitOption) {
    super();

    this._opt1 = opt1;
    opt1.onselect((correct) => this.submit({ correct }));

    this._opt2 = opt2;
    opt2.onselect((correct) => this.submit({ correct }));
  }

  debug(): DebugContent {
    return {
      type: 'DocSubmitMultipleChoice',
      option1: this._opt1.debug(),
      option2: this._opt2.debug(),
    };
  }
}
