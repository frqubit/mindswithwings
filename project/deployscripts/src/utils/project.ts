import { exec } from 'node:child_process';
import { promisify } from 'node:util';

export const exec_async = promisify(exec);

export class ProjectStructure {
  private static _repository_rootpath: string | undefined = undefined;

  constructor() {}

  static async get_repository_rootpath(): Promise<string> {
    if (ProjectStructure._repository_rootpath)
      return ProjectStructure._repository_rootpath;

    const output = await exec_async('git rev-parse --show-toplevel').then(
      (res) => res.stdout.replace('\n', ''),
    );

    ProjectStructure._repository_rootpath = output;
    return output;
  }
}
