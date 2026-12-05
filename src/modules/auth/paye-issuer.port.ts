export const PAYE_ISSUER_PORT = Symbol('PAYE_ISSUER_PORT');

/**
 * Integration point for an authorized PAYE issuing system.
 * Default implementation issues internal system profile IDs only.
 */
export interface PayeIssuerPort {
  issueProfileId(userId: string): Promise<{
    profileId: string;
    issuerMode: string;
    externalIssuerRef: string | null;
  }>;
}