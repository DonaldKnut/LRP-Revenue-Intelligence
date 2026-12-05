import { Global, Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AwsSecretsProvider } from './aws-secrets.provider';
import { EnvSecretsProvider } from './env-secrets.provider';
import { SECRETS_PORT } from './secrets.port';

@Global()
@Module({
  providers: [
    EnvSecretsProvider,
    AwsSecretsProvider,
    {
      provide: SECRETS_PORT,
      inject: [ConfigService, EnvSecretsProvider, AwsSecretsProvider],
      useFactory: (
        config: ConfigService,
        env: EnvSecretsProvider,
        aws: AwsSecretsProvider,
      ) => {
        const provider = config.get<string>('secrets.provider') ?? 'env';
        return provider === 'aws' ? aws : env;
      },
    },
  ],
  exports: [SECRETS_PORT],
})
export class SecretsModule {}