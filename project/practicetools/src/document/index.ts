//////////////////////////////
// DOCUMENT

import { DocumentMath } from './math';
import { DocumentSubmit } from './submit';
import { debug_display } from './_utils/debug_utils';
import {
  DocElement,
  DocParagraphEl,
  DocSubmitField,
  SubmitInfo,
} from './element';

//////////////////////////////
export class Document {
  public _elements: DocElement[] = [];
  public _submitfield: DocSubmitField | null = null;

  // SUBSECTIONS
  private _math: DocumentMath;
  private _submit: DocumentSubmit;

  constructor(onsubmit: (info: SubmitInfo) => void) {
    const add_element = (val: DocElement) => this._elements.push(val);
    const set_submitfield = (val: DocSubmitField) => {
      if (this._submitfield === null) {
        this._submitfield = val;
        this._submitfield.onsubmit(onsubmit);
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

    this._elements.push(newObj);

    return newObj;
  }

  debug(): string {
    return debug_display({
      elements: this._elements.map((e) => e.debug()),
      submitfield: this._submitfield?.debug(),
    });
  }
}
