import type fetch_fn from 'node-fetch';
import {
  BACKEND_DOMAIN,
  COGNITO_BASE_URI,
  COGNITO_CLIENT_ID,
  WEBSITE_URI,
} from '../config';
import { HandlerInfo, HandlerRecordToFetcherFns } from './handler_utils';

interface FetcherConfig {
  path: string;
  domain: string;
  fetch: typeof fetch_fn;
  redirect: (code: number, path: string) => never;
  loading_url: URL;
}

export type FetcherConfigUser = Omit<FetcherConfig, 'path'>;

export class Fetcher {
  protected readonly _loading_url_state: string;

  constructor(protected readonly config: FetcherConfig) {
    const PATH_SEGMENT_REGEX = /^https?:\/\/[\da-z.-]+(?::\d+)?(\/.*)$/;
    const url_state = PATH_SEGMENT_REGEX.exec(config.loading_url.href);
    if (url_state == null)
      throw new Error(
        `Invalid URL not matching path segment state regex: ${config.loading_url.href}`,
      );
    this._loading_url_state = url_state[1];
  }

  public get path() {
    return this.config.path;
  }

  public get domain() {
    return this.config.domain;
  }

  public get fetch() {
    return this.config.fetch;
  }

  public get redirect() {
    return this.config.redirect;
  }

  public get loading_url_state() {
    return btoa(this._loading_url_state);
  }

  public signin_url(): string {
    return new URL('/', WEBSITE_URI).toString();
  }
}

export function FetcherGenerator<
  H extends Record<string, HandlerInfo<any, any, any>>,
>(
  path: string,
  handler_record: H,
): (config: FetcherConfigUser) => HandlerRecordToFetcherFns<H> {
  return (config) => {
    const fetcher = new Fetcher({
      ...config,
      path: `/${path}`,
    });

    return Object.fromEntries(
      Object.entries(handler_record).map((kv) => {
        const [k, v] = kv;
        return [k, v.FetcherFn(fetcher)];
      }),
    ) as unknown as HandlerRecordToFetcherFns<H>;
  };
}
