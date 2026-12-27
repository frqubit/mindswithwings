import {
  Controller,
  Get,
  Logger,
  Query,
  type RawBodyRequest,
  Req,
  Res,
} from '@nestjs/common';
import { AuthService } from './Auth.service';
import { AwsCognitoService, type Tokens } from './AwsCognito.service';
import type { Request, Response } from 'express';
import {
  COOKIE_DOMAIN,
  SITE_ENV,
  SITE_ENV_NAME,
  WEBSITE_URI,
} from '@/src/config';
import { FORCE_COGNITO } from '@/src/config-serveronly';
import Handlers from './Auth.handlers';
import { Decorate } from '@/src/utils/controller_utils';
import {
  ControllerCallUtils,
  type ControllerType,
} from '@/src/utils/handler_utils';
import { AuthProblem, execute_if_administrator } from '@/src/utils/auth_utils';
import { AnyVersion as AnyAuthTokenVersion } from '@/src/webdata/auth_token';
import { SerFailure } from '@/src/utils/serde_utils';

@Controller('auth')
export class AuthController {
  private logger: Logger = new Logger('AuthController');

  constructor(
    private readonly authService: AuthService,
    private readonly awsCognitoService: AwsCognitoService,
  ) {}

  @Get('version')
  getVersion() {
    return { version: 3 };
  }

  @Get('e2e/authtkn')
  async e2eAuthTkn(
    @Query('clientid') clientid: string,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ) {
    if (SITE_ENV_NAME !== 'e2e') {
      this.logger.error('Only administrators allowed');
      response.status(404).send('Not available outside of E2E');
      return;
    }

    const authtoken =
      await this.authService.devCreateAuthTokenForClient(+clientid);

    if (!(authtoken instanceof AuthProblem)) {
      const serialized = AnyAuthTokenVersion.ser(authtoken);
      if (!(serialized instanceof SerFailure)) {
        response.status(200).send(serialized);
        return;
      }
    }

    response.status(500).send('');
  }

  // Masquerading
  @Get('devsignin')
  async devGetAuthTokenAs(
    @Query('clientid') clientid: string,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ) {
    const oldauthtoken = await this.authService.getAuthToken(request);
    if (
      oldauthtoken instanceof AuthProblem ||
      !(oldauthtoken.groups.administrator || oldauthtoken.groups.masquerader)
    ) {
      // Only administrators allowed
      this.logger.error('Only administrators allowed');
      return;
    }

    const authtoken =
      await this.authService.devCreateAuthTokenForClient(+clientid);

    if (!(authtoken instanceof AuthProblem)) {
      const serialized = AnyAuthTokenVersion.ser(authtoken);
      if (!(serialized instanceof SerFailure)) {
        response.cookie(`TAUTH_${SITE_ENV_NAME}`, serialized, {
          expires: authtoken.expires,
          path: '/',
          domain: COOKIE_DOMAIN,
        });
      }
    }

    const isadminpage =
      authtoken instanceof AuthProblem ? false : authtoken.user == undefined;

    response.redirect(`${WEBSITE_URI}${isadminpage ? '/admin' : '/homepage'}`);
  }

  @Get('/logout')
  removeAuthTokens(@Res({ passthrough: true }) response: Response) {
    const cookieSettings = {
      path: '/',
      domain: COOKIE_DOMAIN,
    };

    response.clearCookie(`TAUTHA_${SITE_ENV_NAME}`, cookieSettings);
    response.clearCookie(`TAUTHI_${SITE_ENV_NAME}`, cookieSettings);
    response.clearCookie(`TAUTHR_${SITE_ENV_NAME}`, cookieSettings);
    response.clearCookie(`TAUTH_${SITE_ENV_NAME}`, cookieSettings);

    this.logger.log('Used Logout');

    response.redirect(WEBSITE_URI);
  }

  @Decorate(Handlers.GetPublicKey)
  async getPublicKey(
    @Req() req: RawBodyRequest<Request>,
    @Res() res: Response,
  ): ControllerType<typeof Handlers.GetPublicKey> {
    return await Handlers.GetPublicKey.ControllerCall(req, res, (_data) => {
      const publicKeyB64 = this.authService.getPublicKeyData();
      return Buffer.from(publicKeyB64, 'base64');
    });
  }

  @Decorate(Handlers.GetMyUserInfo)
  async getMyUserInfo(
    @Req() req: RawBodyRequest<Request>,
    @Res() res: Response,
  ): ControllerType<typeof Handlers.GetMyUserInfo> {
    return await Handlers.GetMyUserInfo.ControllerCall(
      req,
      res,
      async (_data) => {
        return await this.authService.getMyUserInfo(req);
      },
    );
  }

  @Decorate(Handlers.AdminGenerateClientSignupCode)
  async adminGenerateClientSignupCode(
    @Req() req: RawBodyRequest<Request>,
    @Res() res: Response,
  ): ControllerType<typeof Handlers.AdminGenerateClientSignupCode> {
    return await Handlers.AdminGenerateClientSignupCode.ControllerCall(
      req,
      res,
      async (data) =>
        execute_if_administrator(this.authService, req, res, async () => {
          return this.authService.adminGenerateClientSignupCode(data.params.id);
        }),
    );
  }

