import { type DebugContent } from './_utils/debug_utils';

export abstract class DocElement {
  abstract debug(): DebugContent;
}

export abstract class DocSubmitField extends DocElement {}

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
