//////////////////////////////
// DOCUMENT

import { DocumentMath } from './math';
import { DocumentSubmit } from './submit';
import { debug_display } from './_utils/debug_utils';
import { DocElement, DocParagraphEl, DocSubmitField } from './element';

//////////////////////////////
export class Document {
  private elements: DocElement[] = [];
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

  get submit() {
    return this._submit;
  }

  paragraph(content: string): DocParagraphEl {
    const newObj = new DocParagraphEl(content);

    this.elements.push(newObj);

    return newObj;
  }

  debug(): string {
    return debug_display({
      elements: this.elements.map((e) => e.debug()),
      submitfield: this.submitfield?.debug(),
    });
  }
}
