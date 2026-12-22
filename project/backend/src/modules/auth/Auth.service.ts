import { Client } from '@/src/entities/Client';
import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository, TypeOrmModule } from '@nestjs/typeorm';
import { Request } from 'express';
import { Repository } from 'typeorm';
import { Module } from '@nestjs/common';
import { AuthProblem } from '@/src/utils/auth_utils';
import { LatestFormat as LatestUserInfoFormat } from '@/src/webdata/user_info';
import {
  LatestVersion as LatestAuthTokenVersion,
  LatestFormat as LatestAuthTokenFormat,
  AnyVersion as AnyAuthTokenVersion,
} from '@/src/webdata/auth_token';
import { DeFailure, SerdeT, SerFailure } from '@/src/utils/serde_utils';
import forge from 'node-forge';
import { Error, gen_error } from '../Error';
import {
  AwsCognitoService,
  AwsCognitoServiceModule,
  IdentityTokenPayload,
} from './AwsCognito.service';
import crypto from 'node:crypto';
import { SendEmailCommand, SESv2Client } from '@aws-sdk/client-sesv2';
import { SITE_CONFIG, SITE_ENV_NAME, WEBSITE_URI } from '@/src/config';
import {
  EC_INTERNAL_ERROR,
  EC_INVALID_EMAIL,
  EC_INVALID_REGISTERCODE,
  EC_SUCCESS,
} from '@/src/utils/errorcode';
import { EMAIL_RE } from '@/src/utils/regexes';
import {
  ForgotPasswordStep1Codes,
  ForgotPasswordStep2Codes,
  RegisterWithCodeCodes,
} from './Auth.handlers';

interface RsaKeys {
  public_key: forge.pki.PublicKey;
  private_key: forge.pki.PrivateKey;
}

@Injectable()
export class AuthService {
  private logger: Logger = new Logger('Auth');
  private rsa_keys: RsaKeys | null = null;
  private ses_client: SESv2Client;

  constructor(
    @InjectRepository(Client)
    private clientRepository: Repository<Client>,
    private readonly awsCognitoService: AwsCognitoService,
  ) {
    this.ses_client = new SESv2Client({
      useDualstackEndpoint: true,
    });
  }

  async getMyUserInfo(req: Request): Promise<LatestUserInfoFormat | null> {
    const authTkn = await this.getAuthToken(req);

    if (authTkn instanceof AuthProblem) return null;

    const username = authTkn.user?.username;
    const expires = authTkn.expires;
    const client = username
      ? await this.clientRepository.findOneBy({
          user_account: username,
        })
      : null;

    return {
      _version: 4,
      username: username || '',
      created: new Date(),
      expires,
      client: client
        ? {
            id: client.id,
            name: client.name,
          }
        : null,
      is_administrator: authTkn.groups.administrator,
      is_masquerader: authTkn.groups.masquerader,
    };
  }

  verifyAuthToken(token: LatestAuthTokenFormat): boolean {
    const nocheck_tkn: LatestAuthTokenFormat = {
      ...token,
      _check: '',
    };

    const serialized = LatestAuthTokenVersion.ser(nocheck_tkn);
    if (serialized instanceof SerFailure) return false;

    const hash = crypto.hash(
      'sha256',
      `${serialized}${this.awsCognitoService.cognitodata.ClientSecret}`,
      'hex',
    );

    return hash == token._check;
  }

  async devCreateAuthTokenForClient(
    clientId: number,
  ): Promise<LatestAuthTokenFormat | AuthProblem> {
    const token: LatestAuthTokenFormat = {
      user: null,
      created: new Date(),
      groups: {
        administrator: false,
        masquerader: true,
      },
      expires: new Date(Date.now() + 1000 * 3600 * 1000),
      _check: '',
    };

    if (clientId < 0) {
      // Just make them an administrator
      token.groups.administrator = true;
    } else {
      const client = await this.clientRepository.findOneBy({ id: clientId });
      if (!client) return AuthProblem.cannot_auth_token();

      if (!client.user_account) {
        client.user_account = `masq_${client.id}`;
        await this.clientRepository.save(client);
      }

      token.user = {
        userid: client.id,
        username: client.user_account,
      };
    }

    const serialized = LatestAuthTokenVersion.ser(token);
    if (serialized instanceof SerFailure) {
      this.logger.log("Somehow didn't serialize");
      return AuthProblem.cannot_auth_token();
    }

    const hash = crypto.hash(
      'sha256',
      `${serialized}${this.awsCognitoService.cognitodata.ClientSecret}`,
      'hex',
    );

    token._check = hash;

    return token;
  }

