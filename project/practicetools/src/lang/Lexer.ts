import { InputStream } from './InputStream';
import { Token } from './Token';
import * as token from './Token';

class LexerError {
  private _msg: string;

  constructor(msg: string) {
    this._msg = msg;
  }

  toString(): string {
    return `LexerError: ${this._msg}`;
  }
}

export class Lexer {
  private inputStream: InputStream;
  private _peeked: Token | LexerError | null = null;

  constructor(data: string) {
    this.inputStream = new InputStream(data);
  }

  create_litstring_token(): token.LitStr | LexerError {
    if (this.inputStream.eat_char() !== '"')
      return new LexerError("expected '\"'");

    let escaped = false;
    const should_continue = (c: string): boolean => {
      if (escaped) {
        escaped = false;
        return true;
      }

      if (c === '\\') {
        escaped = true;
        return true;
      }

      if (c === '"') {
        return false;
      }

      return true;
    };

    const strContents = this.inputStream.eat_while(should_continue);
    if (this.inputStream.eat_char() !== '"') {
      return new LexerError('string literal is unclosed');
    }

    return new token.LitStr(
      strContents
        .replaceAll('\\\\', '\\')
        .replaceAll('\\n', '\n')
        .replaceAll('\\"', '"'),
    );
  }

  create_complex_token(): Token | null | LexerError {
    const next_char = this.inputStream.peek();

    if (next_char === null) return null;

    if (next_char === '!') {
      // VersionFlag
      this.inputStream.eat_char();
      this.inputStream.eat_str('version');
      this.inputStream.eat_str('=');

      const num = this.inputStream.eat_while((c) => /[0-9]/.test(c));

      return new token.VersionFlag(+num);
    }

    if (next_char === '"') {
      return this.create_litstring_token();
    }

    if (/[0-9]/.test(next_char)) {
      const num = this.inputStream.eat_while((c) => /[0-9]/.test(c));

      return new token.LitNum(+num);
    }

    if (/[a-zA-Z_]/.test(next_char)) {
      const ident = this.inputStream.eat_while((c) => /[a-zA-Z0-9_]/.test(c));

      if (ident === 'and') {
        return new token.And();
      } else if (ident === 'or') {
        return new token.Or();
      } else {
        return new token.Identifier(ident);
      }
    }

    return new LexerError(`Unsure how to tokenize at ${next_char}`);
  }

  next(): Token | LexerError | null {
    if (this._peeked) {
      const tok = this._peeked;
      this._peeked = null;
      return tok;
    }

    // Eat all non-newline whitespace first
    this.inputStream.eat_while((c) => /\s/.test(c) && c != '\n');

    const next_char = this.inputStream.peek();
    if (next_char === null) return null;

    switch (next_char) {
      case '\n':
        this.inputStream.eat_char();
        return new token.Newline();
      case '.':
        this.inputStream.eat_char();
        return new token.Dot();
      case '@':
        this.inputStream.eat_char();
        return new token.At();
      case '%':
        this.inputStream.eat_char();
        return new token.Percent();
      case '=':
        this.inputStream.eat_char();
        if (this.inputStream.peek() == '=') {
          this.inputStream.eat_char();
          return new token.EqEq();
        } else {
          return new token.Eq();
        }
      case '+':
        this.inputStream.eat_char();
        return new token.Plus();
      case '-':
        this.inputStream.eat_char();
        return new token.Minus();
      case '*':
        this.inputStream.eat_char();
        return new token.Star();
      case '/':
        this.inputStream.eat_char();
        return new token.Slash();
      case '(':
        this.inputStream.eat_char();
        return new token.OpenParen();
      case ')':
        this.inputStream.eat_char();
        return new token.CloseParen();
      case '{':
        this.inputStream.eat_char();
        return new token.OpenBrace();
      case '}':
        this.inputStream.eat_char();
        return new token.CloseBrace();
      case '[':
        this.inputStream.eat_char();
        return new token.OpenBracket();
      case ']':
        this.inputStream.eat_char();
        return new token.CloseBracket();
      case ',':
        this.inputStream.eat_char();
        return new token.Comma();
      default:
        return this.create_complex_token();
    }
  }

  peek(): Token | LexerError | null {
    if (this._peeked === null) {
      this._peeked = this.next();
    }

    return this._peeked;
  }
}
