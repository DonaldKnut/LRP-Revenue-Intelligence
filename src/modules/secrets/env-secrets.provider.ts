import { Injectable } from '@nestjs/common';
import { SecretsPort } from './secrets.port';

@Injectable()
export class EnvSecretsProvider implements SecretsPort {
  async getSecret(key: string): Promise<string | undefined> {
    return process.env[key];
  }
}