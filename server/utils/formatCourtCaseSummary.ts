const escapeHtml = (input: string): string =>
  input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')

const MONTHS =
  'January|February|March|April|May|June|July|August|September|October|November|December|' +
  'Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec'

const DURATION_UNIT = '(?:years?|months?|weeks?|days?)'

// Single non-overlapping pass highlighting dates, sentence lengths, and key counts.
const KEY_DETAIL_REGEX = new RegExp(
  [
    // UK prose dates (e.g. 14 January 2025, 3rd Jun 2025)
    `\\b\\d{1,2}(?:st|nd|rd|th)?\\s+(?:${MONTHS})\\.?\\s+\\d{4}\\b`,
    // Month-first prose dates (e.g. January 14, 2025)
    `\\b(?:${MONTHS})\\.?\\s+\\d{1,2}(?:st|nd|rd|th)?,?\\s+\\d{4}\\b`,
    // ISO dates (e.g. 2025-01-14)
    `\\b\\d{4}-\\d{2}-\\d{2}\\b`,
    // UK slash dates (e.g. 14/01/2025)
    `\\b\\d{1,2}/\\d{1,2}/\\d{4}\\b`,
    // Sentence lengths (e.g. 2 years 6 months, 1 year and 3 months, 12 weeks)
    `\\b\\d+\\s+${DURATION_UNIT}(?:(?:,\\s*|\\s+and\\s+|\\s+)\\d+\\s+${DURATION_UNIT})*\\b`,
    // Key counts (e.g. 5 hearings, 15 offences, 2 active sentences, 3 court cases), excluding "of N court cases"
    `(?<!\\bof\\s)\\b\\d+\\s+(?:inactive\\s+or\\s+merged\\s+|active\\s+|inactive\\s+|sentencing\\s+|non-sentencing\\s+|remand\\s+|appeal\\s+|breach\\s+|recalled\\s+|merged\\s+)?(?:court\\s+cases?|cases?|hearings?|appearances?|offences?|charges?|sentences?|sentencing|non-sentencing|appeals?|breaches?)\\b`,
  ].join('|'),
  'gi',
)

export default function formatCourtCaseSummaryHtml(plainText: string): string {
  const escaped = escapeHtml(plainText)
  return escaped.replace(KEY_DETAIL_REGEX, match => `<strong>${match}</strong>`)
}

export function formatSummaryParagraphsHtml(plainText: string): string[] {
  return plainText
    .split(/\r?\n+/)
    .map(paragraph => paragraph.trim())
    .filter(paragraph => paragraph.length > 0)
    .map(paragraph => formatCourtCaseSummaryHtml(paragraph))
}
