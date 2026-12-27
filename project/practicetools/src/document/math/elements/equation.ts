import { DocMathEquation } from '../fragments/mathexpr';
import { type DebugContent } from '../../_utils/debug_utils';
import { DocMathElement } from '../element';

export class DocMathEquationEl extends DocMathElement {
  public _eq: DocMathEquation;

  constructor(expr: DocMathEquation) {
    super();

    this._eq = expr;
  }

  debug(): DebugContent {
    return {
      type: 'DocMathEquationEl',
      expr: this._eq.debug(),
    };
  }
}
