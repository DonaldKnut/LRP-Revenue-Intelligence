import { BadRequestException } from '@nestjs/common';
import { parsePhoneNumberFromString } from 'libphonenumber-js';

/**
 * Normalize a phone number to E.164. Default region NG for local input.
 */
export function normalizePhoneToE164(
  raw: string,
  defaultCountry: 'NG' | 'US' | 'GB' = 'NG',
): string {
  const phone = parsePhoneNumberFromString(raw, defaultCountry);
  if (!phone || !phone.isValid()) {
    throw new BadRequestException('Invalid phone number');
  }
  return phone.format('E.164');
}