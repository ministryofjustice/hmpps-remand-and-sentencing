import type { CourtCase as PageCourtCaseContent } from '../@types/remandAndSentencingApi'
import RemandAndSentencingSummariserApiClient from '../data/remandAndSentencingSummariserApiClient'
import CourtCaseSummariserService, { SUMMARY_BEING_PREPARED_TEXT } from './courtCaseSummariserService'

describe('CourtCaseSummariserService', () => {
  const sampleCourtCase = {
    courtCaseUuid: '11111111-1111-4111-8111-111111111111',
    prisonerId: 'A1234AB',
    status: 'ACTIVE',
    appearances: [],
  } as PageCourtCaseContent

  let apiClient: jest.Mocked<RemandAndSentencingSummariserApiClient>
  let service: CourtCaseSummariserService

  beforeEach(() => {
    apiClient = {
      summariseCourtCase: jest.fn(),
      summarisePrisonerCourtCases: jest.fn(),
    } as unknown as jest.Mocked<RemandAndSentencingSummariserApiClient>
    service = new CourtCaseSummariserService(apiClient)
  })

  it('returns the summary text when summariser succeeds (200)', async () => {
    apiClient.summariseCourtCase.mockResolvedValue({
      status: 'READY',
      courtCaseUuid: sampleCourtCase.courtCaseUuid,
      summary: '2 hearings, 3 offences and 1 active sentence starting 14 January 2025.',
      generatedAt: '2026-06-01T10:00:00Z',
      generationMode: 'LLM',
      fromCache: false,
    })

    const result = await service.getCourtCaseSummary(
      sampleCourtCase,
      'user1',
      { SHFCRN: 'Sheffield Crown Court' },
      { TH68010: 'Theft' },
    )

    expect(apiClient.summariseCourtCase).toHaveBeenCalledWith(
      sampleCourtCase,
      'user1',
      { SHFCRN: 'Sheffield Crown Court' },
      { TH68010: 'Theft' },
    )
    expect(result).toEqual({
      status: 'READY',
      text: '2 hearings, 3 offences and 1 active sentence starting 14 January 2025.',
      html: '<strong>2 hearings</strong>, <strong>3 offences</strong> and <strong>1 active sentence</strong> starting <strong>14 January 2025</strong>.',
      paragraphsHtml: [
        '<strong>2 hearings</strong>, <strong>3 offences</strong> and <strong>1 active sentence</strong> starting <strong>14 January 2025</strong>.',
      ],
    })
  })

  it('returns preparing message when summariser responds with 202 GENERATING', async () => {
    apiClient.summariseCourtCase.mockResolvedValue({ status: 'GENERATING' })

    const result = await service.getCourtCaseSummary(sampleCourtCase, 'user1')

    expect(result).toEqual({
      status: 'GENERATING',
      text: SUMMARY_BEING_PREPARED_TEXT,
    })
  })

  it('returns undefined when summariser fails so the page can render normally', async () => {
    apiClient.summariseCourtCase.mockRejectedValue(new Error('Service unavailable'))

    const result = await service.getCourtCaseSummary(sampleCourtCase, 'user1')

    expect(result).toBeUndefined()
  })

  it('returns undefined when summariser exceeds the timeout', async () => {
    apiClient.summariseCourtCase.mockImplementation(() => new Promise(() => {}))

    const result = await service.getCourtCaseSummary(sampleCourtCase, 'user1', undefined, undefined, 25)

    expect(result).toBeUndefined()
  })

  it('returns formatted multi-paragraph prisoner court cases summary when summariser succeeds (200)', async () => {
    apiClient.summarisePrisonerCourtCases.mockResolvedValue({
      status: 'READY',
      prisonerId: 'A1234AB',
      summary:
        'This person has 2 active court cases.\n\nCase T12345 has 1 active sentence of 2 years and a next hearing on 11/02/2027.',
      summarisedCourtCaseCount: 2,
      totalCourtCaseCount: 2,
      generatedAt: '2026-12-07T10:00:00Z',
      generationMode: 'LLM',
      fromCache: false,
    })

    const result = await service.getPrisonerCourtCasesSummary('A1234AB', 'user1', 2, { '123': ['T12345'] })

    expect(apiClient.summarisePrisonerCourtCases).toHaveBeenCalledWith('A1234AB', 'user1', 2, { '123': ['T12345'] })
    expect(result).toEqual({
      status: 'READY',
      text: 'This person has 2 active court cases.\n\nCase T12345 has 1 active sentence of 2 years and a next hearing on 11/02/2027.',
      html: 'This person has <strong>2 active court cases</strong>.\n\nCase T12345 has <strong>1 active sentence</strong> of <strong>2 years</strong> and a next hearing on <strong>11/02/2027</strong>.',
      paragraphsHtml: [
        'This person has <strong>2 active court cases</strong>.',
        'Case T12345 has <strong>1 active sentence</strong> of <strong>2 years</strong> and a next hearing on <strong>11/02/2027</strong>.',
      ],
    })
  })

  it('returns undefined when prisoner has no individual court case summaries yet (204)', async () => {
    apiClient.summarisePrisonerCourtCases.mockResolvedValue({ status: 'NONE' })

    const result = await service.getPrisonerCourtCasesSummary('A1234AB', 'user1', 2)

    expect(result).toBeUndefined()
  })
})
