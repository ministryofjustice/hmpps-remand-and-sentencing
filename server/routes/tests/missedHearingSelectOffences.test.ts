import type { Express } from 'express'
import * as cheerio from 'cheerio'
import request from 'supertest'
import config from '../../config'
import type { Charge, CourtAppearance, CourtCase } from '../../@types/remandAndSentencingApi'
import { appWithAllRoutes, defaultServices } from '../testutils/appSetup'

let app: Express

const charge = (chargeUuid: string, dispositionCode: string | null = 'INTERIM'): Charge =>
  ({
    chargeUuid,
    offenceCode: 'CJ88001',
    offenceStartDate: '2025-01-01',
    outcome: dispositionCode ? { dispositionCode } : null,
  }) as Charge

const appearance = (appearanceUuid: string, appearanceDate: string, charges: Charge[]): CourtAppearance =>
  ({ appearanceUuid, appearanceDate, courtCode: 'ACCRYC', charges }) as CourtAppearance

const getSelectPage = async (appearances: CourtAppearance[]) => {
  defaultServices.remandAndSentencingService.getCourtCaseDetails.mockResolvedValue({ appearances } as CourtCase)
  const res = await request(app)
    .get('/person/A1234AB/edit-court-case/0/add-court-appearance/0/select-missed-hearing-offences')
    .expect('Content-Type', /html/)
  return cheerio.load(res.text)
}

const checkboxUuids = ($: cheerio.CheerioAPI): string[] =>
  $('input[type="checkbox"]')
    .map((_, el) => $(el).attr('value'))
    .get()

const legends = ($: cheerio.CheerioAPI): string[] =>
  $('legend, h2.govuk-fieldset__legend')
    .map((_, el) => $(el).text().trim())
    .get()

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

describe('GET select missed hearing offences', () => {
  it('should pick the hearings directly before and after the date', async () => {
    const $ = await getSelectPage([
      appearance('after-2', '2025-09-01', [charge('c3')]),
      appearance('before-1', '2025-01-01', [charge('c1')]),
      appearance('before-2', '2025-06-01', [charge('c2')]),
      appearance('after-1', '2025-07-01', [charge('c4')]),
    ])

    expect(legends($)).toStrictEqual(['Accrington Youth Court on 01/06/2025', 'Accrington Youth Court on 01/07/2025'])
    expect(checkboxUuids($)).toStrictEqual(['c2', 'c4'])
  })

  it('should treat a hearing on the same day as the one before', async () => {
    const $ = await getSelectPage([
      appearance('same-day', '2025-06-15', [charge('c1')]),
      appearance('after', '2025-07-01', [charge('c2')]),
    ])

    expect(legends($)).toStrictEqual(['Accrington Youth Court on 15/06/2025', 'Accrington Youth Court on 01/07/2025'])
    expect(checkboxUuids($)).toStrictEqual(['c1', 'c2'])
  })

  it('should only show the hearing that exists when there is none before or after', async () => {
    const onlyAfter = await getSelectPage([appearance('after', '2025-07-01', [charge('c1')])])
    expect(legends(onlyAfter)).toStrictEqual(['Accrington Youth Court on 01/07/2025'])
    expect(onlyAfter('[data-qa="no-hearing"]')).toHaveLength(0)

    const onlyBefore = await getSelectPage([appearance('before', '2025-05-01', [charge('c1')])])
    expect(legends(onlyBefore)).toStrictEqual(['Accrington Youth Court on 01/05/2025'])
    expect(onlyBefore('[data-qa="no-hearing"]')).toHaveLength(0)
  })

  it('should show a single message when there is no hearing before or after', async () => {
    const $ = await getSelectPage([])

    expect($('[data-qa="no-hearing"]').text()).toContain('No hearing available to select offences from')
    expect(checkboxUuids($)).toStrictEqual([])
  })

  it('should only include interim charges, using the legacy disposition code as a fallback', async () => {
    const legacyInterim = { ...charge('legacy', null), legacyData: { outcomeDispositionCode: 'I' } } as Charge
    const $ = await getSelectPage([
      appearance('before', '2025-05-01', [
        charge('interim'),
        charge('final', 'FINAL'),
        charge('no-outcome', null),
        legacyInterim,
      ]),
    ])

    expect(checkboxUuids($)).toStrictEqual(['interim', 'legacy'])
  })

  it('should list a charge on both hearings only on the earlier hearing', async () => {
    const $ = await getSelectPage([
      appearance('before', '2025-05-01', [charge('shared'), charge('only-before')]),
      appearance('after', '2025-07-01', [charge('shared'), charge('only-after')]),
    ])

    expect(checkboxUuids($)).toStrictEqual(['shared', 'only-before', 'only-after'])
    expect(
      $('[data-qa="previous-hearing-offences"] input')
        .map((_, el) => $(el).attr('value'))
        .get(),
    ).toStrictEqual(['shared', 'only-before'])
    expect(
      $('[data-qa="next-hearing-offences"] input')
        .map((_, el) => $(el).attr('value'))
        .get(),
    ).toStrictEqual(['only-after'])
  })

  it('should keep a hearing that has no available offences', async () => {
    const $ = await getSelectPage([appearance('before', '2025-05-01', [charge('c', 'FINAL')])])

    expect(legends($)).toStrictEqual(['Accrington Youth Court on 01/05/2025'])
    expect($('[data-qa="previous-hearing-no-offences"]').text()).toContain('There are no available offences to select')
    expect(checkboxUuids($)).toStrictEqual([])
  })
})
