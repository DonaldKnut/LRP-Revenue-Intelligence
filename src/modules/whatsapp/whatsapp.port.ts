export const WHATSAPP_PORT = Symbol('WHATSAPP_PORT');

/**
 * Outbound WhatsApp sender. Keeps the Meta Cloud API (or a stub) behind a port
 * so the bot logic stays provider-agnostic and secrets never leave the server.
 */
export interface WhatsAppPort {
  readonly providerName: string;
  isConfigured(): boolean;
  sendText(toE164: string, body: string): Promise<void>;
}
