import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { SecretsPort } from './secrets.port';

/**
 * Production integration point for AWS Secrets Manager.
 * Loads named secrets; values are never logged.
 * Wire the AWS SDK here when deploying to AWS.
 */
@Injectable()
export class AwsSecretsProvider implements SecretsPort {
  private readonly logger = new Logger(AwsSecretsProvider.name);
  private cache = new Map<string, string>();

  constructor(private readonly config: ConfigService) {}

  async getSecret(key: string): Promise<string | undefined> {
    if (this.cache.has(key)) {
      return this.cache.get(key);
    }

    // Placeholder: inject @aws-sdk/client-secrets-manager in production.
    this.logger.warn(
      `AwsSecretsProvider stub used for key=${key}. Configure AWS SDK for production.`,
    );
    const fromEnv = process.env[key];
    if (fromEnv) {
      this.cache.set(key, fromEnv);
    }
    return fromEnv;
  }
}