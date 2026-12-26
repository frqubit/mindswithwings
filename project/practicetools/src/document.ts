//////////////////////////////
// DOCUMENT
//////////////////////////////
export class Document {
  private elements: DocElement[];
  private submitfield: DocSubmitField | null = null;

  // SUBSECTIONS
  private _math: DocumentMath;
  private _submit: DocumentSubmit;

  constructor() {
    const add_element = (val: DocElement) => this.elements.push(val);
    const set_submitfield = (val: DocSubmitField) => {
      if (this.submitfield === null) {
        this.submitfield = val;
      } else {
        throw new Error('Submit field already set!');
      }
    };

    this._math = new DocumentMath(add_element);
    this._submit = new DocumentSubmit(set_submitfield);
  }

  get math() {
    return this._math;
  }

  paragraph(content: string): DocParagraphEl {
    const newObj = new DocParagraphEl(content);

    this.elements.push(newObj);

    return newObj;
  }
}

//////////////////////////////
// DOC ELEMENTS
//////////////////////////////
class DocElement {}

class DocMathExprEl extends DocElement {
  private expr: DocMathExpr;

  constructor(expr: DocMathExpr) {
    super();

    this.expr = expr;
  }
}

class DocParagraphEl extends DocElement {
  public content: string;

  constructor(content: string) {
    super();

    this.content = content;
  }
}

//////////////////////////////
// DOC MATH
//////////////////////////////
type DocExprPart = DocMathInteger | DocMathOp;

class DocumentMath {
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

enum DocMathOp {
  ADD = 'add',
  SUB = 'sub',
  MUL = 'mul',
  DIV = 'div',
}

class DocMathExpr {
  private parts: DocExprPart[];

  constructor(parts: DocExprPart[]) {
    this.parts = parts;
  }
}

class DocMathInteger {
  public value: number;

  constructor(value: number) {
    this.value = value;
  }
}

//////////////////////////////
// DOC SUBMIT
//////////////////////////////
class DocSubmitField extends DocElement {}

class DocumentSubmit {
  private set_submit: (val: DocSubmitField) => void;

  constructor(set_submit: (val: DocSubmitField) => void) {
    this.set_submit = set_submit;
  }

  multiplechoice(opt1: DocSubmitOption, opt2: DocSubmitOption) {
    this.set_submit(new DocSubmitMultipleChoice(opt1, opt2));
  }

  option(display: { toString(): string }, correct: boolean) {
    return new DocSubmitOption(display.toString(), correct);
  }
}

class DocSubmitMultipleChoice extends DocSubmitField {
  private opt1: DocSubmitOption;
  private opt2: DocSubmitOption;

  constructor(opt1: DocSubmitOption, opt2: DocSubmitOption) {
    super();

    this.opt1 = opt1;
    this.opt2 = opt2;
  }
}

class DocSubmitOption {
  public display: string;
  public correct: boolean;

  constructor(display: string, correct: boolean) {
    this.display = display;
    this.correct = correct;
  }
}
