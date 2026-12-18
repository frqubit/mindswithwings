import {
  ServerAction,
  ServerCommand,
  ServerScriptBuilder,
} from '../utils/server';
import { Pipe } from '../utils/server/Structure';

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
