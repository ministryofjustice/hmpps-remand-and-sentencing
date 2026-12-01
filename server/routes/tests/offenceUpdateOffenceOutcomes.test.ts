import type { Express } from 'express'
import type { Offence } from 'models'
import * as cheerio from 'cheerio'
import request from 'supertest'
import { appWithAllRoutes, defaultServices } from '../testutils/appSetup'
import config from '../../config'
import type { ChargeOutcome } from '../../@types/remandAndSentencingApi'

let app: Express
const originalApplyOutcomeToMultipleOffences = config.featureToggles.applyOutcomeToMultipleOffences
const baseUrl = '/person/A1234AB/edit-court-case/0/add-court-appearance/0'
const offenceUrl = `${baseUrl}/offences/1`
const offences = [
  { chargeUuid: '1', offenceCode: 'O1' },
  { chargeUuid: '2', offenceCode: 'O2' },
]

beforeEach(() => {
  app = appWithAllRoutes({})
  defaultServices.courtAppearanceService.getWarrantType.mockReturnValue('SENTENCING')
  defaultServices.courtAppearanceService.getSessionCourtAppearance.mockReturnValue({
    appearanceUuid: '0',
    warrantType: 'SENTENCING',
    offences,
  })
  defaultServices.remandAndSentencingService.getConsecutiveToDetails.mockResolvedValue({ sentences: [] })
  defaultServices.manageOffencesService.getOffenceMap.mockResolvedValue({ O1: 'First offence', O2: 'Second offence' })
  defaultServices.refDataService.getSentenceTypeMap.mockResolvedValue({})
  defaultServices.refDataService.getChargeOutcomeMap.mockResolvedValue({})
  defaultServices.courtRegisterService.getCourtMap.mockResolvedValue({})
  defaultServices.offenceService.getOutcomeUpdateChargeUuids.mockReturnValue([])
})

afterEach(() => {
  config.featureToggles.applyOutcomeToMultipleOffences = originalApplyOutcomeToMultipleOffences
  jest.resetAllMocks()
})

