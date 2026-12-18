import { RepoAction, RepoService } from './utils/repository';
import { isSameClass } from './utils/type_utils';

type ServiceClass<T extends RepoService = RepoService> = (abstract new (
  ...args: any[]
) => T) & {
  serviceName: string;
};

export class RepoWorkflow {
  private _steps: RepoAction<any>[];
  private _display: string;
  private _services = new Map<ServiceClass, RepoService>();
  private static _currentServiceId: number = 0;

  public constructor(display: string) {
    this._steps = [];
    this._display = display;
    this._services = new Map();
  }

  register<T extends ServiceClass>(
    serviceCtor: T,
    instance: InstanceType<T>,
  ): this {
    this._services.set(serviceCtor, instance);
    return this;
  }

  add_step(action: RepoAction<any>) {
    this._steps.push(action);
  }

  async doit(): Promise<void> {
    try {
      for (const step of this._steps) {
        await step.doit_all(this);
      }
    } catch (e) {
      console.error(e);
    }

    for (const service of this._services.values()) {
      await service.teardown();
    }
  }

  service<T extends ServiceClass>(variant: T): InstanceType<T> {
    const service = this._services.get(variant);
    if (!service) {
      throw new Error(`${variant.serviceName} not registered`);
    }

    return service as InstanceType<T>;
  }
}
