import { DeFailure, Serde, SerdeT, SerFailure } from '@/src/utils/serde_utils';
import { Error, gen_error } from '../Error';
import { SITE_ENV } from '@/src/config';
import {
  LatestWebdataSchemaT,
  WebdataSchema,
  WebdataSchemaT,
} from '@/src/utils/webdata_utils';

export class MockWebDataService {
  private _storage: Record<string, string | Buffer> = {};

  // eslint-disable-next-line @typescript-eslint/require-await
  public async saveSerdeToFile<T extends Serde<any>>(
    serde: T,
    key: string,
    value: SerdeT<T>,
  ): Promise<null | Error> {
    const serialized = serde.ser(value);
    if (serialized instanceof SerFailure)
      return gen_error(`cannot serialize requested to file`);

    this._storage[`${SITE_ENV.s3_basepath}/${key}`] = serialized;

    return null;
  }

  // eslint-disable-next-line @typescript-eslint/require-await
  public async saveBufferToFile(
    key: string,
    value: Buffer,
  ): Promise<null | Error> {
    this._storage[`${SITE_ENV.s3_basepath}/${key}`] = value;

    return null;
  }

  saveWebdataToFile<T extends WebdataSchema<any>>(
    webdata: T,
    key: string,
    value: LatestWebdataSchemaT<T>,
  ): Promise<null | Error> {
    return this.saveSerdeToFile(webdata.any_serde, key, value);
  }

  saveAnyWebdataToFile<T extends WebdataSchema<any>>(
    webdata: T,
    key: string,
    value: WebdataSchemaT<T>,
  ): Promise<null | Error> {
    return this.saveSerdeToFile(webdata.any_serde, key, value);
  }

  // eslint-disable-next-line @typescript-eslint/require-await
  public async readSerdeFromFile<T extends Serde<any>>(
    serde: T,
    key: string,
  ): Promise<SerdeT<T> | Error> {
    const val = this._storage[`${SITE_ENV.s3_basepath}/${key}`];
    if (!(typeof val == 'string')) return gen_error(`does not contain string`);

    try {
      // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
      const serres = serde.de(val);
      if (serres instanceof DeFailure)
        return gen_error(`cannot deserialized file key as requested serde`);

      // eslint-disable-next-line @typescript-eslint/no-unsafe-return
      return serres;
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
    } catch (e) {
      return gen_error('Object was not of serde type');
    }
  }

  // eslint-disable-next-line @typescript-eslint/require-await
  public async readBufferFromFile(key: string): Promise<Buffer | Error> {
    const val = this._storage[`${SITE_ENV.s3_basepath}/${key}`];
    if (typeof val == 'string') return gen_error(`does not contain string`);

    return val;
  }

  readWebdataFromFile<T extends WebdataSchema<any>>(
    webdata: T,
    key: string,
  ): Promise<WebdataSchemaT<T> | Error> {
    return this.readSerdeFromFile(webdata.any_serde, key) as Promise<
      WebdataSchemaT<T> | Error
    >;
  }
}
