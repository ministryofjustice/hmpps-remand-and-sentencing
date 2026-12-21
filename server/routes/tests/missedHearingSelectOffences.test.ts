import type { Express } from 'express'
import * as cheerio from 'cheerio'
import request from 'supertest'
import config from '../../config'
import type { CourtCase } from '../../@types/remandAndSentencingApi'
import { appWithAllRoutes, defaultServices } from '../testutils/appSetup'

let app: Express

const selectOffencesUrl = '/person/A1234AB/edit-court-case/0/add-court-appearance/0/select-missed-hearing-offences'

beforeEach(() => {
  app = appWithAllRoutes({})
  config.featureToggles.missedHearing = true
  defaultServices.courtAppearanceService.getSessionCourtAppearance.mockReturnValue({
    appearanceUuid: '0',
    isMissedHearing: true,
    warrantDate: new Date(2025, 5, 15),
    offences: [],
  })
  defaultServices.manageOffencesService.getOffenceMap.mockResolvedValue({ CJ88001: 'An offence' })
  defaultServices.courtRegisterService.getCourtMap.mockResolvedValue({ ACCRYC: 'Accrington Youth Court' })
})

afterEach(() => {
  jest.resetAllMocks()
})

describe('GET Select missed hearing offences', () => {
  it('should only show the value for monetary value offences', () => {
    const monetaryValueOffences: string[] = ['TH68010', 'CD71039']

    defaultServices.remandAndSentencingService.getCourtCaseDetails.mockResolvedValue({
      appearances: [
        {
          appearanceUuid: 'before',
          appearanceDate: '2025-06-01',
          courtCode: 'ACCRYC',
          charges: [
            {
              chargeUuid: 'ea9d4f4a-1f15-49e5-976e-141570868547',
              offenceCode: monetaryValueOffences[0],
              value: 25,
              outcome: { dispositionCode: 'INTERIM' },
            },
            {
              chargeUuid: 'fa9d4f4a-1f15-49e5-976e-141570868548',
              offenceCode: monetaryValueOffences[1],
              value: 50,
              outcome: { dispositionCode: 'INTERIM' },
            },
            {
              chargeUuid: '460d38ad-cc53-4f53-926f-0b1f781b3b5d',
              offenceCode: 'CJ88001',
              value: 25,
              outcome: { dispositionCode: 'INTERIM' },
            },
          ],
        },
      ],
    } as CourtCase)

    return request(app)
      .get(selectOffencesUrl)
      .expect('Content-Type', /html/)
      .expect(res => {
        const $ = cheerio.load(res.text)
        expect(
          $('[data-qa=offence-checkbox-ea9d4f4a-1f15-49e5-976e-141570868547]')
            .closest('.govuk-checkboxes__item')
            .text(),
        ).toContain('Value - £25')
        expect(
          $('[data-qa=offence-checkbox-fa9d4f4a-1f15-49e5-976e-141570868548]')
            .closest('.govuk-checkboxes__item')
            .text(),
        ).toContain('Value - £50')
        expect(
          $('[data-qa=offence-checkbox-460d38ad-cc53-4f53-926f-0b1f781b3b5d]')
            .closest('.govuk-checkboxes__item')
            .text(),
        ).not.toContain('Value')
      })
  })

  it('should show the hearings directly before and after the missed hearing date', () => {
    defaultServices.remandAndSentencingService.getCourtCaseDetails.mockResolvedValue({
      appearances: [
        {
          appearanceUuid: 'after-2',
          appearanceDate: '2025-09-01',
          courtCode: 'ACCRYC',
          charges: [{ chargeUuid: 'charge-3', offenceCode: 'CJ88001', outcome: { dispositionCode: 'INTERIM' } }],
        },
        {
          appearanceUuid: 'before-1',
          appearanceDate: '2025-01-01',
          courtCode: 'ACCRYC',
          charges: [{ chargeUuid: 'charge-1', offenceCode: 'CJ88001', outcome: { dispositionCode: 'INTERIM' } }],
        },
        {
          appearanceUuid: 'before-2',
          appearanceDate: '2025-06-01',
          courtCode: 'ACCRYC',
          charges: [{ chargeUuid: 'charge-2', offenceCode: 'CJ88001', outcome: { dispositionCode: 'INTERIM' } }],
        },
        {
          appearanceUuid: 'after-1',
          appearanceDate: '2025-07-01',
          courtCode: 'ACCRYC',
          charges: [{ chargeUuid: 'charge-4', offenceCode: 'CJ88001', outcome: { dispositionCode: 'INTERIM' } }],
        },
      ],
    } as CourtCase)

    return request(app)
      .get(selectOffencesUrl)
      .expect('Content-Type', /html/)
      .expect(res => {
        const $ = cheerio.load(res.text)
        expect($('fieldset:has([data-qa=previous-hearing-offences]) legend').text()).toContain(
          'Accrington Youth Court on 01/06/2025',
        )
        expect($('[data-qa=previous-hearing-offences] input').length).toBe(1)
        expect($('[data-qa=offence-checkbox-charge-2]').length).toBe(1)
        expect($('fieldset:has([data-qa=next-hearing-offences]) legend').text()).toContain(
          'Accrington Youth Court on 01/07/2025',
        )
        expect($('[data-qa=next-hearing-offences] input').length).toBe(1)
        expect($('[data-qa=offence-checkbox-charge-4]').length).toBe(1)
        expect($('[data-qa=no-hearing]').length).toBe(0)
      })
  })

  it('should treat a hearing on the missed hearing date as the previous hearing', () => {
    defaultServices.remandAndSentencingService.getCourtCaseDetails.mockResolvedValue({
      appearances: [
        {
          appearanceUuid: 'same-day',
          appearanceDate: '2025-06-15',
          courtCode: 'ACCRYC',
          charges: [{ chargeUuid: 'charge-1', offenceCode: 'CJ88001', outcome: { dispositionCode: 'INTERIM' } }],
        },
        {
          appearanceUuid: 'after',
          appearanceDate: '2025-07-01',
          courtCode: 'ACCRYC',
          charges: [{ chargeUuid: 'charge-2', offenceCode: 'CJ88001', outcome: { dispositionCode: 'INTERIM' } }],
        },
      ],
    } as CourtCase)

    return request(app)
      .get(selectOffencesUrl)
      .expect('Content-Type', /html/)
      .expect(res => {
        const $ = cheerio.load(res.text)
        expect($('fieldset:has([data-qa=previous-hearing-offences]) legend').text()).toContain(
          'Accrington Youth Court on 15/06/2025',
        )
        expect($('[data-qa=offence-checkbox-charge-1]').length).toBe(1)
        expect($('fieldset:has([data-qa=next-hearing-offences]) legend').text()).toContain(
          'Accrington Youth Court on 01/07/2025',
        )
        expect($('[data-qa=offence-checkbox-charge-2]').length).toBe(1)
      })
  })

  it('should only show the next hearing when there is no hearing before the missed hearing date', () => {
    defaultServices.remandAndSentencingService.getCourtCaseDetails.mockResolvedValue({
      appearances: [
        {
          appearanceUuid: 'after',
          appearanceDate: '2025-07-01',
          courtCode: 'ACCRYC',
          charges: [{ chargeUuid: 'charge-1', offenceCode: 'CJ88001', outcome: { dispositionCode: 'INTERIM' } }],
        },
      ],
    } as CourtCase)

    return request(app)
      .get(selectOffencesUrl)
      .expect('Content-Type', /html/)
      .expect(res => {
        const $ = cheerio.load(res.text)
        expect($('[data-qa=previous-hearing-offences]').length).toBe(0)
        expect($('fieldset:has([data-qa=next-hearing-offences]) legend').text()).toContain(
          'Accrington Youth Court on 01/07/2025',
        )
        expect($('[data-qa=offence-checkbox-charge-1]').length).toBe(1)
        expect($('[data-qa=no-hearing]').length).toBe(0)
      })
  })

  it('should only show the previous hearing when there is no hearing after the missed hearing date', () => {
    defaultServices.remandAndSentencingService.getCourtCaseDetails.mockResolvedValue({
      appearances: [
        {
          appearanceUuid: 'before',
          appearanceDate: '2025-05-01',
          courtCode: 'ACCRYC',
          charges: [{ chargeUuid: 'charge-1', offenceCode: 'CJ88001', outcome: { dispositionCode: 'INTERIM' } }],
        },
      ],
    } as CourtCase)

    return request(app)
      .get(selectOffencesUrl)
      .expect('Content-Type', /html/)
      .expect(res => {
        const $ = cheerio.load(res.text)
        expect($('fieldset:has([data-qa=previous-hearing-offences]) legend').text()).toContain(
          'Accrington Youth Court on 01/05/2025',
        )
        expect($('[data-qa=offence-checkbox-charge-1]').length).toBe(1)
        expect($('[data-qa=next-hearing-offences]').length).toBe(0)
        expect($('[data-qa=no-hearing]').length).toBe(0)
      })
  })

  it('should show a single message when there is no hearing before or after', () => {
    defaultServices.remandAndSentencingService.getCourtCaseDetails.mockResolvedValue({
      appearances: [],
    } as CourtCase)

    return request(app)
      .get(selectOffencesUrl)
      .expect('Content-Type', /html/)
      .expect(res => {
        const $ = cheerio.load(res.text)
        expect($('[data-qa=no-hearing]').text()).toContain('No hearing available to select offences from')
        expect($('input[type=checkbox]').length).toBe(0)
      })
  })

  it('should only show interim offences, using the legacy disposition code when there is no outcome', () => {
    defaultServices.remandAndSentencingService.getCourtCaseDetails.mockResolvedValue({
      appearances: [
        {
          appearanceUuid: 'before',
          appearanceDate: '2025-05-01',
          courtCode: 'ACCRYC',
          charges: [
            { chargeUuid: 'interim-charge', offenceCode: 'CJ88001', outcome: { dispositionCode: 'INTERIM' } },
            { chargeUuid: 'final-charge', offenceCode: 'CJ88001', outcome: { dispositionCode: 'FINAL' } },
            { chargeUuid: 'no-outcome-charge', offenceCode: 'CJ88001', outcome: null },
            {
              chargeUuid: 'legacy-interim-charge',
              offenceCode: 'CJ88001',
              outcome: null,
              legacyData: { outcomeDispositionCode: 'I' },
            },
          ],
        },
      ],
    } as CourtCase)

    return request(app)
      .get(selectOffencesUrl)
      .expect('Content-Type', /html/)
      .expect(res => {
        const $ = cheerio.load(res.text)
        expect($('[data-qa=offence-checkbox-interim-charge]').length).toBe(1)
        expect($('[data-qa=offence-checkbox-legacy-interim-charge]').length).toBe(1)
        expect($('[data-qa=offence-checkbox-final-charge]').length).toBe(0)
        expect($('[data-qa=offence-checkbox-no-outcome-charge]').length).toBe(0)
      })
  })

  it('should only list an offence on the previous hearing when it is on both hearings', () => {
    defaultServices.remandAndSentencingService.getCourtCaseDetails.mockResolvedValue({
      appearances: [
        {
          appearanceUuid: 'before',
          appearanceDate: '2025-05-01',
          courtCode: 'ACCRYC',
          charges: [
            { chargeUuid: 'shared-charge', offenceCode: 'CJ88001', outcome: { dispositionCode: 'INTERIM' } },
            { chargeUuid: 'only-before-charge', offenceCode: 'CJ88001', outcome: { dispositionCode: 'INTERIM' } },
          ],
        },
        {
          appearanceUuid: 'after',
          appearanceDate: '2025-07-01',
          courtCode: 'ACCRYC',
          charges: [
            { chargeUuid: 'shared-charge', offenceCode: 'CJ88001', outcome: { dispositionCode: 'INTERIM' } },
            { chargeUuid: 'only-after-charge', offenceCode: 'CJ88001', outcome: { dispositionCode: 'INTERIM' } },
          ],
        },
      ],
    } as CourtCase)

    return request(app)
      .get(selectOffencesUrl)
      .expect('Content-Type', /html/)
      .expect(res => {
        const $ = cheerio.load(res.text)
        expect($('[data-qa=previous-hearing-offences] [data-qa=offence-checkbox-shared-charge]').length).toBe(1)
        expect($('[data-qa=previous-hearing-offences] [data-qa=offence-checkbox-only-before-charge]').length).toBe(1)
        expect($('[data-qa=next-hearing-offences] [data-qa=offence-checkbox-shared-charge]').length).toBe(0)
        expect($('[data-qa=next-hearing-offences] [data-qa=offence-checkbox-only-after-charge]').length).toBe(1)
      })
  })

  it('should show a message when a hearing has no available offences', () => {
    defaultServices.remandAndSentencingService.getCourtCaseDetails.mockResolvedValue({
      appearances: [
        {
          appearanceUuid: 'before',
          appearanceDate: '2025-05-01',
          courtCode: 'ACCRYC',
          charges: [{ chargeUuid: 'final-charge', offenceCode: 'CJ88001', outcome: { dispositionCode: 'FINAL' } }],
        },
      ],
    } as CourtCase)

    return request(app)
      .get(selectOffencesUrl)
      .expect('Content-Type', /html/)
      .expect(res => {
        const $ = cheerio.load(res.text)
        expect($('[data-qa=previous-hearing-no-offences]').text()).toContain(
          'There are no available offences to select',
        )
        expect($('input[type=checkbox]').length).toBe(0)
      })
  })

  it('should hide offences with a start date after the missed hearing date', () => {
    defaultServices.remandAndSentencingService.getCourtCaseDetails.mockResolvedValue({
      appearances: [
        {
          appearanceUuid: 'before',
          appearanceDate: '2025-05-01',
          courtCode: 'ACCRYC',
          charges: [
            {
              chargeUuid: 'earlier-charge',
              offenceCode: 'CJ88001',
              offenceStartDate: '2025-05-01',
              outcome: { dispositionCode: 'INTERIM' },
            },
            {
              chargeUuid: 'same-day-charge',
              offenceCode: 'CJ88001',
              offenceStartDate: '2025-06-15',
              outcome: { dispositionCode: 'INTERIM' },
            },
            {
              chargeUuid: 'later-charge',
              offenceCode: 'CJ88001',
              offenceStartDate: '2025-06-16',
              outcome: { dispositionCode: 'INTERIM' },
            },
          ],
        },
        {
          appearanceUuid: 'after',
          appearanceDate: '2025-07-01',
          courtCode: 'ACCRYC',
          charges: [
            {
              chargeUuid: 'later-charge-on-next',
              offenceCode: 'CJ88001',
              offenceStartDate: '2025-06-30',
              outcome: { dispositionCode: 'INTERIM' },
            },
          ],
        },
      ],
    } as CourtCase)

    return request(app)
      .get(selectOffencesUrl)
      .expect('Content-Type', /html/)
      .expect(res => {
        const $ = cheerio.load(res.text)
        expect($('[data-qa=previous-hearing-offences] [data-qa=offence-checkbox-earlier-charge]').length).toBe(1)
        expect($('[data-qa=previous-hearing-offences] [data-qa=offence-checkbox-same-day-charge]').length).toBe(1)
        expect($('[data-qa=offence-checkbox-later-charge]').length).toBe(0)
        expect($('[data-qa=offence-checkbox-later-charge-on-next]').length).toBe(0)
        expect($('[data-qa=next-hearing-no-offences]').text()).toContain('There are no available offences to select')
      })
  })
})