  @Decorate(Handlers.AdminClearClientAccount)
  async adminClearClientAccount(
    @Req() req: RawBodyRequest<Request>,
    @Res() res: Response,
  ): ControllerType<typeof Handlers.AdminClearClientAccount> {
    return await Handlers.AdminClearClientAccount.ControllerCall(
      req,
      res,
      async (data) =>
        execute_if_administrator(this.authService, req, res, async () =>
          this.authService.adminClearClientAccount(data.params.id),
        ),
    );
  }

  @Decorate(Handlers.RegisterWithSignupCode)
  async registerWithSignupCode(
    @Req() req: RawBodyRequest<Request>,
    @Res() res: Response,
  ): ControllerType<typeof Handlers.RegisterWithSignupCode> {
    return await Handlers.RegisterWithSignupCode.ControllerCall(
      req,
      res,
      async (data) => {
        if (!SITE_ENV.https && !FORCE_COGNITO) {
          const result = await this.authService.createUserForClientDev(
            data.body.signup_code,
            data.body.email,
          );

          return result;
        } else {
          return await this.authService.createUserForClient(
            data.body.signup_code,
            data.body.email,
          );
        }
      },
    );
  }

  private async set_tokens(tokens: Tokens, utils: ControllerCallUtils) {
    utils.SetCookie({
      name: `TAUTHI_${SITE_ENV_NAME}`,
      value: tokens.id_token,
      expires: new Date(tokens.expires_in),
    });

    utils.SetCookie({
      name: `TAUTHA_${SITE_ENV_NAME}`,
      value: tokens.access_token,
      expires: new Date(tokens.expires_in),
    });

    if (tokens.refresh_token) {
      utils.SetCookie({
        name: `TAUTHR_${SITE_ENV_NAME}`,
        value: tokens.refresh_token,
        expires: new Date(tokens.expires_in),
      });
    }

    const parsed_id = await this.awsCognitoService.verifyUserIdentity(
      tokens.id_token,
    );
    const authtoken = await this.authService.createAuthToken(parsed_id);
    if (!(authtoken instanceof AuthProblem)) {
      const serialized = AnyAuthTokenVersion.ser(authtoken);
      if (!(serialized instanceof SerFailure)) {
        utils.SetCookie({
          name: `TAUTH_${SITE_ENV_NAME}`,
          value: serialized,
          expires: authtoken.expires,
        });
      } else {
        this.logger.error(`Failed to serialize tauth: ${serialized.reason}`);
      }
    }
  }

  @Decorate(Handlers.SignInWithEmail)
  async signInWithEmail(
    @Req() req: RawBodyRequest<Request>,
    @Res() res: Response,
  ): ControllerType<typeof Handlers.SignInWithEmail> {
    return await Handlers.SignInWithEmail.ControllerCall(
      req,
      res,
      async (data) => {
        const { tokens, code } = await this.awsCognitoService.signInWithEmail(
          data.body.email,
          data.body.password,
        );

        if (tokens) {
          await this.set_tokens(tokens, data.utils);
        }

        return code;
      },
    );
  }

  @Decorate(Handlers.SignOut)
  async signOut(
    @Req() req: RawBodyRequest<Request>,
    @Res() res: Response,
  ): ControllerType<typeof Handlers.SignOut> {
    return await Handlers.SignOut.ControllerCall(req, res, (data) => {
      data.utils.DeleteCookie(`TAUTHI_${SITE_ENV_NAME}`);
      data.utils.DeleteCookie(`TAUTHA_${SITE_ENV_NAME}`);
      data.utils.DeleteCookie(`TAUTHR_${SITE_ENV_NAME}`);
      data.utils.DeleteCookie(`TAUTH_${SITE_ENV_NAME}`);

      return null;
    });
  }

  @Decorate(Handlers.SetPassword)
  async setPassword(
    @Req() req: RawBodyRequest<Request>,
    @Res() res: Response,
  ): ControllerType<typeof Handlers.SetPassword> {
    return await Handlers.SetPassword.ControllerCall(req, res, async (data) => {
      const { tokens, code } = await this.awsCognitoService.setPassword(
        data.body.email,
        data.body.session,
        data.body.new_password,
      );

      if (tokens) {
        await this.set_tokens(tokens, data.utils);
      }

      return code;
    });
  }

  @Decorate(Handlers.ForgotPasswordStep1)
  async forgotPasswordStep1(
    @Req() req: RawBodyRequest<Request>,
    @Res() res: Response,
  ): ControllerType<typeof Handlers.ForgotPasswordStep1> {
    return await Handlers.ForgotPasswordStep1.ControllerCall(
      req,
      res,
      async (data) => {
        return this.authService.forgotPasswordStep1(data.body.email);
      },
    );
  }

  @Decorate(Handlers.ForgotPasswordStep2)
  async forgotPasswordStep2(
    @Req() req: RawBodyRequest<Request>,
    @Res() res: Response,
  ): ControllerType<typeof Handlers.ForgotPasswordStep2> {
    return await Handlers.ForgotPasswordStep2.ControllerCall(
      req,
      res,
      async (data) => {
        return this.authService.forgotPasswordStep2(
          data.body.newPassword,
          data.body.code,
        );
      },
    );
  }
}
