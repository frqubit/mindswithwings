import { BuiltinSerdeType } from '../../utils/serde_utils';
import { HandlerInfo } from '../../utils/handler_utils';
import { FetcherGenerator } from '../../utils/fetcher_utils';
import { LatestVersion as LatestUserInfoVersion } from '../../webdata/user_info';

export const PATH = 'auth';

export enum SignInResult {
  SUCCESS = 'success',
  TOO_MANY_REQUESTS = 'too_many_requests',
  PASSWORD_RESET_REQUIRED = 'A password reset is required',
  PASSWORD_INCORRECT = 'Email or password incorrect',
  INTERNAL_ERROR = 'Something went wrong, please try again later',
}

export const Handlers = {
  AdminGenerateClientSignupCode: new HandlerInfo({
    dev_key: 'admin_generate_client_signup_code',
    call_variant: 'PATCH',
    params: { id: BuiltinSerdeType.number },
    output: BuiltinSerdeType.fallible(BuiltinSerdeType.string),
  }),

  AdminClearClientAccount: new HandlerInfo({
    dev_key: 'admin_clear_client_account',
    call_variant: 'DELETE',
    params: { id: BuiltinSerdeType.number },
    output: BuiltinSerdeType.nullable(BuiltinSerdeType.error),
  }),

  GetMyUserInfo: new HandlerInfo({
    dev_key: 'get_my_user_info',
    call_variant: 'GET',
    output: BuiltinSerdeType.nullable(LatestUserInfoVersion),
  }),

  GetPublicKey: new HandlerInfo({
    dev_key: 'get_public_key',
    call_variant: 'GET',
    output: BuiltinSerdeType.uint8array,
  }),

  SignInWithEmail: new HandlerInfo({
    dev_key: 'sign_in_with_email',
    call_variant: BuiltinSerdeType.object({
      email: BuiltinSerdeType.string,
      password: BuiltinSerdeType.string,
    }),
    output: BuiltinSerdeType.object({
      result: BuiltinSerdeType.enum(SignInResult),
      session: BuiltinSerdeType.nullable(BuiltinSerdeType.string),
    }),
  }),

  RegisterWithSignupCode: new HandlerInfo({
    dev_key: 'register_with_signup_code',
    call_variant: BuiltinSerdeType.object({
      email: BuiltinSerdeType.string,
      signup_code: BuiltinSerdeType.string,
    }),
    output: BuiltinSerdeType.nullable(BuiltinSerdeType.error),
  }),

  // TODO: Put a 3 minute timer on this
  SetPassword: new HandlerInfo({
    dev_key: 'change_password',
    call_variant: BuiltinSerdeType.object({
      email: BuiltinSerdeType.string,
      session: BuiltinSerdeType.string,
      new_password: BuiltinSerdeType.string,
    }),
    output: BuiltinSerdeType.nullable(BuiltinSerdeType.error),
  }),

  ForgotPasswordStep1: new HandlerInfo({
    dev_key: 'forgot_password_step1',
    call_variant: BuiltinSerdeType.object({
      email: BuiltinSerdeType.string,
    }),
    output: BuiltinSerdeType.nullable(BuiltinSerdeType.error),
  }),

  ForgotPasswordStep2: new HandlerInfo({
    dev_key: 'forgot_password_step2',
    call_variant: BuiltinSerdeType.object({
      email: BuiltinSerdeType.string,
      code: BuiltinSerdeType.string,
      newPassword: BuiltinSerdeType.string,
    }),
    output: BuiltinSerdeType.nullable(BuiltinSerdeType.error),
  }),
};

export const AuthFetcher = FetcherGenerator(PATH, Handlers);

export default Handlers;
