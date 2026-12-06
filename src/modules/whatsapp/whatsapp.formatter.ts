import type { ChatAnswer } from '../analytics/chat/chat.service';

/**
 * Convert the rich chat answer into compact, WhatsApp-friendly plain text.
 * WhatsApp renders only basic formatting, so markdown markers are stripped and
 * the body is trimmed to the 4096-character message limit.
 */
export function formatWhatsAppReply(answer: ChatAnswer): string {
  const parts: string[] = [];

  const primary =
    answer.explanation ??
    answer.message ??
    answer.clarificationQuestion ??
    'I could not answer that yet. Try asking about PAYE, VAT, or your agency revenue.';
  parts.push(primary.trim());

  if (answer.metricId) {
    const row = answer.result?.rows?.[0];
    const facts: string[] = [`Metric: ${answer.metricId}`];
    if (answer.timeRange) {
      facts.push(`Period: ${answer.timeRange.startDate} to ${answer.timeRange.endDate}`);
    }
    if (row && typeof row.totalRevenue === 'number') {
      facts.push(`Total: ${row.totalRevenue.toLocaleString('en-NG')}`);
    }
    if (row && typeof row.collectionCount === 'number') {
      facts.push(`Collections: ${row.collectionCount}`);
    }
    if (answer.dataSource?.label) facts.push(`Source: ${answer.dataSource.label}`);
    if (answer.disclosure?.suppressedForDisclosure) {
      facts.push('Hidden for disclosure threshold');
    }
    parts.push(facts.join('  •  '));
  }

  if (answer.caveats?.length) {
    parts.push(`Note: ${answer.caveats[0]}`);
  }

  if (answer.requiresAuth) {
    parts.push('Sign in to the LRP app to continue.');
  }

  const externalLinks = (answer.links ?? []).filter((l) =>
    l.href.startsWith('http'),
  );
  if (externalLinks.length) {
    parts.push(
      externalLinks
        .slice(0, 2)
        .map((l) => `${l.label}: ${l.href}`)
        .join('\n'),
    );
  }

  let text = parts.filter(Boolean).join('\n\n');
  text = text
    .replace(/^#{1,6}\s*/gm, '')
    .replace(/\*\*(.*?)\*\*/g, '$1')
    .replace(/`(.*?)`/g, '$1');

  return text.length > 4000 ? `${text.slice(0, 3990)}…` : text;
}
