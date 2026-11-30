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
  ForgotPasswordCommand,
  UserNotFoundException,
  ConfirmForgotPasswordCommand,
} from '@aws-sdk/client-cognito-identity-provider';
import { Injectable, Logger, Module } from '@nestjs/common';
import { CognitoJwtVerifier } from 'aws-jwt-verify';
import { CognitoJwtVerifierSingleUserPool } from 'aws-jwt-verify/cognito-verifier';
import { Request } from 'express';
import { createHmac } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { writeFile } from 'node:fs/promises';
import { type Error, gen_error } from '../Error';
import { SignInResult } from './Auth.handlers';
import { mapRecord } from '@/src/utils/type_utils';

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
    userpass_pairs: BuiltinSerdeType.map(BuiltinSerdeType.string),
  },
  {
    version: BuiltinSerdeType.constant(2),
    userpass_pairs: BuiltinSerdeType.map(
      BuiltinSerdeType.object({
        password: BuiltinSerdeType.string,
        password_resetcode: BuiltinSerdeType.nullable(BuiltinSerdeType.string),
      }),
    ),
  },
]);
type LocalAwsCognitoData = LatestWebdataSchemaT<typeof LocalAwsCognitoData>;
const _EmptyLocalAwsCognitoData: LocalAwsCognitoData = {
  version: 2,
  userpass_pairs: {
    'admin@admin.admin': {
      password: 'admin',
      password_resetcode: null,
    },
  },
};

