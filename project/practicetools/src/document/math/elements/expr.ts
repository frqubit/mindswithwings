import { DocElement } from '../../element';
import { DocMathExpr } from '../fragments/mathexpr';
import { type DebugContent } from '../../_utils/debug_utils';

export class DocMathExprEl extends DocElement {
  private expr: DocMathExpr;

  constructor(expr: DocMathExpr) {
    super();

    this.expr = expr;
  }

  debug(): DebugContent {
    return {
      type: 'DocMathExprEl',
      expr: this.expr.debug(),
    };
  }
}
