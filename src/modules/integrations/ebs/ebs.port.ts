export const EBS_PORT = Symbol('EBS_PORT');

/**
 * Replaceable adapter for an external billing/source system ("EBS").
 * Meaning of EBS is intentionally unspecified until LRP defines it.
 */
export interface EbsPort {
  readonly adapterName: string;
  healthCheck(): Promise<{ ok: boolean; detail?: string }>;
  pullIncremental?(since: Date): Promise<{ records: number; asOf: Date }>;
}