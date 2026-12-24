export abstract class Token {
  private _devname: string;

  constructor(devname: string) {
    this._devname = devname;
  }

  get devname() {
    return this._devname;
  }
}

//////////////////////////////
// SPECIAL
//////////////////////////////
export class VersionFlag extends Token {
  private _version: number;

  constructor(version: number) {
    super(`VersionFlag: v${version}`);

    this._version = version;
  }

  get version() {
    return this._version;
  }
}

export class Newline extends Token {
  constructor() {
    super('Newline');
  }
}

//////////////////////////////
// VARIANT
//////////////////////////////
export class Identifier extends Token {
  private _nametag: string;

  constructor(nametag: string) {
    super(`Identifier: ${nametag}`);

    this._nametag = nametag;
  }

  get nametag() {
    return this._nametag;
  }
}

//////////////////////////////
// SYMBOLS
//////////////////////////////
export class Dot extends Token {
  constructor() {
    super('Dot');
  }
}

export class At extends Token {
  constructor() {
    super('At');
  }
}

export class Percent extends Token {
  constructor() {
    super('Percent');
  }
}

export class Eq extends Token {
  constructor() {
    super('Eq');
  }
}

export class EqEq extends Token {
  constructor() {
    super('EqEq');
  }
}

export class And extends Token {
  constructor() {
    super('And');
  }
}

export class Or extends Token {
  constructor() {
    super('Or');
  }
}

export class Plus extends Token {
  constructor() {
    super('Plus');
  }
}

export class Minus extends Token {
  constructor() {
    super('Minus');
  }
}

export class Star extends Token {
  constructor() {
    super('Star');
  }
}

export class Slash extends Token {
  constructor() {
    super('Slash');
  }
}

export class OpenParen extends Token {
  constructor() {
    super('OpenParen');
  }
}

export class CloseParen extends Token {
  constructor() {
    super('CloseParen');
  }
}

export class OpenBrace extends Token {
  constructor() {
    super('OpenBrace');
  }
}

export class CloseBrace extends Token {
  constructor() {
    super('CloseBrace');
  }
}

export class OpenBracket extends Token {
  constructor() {
    super('OpenBrace');
  }
}

export class CloseBracket extends Token {
  constructor() {
    super('CloseBrace');
  }
}

export class Comma extends Token {
  constructor() {
    super('Comma');
  }
}

//////////////////////////////
// LITERALS
//////////////////////////////
export class LitNum extends Token {
  private _value: number;

  constructor(value: number) {
    super(`LitNum: ${value}`);

    this._value = value;
  }

  get value() {
    return this._value;
  }
}

export class LitStr extends Token {
  private _value: string;

  constructor(value: string) {
    super(`LitStr: ${value}`);

    this._value = value;
  }

  get value() {
    return this._value;
  }
}
