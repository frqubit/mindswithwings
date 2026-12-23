import { SerdeT, Serde, SerFailure, DeFailure } from '@/src/utils/serde_utils';
import { Injectable, Logger, Module } from '@nestjs/common';
import {
  GetObjectCommand,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3';
import { SITE_ENV, SITE_CONFIG } from '@/src/config';
import { Error, gen_error } from '../Error';
import {
  LatestWebdataSchemaT,
  WebdataSchema,
  WebdataSchemaT,
} from '@/src/utils/webdata_utils';

@Injectable()
export class WebDataService {
  private s3_client: S3Client;
  private logger: Logger = new Logger('WebData');

  constructor() {
    this.s3_client = new S3Client({
      useDualstackEndpoint: true,
    });
  }

  async saveSerdeToFile<T extends Serde<any>>(
    serde: T,
    key: string,
    value: SerdeT<T>,
  ): Promise<null | Error> {
    const serialized = serde.ser(value);
    if (serialized instanceof SerFailure)
      return gen_error(`cannot serialize requested to file`);

    const write_request = new PutObjectCommand({
      Bucket: SITE_CONFIG.s3_bucket,
      Key: `${SITE_ENV.s3_basepath}${key}`,
      Body: serialized,
    });

    try {
      await this.s3_client.send(write_request);
    } catch (e) {
      return gen_error(e);
    }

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

  async readSerdeFromFile<T extends Serde<any>>(
    serde: T,
    key: string,
  ): Promise<SerdeT<T> | Error> {
    const read_request = new GetObjectCommand({
      Bucket: SITE_CONFIG.s3_bucket,
      Key: `${SITE_ENV.s3_basepath}${key}`,
    });

    try {
      const resp = await this.s3_client.send(read_request);
      const data = await resp.Body?.transformToString();

      if (data === undefined) {
        return gen_error('Object does not exist');
      }

      try {
        // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
        const serres = serde.de(data);
        if (serres instanceof DeFailure)
          return gen_error(`cannot deserialized file key as requested serde`);

        // eslint-disable-next-line @typescript-eslint/no-unsafe-return
        return serres;
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
      } catch (e) {
        return gen_error('Object was not of serde type');
      }
    } catch (e) {
      return gen_error(e);
    }
  }

  async readBufferFromFile(key: string): Promise<Buffer | Error> {
    const read_request = new GetObjectCommand({
      Bucket: SITE_CONFIG.s3_bucket,
      Key: `${SITE_ENV.s3_basepath}${key}`,
    });

    try {
      const resp = await this.s3_client.send(read_request);
      const data = await resp.Body?.transformToByteArray();

      if (data === undefined) {
        return gen_error('Object does not exist');
      }

      return Buffer.from(data);
    } catch (e) {
      return gen_error(e);
    }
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

@Module({
  imports: [],
  providers: [WebDataService],
  exports: [WebDataService],
})
export class WebDataServiceModule {}
