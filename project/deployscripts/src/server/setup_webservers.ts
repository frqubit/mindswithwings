import { ServerAction, ServerScriptBuilder } from '../utils/server';
import { MovePath } from '../utils/server/Filesystem';

export class SetupBackend extends ServerAction {
  constructor() {
    super('setup backend server');

    this.add_step(
      new MovePath(
        '/home/ec2-user/httpserver/api.service',
        '/etc/systemd/system/api.service',
        { sudo: true },
      ),
    );
  }

  build(builder: ServerScriptBuilder): void {
    builder.add_command(['pnpm', 'i', '--dangerously-allow-all-builds'], {
      cwd: '/home/ec2-user/api',
    });

    builder.add_command(['systemctl', 'daemon-reload'], { sudo: true });

    builder.add_command(['systemctl', 'enable', 'api'], {
      sudo: true,
    });

    builder.add_command(['systemctl', 'restart', 'api'], {
      sudo: true,
    });

    builder.add_command(['systemctl', 'start', 'api'], {
      sudo: true,
    });
  }
}

export class SetupWebsite extends ServerAction {
  constructor() {
    super('setup backend server');

    this.add_step(
      new MovePath(
        '/home/ec2-user/httpserver/site.service',
        '/etc/systemd/system/site.service',
        { sudo: true },
      ),
    );
  }

  build(builder: ServerScriptBuilder): void {
    builder.add_command(['pnpm', 'i', '--dangerously-allow-all-builds'], {
      cwd: '/home/ec2-user/app',
    });

    builder.add_command(['systemctl', 'daemon-reload'], { sudo: true });

    builder.add_command(['systemctl', 'enable', 'site'], {
      sudo: true,
    });

    builder.add_command(['systemctl', 'restart', 'site'], {
      sudo: true,
    });

    builder.add_command(['systemctl', 'start', 'site'], {
      sudo: true,
    });
  }
}
