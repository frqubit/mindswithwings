import { ServerAction, ServerCommand, ServerScriptBuilder } from '../server';

export class Log extends ServerAction {
  private _message: string;

  constructor(message: string) {
    super('');

    this._message = message;
  }

  build(builder: ServerScriptBuilder) {
    builder.add(new ServerCommand(['echo', this._message]));
  }
}
