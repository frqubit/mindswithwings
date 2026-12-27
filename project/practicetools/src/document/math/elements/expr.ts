import { DocMathExpr } from '../fragments/mathexpr';
import { type DebugContent } from '../../_utils/debug_utils';
import { DocMathElement } from '../element';

export class DocMathExprEl extends DocMathElement {
  public _expr: DocMathExpr;

  constructor(expr: DocMathExpr) {
    super();

    this._expr = expr;
  }

  debug(): DebugContent {
    return {
      type: 'DocMathExprEl',
      expr: this._expr.debug(),
    };
  }
}
