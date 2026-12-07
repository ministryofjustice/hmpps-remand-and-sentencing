import RemandAndSentencingApiClient from '../data/remandAndSentencingApiClient'
import AppealsService from './appealsService'

jest.mock('../data/remandAndSentencingApiClient')

describe('Appeals service', () => {
  let remandAndSentencingApiClient: jest.Mocked<RemandAndSentencingApiClient>
  let appealsService: AppealsService

  beforeEach(() => {
    remandAndSentencingApiClient = {
      getCourtCaseByUuid: jest.fn(),
      hasSentenceVariedChargeOutcomeData: jest.fn(),
    } as unknown as jest.Mocked<RemandAndSentencingApiClient>
    appealsService = new AppealsService(remandAndSentencingApiClient)
  })

  it('should return true when hasSentenceVariedChargeOutcomeData returns true', async () => {
    remandAndSentencingApiClient.hasSentenceVariedChargeOutcomeData.mockResolvedValue(true)

    expect(await appealsService.hasSentenceVariedAppeal('1', 'charge-1', 'foo')).toBe(true)
  })

  it('should return false when hasSentenceVariedChargeOutcomeData returns false', async () => {
    remandAndSentencingApiClient.hasSentenceVariedChargeOutcomeData.mockResolvedValue(false)

    expect(await appealsService.hasSentenceVariedAppeal('1', 'charge-1', 'foo')).toBe(false)
  })

  it('should return false when hasSentenceVariedChargeOutcomeData throws an error', async () => {
    remandAndSentencingApiClient.hasSentenceVariedChargeOutcomeData.mockRejectedValue(new Error('Not Found'))

    expect(await appealsService.hasSentenceVariedAppeal('1', 'charge-1', 'bar')).toBe(false)
  })
})
