import { RepoWorkflow } from '@/src/repoworkflow';
import { RepoAction } from '../repository';
import { TempPath } from './service/TempFileService';
import { ServerAction, ServerScriptBuilder } from '../server';
import { WriteFile } from './FileIo';

class BuildShellScript extends RepoAction<string> {
  private actions: ServerAction[];

  constructor(actions: ServerAction[]) {
    super('build shell script');

    this.actions = actions;
  }

  doit(_workflow: RepoWorkflow): string {
    const builder = new ServerScriptBuilder();

    for (const action of this.actions) {
      action.build_all(builder);
    }

    return builder.emit();
  }
}

export class GenShellScript extends RepoAction<TempPath> {
  private savedFile: WriteFile;

  constructor(actions: ServerAction[]) {
    super('gen shell script');

    const builder = this.add_step(new BuildShellScript(actions));

    this.savedFile = this.add_step(new WriteFile('*.sh', builder.output_of()));
  }

  doit(_workflow: RepoWorkflow): TempPath {
    return this.savedFile.get_output();
  }
}
