import { Module } from '@nestjs/common';
import { EBS_PORT } from './ebs.port';
import { StubEbsAdapter } from './stub-ebs.adapter';

@Module({
  providers: [
    StubEbsAdapter,
    { provide: EBS_PORT, useExisting: StubEbsAdapter },
  ],
  exports: [EBS_PORT],
})
export class EbsModule {}