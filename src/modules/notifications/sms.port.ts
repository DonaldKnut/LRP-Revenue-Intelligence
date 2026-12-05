export const SMS_PORT = Symbol('SMS_PORT');

export interface SmsPort {
  sendOtp(phoneE164: string, message: string): Promise<void>;
}