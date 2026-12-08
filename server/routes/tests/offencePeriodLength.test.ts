import type { Express } from 'express'
import * as cheerio from 'cheerio'
import request from 'supertest'
import { appWithAllRoutes, defaultServices } from '../testutils/appSetup'

let app: Express

beforeEach(() => {
  app = appWithAllRoutes({})
})

afterEach(() => {
  jest.resetAllMocks()
})

describe('GET Offence period length', () => {
  it('should render page on new journey', () => {
    defaultServices.offenceService.getSessionOffence.mockReturnValue({
      chargeUuid: '1',
      sentence: {
        sentenceUuid: '2',
        periodLengths: [],
      },
    })
    return request(app)
      .get(
        '/person/A1234AB/add-court-case/0/add-court-appearance/0/offences/0/period-length?periodLengthType=SENTENCE_LENGTH',
      )
      .expect('Content-Type', /html/)
      .expect(res => {
        const $ = cheerio.load(res.text)
        const prisonerBanner = $('.mini-profile').text()
        expect(prisonerBanner).toContain('Meza, Cormac')
        expect(prisonerBanner).toContain('A1234AB')
        expect(prisonerBanner).toContain('EstablishmentHMP Bedford')
        expect(prisonerBanner).toContain('Cell numberCELL-1')
        const continueButton = $('[data-qa=continue-button]').text()
        expect(continueButton).toContain('Continue')
        expect($('[data-qa=sentence-varied-banner]').length).toBe(0)
      })
  })

  describe('sentence varied banner', () => {
    const url =
      '/person/A1234AB/edit-court-case/3fa85f64-5717-4562-b3fc-2c963f66afa6/edit-court-appearance/0/offences/0/period-length'

    beforeEach(() => {
      defaultServices.offenceService.getSessionOffence.mockReturnValue({
        chargeUuid: '1',
        sentence: { sentenceUuid: '2', periodLengths: [] },
      })
    })

    it.each([
      ['SENTENCE_LENGTH', 'sentence length'],
      ['CUSTODIAL_TERM', 'custodial term'],
      ['LICENCE_PERIOD', 'licence period'],
      ['TARIFF_LENGTH', 'tariff length'],
      ['TERM_LENGTH', 'term length'],
    ])(
      'should show the banner on %s when appealsService#showImportantInformation returns true',
      (periodLengthType, heading) => {
        defaultServices.appealsService.showImportantInformation.mockResolvedValue(true)
        return request(app)
          .get(`${url}?periodLengthType=${periodLengthType}`)
          .expect(res => {
            const $ = cheerio.load(res.text)
            expect($('[data-qa=sentence-varied-banner]').text()).toContain('Important')
            expect($('[data-qa=sentence-varied-banner]').text()).toContain(
              `If you are updating the ${heading} because an appeal outcome is varied, you may need to manually update the calculated release dates.`,
            )
            expect(defaultServices.appealsService.showImportantInformation).toHaveBeenCalledWith(
              true,
              '3fa85f64-5717-4562-b3fc-2c963f66afa6',
              '0',
              periodLengthType,
              'user1',
            )
          })
      },
    )

    it.each(['SENTENCE_LENGTH', 'CUSTODIAL_TERM', 'LICENCE_PERIOD', 'TARIFF_LENGTH', 'TERM_LENGTH'])(
      'should not show the banner on %s when appealsService#showImportantInformation returns false',
      periodLength => {
        defaultServices.appealsService.showImportantInformation.mockResolvedValue(false)
        return request(app)
          .get(`${url}?periodLengthType=${periodLength}`)
          .expect(res => {
            expect(cheerio.load(res.text)('[data-qa=sentence-varied-banner]').length).toBe(0)
          })
      },
    )
  })
})
