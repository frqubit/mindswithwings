import { DocSubmitField } from '../element';
import { DocSubmitMultipleChoice } from './elements/multiplechoice';
import { DocSubmitOption } from './fragments/option';

export class DocumentSubmit {
  private set_submit: (val: DocSubmitField) => void;

  constructor(set_submit: (val: DocSubmitField) => void) {
    this.set_submit = set_submit;
  }

  multiplechoice(
    opt1: DocSubmitOption,
    opt2: DocSubmitOption,
    opt3?: DocSubmitOption,
    opt4?: DocSubmitOption,
  ) {
    this.set_submit(new DocSubmitMultipleChoice(opt1, opt2, opt3, opt4));
  }

  option(display: { toString(): string }, correct: boolean) {
    return new DocSubmitOption(display.toString(), correct);
  }
}
