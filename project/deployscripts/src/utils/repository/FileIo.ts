import { RepoWorkflow } from '@/src/repoworkflow';
import { OutputOf, RepoAction } from '../repository';
import { TempFileService, TempPath } from './service/TempFileService';
import { writeFile } from 'fs/promises';

export class WriteFile extends RepoAction<TempPath> {
  private pattern: string;
  private contents: string | OutputOf<string>;

  constructor(filepattern: string, contents: string | OutputOf<string>) {
    super('write file to path');

    this.pattern = filepattern;
    this.contents = contents;
  }

  async doit(workflow: RepoWorkflow): Promise<TempPath> {
    const tempPath = workflow
      .service(TempFileService)
      .gen_legalTempFilepath(this.pattern);

    const contents =
      this.contents instanceof OutputOf ? this.contents.get() : this.contents;

    await writeFile(tempPath.fullpath, contents, 'utf-8');

    return tempPath;
  }
}