  async createAuthToken(
    id: IdentityTokenPayload,
  ): Promise<LatestAuthTokenFormat | AuthProblem> {
    const client = await this.clientRepository.findOneBy({
      user_account: id.username,
    });

    const token: LatestAuthTokenFormat = {
      user: client
        ? {
            username: id.username,
            userid: client.id,
          }
        : null,
      groups: {
        administrator: id.groups.includes('administrator') || false,
        masquerader: false,
      },
      created: new Date(),
      expires: id.exp,
      _check: '',
    };

    const serialized = LatestAuthTokenVersion.ser(token);
    if (serialized instanceof SerFailure) {
      this.logger.log("Somehow didn't serialize");
      return AuthProblem.cannot_auth_token();
    }

    const hash = crypto.hash(
      'sha256',
      `${serialized}${this.awsCognitoService.cognitodata.ClientSecret}`,
      'hex',
    );

    token._check = hash;

    return token;
  }

  updateAuthToken(
    tkn: SerdeT<typeof AnyAuthTokenVersion>,
  ): LatestAuthTokenFormat | AuthProblem {
    const token: LatestAuthTokenFormat = {
      user: tkn.user,
      groups: {
        administrator: tkn.groups.administrator,
        masquerader:
          // Added in V3
          'masquerader' in tkn.groups ? tkn.groups.masquerader : true,
      },
      created:
        // Added in V2
        'created' in tkn ? tkn.created : new Date(),
      expires: tkn.expires,
      _check: '',
    };

    const serialized = LatestAuthTokenVersion.ser(token);
    if (serialized instanceof SerFailure) {
      this.logger.log("Somehow didn't serialize");
      return AuthProblem.cannot_auth_token();
    }

    const hash = crypto.hash(
      'sha256',
      `${serialized}${this.awsCognitoService.cognitodata.ClientSecret}`,
      'hex',
    );

    token._check = hash;

    return token;
  }

  async getAuthToken(
    req: Request,
  ): Promise<LatestAuthTokenFormat | AuthProblem> {
    const authtoken = req.cookies[`TAUTH_${SITE_ENV_NAME}`] as
      string | undefined;

    if (authtoken) {
      // The cookie exists
      const deized = AnyAuthTokenVersion.de(authtoken);
      if (!(deized instanceof DeFailure) && 'created' in deized) {
        const latest_token = this.updateAuthToken(deized);

        // The token deserialized
        if (
          !(latest_token instanceof AuthProblem) &&
          this.verifyAuthToken(latest_token) &&
          deized.expires >= new Date()
        ) {
          // Still signed in, otherwise new token is needed regardless
          return latest_token;
        }
      } else if (deized instanceof DeFailure) {
        // Failed to deserialize
        this.logger.error('Failed to deserialize auth token: ' + deized.reason);
      }
    }

    const id = await this.awsCognitoService.getUserIdentity(req);
    if (id instanceof AuthProblem) return id;
    if (id instanceof SerFailure) {
      this.logger.error('Failed to deserialize development token');
      return AuthProblem.cannot_auth_token();
    }

    return this.createAuthToken(id);
  }

  private generateKeys(): RsaKeys {
    if (this.rsa_keys) return this.rsa_keys;

    const md = forge.md.sha256.create();
    md.update(this.awsCognitoService.cognitodata.ClientSecret);
    const seed = md.digest().toHex();

    const prng = forge.random.createInstance();
    prng.seedFileSync = () => seed;

    const { privateKey, publicKey } = forge.pki.rsa.generateKeyPair({
      bits: 4096,
      prng,
    });

    this.rsa_keys = {
      private_key: privateKey,
      public_key: publicKey,
    };

    return this.rsa_keys;
  }

  getPublicKeyData(): string {
    const { public_key } = this.generateKeys();
    const pem_key = forge.pki.publicKeyToPem(public_key);

    const pem_contents = pem_key
      .replace('-----BEGIN PUBLIC KEY-----', '')
      .replace('-----END PUBLIC KEY-----', '')
      .replace(/\s+/g, '');

    return pem_contents;
  }

  private generateSignupCode() {
    let output = (Math.floor(Math.random() * 9) + 1).toString(); // First digit should never be 0, looks better that way

    for (let i = 0; i < 7; i++) {
      output += Math.floor(Math.random() * 10).toString();
    }

    return output;
  }

  async adminGenerateClientSignupCode(
    client_id: number,
  ): Promise<string | Error> {
    const client = await this.clientRepository.findOneBy({ id: client_id });
    if (client == null) return gen_error('This client does not exist');
    if (client.user_account)
      return gen_error('This client already has a code or account');

    let signup_code = this.generateSignupCode();

    // Ensure signup code is not currently used by someone else
    while (
      (await this.clientRepository.findOneBy({
        user_account: `code-${signup_code}`,
      })) !== null
    ) {
      signup_code = this.generateSignupCode();
    }

    client.user_account = `code-${signup_code}`;
    await this.clientRepository.save(client);

    return client.user_account;
  }

  async adminClearClientAccount(client_id: number): Promise<Error | null> {
    const client = await this.clientRepository.findOneBy({ id: client_id });
    if (client == null) return gen_error('This client does not exist');
    if (!client.user_account)
      return gen_error('This client does not have an account value');

    client.user_account = null;
    await this.clientRepository.save(client);

    return null;
  }

