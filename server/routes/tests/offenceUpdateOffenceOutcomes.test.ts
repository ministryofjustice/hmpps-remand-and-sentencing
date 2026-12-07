import type { Express } from 'express'
import * as cheerio from 'cheerio'
import request from 'supertest'
import config from '../../config'
import { appWithAllRoutes, defaultServices } from '../testutils/appSetup'

let app: Express
const originalApplyOutcomeToMultipleOffences = config.featureToggles.applyOutcomeToMultipleOffences
const originalChargeValue = config.featureToggles.chargeValue

beforeEach(() => {
  app = appWithAllRoutes({})
})

afterEach(() => {
  config.featureToggles.applyOutcomeToMultipleOffences = originalApplyOutcomeToMultipleOffences
  config.featureToggles.chargeValue = originalChargeValue
  jest.resetAllMocks()
})

describe('GET Which offences does the new outcome apply to', () => {
  const url = '/person/A1234AB/edit-court-case/0/add-court-appearance/0/offences/1/which-offences-outcome-applies-to'

  beforeEach(() => {
    defaultServices.courtAppearanceService.getSessionCourtAppearance.mockReturnValue({
      appearanceUuid: '1',
      offences: [
        { chargeUuid: '1', offenceCode: 'TH68010', offenceValue: 99.9 },
        { chargeUuid: '2', offenceCode: 'TH68010', offenceValue: 0 },
        { chargeUuid: '3', offenceCode: 'TH68010', offenceValue: -1 },
        { chargeUuid: '4', offenceCode: 'TH68010' },
        { chargeUuid: '5', offenceCode: 'TH68010', outcomeUuid: '5', updatedOutcome: true },
      ],
    })
    defaultServices.manageOffencesService.getOffenceMap.mockResolvedValue({ TH68010: 'A theft offence' })
    defaultServices.offenceService.getOutcomeUpdateChargeUuids.mockReturnValue([])
  })

  it('displays available values and locks the originally selected offence', async () => {
    config.featureToggles.applyOutcomeToMultipleOffences = true
    config.featureToggles.chargeValue = true
    const res = await request(app).get(`${url}?backTo=updateOffenceOutcomes`).expect(200)
    const $ = cheerio.load(res.text)
    const firstOffence = $('input[type="checkbox"][value="1"]')

    expect(firstOffence.is(':checked')).toBe(true)
    expect(firstOffence.is(':disabled')).toBe(true)
    expect(firstOffence.parent().text()).toContain('Value - £99.90')
    expect($('input[type="hidden"][name="offenceChargeUuids"]').val()).toBe('1')
    expect($('input[type="checkbox"][value="2"]').parent().text()).toContain('Value - £0')
    expect($('input[type="checkbox"][value="3"]').parent().text()).not.toContain('Value -')
    expect($('input[type="checkbox"][value="4"]').parent().text()).not.toContain('Value -')
    expect($('input[type="checkbox"][value="5"]').length).toBe(0)
  })

  it.each([
    { bulkFlag: false, valueFlag: true, backTo: 'updateOffenceOutcomes' },
    { bulkFlag: true, valueFlag: false, backTo: 'updateOffenceOutcomes' },
    { bulkFlag: true, valueFlag: true, backTo: 'reviewOffences' },
  ])('does not display values outside the enabled sentencing journey', async ({ bulkFlag, valueFlag, backTo }) => {
    config.featureToggles.applyOutcomeToMultipleOffences = bulkFlag
    config.featureToggles.chargeValue = valueFlag
    const res = await request(app).get(`${url}?backTo=${backTo}`).expect(200)
    const $ = cheerio.load(res.text)

    expect($('input[type="checkbox"][value="1"]').parent().text()).not.toContain('Value -')
  })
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
