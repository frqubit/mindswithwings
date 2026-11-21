import {
  Controller,
  Get,
  HttpException,
  HttpStatus,
  Logger,
  Query,
  type RawBodyRequest,
  Req,
  Res,
  UnauthorizedException,
} from '@nestjs/common';
import { AuthService } from './Auth.service';
import { AwsCognitoService, type Tokens } from './AwsCognito.service';
import type { Request, Response } from 'express';
import { DEV, E2E, WEBSITE_URI } from '@/src/config';
import dayjs from 'dayjs';
import Handlers, { SignInResult } from './Auth.handlers';
import { Decorate } from '@/src/utils/controller_utils';
import { type ControllerType } from '@/src/utils/handler_utils';
import { AuthProblem, execute_if_administrator } from '@/src/utils/auth_utils';
import { AnyVersion as AnyAuthTokenVersion } from '@/src/webdata/auth_token';
import { SerFailure } from '@/src/utils/serde_utils';
import { gen_error } from '../Error';
import { is_enum } from '@/src/utils/type_utils';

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
    if (!E2E) {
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

  // Development only
  @Get('devsignin')
  async devGetAuthTokenAs(
    @Query('clientid') clientid: string,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ) {
    const oldauthtoken = await this.authService.getAuthToken(request);
    if (
      !DEV &&
      (oldauthtoken instanceof AuthProblem ||
        !(oldauthtoken.groups.administrator || oldauthtoken.groups.masquerader))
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
        response.cookie('TAUTH', serialized, {
          expires: authtoken.expires,
          path: '/',
          domain: DEV ? undefined : '.mindswithwings.com',
        });
      }
    }

    const isadminpage =
      authtoken instanceof AuthProblem ? false : authtoken.user == undefined;

    response.redirect(`${WEBSITE_URI}${isadminpage ? '/admin' : '/homepage'}`);
  }

  @Get()
  async getTokensFromCode(
    @Query('code') code: string,
    @Query('state') state: string | null,
    @Res({ passthrough: true }) response: Response,
  ) {
    let tokens: Tokens | null = null;
    try {
      const result = await this.awsCognitoService.getTokensFromCode(code);
      if (result instanceof SerFailure)
        throw new Error(
          'Illogical development failure to serialize tokens when code',
        );

      tokens = result;
    } catch (e) {
      console.error(e);
      throw new HttpException(e as Error, HttpStatus.INTERNAL_SERVER_ERROR);
    }

    if (
      tokens &&
      // tokens.access_token &&
      tokens.id_token &&
      !('error' in tokens)
    ) {
      const idExpires = new Date();
      idExpires.setSeconds(idExpires.getSeconds() + 3600);
      response.cookie('TAUTHI', tokens.id_token, {
        expires: idExpires,
        path: '/',
        domain: DEV ? undefined : '.mindswithwings.com',
      });
      response.cookie('TAUTHA', tokens.access_token, {
        expires: idExpires,
        path: '/',
        domain: DEV ? undefined : '.mindswithwings.com',
      });

      if (tokens.refresh_token) {
        const refreshExpire = dayjs(new Date()).add(5, 'days').toDate();
        response.cookie('TAUTHR', tokens.refresh_token, {
          expires: refreshExpire,
          path: '/',
          domain: DEV ? undefined : '.mindswithwings.com',
        });
      }

      const parsed_id = await this.awsCognitoService.verifyUserIdentity(
        tokens.id_token,
      );
      const authtoken = await this.authService.createAuthToken(parsed_id);
      if (!(authtoken instanceof AuthProblem)) {
        const serialized = AnyAuthTokenVersion.ser(authtoken);
        if (!(serialized instanceof SerFailure)) {
          response.cookie('TAUTH', serialized, {
            expires: authtoken.expires,
            path: '/',
            domain: DEV ? undefined : '.mindswithwings.com',
          });
        }
      }

      response.redirect(`${WEBSITE_URI}${state ? atob(state) : '/homepage'}`);
    } else {
      throw new HttpException(
        JSON.stringify(tokens),
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  @Get('/refresh')
  async refreshTokens(
    @Req() request: Request,
    @Query('state') state: string | null,
    @Res({ passthrough: true }) response: Response,
  ) {
    Logger.log('HIT ME 2');

    const refresh_token = request.cookies['TAUTHR'] as string | undefined;
    if (!refresh_token) {
      throw new UnauthorizedException();
    }

    let tokens: Tokens | null = null;
    try {
      const result =
        await this.awsCognitoService.getTokensFromRefreshToken(refresh_token);

      if (result instanceof SerFailure)
        throw new Error(
          'Illogical development failure to serialize tokens when code',
        );

      tokens = result;
    } catch (e) {
      console.error(e);
      throw new HttpException(e as Error, HttpStatus.INTERNAL_SERVER_ERROR);
    }

    if (
      tokens &&
      tokens.access_token &&
      tokens.id_token &&
      !('error' in tokens)
    ) {
      const idExpires = new Date();
      idExpires.setSeconds(idExpires.getSeconds() + 3600);
      response.cookie('TAUTHI', tokens.id_token, {
        expires: idExpires,
        path: '/',
        domain: DEV ? undefined : '.mindswithwings.com',
      });
      response.cookie('TAUTHA', tokens.access_token, {
        expires: idExpires,
        path: '/',
        domain: DEV ? undefined : '.mindswithwings.com',
      });

      const parsed_id = await this.awsCognitoService.verifyUserIdentity(
        tokens.id_token,
      );
      const authtoken = await this.authService.createAuthToken(parsed_id);
      if (!(authtoken instanceof AuthProblem)) {
        const serialized = AnyAuthTokenVersion.ser(authtoken);
        if (!(serialized instanceof SerFailure)) {
          response.cookie('TAUTH', serialized, {
            expires: authtoken.expires,
            path: '/',
            domain: DEV ? undefined : '.mindswithwings.com',
          });
        }
      }

      if (tokens.refresh_token) {
        const refreshExpire = dayjs(new Date()).add(5, 'days').toDate();
        response.cookie('TAUTHR', tokens.refresh_token, {
          expires: refreshExpire,
          path: '/',
          domain: DEV ? undefined : '.mindswithwings.com',
        });
      }

      response.redirect(`${WEBSITE_URI}${state ? atob(state) : '/homepage'}`);
    } else {
      throw new HttpException(
        JSON.stringify(tokens),
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  @Get('/logout')
  removeAuthTokens(@Res({ passthrough: true }) response: Response) {
    const cookieSettings = {
      path: '/',
      domain: DEV ? undefined : '.mindswithwings.com',
    };

    response.clearCookie('TAUTHA', cookieSettings);
    response.clearCookie('TAUTHI', cookieSettings);
    response.clearCookie('TAUTHR', cookieSettings);
    response.clearCookie('TAUTH', cookieSettings);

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
        if (DEV) {
          const result = await this.authService.createUserForClientDev(
            data.body.signup_code,
            data.body.email,
          );

          return result;
        } else {
          await this.authService.createUserForClient(
            data.body.signup_code,
            data.body.email,
          );

          return null;
        }
      },
    );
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
        const cookies = await this.awsCognitoService.signInWithEmail(
          data.body.email,
          data.body.password,
        );

        if (is_enum(cookies, SignInResult)) return cookies as SignInResult;

        const auth_cookies = cookies as Tokens;

        data.utils.SetCookie({
          name: 'TAUTHI',
          value: auth_cookies.id_token,
          expires: new Date(auth_cookies.expires_in),
        });

        if (auth_cookies.refresh_token) {
          data.utils.SetCookie({
            name: 'TAUTHR',
            value: auth_cookies.refresh_token,
            expires: new Date(auth_cookies.expires_in),
          });
        }

        const parsed_id = await this.awsCognitoService.verifyUserIdentity(
          auth_cookies.id_token,
        );
        const authtoken = await this.authService.createAuthToken(parsed_id);
        if (!(authtoken instanceof AuthProblem)) {
          const serialized = AnyAuthTokenVersion.ser(authtoken);
          if (!(serialized instanceof SerFailure)) {
            data.utils.SetCookie({
              name: 'TAUTH',
              value: serialized,
              expires: authtoken.expires,
            });
          } else {
            this.logger.error(
              `Failed to serialize tauth: ${serialized.reason}`,
            );
          }
        }

        return SignInResult.SUCCESS;
      },
    );
  }
}
