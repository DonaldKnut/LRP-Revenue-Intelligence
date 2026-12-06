import {
  isPayeProfileQuestion,
  isPersonalOrRecordDrivenQuestion,
  normalizeAnalyticsQuestion,
} from './question-normalize';

describe('normalizeAnalyticsQuestion', () => {
  it('corrects payeeid / payeid to LRP PAYE Profile ID', () => {
    const { normalized, notes } = normalizeAnalyticsQuestion(
      'can i generate my payeid',
    );
    expect(normalized.toLowerCase()).toContain('lrp paye profile id');
    expect(notes.some((n) => /paye profile id/i.test(n))).toBe(true);
    expect(notes.join(' ').toLowerCase()).toMatch(/thanks|happy|help|took that/);
  });

  it('detects PAYE profile questions', () => {
    expect(isPayeProfileQuestion('can i generate my payeid')).toBe(true);
    expect(isPayeProfileQuestion('what is my LRP PAYE Profile ID')).toBe(true);
    expect(isPayeProfileQuestion('total revenue last month')).toBe(false);
  });

  it('flags personal / record-driven asks for guest auth', () => {
    expect(isPersonalOrRecordDrivenQuestion('show me my records')).toBe(true);
    expect(isPersonalOrRecordDrivenQuestion('lookup taxpayer by phone')).toBe(
      true,
    );
    expect(isPersonalOrRecordDrivenQuestion('can i generate my payeid')).toBe(
      true,
    );
    expect(
      isPersonalOrRecordDrivenQuestion('total revenue last month by LGA'),
    ).toBe(false);
    expect(isPersonalOrRecordDrivenQuestion('how do I pay my tax')).toBe(false);
  });
});
