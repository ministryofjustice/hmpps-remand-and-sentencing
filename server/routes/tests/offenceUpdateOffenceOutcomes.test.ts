import type { Express } from 'express'
import type { Offence } from 'models'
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

  it.each([true, false])(
    'groups pending bulk sentences correctly when the feature flag is %s',
    async featureEnabled => {
      config.featureToggles.applyOutcomeToMultipleOffences = featureEnabled
      defaultServices.courtAppearanceService.getSessionCourtAppearance.mockReturnValue({
        appearanceUuid: '1',
        warrantType: 'SENTENCING',
        offences: [
          {
            chargeUuid: '1',
            offenceCode: 'O1',
            outcomeUuid: 'custodial',
            updatedOutcome: true,
            bulkOutcomeSentenceNeedsUpdate: true,
            sentence: { sentenceUuid: 'sentence-1' },
          },
          { chargeUuid: '2', offenceCode: 'O1', outcomeUuid: 'noncustodial', updatedOutcome: true },
          { chargeUuid: '3', offenceCode: 'O1', outcomeUuid: 'old' },
          {
            chargeUuid: '4',
            offenceCode: 'O1',
            outcomeUuid: 'custodial',
            updatedOutcome: true,
            sentence: { sentenceUuid: 'sentence-4' },
          },
        ],
      })
      defaultServices.remandAndSentencingService.getConsecutiveToDetails.mockResolvedValue({ sentences: [] })
      defaultServices.manageOffencesService.getOffenceMap.mockResolvedValue({ O1: 'Offence name' })
      defaultServices.refDataService.getSentenceTypeMap.mockResolvedValue({})
      defaultServices.refDataService.getChargeOutcomeMap.mockResolvedValue({
        custodial: {
          outcomeUuid: 'custodial',
          outcomeName: 'Imprisonment',
          outcomeType: 'SENTENCING',
          displayOrder: 1,
          dispositionCode: 'FINAL',
          nomisCode: '1',
          status: 'ACTIVE',
        },
        noncustodial: {
          outcomeUuid: 'noncustodial',
          outcomeName: 'Fine',
          outcomeType: 'NON_CUSTODIAL',
          displayOrder: 2,
          dispositionCode: 'FINAL',
          nomisCode: '2',
          status: 'ACTIVE',
        },
      })
      defaultServices.courtRegisterService.getCourtMap.mockResolvedValue({})

      const res = await request(app)
        .get('/person/A1234AB/edit-court-case/0/add-court-appearance/0/update-offence-outcomes')
        .expect(200)
      const $ = cheerio.load(res.text)
      const needsUpdating = $('[data-qa="offencesNeedUpdating"]')
      const sentenceLink = $('[data-qa="update-sentence-link-1"]')
      expect($('h2').first().text()).toContain(`need updating (${featureEnabled ? 2 : 1})`)
      expect($('h2').eq(1).text()).toContain(`updated outcomes (${featureEnabled ? 2 : 3})`)
      expect(needsUpdating.find('[data-qa="update-outcome-link-3"]').length).toBe(1)
      expect(needsUpdating.find('[data-qa="update-sentence-link-1"]').length).toBe(featureEnabled ? 1 : 0)
      expect($('[data-qa="update-outcome-link-1"]').length).toBe(0)
      expect($('[data-qa="update-sentence-link-2"]').length).toBe(0)
      expect($('[data-qa="update-outcome-link-2"]').length).toBe(0)
      expect($('[data-qa="update-sentence-link-3"]').length).toBe(0)
      expect($('[data-qa="update-sentence-link-4"]').length).toBe(0)
      expect($('[data-qa="update-outcome-link-4"]').length).toBe(0)
      if (featureEnabled) {
        expect(sentenceLink.closest('.offence-card').text()).toContain('Imprisonment')
        expect(sentenceLink.text().trim()).toBe('Update sentences')
        expect(sentenceLink.attr('href')).toBe(
          '/person/A1234AB/edit-court-case/0/add-court-appearance/0/offences/1/load-update-sentence',
        )
      }
      expect(res.text).toContain('Fine')
    },
  )
})

