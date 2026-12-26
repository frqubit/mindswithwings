export class InputStream {
  private data: string;

  constructor(data: string) {
    this.data = data;
  }

  peek(): string | null {
    if (this.data.length > 0) {
      return this.data[0];
    } else {
      return null;
    }
  }

  eat_char(): string | null {
    const peeked = this.peek();

    if (!peeked) return null;

    this.data = this.data.slice(1);

    return peeked;
  }

  eat_str(expected: string): string | null {
    if (!this.data.startsWith(expected)) {
      return null;
    } else {
      this.data = this.data.slice(expected.length);
      return expected;
    }
  }

  eat_while(fn: (c: string) => boolean): string {
    let output = '';

    while (this.data.length > 0) {
      const peeked = this.peek();

      if (peeked && fn(peeked)) {
        output += peeked;
        this.eat_char();
      } else {
        // Either nothing peeked or does not pass lambda
        // Either way stop
        break;
      }
    }

    return output;
  }
}
