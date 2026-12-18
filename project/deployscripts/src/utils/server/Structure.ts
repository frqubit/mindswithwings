import { ServerAction, ServerCommand, ServerScriptBuilder } from '../server';
import { IfCondition } from './IfCondition';

export abstract class ServerStructureEl {
  abstract build(): string;
}

export class Pipe extends ServerStructureEl {
  private cmd1: ServerCommand;
  private cmd2: ServerCommand;

  constructor(cmd1: ServerCommand, cmd2: ServerCommand) {
    super();
    this.cmd1 = cmd1;
    this.cmd2 = cmd2;
  }

  build(): string {
    const cmd1_built = this.cmd1.build();
    const cmd2_built = this.cmd2.build();

    return `${cmd1_built} | ${cmd2_built}`;
  }
}

export class InitVariable extends ServerStructureEl {
  private value: string;
  private _name: string;

  constructor(builder: ServerScriptBuilder, value: string) {
    super();
    this.value = value;
    this._name = 'v' + builder.unique_number();
  }

  get name(): string {
    return this._name;
  }

  build(): string {
    if (this.value.indexOf(' ') != -1) {
      return `${this._name}="${this.value}"`;
    }

    return this._name + '=' + this.value;
  }
}

export class CaptureStatus extends ServerStructureEl {
  private cmd: ServerCommand;
  private var: InitVariable;

  constructor(builder: ServerScriptBuilder, cmd: ServerCommand) {
    super();
    this.var = new InitVariable(builder, '0');
    this.cmd = cmd;

    builder.add(this.var);
  }

  get variable(): InitVariable {
    return this.var;
  }

  build(): string {
    const cmd_built = this.cmd.build();
    return `${cmd_built} || ${this.var.name}=$?`;
  }
}

export class IfStatement extends ServerStructureEl {
  private condition: IfCondition;
  private action: ServerAction;
  private forked_builder: ServerScriptBuilder;

  constructor(
    builder: ServerScriptBuilder,
    condition: IfCondition,
    action: ServerAction,
  ) {
    super();

    this.condition = condition;
    this.forked_builder = builder.fork();
    this.action = action;
  }

  build(): string {
    const startline = `if [[ ${this.condition.build()} ]]; then`;
    const endline = 'fi';

    this.action.build_all(this.forked_builder);
    const inner = this.forked_builder.emit();

    return `${startline}\n${inner}\n${endline}`;
  }
}
