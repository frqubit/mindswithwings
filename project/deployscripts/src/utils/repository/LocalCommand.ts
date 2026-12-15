import { RepoAction } from '../repository';
import { exec } from 'node:child_process';
import { promisify } from 'node:util';
import { ProjectStructure } from '../project';

export const exec_async = promisify(exec);

interface LocalCommandSettings {
  // Starts with / as in /pnpm-workspace.yaml
  cwd?: string;
  env?: Record<string, string>;
}

export class LocalCommand extends RepoAction {
  private _command: string;
  private _settings: LocalCommandSettings | undefined;

  constructor(command: string, settings?: LocalCommandSettings) {
    super('local command');

    this._command = command;
    this._settings = settings;
  }

  async doit(): Promise<void> {
    const cwd = this._settings?.cwd
      ? `${await ProjectStructure.get_repository_rootpath()}${this._settings.cwd}`
      : undefined;

    await exec_async(this._command, {
      cwd,
      env: {
        ...process.env,
        ...this._settings?.env,
      },
    });
  }
}
