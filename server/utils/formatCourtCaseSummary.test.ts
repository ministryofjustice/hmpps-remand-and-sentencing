import formatCourtCaseSummaryHtml from './formatCourtCaseSummary'

describe('formatCourtCaseSummaryHtml', () => {
  it('bolds counts, dates, and sentence lengths without nested strong tags', () => {
    const input =
      '2 hearings (1 sentencing, 1 non-sentencing), 15 offences and 2 active sentences, starting 14 January 2025. ' +
      'Latest hearing at Sheffield Crown Court on 3 June 2025 (Imprisonment), overall sentence length 2 years 6 months.'

    const result = formatCourtCaseSummaryHtml(input)

    expect(result).toBe(
      '<strong>2 hearings</strong> (<strong>1 sentencing</strong>, <strong>1 non-sentencing</strong>), ' +
        '<strong>15 offences</strong> and <strong>2 active sentences</strong>, starting <strong>14 January 2025</strong>. ' +
        'Latest hearing at Sheffield Crown Court on <strong>3 June 2025</strong> (Imprisonment), ' +
        'overall sentence length <strong>2 years 6 months</strong>.',
    )
  })

  it('bolds ISO and UK slash dates as well as appeal, breach, and inactive sentence counts', () => {
    const input = '4 hearings (1 appeal, 2 breaches) from 2024-03-10 to 20/02/2025 with 1 inactive sentence.'

    const result = formatCourtCaseSummaryHtml(input)

    expect(result).toContain('<strong>4 hearings</strong>')
    expect(result).toContain('<strong>1 appeal</strong>')
    expect(result).toContain('<strong>2 breaches</strong>')
    expect(result).toContain('<strong>2024-03-10</strong>')
    expect(result).toContain('<strong>20/02/2025</strong>')
    expect(result).toContain('<strong>1 inactive sentence</strong>')
  })

  it('escapes HTML characters before applying bold formatting to prevent XSS', () => {
    const malicious = '<script>alert("xss")</script> 2 hearings on 14 January 2025 & <img src=x>'

    const result = formatCourtCaseSummaryHtml(malicious)

    expect(result).not.toContain('<script>')
    expect(result).not.toContain('<img')
    expect(result).toContain('&lt;script&gt;alert(&quot;xss&quot;)&lt;/script&gt;')
    expect(result).toContain('<strong>2 hearings</strong>')
    expect(result).toContain('<strong>14 January 2025</strong>')
    expect(result).toContain('&amp;')
  })

  it('does not bold the total inside partial coverage prefixes like Across the 4 of 31 court cases summarised so far', () => {
    const input =
      'Across the 4 of 31 court cases summarised so far, this person has 4 active court cases, covering 7 hearings, 14 offences, and 8 active sentences, with 1 recalled case.'

    const result = formatCourtCaseSummaryHtml(input)

    expect(result).toBe(
      'Across the 4 of 31 court cases summarised so far, this person has <strong>4 active court cases</strong>, covering ' +
        '<strong>7 hearings</strong>, <strong>14 offences</strong>, and <strong>8 active sentences</strong>, with ' +
        '<strong>1 recalled case</strong>.',
    )
  })
})
