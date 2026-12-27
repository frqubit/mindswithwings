import { DocElement } from '../element';
import { DocMathExprEl } from './elements/expr';
import {
  DocExprPart,
  DocMathExpr,
  DocMathInteger,
  DocMathOp,
} from './fragments/mathexpr';

export class DocumentMath {
  private add_doc_element: (el: DocElement) => void;

  constructor(add_element: (el: DocElement) => void) {
    this.add_doc_element = add_element;
  }

  display(expr: DocMathExpr) {
    this.add_doc_element(new DocMathExprEl(expr));
  }

  expression(...parts: DocExprPart[]) {
    let lastWasNumber = false;

    for (const part of parts) {
      // Verify they alternate
      if (lastWasNumber && part instanceof DocMathInteger) {
        throw new Error('Two numbers in a row in expression without operation');
      } else if (!lastWasNumber && !(part instanceof DocMathInteger)) {
        throw new Error('Expected number after operation');
      }

      lastWasNumber = !lastWasNumber;
    }

    return new DocMathExpr(parts);
  }

  integer(value: number): DocMathInteger {
    return new DocMathInteger(value);
  }

  get ADD() {
    return DocMathOp.ADD;
  }

  get SUB() {
    return DocMathOp.SUB;
  }

  get MUL() {
    return DocMathOp.MUL;
  }

  get DIV() {
    return DocMathOp.DIV;
  }
}
