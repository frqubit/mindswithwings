import { BuiltinSerdeType } from '../../utils/serde_utils';
import { HandlerInfo, HandlerInfo2 } from '../../utils/handler_utils';
import { FetcherGenerator } from '../../utils/fetcher_utils';
import { LatestVersion as LatestUserInfoVersion } from '../../webdata/user_info';
import {
  EC_ACCOUNT_EXISTS,
  EC_EXPIRED_SESSION,
  EC_INTERNAL_ERROR,
  EC_INVALID_EMAIL,
  EC_INVALID_REGISTERCODE,
  EC_PASSWORD_INCORRECT,
  EC_PASSWORD_POLICY_VIOLATION,
  EC_PASSWORD_RESET_REQUIRED,
  EC_SUCCESS,
  EC_TOO_MANY_REQUESTS,
  serde_error_code,
} from '../../utils/errorcode';

export const PATH = 'auth';

export const SignInCodes = [
  EC_SUCCESS,
  EC_TOO_MANY_REQUESTS,
  EC_PASSWORD_RESET_REQUIRED.__instanceof(),
  EC_PASSWORD_INCORRECT,
  EC_INTERNAL_ERROR,
] as const;

export const RegisterWithCodeCodes = [
  EC_SUCCESS,
  EC_TOO_MANY_REQUESTS,
  EC_INVALID_REGISTERCODE,
  EC_ACCOUNT_EXISTS,
  EC_INTERNAL_ERROR,
] as const;

export const SetPasswordCodes = [
  EC_SUCCESS,
  EC_TOO_MANY_REQUESTS,
  EC_EXPIRED_SESSION,
  EC_PASSWORD_POLICY_VIOLATION,
  EC_INTERNAL_ERROR,
] as const;

export const ForgotPasswordStep1Codes = [
  EC_SUCCESS,
  EC_INTERNAL_ERROR,
  EC_INVALID_EMAIL,
] as const;

export const ForgotPasswordStep2Codes = [
  EC_SUCCESS,
  EC_TOO_MANY_REQUESTS,
  EC_PASSWORD_POLICY_VIOLATION,
  EC_INTERNAL_ERROR,
] as const;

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
    output: serde_error_code(...SignInCodes),
  }),

  SignOut: new HandlerInfo2({
    dev_key: 'sign_out',
    call_variant: 'GET',
    output: BuiltinSerdeType.null,
    error_codes: [],
  }),

  RegisterWithSignupCode: new HandlerInfo({
    dev_key: 'register_with_signup_code',
    call_variant: BuiltinSerdeType.object({
      email: BuiltinSerdeType.string,
      signup_code: BuiltinSerdeType.string,
    }),
    output: serde_error_code(...RegisterWithCodeCodes),
  }),

  // TODO: Put a 3 minute timer on this
  SetPassword: new HandlerInfo({
    dev_key: 'change_password',
    call_variant: BuiltinSerdeType.object({
      email: BuiltinSerdeType.string,
      session: BuiltinSerdeType.string,
      new_password: BuiltinSerdeType.string,
    }),
    output: serde_error_code(...SetPasswordCodes),
  }),

  ForgotPasswordStep1: new HandlerInfo({
    dev_key: 'forgot_password_step1',
    call_variant: BuiltinSerdeType.object({
      email: BuiltinSerdeType.string,
    }),
    output: serde_error_code(...ForgotPasswordStep1Codes),
  }),

  ForgotPasswordStep2: new HandlerInfo({
    dev_key: 'forgot_password_step2',
    call_variant: BuiltinSerdeType.object({
      code: BuiltinSerdeType.string,
      newPassword: BuiltinSerdeType.string,
    }),
    output: serde_error_code(...ForgotPasswordStep2Codes),
  }),
};

export const AuthFetcher = FetcherGenerator(PATH, Handlers);

export default Handlers;
