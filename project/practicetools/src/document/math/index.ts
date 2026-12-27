import { DocElement } from '../element';
import { DocMathEquationEl } from './elements/equation';
import { DocMathExprEl } from './elements/expr';
import {
  DocExprPart,
  DocMathEquation,
  DocMathExpr,
  DocMathInteger,
  DocMathOp,
  DocMathSingleTerm,
  DocMathVariable,
  DocSingleTermPart,
} from './fragments/mathexpr';

export class DocumentMath {
  private add_doc_element: (el: DocElement) => void;

  constructor(add_element: (el: DocElement) => void) {
    this.add_doc_element = add_element;
  }

  display(variant: DocMathExpr | DocMathEquation) {
    if (variant instanceof DocMathExpr)
      this.add_doc_element(new DocMathExprEl(variant));
    else this.add_doc_element(new DocMathEquationEl(variant));
  }

  equation(left: DocMathExpr, right: DocMathExpr) {
    return new DocMathEquation(left, right);
  }

  expression(...parts: DocExprPart[]) {
    // let lastWasNumber = false;

    //     for (const part of parts) {
    //       // Verify they alternate
    //       if (lastWasNumber && part instanceof DocMathInteger) {
    //         throw new Error('Two numbers in a row in expression without operation');
    //       } else if (!lastWasNumber && !(part instanceof DocMathInteger)) {
    //         throw new Error('Expected number after operation');
    //       }
    //
    //       lastWasNumber = !lastWasNumber;
    //     }

    return new DocMathExpr(parts);
  }

  singleterm(...parts: DocSingleTermPart[]) {
    // TODO add verification for this
    //     for (const part of parts) {
    //       // Verify they alternate
    //       if (lastWasNumber && part instanceof DocMathInteger) {
    //         throw new Error('Two numbers in a row in expression without operation');
    //       } else if (!lastWasNumber && !(part instanceof DocMathInteger)) {
    //         throw new Error('Expected number after operation');
    //       }
    //
    //       lastWasNumber = !lastWasNumber;
    //     }

    return new DocMathSingleTerm(parts);
  }

  integer(value: number): DocMathInteger {
    return new DocMathInteger(value);
  }

  variable(letter: string): DocMathVariable {
    return new DocMathVariable(letter);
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
