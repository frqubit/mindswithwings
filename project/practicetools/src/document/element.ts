import { type DebugContent } from './_utils/debug_utils';

export abstract class DocElement {
  abstract debug(): DebugContent;
}

export interface SubmitInfo {
  correct: boolean;
}

export abstract class DocSubmitField extends DocElement {
  private _submitlisteners: ((info: SubmitInfo) => void)[] = [];

  submit(info: SubmitInfo): void {
    for (const fn of this._submitlisteners) {
      fn(info);
    }
  }

  onsubmit(fn: (info: SubmitInfo) => void): void {
    this._submitlisteners.push(fn);
  }
}

export class DocParagraphEl extends DocElement {
  public content: string;

  constructor(content: string) {
    super();

    this.content = content;
  }

  debug(): DebugContent {
    return {
      type: 'DocParagraphEl',
      content: this.content,
    };
  }
}