  async sendTemporaryPasswordEmail(userEmail: string, tempPassword: string) {
    const command = new SendEmailCommand({
      FromEmailAddress: `noreply@${SITE_CONFIG.email_domain}`,
      Destination: {
        ToAddresses: [userEmail],
      },
      Content: {
        Simple: {
          Body: {
            Html: {
              Data: `
              <span>Your account has been created</span>
              <br>
              <p>Email: ${userEmail}</p>
              <p>Password: ${tempPassword}</p>
              <br>
              <span>You can sign in to your account <a href="${WEBSITE_URI}">here</a>.
              `,
              Charset: 'UTF-8',
            },
          },
          Subject: {
            Data: 'Your temporary password',
            Charset: 'UTF-8',
          },
        },
      },
    });

    try {
      await this.ses_client.send(command);
      return EC_SUCCESS;
    } catch (e) {
      this.logger.error(`Error passwordResetStep1: ${e}`);
      return EC_INTERNAL_ERROR;
    }
  }

  async createUserForClient(
    signup_code: string,
    userEmail: string,
  ): Promise<(typeof RegisterWithCodeCodes)[number]> {
    const client = await this.clientRepository.findOneBy({
      user_account: `code-${signup_code}`,
    });
    if (client == null) {
      return EC_INVALID_REGISTERCODE;
    }

    if (!EMAIL_RE.test(userEmail)) {
      return EC_INVALID_REGISTERCODE;
    }

    const temporaryPassword =
      'Pw!7' + (Math.random() + 1).toString(36).substring(2);

    const username = await this.awsCognitoService.createUserFromEmail(
      userEmail,
      temporaryPassword,
    );

    if (typeof username === 'string') {
      client.user_account = username;
      await this.clientRepository.save(client);
    }

    return await this.sendTemporaryPasswordEmail(userEmail, temporaryPassword);
  }

  async createUserForClientDev(signup_code: string, userEmail: string) {
    const client = await this.clientRepository.findOneBy({
      user_account: `code-${signup_code}`,
    });

    if (!client) return EC_INVALID_REGISTERCODE;

    if (!EMAIL_RE.test(userEmail)) {
      return EC_INVALID_REGISTERCODE;
    }

    const temporaryPassword =
      'Pw!7' + (Math.random() + 1).toString(36).substring(2);

    await this.awsCognitoService.createUserFromEmailDev(
      userEmail,
      temporaryPassword,
    );

    client.user_account = userEmail;
    await this.clientRepository.save(client);

    return await this.sendTemporaryPasswordEmail(userEmail, temporaryPassword);
  }

  public async forgotPasswordStep1(
    email: string,
  ): Promise<(typeof ForgotPasswordStep1Codes)[number]> {
    if (!EMAIL_RE.test(email)) {
      return EC_INVALID_EMAIL;
    }

    const client = await this.clientRepository.findOneBy({
      user_account: email,
    });

    if (!client) {
      return EC_SUCCESS; // Don't tell them there isn't an account
    }

    const code = 'Code' + (Math.random() + 1).toString(36).substring(2);
    client.userpass = crypto.hash('sha256', code, 'hex');
    await this.clientRepository.save(client);

    const reset_link = `${WEBSITE_URI}/forgot_password/complete?code=${code}`;

    const command = new SendEmailCommand({
      FromEmailAddress: `noreply@${SITE_CONFIG.email_domain}`,
      Destination: {
        ToAddresses: [email],
      },
      Content: {
        Simple: {
          Body: {
            Html: {
              Data: `<span>Click <a href=${reset_link}>here</a> to reset your password`,
              Charset: 'UTF-8',
            },
          },
          Subject: {
            Data: 'Reset your password',
            Charset: 'UTF-8',
          },
        },
      },
    });

    try {
      await this.ses_client.send(command);
      return EC_SUCCESS;
    } catch (e) {
      this.logger.error(`Error passwordResetStep1: ${e}`);
      return EC_INTERNAL_ERROR;
    }
  }

  public async forgotPasswordStep2(
    newPassword: string,
    resetcode: string,
  ): Promise<(typeof ForgotPasswordStep2Codes)[number]> {
    const resetCodeHash = crypto.hash('sha256', resetcode, 'hex');
    const client = await this.clientRepository.findOneBy({
      userpass: resetCodeHash,
    });
    if (!client || !client.user_account) {
      return EC_INTERNAL_ERROR; // Don't tell user it's invalid or no user
    }

    const result = await this.awsCognitoService.force_setPassword(
      client.user_account,
      newPassword,
    );

    if (!EC_SUCCESS.matches(result)) {
      return result;
    }

    client.userpass = undefined;

    return result;
  }
}

@Module({
  imports: [TypeOrmModule.forFeature([Client]), AwsCognitoServiceModule],
  providers: [AuthService],
  exports: [AuthService],
})
export class AuthServiceModule {}
