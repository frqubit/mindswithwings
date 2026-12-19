import { ServerStructureEl } from './server/Structure';

export abstract class ServerAction {
  private _display: string;
  private _steps: ServerAction[];

  constructor(display: string) {
    this._display = display;
    this._steps = [];
  }

  add_step(step: ServerAction) {
    this._steps.push(step);
  }

  abstract build(builder: ServerScriptBuilder): void;

  build_all(builder: ServerScriptBuilder) {
    if (this._display !== '') {
      builder.add_command(['echo', `[[ ${this._display} ]]`]);
    }

    for (const step of this._steps) {
      step.build_all(builder);
    }

    this.build(builder);
  }
}

export class ServerScriptBuilder {
  private _commands: (ServerCommand | ServerStructureEl)[] = [];
  private _uniq_counter: number = 0;
  private _forked: boolean = false;

  unique_number(): number {
    return this._uniq_counter++;
  }

  fork(): ServerScriptBuilder {
    const output = new ServerScriptBuilder();
    output._commands = [];
    output._forked = true;

    return output;
  }

  add(cmd: ServerCommand | ServerStructureEl) {
    this._commands.push(cmd);
  }

  add_command(args: ServerCommandArg[], params?: ServerCommandParams) {
    this.add(new ServerCommand(args, params));
  }

  emit(): string {
    let script = this._forked ? '' : '#!/bin/bash\nset -e\n';

    for (const cmd of this._commands) {
      if (cmd instanceof ServerCommand) {
        script += cmd.build() + '\n';
      } else {
        script += cmd.build() + '\n';
      }
    }

    return script;
  }
}

type ServerCommandArg = string;
interface ServerCommandParams {
  sudo?: boolean;
  cwd?: string;
}

export class ServerCommand {
  private _args: ServerCommandArg[];
  private _params: ServerCommandParams | undefined;

  constructor(args: ServerCommandArg[], params?: ServerCommandParams) {
    this._args = args;
    this._params = params;
  }

  build(): string {
    const args_together = this._args
      .map((arg) => {
        const escaped_qotes = arg.replaceAll('"', '\\"').replaceAll("'", "\\'");

        if (arg.indexOf(' ') !== -1) {
          return '"' + escaped_qotes + '"';
        }

        return arg;
      })
      .join(' ');

    let output = args_together;

    if (this._params?.sudo) {
      output = 'sudo ' + output;
    }

    if (this._params?.cwd) {
      output = `( cd ${this._params.cwd} && ${output} )`;
    }

    return output;
  }
}
