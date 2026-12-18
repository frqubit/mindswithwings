import { ServerCommand, ServerScriptBuilder } from '../server';

export type ServerStructureEl = Pipe;

export class Pipe {
  private cmd1: ServerCommand;
  private cmd2: ServerCommand;

  constructor(cmd1: ServerCommand, cmd2: ServerCommand) {
    this.cmd1 = cmd1;
    this.cmd2 = cmd2;
  }

  build(_builder: ServerScriptBuilder): string {
    const cmd1_built = this.cmd1.build();
    const cmd2_built = this.cmd2.build();

    return `${cmd1_built} | ${cmd2_built}`;
  }
}
