import { InputStream } from './InputStream';
import { Token } from './Token';
import * as token from './Token';

class Lexer {
  private inputStream: InputStream;
  private _peeked: Token | null = null;

  constructor(data: string) {
    this.inputStream = new InputStream(data);
  }

  create_complex_token(): Token | null {
    const next_char = this.inputStream.peek();

    if (next_char === '!') {
      // VersionFlag
      this.inputStream.eat_char();
      this.inputStream.eat_str('version');
      this.inputStream.eat_str('=');

      const num = this.inputStream.eat_while((c) => /[0-9]/.test(c));

      return new token.VersionFlag(+num);
    }
  }

  next(): Token | null {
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

  peek(): Token | null {
    if (this._peeked === null) {
      this._peeked = this.next();
    }

    return this._peeked;
  }
}
