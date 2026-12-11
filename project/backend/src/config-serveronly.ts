import site_config_json from './site-config.json';

export const FORCE_COGNITO = 'FORCE_COGNITO' in process.env;
export const COGNITO_SECRETS_NAME = 'prod/MindsWithWings/Cognito';