@Injectable()
export class AwsCognitoService {
  public accessVerifier: CognitoJwtVerifierSingleUserPool<VerifierAccessToken>;
  public idVerifier: CognitoJwtVerifierSingleUserPool<VerifierIdToken>;
  private cognitoIp_client: CognitoIdentityProviderClient;
  private logger: Logger = new Logger('AwsCognito');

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
        } else {
          this.localAwsCognitoData = {
            version: 2,
            userpass_pairs: mapRecord(deres.userpass_pairs, (v) => ({
              password: v,
              password_resetcode: null,
            })),
          };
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
        username: aws['cognito:username'],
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
      password_resetcode: null,
    };
    this.logger.log('Temporary password: ' + temporaryPassword);

    await this.saveLocalAwsCognitoData();

    return null;
  }

  async createUserFromEmail(email: string) {
    const temporaryPassword =
      'Pw!' + (Math.random() + 1).toString(36).substring(2);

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
        return res.User.Username!;
      } else {
        Logger.log('HUH');
        return null;
      }
    } catch (error) {
      Logger.error(error);
      return null;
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
  ): { result: Tokens | SignInResult; session: string | null } {
    if (this.localAwsCognitoData?.userpass_pairs[email].password != password) {
      return { result: SignInResult.PASSWORD_INCORRECT, session: null };
    }

    const exp = Date.now() + MS_IN.week * 5;
    const id_token: IdentityTokenPayload = {
      username: email,
      groups: email == 'admin@admin.admin' ? ['administrator'] : [],
      exp: new Date(exp),
    };
    const id_ser = IdentityTokenPayloadSerde.serialize(id_token);
    if (id_ser instanceof SerFailure)
      return { result: SignInResult.INTERNAL_ERROR, session: null };

    return {
      result: {
        token_type: 'Bearer',
        id_token: id_ser,
        access_token: '',
        refresh_token: '',
        expires_in: exp,
      },
      session: null,
    };
  }

  public async signInWithEmail(
    email: string,
    password: string,
  ): Promise<{ result: Tokens | SignInResult; session: string | null }> {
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

        if (response.ChallengeName === 'NEW_PASSWORD_REQUIRED') {
          return {
            result: SignInResult.PASSWORD_RESET_REQUIRED,
            session: response.Session ?? null,
          };
        }
      }

      if (!response.AuthenticationResult) {
        this.logger.warn('Nonsensical lack of authentication tokens');
        return {
          result: SignInResult.INTERNAL_ERROR,
          session: null,
        };
      }

      return {
        result: {
          token_type: 'Bearer',
          id_token: response.AuthenticationResult.IdToken!,
          access_token: response.AuthenticationResult.AccessToken!,
          refresh_token: response.AuthenticationResult.RefreshToken,
          expires_in: response.AuthenticationResult.ExpiresIn!,
        },
        session: null,
      };
    } catch (e) {
      this.logger.log(`Caught error when signing in via password: ${e}`);
      let result: SignInResult = SignInResult.INTERNAL_ERROR;

      if (e instanceof NotAuthorizedException) {
        result = SignInResult.PASSWORD_INCORRECT;
      } else if (e instanceof TooManyRequestsException) {
        result = SignInResult.TOO_MANY_REQUESTS;
      } else if (e instanceof PasswordResetRequiredException) {
        result = SignInResult.PASSWORD_RESET_REQUIRED;
      }

      return {
        result,
        session: null,
      };
    }
  }

  // ForgotPassword should be a different process
  public async setPassword(
    email: string,
    session: string,
    new_password: string,
  ): Promise<Tokens | Error> {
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

        return gen_error('Challenge detected');
      }

      if (!response.AuthenticationResult) {
        this.logger.warn('Nonsensical lack of authentication tokens');
        return gen_error('Nonsensical lack of authentication tokens');
      }

      return {
        token_type: 'Bearer',
        id_token: response.AuthenticationResult.IdToken!,
        access_token: response.AuthenticationResult.AccessToken!,
        refresh_token: response.AuthenticationResult.RefreshToken,
        expires_in: response.AuthenticationResult.ExpiresIn!,
      };
    } catch (e) {
      this.logger.error(`Error changing password: ${e}`);

      return gen_error('Problem on backend');
    }
  }

  async forgotPasswordStep1Dev(email: string): Promise<null | Error> {
    if (this.localAwsCognitoData?.userpass_pairs[email] == undefined) {
      return gen_error('user does not exist');
    }

    const code = 'Code!' + (Math.random() + 1).toString(36).substring(2);
    this.localAwsCognitoData.userpass_pairs[email].password_resetcode = code;

    this.logger.log(`Reset code: ${code}`);

    await this.saveLocalAwsCognitoData();

    return null;
  }

  public async forgotPasswordStep1(email: string): Promise<null | Error> {
    if (this.localAwsCognitoData && !FORCE_COGNITO) {
      return this.forgotPasswordStep1Dev(email);
    }

    const command = new ForgotPasswordCommand({
      ClientId: process.env.COGNITO_CLIENT_ID,
      Username: email,
      SecretHash: this.generateSecretHash(email),
    });

    try {
      await this.cognitoIp_client.send(command);
      return null;
    } catch (e) {
      this.logger.error(`Error passwordResetStep1: ${e}`);
      if (e instanceof UserNotFoundException) {
        // Don't let the user know
        return null;
      } else {
        return gen_error(`Problem with code generation for forgot password`);
      }
    }
  }

  async forgotPasswordStep2Dev(
    email: string,
    newPassword: string,
    resetcode: string,
  ): Promise<null | Error> {
    if (
      this.localAwsCognitoData?.userpass_pairs[email].password_resetcode ==
      undefined
    ) {
      return gen_error('user does not have a password reset code');
    }

    if (
      this.localAwsCognitoData.userpass_pairs[email].password_resetcode !=
      resetcode
    ) {
      return gen_error('incorrect password reset code');
    }

    this.localAwsCognitoData.userpass_pairs[email].password_resetcode = null;
    this.localAwsCognitoData.userpass_pairs[email].password = newPassword;

    await this.saveLocalAwsCognitoData();

    return null;
  }

  public async forgotPasswordStep2(
    email: string,
    newPassword: string,
    resetcode: string,
  ): Promise<null | Error> {
    if (this.localAwsCognitoData && !FORCE_COGNITO) {
      return this.forgotPasswordStep2Dev(email, newPassword, resetcode);
    }

    const command = new ConfirmForgotPasswordCommand({
      ClientId: process.env.COGNITO_CLIENT_ID,
      Username: email,
      ConfirmationCode: resetcode,
      Password: newPassword,
      SecretHash: this.generateSecretHash(email),
    });

    try {
      await this.cognitoIp_client.send(command);

      return null;
    } catch (e) {
      this.logger.error(`Error passwordResetStep2: ${e}`);

      return gen_error('Did not fully reset forgotten password');
    }
  }
}

@Module({
  imports: [],
  providers: [AwsCognitoService],
  exports: [AwsCognitoService],
})
export class AwsCognitoServiceModule {}
