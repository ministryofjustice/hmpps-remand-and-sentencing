import type { Express } from 'express'
import * as cheerio from 'cheerio'
import request from 'supertest'
import { appWithAllRoutes, defaultServices } from './testutils/appSetup'
import { NIL_UUID } from '../utils/constants'

let app: Express

beforeEach(() => {
  app = appWithAllRoutes({})
  defaultServices.courtAppearanceService.setWarrantDate.mockResolvedValue([])
  defaultServices.courtAppearanceService.setCaseReferenceNumber.mockReturnValue([])
  defaultServices.courtAppearanceService.setCourtNameFromSelect.mockReturnValue([])
  defaultServices.courtAppearanceService.setOverallSentenceLength.mockReturnValue([])
  defaultServices.courtAppearanceService.setSentencingAppearanceOutcomeUuid.mockReturnValue([])
})

afterEach(() => {
  jest.resetAllMocks()
})

describe('GET review new documents landing', () => {
  const appearance = {
    courtCaseReference: 'CASE123',
    warrantType: 'NON_SENTENCING',
    charges: [],
    documents: [],
    periodLengths: [],
  }

  const hearing = {
    hearingId: 'abf395c2-8e3c-419c-bd9c-71d544e5d811',
    courtName: 'Liverpool Crown Court',
    hearingDate: '2026-06-23T12:30:00',
    caseReferences: ['28DI3664010'],
    hearingType: 'Trial',
    documents: [],
  }

  it('asks how the user wants to add the information when adding to an existing case', () => {
    defaultServices.remandAndSentencingService.getHmctsCourtData.mockResolvedValue(appearance as never)
    defaultServices.courtDataIngestionService.getCourtHearing.mockResolvedValue(hearing as never)

    return request(app)
      .get('/person/A1234AB/review-new-documents/hearing1/landing/existing-case')
      .expect('Content-Type', /html/)
      .expect(res => {
        const $ = cheerio.load(res.text)
        const heading = $('h1').text()
        expect(heading).toContain('Review new documents and choose how you want to add information')
      })
  })

  it('states that a court case is being added when there is no choice to make', () => {
    defaultServices.remandAndSentencingService.getHmctsCourtData.mockResolvedValue(appearance as never)
    defaultServices.courtDataIngestionService.getCourtHearing.mockResolvedValue(hearing as never)

    return request(app)
      .get('/person/A1234AB/review-new-documents/hearing1/landing')
      .expect('Content-Type', /html/)
      .expect(res => {
        const $ = cheerio.load(res.text)
        const heading = $('h1').text()
        expect(heading).toContain('Review new documents and add a court case')
      })
  })

  it('renders each document with a view-document link and its type description', () => {
    defaultServices.remandAndSentencingService.getHmctsCourtData.mockResolvedValue({
      courtCaseReference: 'CASE123',
      warrantType: 'NON_SENTENCING',
      charges: [],
      documents: [
        { documentUUID: 'doc-uuid-1', fileName: 'aRemandWarrant.pdf', documentType: 'HMCTS_WARRANT' },
        { documentUUID: 'doc-uuid-2', fileName: 'mystery.pdf', documentType: 'SOMETHING_UNMAPPED' },
      ],
      periodLengths: [],
    } as never)
    defaultServices.courtDataIngestionService.getCourtHearing.mockResolvedValue({
      hearingId: 'abf395c2-8e3c-419c-bd9c-71d544e5d811',
      courtName: 'Liverpool Crown Court',
      courtId: '9b583616-049b-30f9-a14f-028a53b7cfe8',
      courtCode: 'LVRPCC',
      hearingDate: '2026-06-23T12:30:00',
      caseReferences: ['28DI3664010'],
      hearingType: 'Trial',
      documents: [
        {
          documentType: 'PRISON_COURT_REGISTER',
          documentId: 'doc-uuid-1',
          ingestionAt: '2026-06-23T12:44:22.488095',
        },
      ],
    } as never)

    return request(app)
      .get('/person/A1234AB/review-new-documents/hearing1/landing')
      .expect('Content-Type', /html/)
      .expect(res => {
        expect(defaultServices.remandAndSentencingService.getHmctsCourtData).toHaveBeenCalledWith(
          'hearing1',
          'A1234AB',
          'user1',
        )

        const $ = cheerio.load(res.text)

        const firstLink = $('a[href*="/api/document/doc-uuid-1/view-document/"]')
        expect(firstLink.length).toBe(1)
        expect(firstLink.text()).toContain('aRemandWarrant.pdf')

        expect(res.text).toContain('Remand warrant')
        expect(res.text).toContain('Unknown document type')
        expect(res.text).toContain('Trial')
      })
  })
})

