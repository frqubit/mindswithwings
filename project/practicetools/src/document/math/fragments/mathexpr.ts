import { DebugContent } from '../../_utils/debug_utils';

export type DocExprPart =
  DocMathInteger | DocMathOp | DocMathSingleTerm | DocMathVariable;
export type DocSingleTermPart = DocMathInteger | DocMathVariable;

export enum DocMathOp {
  ADD = 'add',
  SUB = 'sub',
  MUL = 'mul',
  DIV = 'div',
}

export class DocMathEquation {
  public _left: DocMathExpr;
  public _right: DocMathExpr;

  constructor(left: DocMathExpr, right: DocMathExpr) {
    this._left = left;
    this._right = right;
  }

  debug(): DebugContent {
    return {
      left: this._left.debug(),
      right: this._right.debug(),
    };
  }
}

export class DocMathExpr {
  public _parts: DocExprPart[];

  constructor(parts: DocExprPart[]) {
    this._parts = parts;
  }

  debug(): DebugContent {
    return this._parts.map((v) => {
      if (typeof v === 'string') {
        return v;
      }

      return v.debug();
    });
  }
}

export class DocMathSingleTerm {
  public _parts: DocSingleTermPart[];

  constructor(parts: DocSingleTermPart[]) {
    this._parts = parts;
  }

  debug(): DebugContent {
    return {
      singleterm: this._parts.map((v) => {
        if (typeof v === 'string') {
          return v;
        }

        return v.debug();
      }),
    };
  }
}

export class DocMathVariable {
  public _letter: string;

  constructor(letter: string) {
    if (letter.length !== 1) {
      throw new Error('letter must be one letter');
    }

    this._letter = letter;
  }

  debug(): DebugContent {
    return {
      variable: this._letter,
    };
  }
}

export class DocMathInteger {
  public value: number;

  constructor(value: number) {
    this.value = value;
  }

  debug(): DebugContent {
    return {
      integer: '' + this.value,
    };
  }
}
