import { browser } from "$app/env";
import { DeFailure, SerFailure } from "#lib/backend/utils/serde_utils.ts";
import {
  LatestVersion as LatestUserInfoVersion,
  type LatestFormat as LatestUserInfoFormat,
  AnyVersion as AnyUserInfoVersion,
} from "#lib/backend/webdata/user_info.ts";
import { AnyVersion as AnyAuthTokenVersion } from "#lib/backend/webdata/auth_token.ts";
import {
  AuthFetcher,
  FetcherWithDefaultClientSettings,
} from "#lib/fetchers.ts";
import { getCookie } from "./cookie_utils";
import { SITE_ENV_NAME } from "#lib";

interface StudentBasics {
  name: string;
  client: {
    id: number;
  };
}

export class UserInfoCls {
  value = $state() as LatestUserInfoFormat | null;

  private constructor() {
    this.value = null;

    if (browser) {
      const item = localStorage.getItem("tuserinfo");
      if (item) {
        const localVal = AnyUserInfoVersion.de(item);
        if (localVal instanceof DeFailure) {
          console.error(`LocalStorage value invalid: ${localVal.reason}`);
        } else {
          const any_version_val = localVal;

          if ("_version" in any_version_val) {
            // Check if it needs to be reset anyway from the cookie
            const tauth_cookie = getCookie(`TAUTH_${SITE_ENV_NAME}`) || "";
            if (!tauth_cookie) {
              this.value = null;
              return;
            }

            const tauth = AnyAuthTokenVersion.de(tauth_cookie);
            if (tauth instanceof DeFailure || !("created" in tauth)) {
              console.error(`Problem with tauth ${tauth_cookie}: ${tauth}`);
              this.value = null;
              return;
            }

            if (tauth.created.getTime() > any_version_val.created.getTime()) {
              this.value = null;
              return;
            }

            this.value = any_version_val;
          } else {
            // Reset old userinfo's and get new ones
            this.value = null;
          }
        }
      }
    }

    $effect(() => {
      if (this.value != null) {
        const serialized = AnyUserInfoVersion.ser(this.value);
        if (serialized instanceof SerFailure) {
          console.error(
            `Current value invalid userinfocls: ${serialized.reason}`,
          );
        } else {
          localStorage.setItem("tuserinfo", serialized);
        }
      }
    });
  }

  public static async create(): Promise<UserInfoCls> {
    const info = new UserInfoCls();

    if (browser) {
      if (info.value) {
        if (info.value.expires.getTime() < Date.now()) {
          info.value = null;
        }
      }

      if (info.value == null) {
        try {
          const authFetcher = FetcherWithDefaultClientSettings(AuthFetcher);
          const res = await authFetcher.GetMyUserInfo({});

          if (res) {
            info.value = res;
          }
        } catch (e) {
          console.error(e);
        }
      }
    }

    return info;
  }

  public static wipe() {
    localStorage.removeItem("tuserinfo");
  }

  public find_student_of_mine<T extends StudentBasics>(vs: T[]): T | null {
    const clientId = this.value?.client?.id;
    if (!clientId) return null;

    return vs.find((s) => s.client.id == clientId) || null;
  }
}

export async function localUserInfo() {
  return UserInfoCls.create();
}