describe('GET Update offence outcomes', () => {
  it.each([true, false])('uses the appropriate update outcome link when the flag is %s', async enabled => {
    config.featureToggles.applyOutcomeToMultipleOffences = enabled

    const res = await request(app).get(`${baseUrl}/update-offence-outcomes`).expect(200)
    const $ = cheerio.load(res.text)
    const page = enabled ? 'outcome-to-multiple-offences' : 'update-offence-outcome'
    expect($('[data-qa="update-outcome-link-1"]').attr('href')).toBe(
      `${offenceUrl}/${page}?backTo=updateOffenceOutcomes`,
    )
    expect($('[data-qa="update-outcome-link-2"]').attr('href')).toBe(
      `${baseUrl}/offences/2/${page}?backTo=updateOffenceOutcomes`,
    )
  })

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

  describe('Multiple outcome update in the sentencing journey', () => {
    beforeEach(() => {
      config.featureToggles.applyOutcomeToMultipleOffences = true
    })

    it('shows the question and routes Yes and No to the appropriate pages', async () => {
      const page = `${offenceUrl}/outcome-to-multiple-offences?backTo=updateOffenceOutcomes`
      const res = await request(app).get(page).expect(200)
      const $ = cheerio.load(res.text)
      expect($('h1').text()).toContain('Does this new outcome apply to more than one offence?')
      expect($('form[method="post"]').attr('action')).toBeUndefined()
      expect(
        $('input[name="moreThanOneOffence"]')
          .map((_index, input) => $(input).val())
          .get(),
      ).toEqual(['true', 'false'])
      defaultServices.offenceService.validateMoreThanOneOffenceForm.mockReturnValue([])
      await request(app)
        .post(page)
        .send({ moreThanOneOffence: 'true' })
        .expect('Location', `${offenceUrl}/which-offences-outcome-applies-to?backTo=updateOffenceOutcomes`)
      await request(app)
        .post(page)
        .send({ moreThanOneOffence: 'false' })
        .expect(
          'Location',
          `${offenceUrl}/update-offence-outcome?backTo=updateOffenceOutcomes&outcomeFlow=moreThanOneOffence`,
        )
      expect(defaultServices.offenceService.clearOutcomeUpdateChargeUuids).toHaveBeenCalled()
      defaultServices.offenceService.validateMoreThanOneOffenceForm.mockReturnValue([
        { text: 'Select whether or not the outcome applies to more than one offence', href: '#moreThanOneOffence' },
      ])
      await request(app).post(page).send({}).expect(302).expect('Location', page)
    })

    it('shows the offences and passes the selected offences to the outcome page', async () => {
      const page = `${offenceUrl}/which-offences-outcome-applies-to?backTo=updateOffenceOutcomes`
      const res = await request(app).get(page).expect(200)
      const $ = cheerio.load(res.text)
      expect($('h1').text()).toContain('Which offences does the new outcome apply to?')
      expect($('.govuk-back-link').attr('href')).toBe(
        `${offenceUrl}/outcome-to-multiple-offences?backTo=updateOffenceOutcomes`,
      )
      expect($('[data-qa="offenceOutcomeOptions"]').text()).toContain('O1')
      expect($('[data-qa="offenceOutcomeOptions"]').text()).toContain('O2')

      await request(app)
        .post(page)
        .send({ offenceChargeUuids: ['1', '2'] })
        .expect(
          'Location',
          `${offenceUrl}/update-offence-outcome?backTo=updateOffenceOutcomes&outcomeFlow=whichOffences`,
        )
      expect(defaultServices.offenceService.setOutcomeUpdateChargeUuids).toHaveBeenCalledWith(expect.anything(), [
        '1',
        '2',
      ])
    })

    it('links back to the new question URL from the single-offence outcome page', async () => {
      defaultServices.offenceService.getSessionOffence.mockReturnValue({
        chargeUuid: '1',
        sentence: { sentenceUuid: 'sentence-1' },
      })
      defaultServices.refDataService.getPrimaryNonCustodialChargeOutcomes.mockResolvedValue({
        primaryOutcomes: [],
        nonCustodialOutcomes: [],
        allOutcomes: [],
      })
      const res = await request(app)
        .get(`${offenceUrl}/update-offence-outcome?backTo=updateOffenceOutcomes&outcomeFlow=moreThanOneOffence`)
        .expect(200)
      expect(cheerio.load(res.text)('.govuk-back-link').attr('href')).toBe(
        `${offenceUrl}/outcome-to-multiple-offences?backTo=updateOffenceOutcomes`,
      )
    })

    it('applies a custodial outcome to each selected offence and returns to update their sentences', async () => {
      defaultServices.offenceService.getOutcomeUpdateChargeUuids.mockReturnValue(['1', '2'])
      defaultServices.offenceService.updateOffenceOutcome.mockResolvedValue({
        errors: [],
        outcome: {
          outcomeUuid: 'outcome',
          outcomeName: 'Custodial',
          outcomeType: 'SENTENCING',
          displayOrder: 1,
          dispositionCode: 'F',
          nomisCode: '1',
          status: 'ACTIVE',
        },
      })
      defaultServices.courtAppearanceService.getOffence.mockReturnValue(offences[1])
      defaultServices.offenceService.getAllOffences.mockReturnValue(offences)

      await request(app)
        .post(`${offenceUrl}/update-offence-outcome?backTo=updateOffenceOutcomes&outcomeFlow=whichOffences`)
        .send({ offenceOutcome: 'outcome' })
        .expect(302)
        .expect('Location', `${baseUrl}/update-offence-outcomes`)

      expect(defaultServices.offenceService.updateOffenceOutcome).toHaveBeenCalledTimes(2)
      expect(defaultServices.offenceService.updateOffenceOutcome).toHaveBeenCalledWith(
        expect.anything(),
        'A1234AB',
        '0',
        { offenceOutcome: 'outcome' },
        '2',
        expect.anything(),
      )
      expect(defaultServices.offenceService.setSentenceReturnUrlKey).toHaveBeenCalledTimes(2)
      expect(defaultServices.courtAppearanceService.addOffence).toHaveBeenCalledTimes(2)
      expect(defaultServices.offenceService.clearOutcomeUpdateChargeUuids).toHaveBeenCalled()
    })

    it('updates only the sentence on the selected offence after applying outcomes to multiple offences', async () => {
      const { default: OffenceService } = jest.requireActual<typeof import('../../services/offenceService')>(
        '../../services/offenceService',
      )
      const offenceService = new OffenceService(
        defaultServices.manageOffencesService,
        defaultServices.remandAndSentencingService,
        defaultServices.refDataService,
      )
      const clearAllOffences = jest.spyOn(offenceService, 'clearAllOffences')
      const journeyUrl = '/person/A1234AB/edit-court-case/case-1/add-court-appearance/appearance-1'
      const firstOffenceUrl = `${journeyUrl}/offences/1`
      const secondOffenceUrl = `${journeyUrl}/offences/2`
      const appearanceOffences: Offence[] = offences.map(offence => ({ ...offence, outcomeUuid: 'old' }))
      defaultServices.courtAppearanceService.getSessionCourtAppearance.mockReturnValue({
        appearanceUuid: 'appearance-1',
        warrantType: 'SENTENCING',
        offences: appearanceOffences,
      })
      defaultServices.courtAppearanceService.getOffence.mockImplementation((_session, _nomsId, uuid) =>
        appearanceOffences.find(offence => offence.chargeUuid === uuid),
      )
      defaultServices.courtAppearanceService.addOffence.mockImplementation((_session, _nomsId, uuid, offence) => {
        const index = appearanceOffences.findIndex(existing => existing.chargeUuid === uuid)
        appearanceOffences[index] = offence
      })
      const outcome: ChargeOutcome = {
        outcomeUuid: 'custodial',
        outcomeName: 'Custodial',
        outcomeType: 'SENTENCING',
        displayOrder: 1,
        dispositionCode: 'F',
        nomisCode: '1',
        status: 'ACTIVE',
      }
      defaultServices.refDataService.getChargeOutcomeById.mockResolvedValue(outcome)
      defaultServices.refDataService.getChargeOutcomeMap.mockResolvedValue({ custodial: outcome })
      defaultServices.refDataService.getPrimaryNonCustodialChargeOutcomes.mockResolvedValue({
        primaryOutcomes: [outcome],
        nonCustodialOutcomes: [],
        allOutcomes: [outcome],
      })
      defaultServices.manageOffencesService.getOffenceByCode.mockImplementation(async code => ({
        id: 0,
        code,
        description: code === 'O1' ? 'First offence' : 'Second offence',
        offenceType: 'A',
        revisionId: 0,
        startDate: '2020-01-01',
        endDate: '2099-01-01',
        changedDate: '2020-01-01',
        isChild: false,
      }))
      defaultServices.courtAppearanceService.getCountNumbers.mockReturnValue([])
      defaultServices.remandAndSentencingService.getCourtCaseCountNumbers.mockResolvedValue({ countNumbers: [] })
      defaultServices.courtAppearanceService.sentenceIsInChain.mockReturnValue(false)
      const agent = request.agent(appWithAllRoutes({ services: { ...defaultServices, offenceService } }))

      await agent
        .post(`${firstOffenceUrl}/which-offences-outcome-applies-to?backTo=updateOffenceOutcomes`)
        .send({ offenceChargeUuids: ['1', '2'] })
        .expect(302)
      await agent
        .get(`${firstOffenceUrl}/update-offence-outcome?backTo=updateOffenceOutcomes&outcomeFlow=whichOffences`)
        .expect(200)
      expect(appearanceOffences.map(offence => offence.outcomeUuid)).toEqual(['old', 'old'])
      await agent
        .post(`${firstOffenceUrl}/update-offence-outcome?backTo=updateOffenceOutcomes&outcomeFlow=whichOffences`)
        .send({ offenceOutcome: 'custodial' })
        .expect(302)
        .expect('Location', `${journeyUrl}/update-offence-outcomes`)

      expect(appearanceOffences.map(offence => offence.outcomeUuid)).toEqual(['custodial', 'custodial'])
      expect(appearanceOffences.every(offence => offence.updatedOutcome)).toBe(true)
      expect(appearanceOffences[0].sentence.sentenceUuid).not.toBe(appearanceOffences[1].sentence.sentenceUuid)
      const [session] = clearAllOffences.mock.calls[clearAllOffences.mock.calls.length - 1]
      expect(offenceService.getAllOffences(session, 'A1234AB', 'case-1')).toEqual([])

      const untouchedOffence = structuredClone(appearanceOffences[0])
      defaultServices.courtAppearanceService.addOffence.mockClear()
      const outcomesPage = await agent.get(`${journeyUrl}/update-offence-outcomes`).expect(200)
      const $ = cheerio.load(outcomesPage.text)
      expect($('[data-qa="update-sentence-link-1"]').attr('href')).toBe(`${firstOffenceUrl}/load-update-sentence`)
      expect($('[data-qa="update-sentence-link-2"]').attr('href')).toBe(`${secondOffenceUrl}/load-update-sentence`)
      await agent
        .get($('[data-qa="update-sentence-link-2"]').attr('href'))
        .expect(302)
        .expect('Location', `${secondOffenceUrl}/count-number`)
      const countPage = await agent.get(`${secondOffenceUrl}/count-number`).expect(200)
      expect(cheerio.load(countPage.text)('[data-qa="offenceParagraph"]').text()).toContain('O2 - Second offence')
      await agent
        .post(`${secondOffenceUrl}/count-number`)
        .send({ hasCountNumber: 'true', countNumber: '2' })
        .expect(302)
      await agent
        .post(`${secondOffenceUrl}/sentence-serve-type`)
        .send({ sentenceServeType: 'CONCURRENT' })
        .expect(302)
        .expect('Location', `${journeyUrl}/update-offence-outcomes`)

      expect(defaultServices.courtAppearanceService.addOffence).toHaveBeenCalledTimes(1)
      expect(appearanceOffences[0]).toEqual(untouchedOffence)
      expect(appearanceOffences[1].sentence).toMatchObject({ countNumber: '2', sentenceServeType: 'CONCURRENT' })
    })

    it('shows an update sentence link for a custodial outcome, but not a non-custodial outcome', async () => {
      defaultServices.courtAppearanceService.getSessionCourtAppearance.mockReturnValue({
        appearanceUuid: '0',
        warrantType: 'SENTENCING',
        offences: [
          { ...offences[0], outcomeUuid: 'custodial', updatedOutcome: true, sentence: { sentenceUuid: 's1' } },
          { ...offences[1], outcomeUuid: 'non-custodial', updatedOutcome: true },
        ],
      })
      defaultServices.refDataService.getChargeOutcomeMap.mockResolvedValue({
        custodial: {
          outcomeUuid: 'custodial',
          outcomeName: 'Custodial',
          outcomeType: 'SENTENCING',
          displayOrder: 1,
          dispositionCode: 'F',
          nomisCode: '1',
          status: 'ACTIVE',
        },
        'non-custodial': {
          outcomeUuid: 'non-custodial',
          outcomeName: 'Fine',
          outcomeType: 'NON_CUSTODIAL',
          displayOrder: 1,
          dispositionCode: 'F',
          nomisCode: '2',
          status: 'ACTIVE',
        },
      })

      const res = await request(app).get(`${baseUrl}/update-offence-outcomes`).expect(200)
      const $ = cheerio.load(res.text)
      expect($('[data-qa="update-sentence-link-1"]').attr('href')).toBe(`${offenceUrl}/load-update-sentence`)
      expect($('[data-qa="update-sentence-link-2"]').length).toBe(0)
    })

    it('loads the selected offence before starting its sentence', async () => {
      const offence = {
        ...offences[0],
        outcomeUuid: 'custodial',
        updatedOutcome: true,
        sentence: { sentenceUuid: 's1' },
      }
      defaultServices.courtAppearanceService.getOffence.mockReturnValue(offence)
      defaultServices.refDataService.getChargeOutcomeById.mockResolvedValue({
        outcomeUuid: 'custodial',
        outcomeName: 'Custodial',
        outcomeType: 'SENTENCING',
        displayOrder: 1,
        dispositionCode: 'F',
        nomisCode: '1',
        status: 'ACTIVE',
      })
      await request(app)
        .get(`${offenceUrl}/load-update-sentence`)
        .expect(302)
        .expect('Location', `${offenceUrl}/count-number`)
      expect(defaultServices.offenceService.setSessionOffence).toHaveBeenCalledWith(
        expect.anything(),
        'A1234AB',
        '0',
        offence,
      )
      expect(defaultServices.offenceService.setSentenceReturnUrlKey).toHaveBeenCalledWith(
        expect.anything(),
        'A1234AB',
        '0',
        '1',
        'updateOffenceOutcomes',
      )
    })

    it('rejects selected offences that do not belong to the appearance', async () => {
      await request(app)
        .post(`${offenceUrl}/which-offences-outcome-applies-to?backTo=updateOffenceOutcomes`)
        .send({ offenceChargeUuids: ['1', 'other'] })
        .expect(302)
        .expect('Location', `${offenceUrl}/which-offences-outcome-applies-to?backTo=updateOffenceOutcomes`)
      expect(defaultServices.offenceService.setOutcomeUpdateChargeUuids).not.toHaveBeenCalled()
    })

    it('does not silently update a single offence if the selection is lost', async () => {
      await request(app)
        .post(`${offenceUrl}/update-offence-outcome?backTo=updateOffenceOutcomes&outcomeFlow=whichOffences`)
        .send({ offenceOutcome: 'fine' })
        .expect(302)
        .expect('Location', `${offenceUrl}/which-offences-outcome-applies-to?backTo=updateOffenceOutcomes`)
      expect(defaultServices.offenceService.updateOffenceOutcome).not.toHaveBeenCalled()
    })

    it('saves a single selected offence in the Yes journey', async () => {
      defaultServices.offenceService.getOutcomeUpdateChargeUuids.mockReturnValue(['1'])
      defaultServices.offenceService.updateOffenceOutcome.mockResolvedValue({
        errors: [],
        outcome: {
          outcomeUuid: 'fine',
          outcomeName: 'Fine',
          outcomeType: 'NON_CUSTODIAL',
          displayOrder: 1,
          dispositionCode: 'F',
          nomisCode: '1',
          status: 'ACTIVE',
        },
      })
      defaultServices.offenceService.getAllOffences.mockReturnValue([offences[0]])
      await request(app)
        .post(`${offenceUrl}/update-offence-outcome?backTo=updateOffenceOutcomes&outcomeFlow=whichOffences`)
        .send({ offenceOutcome: 'fine' })
        .expect(302)
        .expect('Location', `${baseUrl}/update-offence-outcomes`)
      expect(defaultServices.offenceService.updateOffenceOutcome).toHaveBeenCalledTimes(1)
      expect(defaultServices.offenceService.setSentenceReturnUrlKey).not.toHaveBeenCalled()
    })

    it.each([
      'outcome-to-multiple-offences',
      'more-than-one-offence-to-be-updated',
      'which-offences-outcome-applies-to',
    ])('does not expose %s when the flag is off', async page => {
      config.featureToggles.applyOutcomeToMultipleOffences = false
      await request(app)
        .get(`${offenceUrl}/${page}?backTo=updateOffenceOutcomes`)
        .expect(302)
        .expect('Location', `${offenceUrl}/update-offence-outcome?backTo=updateOffenceOutcomes`)
    })

    it('does not expose the new pages in a sentencing journey with a different return URL when the flag is off', async () => {
      config.featureToggles.applyOutcomeToMultipleOffences = false
      await request(app)
        .get(`${offenceUrl}/more-than-one-offence-to-be-updated?backTo=reviewOffences`)
        .expect(302)
        .expect('Location', `${offenceUrl}/update-offence-outcome?backTo=reviewOffences`)
    })

    it('preserves the existing non-sentencing multi-offence page when the flag is off', async () => {
      config.featureToggles.applyOutcomeToMultipleOffences = false
      defaultServices.courtAppearanceService.getWarrantType.mockReturnValue('NON_SENTENCING')
      const page = `${offenceUrl}/more-than-one-offence-to-be-updated?backTo=reviewOffences`
      const res = await request(app).get(page).expect(200)
      expect(cheerio.load(res.text)('form[method="post"]').attr('action')).toBeUndefined()
    })
  })
})
