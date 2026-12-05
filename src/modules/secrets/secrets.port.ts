export const SECRETS_PORT = Symbol('SECRETS_PORT');

export interface SecretsPort {
  getSecret(key: string): Promise<string | undefined>;
}