describe('GET review new documents start', () => {
  const appearance = {
    appearanceUuid: 'original-uuid',
    courtCaseReference: 'CASE123',
    warrantType: 'NON_SENTENCING',
    charges: [],
    documents: [],
    periodLengths: [],
  }

  it('clears session state and redirects to the overall case outcome page when there is no outcome', () => {
    defaultServices.remandAndSentencingService.getHmctsCourtData.mockResolvedValue({
      ...appearance,
      outcome: undefined,
    } as never)

    return request(app)
      .get('/person/A1234AB/review-new-documents/hearing1/start')
      .expect(302)
      .expect(
        'Location',
        /^\/person\/A1234AB\/add-court-case\/[0-9a-f-]+\/add-court-appearance\/[0-9a-f-]+\/overall-case-outcome$/,
      )
      .expect(() => {
        expect(defaultServices.courtAppearanceService.clearSessionCourtAppearance).toHaveBeenCalled()
        expect(defaultServices.offenceService.clearAllOffences).toHaveBeenCalled()
        expect(defaultServices.courtAppearanceService.setSessionCourtAppearance).toHaveBeenCalled()
      })
  })

  it('sets courtCode to null when appearance courtCode is NIL_UUID', () => {
    defaultServices.remandAndSentencingService.getHmctsCourtData.mockResolvedValue({
      ...appearance,
      courtCode: NIL_UUID,
    } as never)

    return request(app)
      .get('/person/A1234AB/review-new-documents/hearing1/start')
      .expect(302)
      .expect(() => {
        expect(defaultServices.courtAppearanceService.setSessionCourtAppearance).toHaveBeenCalledWith(
          expect.anything(),
          expect.objectContaining({
            nomsId: 'A1234AB',
          }),
          expect.objectContaining({
            courtCode: null,
          }),
        )
      })
  })

  it('retains courtCode when appearance courtCode is not NIL_UUID', () => {
    defaultServices.remandAndSentencingService.getHmctsCourtData.mockResolvedValue({
      ...appearance,
      courtCode: '9b583616-049b-30f9-a14f-028a53b7cfe8',
    } as never)

    return request(app)
      .get('/person/A1234AB/review-new-documents/hearing1/start')
      .expect(302)
      .expect(() => {
        expect(defaultServices.courtAppearanceService.setSessionCourtAppearance).toHaveBeenCalledWith(
          expect.anything(),
          expect.objectContaining({
            nomsId: 'A1234AB',
          }),
          expect.objectContaining({
            courtCode: '9b583616-049b-30f9-a14f-028a53b7cfe8',
          }),
        )
      })
  })
})

it('back link returns to the review new documents page, not the start route', () => {
  defaultServices.remandAndSentencingService.searchCourtCases.mockResolvedValue({
    content: [
      {
        courtCaseUuid: 'court-case-1',
        latestCourtAppearance: {
          caseReference: 'CASE123',
          courtCode: 'LVRPCC',
          warrantDate: '2026-06-23',
        },
      },
    ],
  } as never)
  defaultServices.courtRegisterService.getCourtMap.mockResolvedValue({
    LVRPCC: 'Liverpool Crown Court',
  } as never)
  return request(app)
    .get('/person/A1234AB/review-new-documents/hearing1/select-court-case')
    .expect('Content-Type', /html/)
    .expect(res => {
      const $ = cheerio.load(res.text)
      expect($('[data-qa=back-link]').attr('href')).toStrictEqual(
        '/person/A1234AB/review-new-documents/hearing1/landing/existing-case',
      )
    })
})
