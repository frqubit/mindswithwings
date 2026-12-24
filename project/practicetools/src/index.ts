import { readFile } from 'fs/promises';
import { Lexer } from './Lexer';
import { Token } from './Token';

async function process() {
  const fileData = await readFile('simplify_fractions.txt', 'utf-8');

  const lexer = new Lexer(fileData);

  let peeked = lexer.next();
  while (peeked instanceof Token) {
    console.log(peeked.devname);
    peeked = lexer.next();
  }
}

process();
