import { generatePayeProfileId, sha256 } from './crypto.util';

describe('crypto utils', () => {
  it('hashes consistently', () => {
    expect(sha256('abc')).toBe(sha256('abc'));
    expect(sha256('abc')).not.toBe(sha256('abcd'));
  });

  it('generates provisional PAYE profile IDs', () => {
    const id = generatePayeProfileId('LRP-PAYE');
    expect(id).toMatch(/^LRP-PAYE-\d{4}-[A-F0-9]{8}$/);
  });
});
