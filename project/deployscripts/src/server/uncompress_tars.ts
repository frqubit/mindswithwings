import { ServerAction, ServerScriptBuilder } from '../utils/server';
import { ExtractTarball } from '../utils/server/Tarball';

export class UncompressTars extends ServerAction {
  constructor() {
    super('uncompress tar bundles');

    this.add_step(new ExtractTarball('~/httpserverbundle.tar', '~/httpserver'));
    this.add_step(new ExtractTarball('~/websitebundle.tar', '~/app'));
    this.add_step(new ExtractTarball('~/backendbundle.tar', '~/api'));
  }

  build(_builder: ServerScriptBuilder): void {}
}
