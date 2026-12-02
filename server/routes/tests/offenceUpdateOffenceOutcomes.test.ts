import type { Express } from 'express'
import * as cheerio from 'cheerio'
import request from 'supertest'
import config from '../../config'
import { appWithAllRoutes, defaultServices } from '../testutils/appSetup'

let app: Express
const originalApplyOutcomeToMultipleOffences = config.featureToggles.applyOutcomeToMultipleOffences

beforeEach(() => {
  app = appWithAllRoutes({})
})

afterEach(() => {
  config.featureToggles.applyOutcomeToMultipleOffences = originalApplyOutcomeToMultipleOffences
  jest.resetAllMocks()
})

describe('GET Update offence outcomes', () => {
  it('should render page on repeat journey', () => {
    defaultServices.courtAppearanceService.getSessionCourtAppearance.mockReturnValue({
      appearanceUuid: '1',
      offences: [],
      periodLengths: [
        {
          uuid: '2',
          years: '4',
          months: '5',
          weeks: '3',
          days: '2',
          periodOrder: ['years', 'months', 'weeks', 'days'],
          periodLengthType: 'OVERALL_SENTENCE_LENGTH',
          isAlternative: false,
        },
      ],
      hasOverallSentenceLength: 'true',
    })
    defaultServices.remandAndSentencingService.getConsecutiveToDetails.mockResolvedValue({ sentences: [] })
    defaultServices.manageOffencesService.getOffenceMap.mockResolvedValue({})
    defaultServices.refDataService.getSentenceTypeMap.mockResolvedValue({})
    defaultServices.refDataService.getChargeOutcomeMap.mockResolvedValue({})
    defaultServices.calculateReleaseDatesService.compareOverallSentenceLength.mockResolvedValue({
      custodialLength: { years: 0, months: 0, weeks: 0, days: 0 },
      custodialLengthMatches: false,
    })
    defaultServices.courtRegisterService.getCourtMap.mockResolvedValue({})
    defaultServices.courtAppearanceService.getOverallCustodialSentenceLength.mockReturnValue({
      uuid: '2',
      years: '4',
      months: '5',
      weeks: '3',
      days: '2',
      periodOrder: ['years', 'months', 'weeks', 'days'],
      periodLengthType: 'OVERALL_SENTENCE_LENGTH',
      isAlternative: false,
    })
    return request(app)
      .get('/person/A1234AB/edit-court-case/0/add-court-appearance/0/update-offence-outcomes')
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
        expect($('[data-qa="overallSentenceLengthComparison"]').length).toBeGreaterThan(0)
      })
  })

  it.each([
    { featureEnabled: false, alreadyUpdated: false, description: 'the feature is off' },
    { featureEnabled: true, alreadyUpdated: true, description: 'an outcome has already been updated' },
  ])('links directly to the individual outcome page when $description', async ({ featureEnabled, alreadyUpdated }) => {
    config.featureToggles.applyOutcomeToMultipleOffences = featureEnabled
    defaultServices.courtAppearanceService.getSessionCourtAppearance.mockReturnValue({
      appearanceUuid: '1',
      offences: [
        { chargeUuid: '1', offenceCode: 'O1' },
        { chargeUuid: '2', offenceCode: 'O1' },
        ...(alreadyUpdated ? [{ chargeUuid: '3', offenceCode: 'O1', outcomeUuid: '3', updatedOutcome: true }] : []),
      ],
    })
    defaultServices.remandAndSentencingService.getConsecutiveToDetails.mockResolvedValue({ sentences: [] })
    defaultServices.manageOffencesService.getOffenceMap.mockResolvedValue({ O1: 'Offence name' })
    defaultServices.refDataService.getSentenceTypeMap.mockResolvedValue({})
    defaultServices.refDataService.getChargeOutcomeMap.mockResolvedValue({
      '3': {
        outcomeUuid: '3',
        outcomeName: 'Outcome name',
        displayOrder: 1,
        dispositionCode: 'FINAL',
        nomisCode: '56',
        outcomeType: 'NON_CUSTODIAL',
        status: 'ACTIVE',
      },
    })
    defaultServices.courtRegisterService.getCourtMap.mockResolvedValue({})

    const res = await request(app)
      .get('/person/A1234AB/edit-court-case/0/add-court-appearance/0/update-offence-outcomes')
      .expect(200)
    const $ = cheerio.load(res.text)
    expect($('[data-qa="update-outcome-link-1"]').attr('href')).toBe(
      '/person/A1234AB/edit-court-case/0/add-court-appearance/0/offences/1/update-offence-outcome?backTo=updateOffenceOutcomes',
    )
    expect($('[data-qa="update-outcome-link-2"]').attr('href')).toBe(
      '/person/A1234AB/edit-court-case/0/add-court-appearance/0/offences/2/update-offence-outcome?backTo=updateOffenceOutcomes',
    )
  })
})
