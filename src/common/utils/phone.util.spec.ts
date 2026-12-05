import { BadRequestException } from '@nestjs/common';
import { normalizePhoneToE164 } from './phone.util';

describe('normalizePhoneToE164', () => {
  it('normalizes Nigerian local numbers', () => {
    expect(normalizePhoneToE164('08012345678')).toBe('+2348012345678');
  });

  it('accepts already-E.164 values', () => {
    expect(normalizePhoneToE164('+2348012345678')).toBe('+2348012345678');
  });

  it('rejects invalid numbers', () => {
    expect(() => normalizePhoneToE164('123')).toThrow(BadRequestException);
  });
});
