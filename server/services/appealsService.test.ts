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

    it('should not show for other period length types', async () => {
      remandAndSentencingApiClient.hasSentenceVariedChargeOutcomeData.mockResolvedValue(true)

      expect(
        await appealsService.showImportantInformation(true, '1', 'charge-1', 'OVERALL_SENTENCE_LENGTH', 'foo'),
      ).toBe(false)
    })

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
