import { DEV, REDIRECT_URI } from '@/src/config';
import { FORCE_COGNITO } from '@/src/config-serveronly';
import { AuthProblem } from '@/src/utils/auth_utils';
import {
  BuiltinSerdeType,
  DeFailure,
  SerFailure,
} from '@/src/utils/serde_utils';
import { MS_IN } from '@/src/utils/session_utils';
import {
  LatestWebdataSchemaT,
  WebdataSchema,
  WebdataSchemaT,
} from '@/src/utils/webdata_utils';
import {
  AdminCreateUserCommand,
  AdminInitiateAuthCommand,
  AuthFlowType,
  CognitoIdentityProviderClient,
  NotAuthorizedException,
  TooManyRequestsException,
  PasswordResetRequiredException,
  AdminRespondToAuthChallengeCommand,
  UserNotFoundException,
  ConfirmForgotPasswordCommand,
  AdminSetUserPasswordCommand,
  UsernameExistsException,
  ExpiredCodeException,
  InvalidPasswordException,
  PasswordHistoryPolicyViolationException,
} from '@aws-sdk/client-cognito-identity-provider';
import { Injectable, Logger, Module } from '@nestjs/common';
import { CognitoJwtVerifier } from 'aws-jwt-verify';
import { CognitoJwtVerifierSingleUserPool } from 'aws-jwt-verify/cognito-verifier';
import { Request } from 'express';
import { createHmac } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { writeFile } from 'node:fs/promises';
import { type Error, gen_error } from '../Error';
import {
  ForgotPasswordStep2Codes,
  SetPasswordCodes,
  SignInCodes,
} from './Auth.handlers';
import { mapRecord } from '@/src/utils/type_utils';
import { SESv2Client } from '@aws-sdk/client-sesv2';
import {
  EC_ACCOUNT_EXISTS,
  EC_EXPIRED_SESSION,
  EC_INTERNAL_ERROR,
  EC_PASSWORD_INCORRECT,
  EC_PASSWORD_POLICY_VIOLATION,
  EC_PASSWORD_RESET_REQUIRED,
  EC_SUCCESS,
  EC_TOO_MANY_REQUESTS,
} from '@/src/utils/errorcode';

interface AuthTokenPayload {
  // Are we passing an auth code or a refresh token
  grant_type: 'authorization_code';
  client_id: string;
  client_secret: string;
  redirect_uri: string;
  code: string;
}

interface RefreshTokenPayload {
  grant_type: 'refresh_token';
  client_id: string;
  client_secret: string;
  redirect_uri: string;
  refresh_token: string;
}

export interface Tokens {
  access_token: string;
  id_token: string;
  token_type: 'Bearer';
  expires_in: number;
  refresh_token?: string;
}

interface VerifierAccessToken {
  userPoolId: string;
  clientId: string;
  tokenUse: 'access';
}

interface VerifierIdToken {
  userPoolId: string;
  clientId: string;
  tokenUse: 'id';
}

const IdentityTokenPayloadSerde = new WebdataSchema([
  {
    username: BuiltinSerdeType.string,
    groups: BuiltinSerdeType.array(BuiltinSerdeType.string),
    exp: BuiltinSerdeType.date,
  },
]);
export type IdentityTokenPayload = WebdataSchemaT<
  typeof IdentityTokenPayloadSerde
>;

const LocalAwsCognitoData = new WebdataSchema([
  {
    version: BuiltinSerdeType.constant(1),
    userpass_pairs: BuiltinSerdeType.map(
      BuiltinSerdeType.object({
        password: BuiltinSerdeType.string,
      }),
    ),
  },
]);
type LocalAwsCognitoData = LatestWebdataSchemaT<typeof LocalAwsCognitoData>;
const _EmptyLocalAwsCognitoData: LocalAwsCognitoData = {
  version: 1,
  userpass_pairs: {
    'admin@admin.admin': { password: 'admin' },
  },
};

@Injectable()
export class AwsCognitoService {
  public accessVerifier: CognitoJwtVerifierSingleUserPool<VerifierAccessToken>;
  public idVerifier: CognitoJwtVerifierSingleUserPool<VerifierIdToken>;
  private logger: Logger = new Logger('AwsCognito');

  // aws clients
  private cognitoIp_client: CognitoIdentityProviderClient;

  // Only on local development server
  private localAwsCognitoData: LocalAwsCognitoData | null = null;

