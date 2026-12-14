import { RepoAction } from '../utils/repository';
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
  }

  doit(): void {}
}
