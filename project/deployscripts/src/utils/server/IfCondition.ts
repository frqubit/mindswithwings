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
    return `"$${this.captured_status.variable.name}" == "0"`;
  }
}

export class CommandFailed extends IfCondition {
  private captured_status: CaptureStatus;

  constructor(captured_status: CaptureStatus) {
    super();

    this.captured_status = captured_status;
  }

  build(): string {
    return `"$${this.captured_status.variable.name}" != "0"`;
  }
}
