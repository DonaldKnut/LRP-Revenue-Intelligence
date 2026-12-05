import { Injectable } from '@nestjs/common';
import { EbsPort } from './ebs.port';

@Injectable()
export class StubEbsAdapter implements EbsPort {
  readonly adapterName = 'stub';

  async healthCheck() {
    return { ok: true, detail: 'Stub EBS adapter — configure EBS_ADAPTER for production' };
  }

  async pullIncremental(since: Date) {
    return { records: 0, asOf: since };
  }
}