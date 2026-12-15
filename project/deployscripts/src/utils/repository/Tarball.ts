import { RepoWorkflow } from '@/src/repoworkflow';
import { RepoAction } from '../repository';
import { TempFileService } from './service/TempFileService';

export class CreateTarball extends RepoAction {
  private _inputFiles: string;

  constructor(inputFilesFolders: string) {
    super('create tarball');

    this._inputFiles = inputFilesFolders;
  }

  doit(workflow: RepoWorkflow): void | Promise<void> {
    const tempPath = workflow
      .service(TempFileService)
      .gen_legalTempFilepath('*.tar');
  }
}
