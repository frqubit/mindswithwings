import { ServerAction, ServerScriptBuilder } from '../server';

export class CreateDirectory extends ServerAction {
  private server_path: string;

  constructor(server_path: string) {
    super('create directory');

    this.server_path = server_path;
  }

  build(builder: ServerScriptBuilder): void {
    builder.add_command(['mkdir', '-p', this.server_path]);
  }
}

interface MovePathParams {
  sudo?: boolean;
}

export class MovePath extends ServerAction {
  private params: MovePathParams | undefined;
  private from_path: string;
  private to_path: string;

  constructor(from_path: string, to_path: string, params?: MovePathParams) {
    super('move file/directory');

    this.to_path = to_path;
    this.from_path = from_path;
    this.params = params;
  }

  build(builder: ServerScriptBuilder): void {
    builder.add_command(['mv', this.from_path, this.to_path], {
      sudo: this.params?.sudo,
    });
  }
}