describe('POST update outcome for multiple sentencing offences', () => {
  const baseUrl = '/person/A1234AB/edit-court-case/case-1/add-court-appearance/appearance-1'
  const offenceUrl = `${baseUrl}/offences/1`
  let offences: Offence[]

  beforeEach(() => {
    config.featureToggles.applyOutcomeToMultipleOffences = true
    offences = [
      { chargeUuid: '1', offenceCode: 'O1', outcomeUuid: 'old', sentence: { sentenceUuid: 'old-sentence' } },
      { chargeUuid: '2', offenceCode: 'O2', outcomeUuid: 'old' },
      { chargeUuid: '3', offenceCode: 'O3', outcomeUuid: 'old' },
    ]
    defaultServices.courtAppearanceService.getWarrantType.mockReturnValue('SENTENCING')
    defaultServices.courtAppearanceService.getSessionCourtAppearance.mockReturnValue({
      appearanceUuid: 'appearance-1',
      warrantType: 'SENTENCING',
      offences,
    })
    defaultServices.courtAppearanceService.addOffence.mockImplementation((_session, _nomsId, uuid, offence) => {
      const index = offences.findIndex(existing => existing.chargeUuid === uuid)
      offences[index] = offence
    })
    const { default: OffenceService } = jest.requireActual<typeof import('../../services/offenceService')>(
      '../../services/offenceService',
    )
    const offenceService = new OffenceService(
      defaultServices.manageOffencesService,
      defaultServices.remandAndSentencingService,
      defaultServices.refDataService,
    )
    app = appWithAllRoutes({ services: { ...defaultServices, offenceService } })
  })

  it.each(['SENTENCING', 'NON_CUSTODIAL'] as const)(
    'applies a %s outcome only to selected offences',
    async outcomeType => {
      defaultServices.refDataService.getChargeOutcomeById.mockResolvedValue({
        outcomeUuid: 'new',
        outcomeName: 'New outcome',
        outcomeType,
        displayOrder: 1,
        dispositionCode: 'FINAL',
        nomisCode: '1',
        status: 'ACTIVE',
      })
      const agent = request.agent(app)
      await agent
        .post(`${offenceUrl}/which-offences-outcome-applies-to?backTo=updateOffenceOutcomes`)
        .send({ offenceChargeUuids: ['1', '2'] })
        .expect(302)
      await agent
        .post(`${offenceUrl}/update-offence-outcome?backTo=updateOffenceOutcomes&outcomeFlow=whichOffences`)
        .send({ offenceOutcome: 'new' })
        .expect(302)
        .expect('Location', `${baseUrl}/update-offence-outcomes`)

      expect(offences.slice(0, 2)).toEqual([
        expect.objectContaining({ chargeUuid: '1', outcomeUuid: 'new', updatedOutcome: true }),
        expect.objectContaining({ chargeUuid: '2', outcomeUuid: 'new', updatedOutcome: true }),
      ])
      expect(offences[2]).toEqual({ chargeUuid: '3', offenceCode: 'O3', outcomeUuid: 'old' })
      if (outcomeType === 'SENTENCING') {
        expect(offences[0].bulkOutcomeSentenceNeedsUpdate).toBe(true)
        expect(offences[1].bulkOutcomeSentenceNeedsUpdate).toBe(true)
        expect(offences[0].sentence.returnUrlKey).toBe('updateOffenceOutcomes')
        expect(offences[1].sentence.returnUrlKey).toBe('updateOffenceOutcomes')
        expect(offences[0].sentence.sentenceUuid).not.toBe(offences[1].sentence.sentenceUuid)
      } else {
        expect(offences[0].bulkOutcomeSentenceNeedsUpdate).toBeUndefined()
        expect(offences[1].bulkOutcomeSentenceNeedsUpdate).toBeUndefined()
        expect(offences[0].sentence).toBeUndefined()
        expect(offences[1].sentence).toBeUndefined()
      }
    },
  )

  it('does not save any offence if an outcome lookup fails', async () => {
    defaultServices.refDataService.getChargeOutcomeById
      .mockResolvedValueOnce({
        outcomeUuid: 'new',
        outcomeName: 'New outcome',
        outcomeType: 'SENTENCING',
        displayOrder: 1,
        dispositionCode: 'FINAL',
        nomisCode: '1',
        status: 'ACTIVE',
      })
      .mockRejectedValueOnce(new Error('Outcome lookup failed'))
    const agent = request.agent(app)
    await agent
      .post(`${offenceUrl}/which-offences-outcome-applies-to?backTo=updateOffenceOutcomes`)
      .send({ offenceChargeUuids: ['1', '2'] })
      .expect(302)
    await agent
      .post(`${offenceUrl}/update-offence-outcome?backTo=updateOffenceOutcomes&outcomeFlow=whichOffences`)
      .send({ offenceOutcome: 'new' })
      .expect(500)

    expect(defaultServices.courtAppearanceService.addOffence).not.toHaveBeenCalled()
    expect(offences.map(offence => offence.outcomeUuid)).toEqual(['old', 'old', 'old'])
  })

  it('updates the sentence of one selected offence without changing the others', async () => {
    defaultServices.refDataService.getChargeOutcomeById.mockResolvedValue({
      outcomeUuid: 'new',
      outcomeName: 'New outcome',
      outcomeType: 'SENTENCING',
      displayOrder: 1,
      dispositionCode: 'FINAL',
      nomisCode: '1',
      status: 'ACTIVE',
    })
    defaultServices.courtAppearanceService.getOffence.mockImplementation((_session, _nomsId, uuid) =>
      offences.find(offence => offence.chargeUuid === uuid),
    )
    defaultServices.courtAppearanceService.getCountNumbers.mockReturnValue([])
    defaultServices.remandAndSentencingService.getCourtCaseCountNumbers.mockResolvedValue({ countNumbers: [] })
    defaultServices.courtAppearanceService.sentenceIsInChain.mockReturnValue(false)
    const agent = request.agent(app)
    await agent
      .post(`${offenceUrl}/which-offences-outcome-applies-to?backTo=updateOffenceOutcomes`)
      .send({ offenceChargeUuids: ['1', '2'] })
      .expect(302)
    await agent
      .post(`${offenceUrl}/update-offence-outcome?backTo=updateOffenceOutcomes&outcomeFlow=whichOffences`)
      .send({ offenceOutcome: 'new' })
      .expect(302)

    const untouchedOffences = structuredClone([offences[0], offences[2]])
    defaultServices.courtAppearanceService.addOffence.mockClear()
    await agent
      .get(`${baseUrl}/offences/2/load-update-sentence`)
      .expect(302)
      .expect('Location', `${baseUrl}/offences/2/count-number`)
    expect(offences[1].bulkOutcomeSentenceNeedsUpdate).toBe(true)
    await agent
      .post(`${baseUrl}/offences/2/count-number`)
      .send({ hasCountNumber: 'true', countNumber: '2' })
      .expect(302)
    await agent
      .post(`${baseUrl}/offences/2/sentence-serve-type`)
      .send({ sentenceServeType: 'CONCURRENT' })
      .expect(302)
      .expect('Location', `${baseUrl}/update-offence-outcomes`)

    expect(defaultServices.courtAppearanceService.addOffence).toHaveBeenCalledTimes(1)
    expect([offences[0], offences[2]]).toEqual(untouchedOffences)
    expect(offences[1].bulkOutcomeSentenceNeedsUpdate).toBeUndefined()
    expect(offences[1].sentence).toMatchObject({ countNumber: '2', sentenceServeType: 'CONCURRENT' })

    defaultServices.remandAndSentencingService.getConsecutiveToDetails.mockResolvedValue({ sentences: [] })
    defaultServices.manageOffencesService.getOffenceMap.mockResolvedValue({
      O1: 'First offence',
      O2: 'Second offence',
      O3: 'Third offence',
    })
    defaultServices.refDataService.getSentenceTypeMap.mockResolvedValue({})
    defaultServices.refDataService.getChargeOutcomeMap.mockResolvedValue({
      new: {
        outcomeUuid: 'new',
        outcomeName: 'New outcome',
        outcomeType: 'SENTENCING',
        displayOrder: 1,
        dispositionCode: 'FINAL',
        nomisCode: '1',
        status: 'ACTIVE',
      },
    })
    defaultServices.courtRegisterService.getCourtMap.mockResolvedValue({})
    const res = await agent.get(`${baseUrl}/update-offence-outcomes`).expect(200)
    const $ = cheerio.load(res.text)
    expect($('h2').first().text()).toContain('need updating (2)')
    expect($('h2').eq(1).text()).toContain('updated outcomes (1)')
    expect($('[data-qa="offencesNeedUpdating"] [data-qa="update-sentence-link-1"]').length).toBe(1)
    expect($('[data-qa="update-sentence-link-2"]').length).toBe(0)
    expect($('[data-qa="update-outcome-link-2"]').length).toBe(0)
  })
})