  constructor() {
    this.accessVerifier = CognitoJwtVerifier.create({
      userPoolId: process.env.COGNITO_USER_POOL_ID,
      clientId: process.env.COGNITO_CLIENT_ID,
      tokenUse: 'access',
    });

    this.idVerifier = CognitoJwtVerifier.create({
      userPoolId: process.env.COGNITO_USER_POOL_ID,
      clientId: process.env.COGNITO_CLIENT_ID,
      tokenUse: 'id',
    });

    this.cognitoIp_client = new CognitoIdentityProviderClient({
      useDualstackEndpoint: true,
    });

    if (DEV) {
      if (existsSync('awscognito.data')) {
        const data = readFileSync('awscognito.data', 'utf-8');
        const deres = LocalAwsCognitoData.deserialize(data);
        if (deres instanceof DeFailure) {
          this.localAwsCognitoData = _EmptyLocalAwsCognitoData;
        } else if ('version' in deres) {
          this.localAwsCognitoData = deres;
        }
      } else {
        this.localAwsCognitoData = _EmptyLocalAwsCognitoData;
      }
    }
  }

  private async saveLocalAwsCognitoData() {
    if (!DEV)
      throw new Error('Attempted to save local aws cognito data in prod');

    if (this.localAwsCognitoData === null) return;

    const serialized = LocalAwsCognitoData.serialize(this.localAwsCognitoData);
    if (serialized instanceof SerFailure) {
      this.logger.error(
        'Cannot save local aws cognito data: ' + serialized.reason,
      );
      return;
    }

    await writeFile('awscognito.data', serialized, 'utf-8');
  }

  async verifyUserIdentity(id: string): Promise<IdentityTokenPayload> {
    if (DEV && !FORCE_COGNITO) {
      // Deserialize directly
      const deserialized = IdentityTokenPayloadSerde.deserialize(id);
      if (deserialized instanceof DeFailure)
        throw new Error('Cannot deserialize');

      return deserialized;
    } else {
      // Check with cognito
      const aws = await this.idVerifier.verify(id);

      return {
        // For some reason this isn't in the verify type?
        username: aws.email as string,
        groups: aws['cognito:groups'] ?? [],
        exp: new Date(aws.exp * 1000),
      };
    }
  }

  async getUserIdentity(
    req: Request,
  ): Promise<IdentityTokenPayload | AuthProblem> {
    // Always creates an administrator token
    const id = req.cookies['TAUTHI'] as string | undefined;

    if (id) {
      try {
        return await this.verifyUserIdentity(id);
      } catch {
        this.logger.error('ID TOKEN EXPIRED');
      }
    }

    const refresh = req.cookies['TAUTHR'] as string | undefined;
    if (refresh) {
      return AuthProblem.tokens_expired();
    } else {
      return AuthProblem.not_signed_in();
    }
  }

  getTokensFromCodeDev(): Tokens | SerFailure {
    const exp = Date.now() + MS_IN.week * 5;

    const id_token = IdentityTokenPayloadSerde.serialize({
      username: '',
      groups: ['administrator'],
      exp: new Date(exp),
    });
    if (id_token instanceof SerFailure) return id_token;

    return {
      token_type: 'Bearer',
      access_token: '', // we don't use this right now anyway
      id_token,
      expires_in: exp, // five weeks is MORE than enough for dev
    };
  }

