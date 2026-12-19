import {
  ServerAction,
  ServerCommand,
  ServerScriptBuilder,
} from '../utils/server';
import { CommandFailed } from '../utils/server/IfCondition';
import { CaptureStatus, IfStatement, Pipe } from '../utils/server/Structure';

export class InstallNode extends ServerAction {
  constructor() {
    super('install node');
  }

  build(builder: ServerScriptBuilder): void {
    const curl = new ServerCommand([
      'curl',
      '-o-',
      'https://raw.githubusercontent.com/nvm-sh/nvm/v0.39.7/install.sh',
    ]);

    builder.add(new Pipe(curl, new ServerCommand(['bash'])));
    builder.add(new ServerCommand(['source', '/home/ec2-user/.bashrc']));
    builder.add(new ServerCommand(['nvm', 'install', '--lts']));
  }
}

export class InstallPnpm extends ServerAction {
  constructor() {
    super('install pnpm');
  }

  build(builder: ServerScriptBuilder): void {
    //     const check_for_node = new ServerCommand(['command', '-v', 'node']);
    //     const status = new CaptureStatus(builder, check_for_node);
    //
    //     builder.add(status);
    //
    //     builder.add(
    //       new IfStatement(builder, new CommandFailed(status), new InstallNode()),
    //     );

    builder.add(
      new ServerCommand(['npm', 'i', '-g', '--allow-scripts=pnpm', 'pnpm'], {
        sudo: true,
      }),
    );
  }
}
