import { DebugContent } from '../../_utils/debug_utils';

export type DocExprPart = DocMathInteger | DocMathOp;

export enum DocMathOp {
  ADD = 'add',
  SUB = 'sub',
  MUL = 'mul',
  DIV = 'div',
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