  async getTokensFromCode(code: string): Promise<Tokens | SerFailure> {
    if (DEV && !FORCE_COGNITO) return this.getTokensFromCodeDev();

    const authHeader = btoa(
      `${process.env.COGNITO_CLIENT_ID}:${process.env.COGNITO_CLIENT_SECRET}`,
    );

    const url = new URL('/oauth2/token', process.env.COGNITO_BASE_URI);

    const bodyObj: AuthTokenPayload = {
      grant_type: 'authorization_code',
      client_id: process.env.COGNITO_CLIENT_ID,
      client_secret: process.env.COGNITO_CLIENT_SECRET,
      redirect_uri: REDIRECT_URI,
      code,
    };

    const body = Object.entries(bodyObj)
      .map(([k, v]) => `${k}=${v}`)
      .join('&');

    const response = await fetch(url.toString(), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        Authorization: `Basic ${authHeader}`,
      },
      body,
    });

    return (await response.json()) as Tokens;
  }

  async getTokensFromRefreshToken(
    refresh_token: string,
  ): Promise<Tokens | SerFailure> {
    if (DEV && !FORCE_COGNITO) return this.getTokensFromCodeDev();

    const authHeader = btoa(
      `${process.env.COGNITO_CLIENT_ID}:${process.env.COGNITO_CLIENT_SECRET}`,
    );

    const url = new URL('/oauth2/token', process.env.COGNITO_BASE_URI);

    const bodyObj: RefreshTokenPayload = {
      grant_type: 'refresh_token',
      client_id: process.env.COGNITO_CLIENT_ID,
      client_secret: process.env.COGNITO_CLIENT_SECRET,
      redirect_uri: REDIRECT_URI,
      refresh_token,
    };

    const body = Object.entries(bodyObj)
      .map(([k, v]) => `${k}=${v}`)
      .join('&');

    const resp = await fetch(url.toString(), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        Authorization: `Basic ${authHeader}`,
      },
      body,
    });

    return (await resp.json()) as Tokens;
  }

  async createUserFromEmailDev(email: string): Promise<null | Error> {
    const temporaryPassword =
      'Pw!' + (Math.random() + 1).toString(36).substring(2);

    if (!this.localAwsCognitoData)
      return gen_error('not dev yet called dev createUser');

    this.localAwsCognitoData.userpass_pairs[email] = {
      password: temporaryPassword,
    };
    this.logger.log('Temporary password: ' + temporaryPassword);

    await this.saveLocalAwsCognitoData();

    return null;
  }

  async createUserFromEmail(email: string) {
    const temporaryPassword =
      'Pw!7' + (Math.random() + 1).toString(36).substring(2);

    if (DEV) this.logger.log(`Temporary password: ${temporaryPassword}`);

    const command = new AdminCreateUserCommand({
      UserPoolId: process.env.COGNITO_USER_POOL_ID,
      Username: email,
      TemporaryPassword: temporaryPassword,
      UserAttributes: [
        { Name: 'email', Value: email },
        { Name: 'email_verified', Value: 'true' },
      ],
      DesiredDeliveryMediums: ['EMAIL'],
    });

    try {
      const res = await this.cognitoIp_client.send(command);

      if (res.User) {
        return email;
      } else {
        Logger.log('HUH');
        return EC_INTERNAL_ERROR;
      }
    } catch (error) {
      Logger.error(error);

      if (error instanceof UsernameExistsException) {
        return EC_ACCOUNT_EXISTS;
      } else {
        return EC_INTERNAL_ERROR;
      }
    }
  }

  private generateSecretHash(username: string): string {
    const hmac = createHmac('sha256', process.env.COGNITO_CLIENT_SECRET);
    hmac.update(`${username}${process.env.COGNITO_CLIENT_ID}`);

    const digest = hmac.digest('base64');

    this.logger.log(`digest: ${digest}`);

    return digest;
  }

  public signInWithEmailDev(
    email: string,
    password: string,
  ): { tokens: Tokens | null; code: (typeof SignInCodes)[number] } {
    if (this.localAwsCognitoData?.userpass_pairs[email]?.password != password) {
      return { tokens: null, code: EC_PASSWORD_INCORRECT };
    }

    const exp = Date.now() + MS_IN.week * 5;
    const id_token: IdentityTokenPayload = {
      username: email,
      groups: email == 'admin@admin.admin' ? ['administrator'] : [],
      exp: new Date(exp),
    };
    const id_ser = IdentityTokenPayloadSerde.serialize(id_token);
    if (id_ser instanceof SerFailure)
      return { tokens: null, code: EC_INTERNAL_ERROR };

    return {
      tokens: {
        token_type: 'Bearer',
        id_token: id_ser,
        access_token: '',
        refresh_token: '',
        expires_in: exp,
      },
      code: EC_SUCCESS,
    };
  }

  public async signInWithEmail(
    email: string,
    password: string,
  ): Promise<{ tokens: Tokens | null; code: (typeof SignInCodes)[number] }> {
    if (DEV && !FORCE_COGNITO) return this.signInWithEmailDev(email, password);

    const command = new AdminInitiateAuthCommand({
      AuthFlow: AuthFlowType.ADMIN_USER_PASSWORD_AUTH,
      ClientId: process.env.COGNITO_CLIENT_ID,
      UserPoolId: process.env.COGNITO_USER_POOL_ID,
      AuthParameters: {
        USERNAME: email,
        PASSWORD: password,
        SECRET_HASH: this.generateSecretHash(email),
      },
    });

    try {
      const response = await this.cognitoIp_client.send(command);

      if (response.ChallengeName) {
        this.logger.warn(`Challenge detected: ${response.ChallengeName}`);

        if (
          response.ChallengeName === 'NEW_PASSWORD_REQUIRED' &&
          response.Session
        ) {
          return {
            tokens: null,
            code: EC_PASSWORD_RESET_REQUIRED.gen(response.Session),
          };
        }
      }

      if (!response.AuthenticationResult) {
        this.logger.warn('Nonsensical lack of authentication tokens');
        return {
          tokens: null,
          code: EC_INTERNAL_ERROR,
        };
      }

      return {
        tokens: {
          token_type: 'Bearer',
          id_token: response.AuthenticationResult.IdToken!,
          access_token: response.AuthenticationResult.AccessToken!,
          refresh_token: response.AuthenticationResult.RefreshToken,
          expires_in: response.AuthenticationResult.ExpiresIn!,
        },
        code: EC_SUCCESS,
      };
    } catch (e) {
      this.logger.log(`Caught error when signing in via password: ${e}`);
      let code: (typeof SignInCodes)[number] = EC_INTERNAL_ERROR;

      if (e instanceof NotAuthorizedException) {
        code = EC_PASSWORD_INCORRECT;
      } else if (e instanceof TooManyRequestsException) {
        code = EC_TOO_MANY_REQUESTS;
      }

      return {
        code,
        tokens: null,
      };
    }
  }

  // ForgotPassword is a different process
  public async setPassword(
    email: string,
    session: string,
    new_password: string,
  ): Promise<{
    tokens: Tokens | null;
    code: (typeof SetPasswordCodes)[number];
  }> {
    const command = new AdminRespondToAuthChallengeCommand({
      ClientId: process.env.COGNITO_CLIENT_ID,
      UserPoolId: process.env.COGNITO_USER_POOL_ID,
      ChallengeName: 'NEW_PASSWORD_REQUIRED',
      ChallengeResponses: {
        USERNAME: email,
        NEW_PASSWORD: new_password,
        SECRET_HASH: this.generateSecretHash(email),
      },
      Session: session,
    });

    try {
      const response = await this.cognitoIp_client.send(command);

      if (response.ChallengeName) {
        this.logger.warn(`Challenge detected: ${response.ChallengeName}`);

        return {
          tokens: null,
          code: EC_INTERNAL_ERROR,
        };
      }

      if (!response.AuthenticationResult) {
        this.logger.warn('Nonsensical lack of authentication tokens');
        return {
          tokens: null,
          code: EC_INTERNAL_ERROR,
        };
      }

      return {
        tokens: {
          token_type: 'Bearer',
          id_token: response.AuthenticationResult.IdToken!,
          access_token: response.AuthenticationResult.AccessToken!,
          refresh_token: response.AuthenticationResult.RefreshToken,
          expires_in: response.AuthenticationResult.ExpiresIn!,
        },
        code: EC_SUCCESS,
      };
    } catch (e) {
      this.logger.error(`Error changing password: ${e}`);
      let code: (typeof SetPasswordCodes)[number] = EC_INTERNAL_ERROR;

      if (e instanceof TooManyRequestsException) {
        code = EC_TOO_MANY_REQUESTS;
      } else if (e instanceof NotAuthorizedException) {
        if (e.message.indexOf('session is expired') != -1) {
          code = EC_EXPIRED_SESSION;
        }
      } else if (
        e instanceof InvalidPasswordException ||
        e instanceof PasswordHistoryPolicyViolationException
      ) {
        code = EC_PASSWORD_POLICY_VIOLATION;
      }

      return {
        tokens: null,
        code,
      };
    }
  }

  force_setPasswordDev(
    email: string,
    password: string,
  ): (typeof ForgotPasswordStep2Codes)[number] {
    if (!this.localAwsCognitoData?.userpass_pairs[email]) {
      return EC_INTERNAL_ERROR;
    }

    this.localAwsCognitoData.userpass_pairs[email].password = password;

    return EC_SUCCESS;
  }

  async force_setPassword(
    email: string,
    password: string,
  ): Promise<(typeof ForgotPasswordStep2Codes)[number]> {
    if (DEV && !FORCE_COGNITO) {
      return this.force_setPasswordDev(email, password);
    }

    const command = new AdminSetUserPasswordCommand({
      UserPoolId: process.env.COGNITO_USER_POOL_ID,
      Username: email,
      Password: password,
      Permanent: true,
    });

    try {
      await this.cognitoIp_client.send(command);
      return EC_SUCCESS;
    } catch (e) {
      this.logger.error(e);

      if (e instanceof InvalidPasswordException) {
        return EC_PASSWORD_POLICY_VIOLATION;
      } else if (e instanceof TooManyRequestsException) {
        return EC_TOO_MANY_REQUESTS;
      }

      return EC_INTERNAL_ERROR;
    }
  }
}

@Module({
  imports: [],
  providers: [AwsCognitoService],
  exports: [AwsCognitoService],
})
export class AwsCognitoServiceModule {}
