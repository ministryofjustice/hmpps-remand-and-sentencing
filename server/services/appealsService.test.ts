import RemandAndSentencingApiClient from '../data/remandAndSentencingApiClient'
import AppealsService from './appealsService'
import { CourtCase } from '../@types/remandAndSentencingApi'
import { SENTENCE_VARIED_OUTCOME_UUID } from '../utils/constants'

jest.mock('../data/remandAndSentencingApiClient')

describe('Appeals service', () => {
  let remandAndSentencingApiClient: jest.Mocked<RemandAndSentencingApiClient>
  let appealsService: AppealsService

  beforeEach(() => {
    remandAndSentencingApiClient = {
      getCourtCaseByUuid: jest.fn(),
    } as unknown as jest.Mocked<RemandAndSentencingApiClient>
    appealsService = new AppealsService(remandAndSentencingApiClient)
  })

  it('should return true when this court case contains an appeal with a sentence varied outcome', async () => {
    remandAndSentencingApiClient.getCourtCaseByUuid.mockResolvedValue({
      prisonerId: 'A1234AB',
      courtCaseUuid: '1',
      status: 'ACTIVE',
      appearances: [
        {
          warrantType: 'APPEAL',
          outcome: { relatedChargeOutcomeUuid: SENTENCE_VARIED_OUTCOME_UUID },
        },
      ],
    } as CourtCase)

    const result = await appealsService.hasSentenceVariedAppeal('edit-court-case', 'foo')

    expect(result).toBe(true)
  })

  it('should return false when there is no sentence varied appeal', async () => {
    remandAndSentencingApiClient.getCourtCaseByUuid.mockResolvedValue({
      prisonerId: 'A1234AC',
      courtCaseUuid: '2',
      status: 'ACTIVE',
      appearances: [
        {
          warrantType: 'SENTENCING',
          outcome: { relatedChargeOutcomeUuid: 'other' },
        },
      ],
    } as CourtCase)

    const result = await appealsService.hasSentenceVariedAppeal('edit-court-case', 'bar')

    expect(result).toBe(false)
  })

  it('should return false when the court case cannot be retrieved', async () => {
    remandAndSentencingApiClient.getCourtCaseByUuid.mockRejectedValue(new Error('Not Found'))

    const result = await appealsService.hasSentenceVariedAppeal('edit-court-case', 'bar')

    expect(result).toBe(false)
  })
})
