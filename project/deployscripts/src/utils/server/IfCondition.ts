import { CaptureStatus } from './Structure';

export abstract class IfCondition {
  abstract build(): string;
}

export class CommandSucceeded extends IfCondition {
  private captured_status: CaptureStatus;

  constructor(captured_status: CaptureStatus) {
    super();

    this.captured_status = captured_status;
  }

  build(): string {
    return `[[ "$${this.captured_status.variable.name}" == "0" ]]`;
  }
}

export class CommandFailed extends IfCondition {
  private captured_status: CaptureStatus;

  constructor(captured_status: CaptureStatus) {
    super();

    this.captured_status = captured_status;
  }

  build(): string {
    return `[[ "$${this.captured_status.variable.name}" != "0" ]]`;
  }
}

export class DirectoryDoesNotExist extends IfCondition {
  private server_path: string;

  constructor(server_path: string) {
    super();

    this.server_path = server_path;
  }

  build(): string {
    return `[[ ! -d "${this.server_path}" ]]`;
  }
}

export class FileDoesNotExist extends IfCondition {
  private server_path: string;
  private sudo: boolean;

  constructor(server_path: string, sudo?: boolean) {
    super();

    this.server_path = server_path;
    this.sudo = sudo ?? false;
  }

  build(): string {
    const sudoIfWanted = this.sudo ? 'sudo ' : '';

    return `! ${sudoIfWanted}[ -e ${this.server_path} ]`;
  }
}
