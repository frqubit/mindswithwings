import {
  ServerAction,
  ServerCommand,
  ServerScriptBuilder,
} from '../utils/server';

const dnf_packages: string[] = [
  'sqlite',
  'httpd',
  'certbot',
  'python3-certbot-apache',
  'libatomic',
  'nodejs24',
  'nodejs24-npm',
];

export class DnfInstalls extends ServerAction {
  constructor() {
    super('dnf installs');
  }

  build(builder: ServerScriptBuilder): void {
    builder.add(
      new ServerCommand(['dnf', 'groupinstall', '-y', 'Development Tools'], {
        sudo: true,
      }),
    );

    builder.add(
      new ServerCommand(['dnf', 'install', '-y', ...dnf_packages], {
        sudo: true,
      }),
    );
  }
}
