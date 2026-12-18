import RemandAndSentencingApiClient from '../data/remandAndSentencingApiClient'
import AppealsService from './appealsService'
import CourtAppearanceService from './courtAppearanceService'

jest.mock('../data/remandAndSentencingApiClient')
jest.mock('./courtAppearanceService')

describe('Appeals service', () => {
  let remandAndSentencingApiClient: jest.Mocked<RemandAndSentencingApiClient>
  let courtAppearanceService: jest.Mocked<CourtAppearanceService>
  let appealsService: AppealsService

  beforeEach(() => {
    remandAndSentencingApiClient = {
      getCourtCaseByUuid: jest.fn(),
      hasSentenceVariedChargeOutcomeData: jest.fn(),
    } as unknown as jest.Mocked<RemandAndSentencingApiClient>
    courtAppearanceService = new CourtAppearanceService(null, null) as jest.Mocked<CourtAppearanceService>
    appealsService = new AppealsService(remandAndSentencingApiClient, courtAppearanceService)
  })

  describe('showImportantInformation', () => {
    it.each(['SENTENCE_LENGTH', 'CUSTODIAL_TERM', 'LICENCE_PERIOD', 'TARIFF_LENGTH', 'TERM_LENGTH'])(
      'should show for %s on the edit journey when the charge has a sentence varied outcome',
      async periodLengthType => {
        remandAndSentencingApiClient.hasSentenceVariedChargeOutcomeData.mockResolvedValue(true)

        expect(await appealsService.showImportantInformation(true, '1', 'charge-1', periodLengthType, 'foo')).toBe(true)
        expect(remandAndSentencingApiClient.hasSentenceVariedChargeOutcomeData).toHaveBeenCalledWith(
          '1',
          'charge-1',
          'foo',
        )
      },
    )

    it('should not show when the charge has no sentence varied outcome', async () => {
      remandAndSentencingApiClient.hasSentenceVariedChargeOutcomeData.mockResolvedValue(false)

      expect(await appealsService.showImportantInformation(true, '1', 'charge-1', 'SENTENCE_LENGTH', 'foo')).toBe(false)
    })

    it('should not show when hasSentenceVariedChargeOutcomeData throws an error', async () => {
      remandAndSentencingApiClient.hasSentenceVariedChargeOutcomeData.mockRejectedValue(new Error('Not Found'))

      expect(await appealsService.showImportantInformation(true, '1', 'charge-1', 'TARIFF_LENGTH', 'foo')).toBe(false)
    })

    it('should not show or call the API outside the edit journey', async () => {
      expect(await appealsService.showImportantInformation(false, '1', 'charge-1', 'SENTENCE_LENGTH', 'foo')).toBe(
        false,
      )
      expect(remandAndSentencingApiClient.hasSentenceVariedChargeOutcomeData).not.toHaveBeenCalled()
    })
  })
})
