import { DebugContent } from '../../_utils/debug_utils';
import { DocSubmitField } from '../../element';
import { DocSubmitOption } from '../fragments/option';

export class DocSubmitMultipleChoice extends DocSubmitField {
  public _opt1: DocSubmitOption;
  public _opt2: DocSubmitOption;
  public _opt3: DocSubmitOption | undefined;
  public _opt4: DocSubmitOption | undefined;

  private _randomOrder: [number, number, number, number] = [0, 1, 2, 3];

  constructor(
    opt1: DocSubmitOption,
    opt2: DocSubmitOption,
    opt3?: DocSubmitOption,
    opt4?: DocSubmitOption,
  ) {
    super();

    this._opt1 = opt1;
    opt1.onselect((correct) => this.submit({ correct }));

    this._opt2 = opt2;
    opt2.onselect((correct) => this.submit({ correct }));

    if (opt3) {
      this._opt3 = opt3;
      opt3.onselect((correct) => this.submit({ correct }));
    }

    if (opt4) {
      this._opt4 = opt4;
      opt4.onselect((correct) => this.submit({ correct }));
    }

    for (let i = this._randomOrder.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [this._randomOrder[i], this._randomOrder[j]] = [
        this._randomOrder[j],
        this._randomOrder[i],
      ];
    }
  }

  get_randomized_options(): DocSubmitOption[] {
    return this._randomOrder
      .map((idx) => {
        switch (idx) {
          case 0:
            return this._opt1;
          case 1:
            return this._opt2;
          case 2:
            return this._opt3;
          case 3:
            return this._opt4;
          default:
            return undefined;
        }
      })
      .filter((v) => v !== undefined);
  }

  debug(): DebugContent {
    return {
      type: 'DocSubmitMultipleChoice',
      option1: this._opt1.debug(),
      option2: this._opt2.debug(),
    };
  }
}
