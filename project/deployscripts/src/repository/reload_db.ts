import { RepoAction } from '../utils/repository';
import { LocalCommand } from '../utils/repository/LocalCommand';
import { ScpGetCommand, ScpPutCommand } from '../utils/repository/ScpCommand';
import { SshCommand } from '../utils/repository/SshCommand';

export class ReloadDb extends RepoAction {
  constructor() {
    super('reload db possible new schema');

    this.add_step(
      new SshCommand(
        'backend',
        'sqlite3 api/db.sql ".backup \'backup.db\'"',
      ).set_display('sqlite3 create backup'),
    );

    this.add_step(
      new ScpGetCommand(
        'backend',
        '~/backup.db',
        '/project/db/db.sql',
      ).set_display('download sqlite3 backup'),
    );

    this.add_step(
      new LocalCommand('pnpm migrations', { cwd: '/project/db' }).set_display(
        'migrate db file',
      ),
    );
  }

  doit(): void {}
}
