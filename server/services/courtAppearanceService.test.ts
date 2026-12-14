import type { CourtAppearance, Offence, UrlParameters } from 'models'
import { SessionData } from 'express-session'
import type { CourtCaseWarrantDateForm } from 'forms'
import dayjs from 'dayjs'
import objectSupport from 'dayjs/plugin/objectSupport'
import utc from 'dayjs/plugin/utc'
import timezone from 'dayjs/plugin/timezone'
import customParseFormat from 'dayjs/plugin/customParseFormat'
import isSameOrBefore from 'dayjs/plugin/isSameOrBefore'
import RemandAndSentencingService from './remandAndSentencingService'
import CourtAppearanceService from './courtAppearanceService'
import RefDataService from './refDataService'

dayjs.extend(isSameOrBefore)
dayjs.extend(customParseFormat)
dayjs.extend(objectSupport)
dayjs.extend(utc)
dayjs.extend(timezone)
dayjs.tz.setDefault('Europe/London')

jest.mock('./remandAndSentencingService')
jest.mock('./refDataService')

const getUrlParameters = (nomsId: string, addOrEditCourtCase: string = 'add-court-case'): UrlParameters => {
  return {
    nomsId,
    addOrEditCourtCase,
    courtCaseReference: '123',
    addOrEditCourtAppearance: 'add-court-appearance',
    appearanceReference: '456',
  }
}

const getAppearanceId = (urlParameters: UrlParameters): string => {
  return `${urlParameters.nomsId}-${urlParameters.courtCaseReference}-${urlParameters.appearanceReference}`
}

describe('courtAppearanceService', () => {
  let remandAndSentencingService: jest.Mocked<RemandAndSentencingService>
  let refDataService: jest.Mocked<RefDataService>
  let service: CourtAppearanceService

  beforeEach(() => {
    remandAndSentencingService = new RemandAndSentencingService(null) as jest.Mocked<RemandAndSentencingService>
    refDataService = new RefDataService(null) as jest.Mocked<RefDataService>
    service = new CourtAppearanceService(remandAndSentencingService, refDataService)
  })

  it('requires sentence details before completing an offence with a newly created sentence', () => {
    const urlParameters = getUrlParameters('P123')
    const courtAppearance: CourtAppearance = {
      appearanceUuid: urlParameters.appearanceReference,
      offences: [
        {
          chargeUuid: '1',
          offenceStartDate: new Date('2023-01-01'),
          outcomeUuid: 'outcome',
          sentence: { sentenceUuid: 'sentence' },
        },
      ],
    }
    const session: Partial<SessionData> = {
      courtAppearances: Object.assign(new Map<string, CourtAppearance>(), {
        [`${getAppearanceId(urlParameters)}`]: courtAppearance,
      }),
    }

    const errors = service.validateAllOffences(session, urlParameters)
    expect(errors.map(error => error.text)).toEqual(
      expect.arrayContaining(['Select a sentence type', 'Enter a conviction date', 'Enter a sentence length']),
    )
  })

  it('must reset chain when multiple sentences are consecutive to same sentence', () => {
    const urlParameters = getUrlParameters('P123')
    const toBeDeletedOffence = {
      chargeUuid: '123',
      sentence: {
        sentenceUuid: '123',
      },
    } as Offence

    const firstConsecutiveTo = {
      chargeUuid: '456',
      sentence: {
        sentenceUuid: '456',
        consecutiveToSentenceUuid: '123',
      },
    } as Offence
    const secondConsecutiveTo = {
      chargeUuid: '789',
      sentence: {
        sentenceUuid: '789',
        consecutiveToSentenceUuid: '123',
      },
    } as Offence
    const courtAppearance = {
      appearanceUuid: urlParameters.appearanceReference,
      offences: [firstConsecutiveTo, secondConsecutiveTo, toBeDeletedOffence],
    } as CourtAppearance
    const session = {
      courtAppearances: {
        [`${getAppearanceId(urlParameters)}`]: courtAppearance,
      },
    } as unknown as Partial<SessionData>
    service.deleteSentenceInChain(session, urlParameters, toBeDeletedOffence.chargeUuid)
    expect(firstConsecutiveTo.sentence.consecutiveToSentenceUuid).toBeUndefined()
    expect(secondConsecutiveTo.sentence.consecutiveToSentenceUuid).toBeUndefined()
  })

  it('first next create charge order is 0', () => {
    const courtAppearance = {
      offences: [],
    } as CourtAppearance
    const result = service.getNextCreateChargeOrder(courtAppearance)
    expect(result).toBe(0)
  })

  it('next create charge order must increment largest existing create charge order number', () => {
    const firstOffence = {
      createChargeOrder: 0,
    } as Offence
    const secondOffence = {
      createChargeOrder: 3,
    } as Offence
    const courtAppearance = {
      offences: [secondOffence, firstOffence],
    } as CourtAppearance
    const result = service.getNextCreateChargeOrder(courtAppearance)
    expect(result).toBe(4)
  })

  describe('validate warrant date', () => {
    it('submitting a sentence date before an existing remand appearance returns error', async () => {
      const urlParameters = getUrlParameters('P123', 'edit-court-case')
      remandAndSentencingService.getValidationDatesForCourtCase.mockResolvedValue({
        offenceDate: '2000-01-01',
        latestRemandAppearanceDate: '2025-01-01',
      })
      const courtAppearance = {
        appearanceUuid: urlParameters.appearanceReference,
        warrantType: 'SENTENCING',
        offences: [],
      } as CourtAppearance
      const session = {
        courtAppearances: {
          [`${getAppearanceId(urlParameters)}`]: courtAppearance,
        },
      } as unknown as Partial<SessionData>
      const warrantDateForm = {
        'warrantDate-day': '10',
        'warrantDate-month': '10',
        'warrantDate-year': '2024',
      } as CourtCaseWarrantDateForm
      const errors = await service.setWarrantDate(session, urlParameters, warrantDateForm, 'user', 'warrant')
      expect(errors.length).toBe(1)
      const error = errors[0]
      expect(error).toStrictEqual({
        text: 'The date of a sentencing warrant cannot be before the date of a remand warrant',
        href: '#warrantDate',
      })
    })

    it('submitting a remand warrant date after an existing sentencing appearance returns error', async () => {
      const urlParameters = getUrlParameters('P123', 'edit-court-case')
      remandAndSentencingService.getValidationDatesForCourtCase.mockResolvedValue({
        offenceDate: '2000-01-01',
        latestRemandAppearanceDate: null,
        latestSentenceAppearanceDate: '2025-10-01',
      })

      const courtAppearance = {
        appearanceUuid: urlParameters.appearanceReference,
        warrantType: 'NON_SENTENCING',
        offences: [],
      } as CourtAppearance

      const session = {
        courtAppearances: {
          [`${getAppearanceId(urlParameters)}`]: courtAppearance,
        },
      } as unknown as Partial<SessionData>

      // 👇 This date is *after* the sentencing date above (2025-10-01)
      const warrantDateForm = {
        'warrantDate-day': '10',
        'warrantDate-month': '10',
        'warrantDate-year': '2025',
      } as CourtCaseWarrantDateForm

      const errors = await service.setWarrantDate(session, urlParameters, warrantDateForm, 'user', 'warrant')

      expect(errors.length).toBe(1)
      expect(errors[0]).toStrictEqual({
        text: 'The date of a hearing cannot be after the date of a sentencing warrant on the same court case',
        href: '#warrantDate',
      })
    })

    it('cannot edit an offence when court appearance has no outcome', () => {
      const urlParameters = getUrlParameters('P123', 'edit-court-case')
      const courtAppearance = {
        appearanceUuid: urlParameters.appearanceReference,
        warrantType: 'NON_SENTENCING',
        offences: [],
      } as CourtAppearance

      const session = {
        courtAppearances: {
          [`${getAppearanceId(urlParameters)}`]: courtAppearance,
        },
      } as unknown as Partial<SessionData>
      const errors = service.checkAppearanceCanEditOffences(session, urlParameters)
      expect(errors.length).toBe(1)
      expect(errors[0]).toStrictEqual({
        text: 'You must enter an overall case outcome before editing an offence',
        href: '#appearanceOutcomeUuid',
      })
    })
  })

  describe('validate case reference', () => {
    it('can submit case reference without number when 10 characters long', () => {
      const urlParameters = getUrlParameters('P123', 'edit-court-case')
      const courtAppearance = {
        appearanceUuid: urlParameters.appearanceReference,
        warrantType: 'NON_SENTENCING',
        offences: [],
      } as CourtAppearance

      const session = {
        courtAppearances: {
          [`${getAppearanceId(urlParameters)}`]: courtAppearance,
        },
      } as unknown as Partial<SessionData>
      const errors = service.setCaseReferenceNumber(session, urlParameters, { referenceNumber: 'COURTREFEN' })
      expect(errors.length).toBe(0)
    })
  })
  describe('validate finish recording appeals', () => {
    it('cannot submit when offence needs consecutive concurrent selecting', () => {
      const nomsId = 'P123'
      const courtAppearance = {
        appearanceUuid: '1234567',
        warrantType: 'APPEAL',
        offences: [
          {
            chargeUuid: '1',
            offenceStartDate: '2025-01-01',
            updatedOutcome: true,
          },
          {
            chargeUuid: '2',
            offenceStartDate: '2025-01-01',
            sentence: {
              sentenceUuid: '2',
            },
          },
        ],
      } as unknown as CourtAppearance
      const session = {
        courtAppearances: {
          [nomsId]: courtAppearance,
        },
      } as unknown as Partial<SessionData>
      const errors = service.finishRecordingAppeals(
        session,
        {
          nomsId,
          appearanceReference: courtAppearance.appearanceUuid,
          addOrEditCourtCase: 'edit-court-case',
          addOrEditCourtAppearance: 'add-court-appearance',
          courtCaseReference: '1',
        },
        { finishedRecordAppeal: 'true' },
      )
      expect(errors.length).toBe(1)
      expect(errors[0]).toStrictEqual({
        href: '#offences.1',
        text: 'Select consecutive or concurrent',
      })
    })
  })

  describe('missed hearing warrant date', () => {
    const missedHearingError = {
      text: 'The missed hearing must not be the most recent hearing on the case',
      href: '#warrantDate',
    }

    const checkForErrorMessages = (isMissedHearing: boolean, day: string, month: string, year: string) => {
      const urlParameters = getUrlParameters('P123', 'edit-court-case')
      const warrantDateForm = {
        'warrantDate-day': day,
        'warrantDate-month': month,
        'warrantDate-year': year,
      } as CourtCaseWarrantDateForm

      const courtAppearance = {
        appearanceUuid: urlParameters.appearanceReference,
        warrantType: 'NON_SENTENCING',
        isMissedHearing,
        offences: [],
      } as CourtAppearance

      const session = {
        courtAppearances: {
          [`${getAppearanceId(urlParameters)}`]: courtAppearance,
        },
      } as unknown as Partial<SessionData>

      return service.setWarrantDate(session, urlParameters, warrantDateForm, 'user', 'hearing')
    }

    beforeEach(() => {
      remandAndSentencingService.getValidationDatesForCourtCase.mockResolvedValue({
        offenceDate: '2000-01-01',
        latestRemandAppearanceDate: '2025-01-10',
        latestSentenceAppearanceDate: null,
      })
    })

    it.each([
      ['before the latest hearing', '9', '1', '2025', []],
      ['on the latest hearing', '10', '1', '2025', [missedHearingError]],
      ['after the latest hearing', '11', '1', '2025', [missedHearingError]],
    ])('should have missed hearing %s', async (_, day, month, year, expected) => {
      expect(await checkForErrorMessages(true, day, month, year)).toStrictEqual(expected)
    })

    it('should not apply to a hearing that is not a missed hearing', async () => {
      expect(await checkForErrorMessages(false, '11', '1', '2025')).toStrictEqual([])
    })

    it('should not error when there are no other hearings on the case', async () => {
      remandAndSentencingService.getValidationDatesForCourtCase.mockResolvedValue({
        offenceDate: '2000-01-01',
        latestRemandAppearanceDate: null,
        latestSentenceAppearanceDate: null,
      })
      expect(await checkForErrorMessages(true, '11', '1', '2025')).toStrictEqual([])
    })

    it('should not apply the offence date rule to a missed hearing', async () => {
      expect(await checkForErrorMessages(true, '1', '1', '1999')).toStrictEqual([])
    })

    it('should still apply the offence date rule to a hearing that is not a missed hearing', async () => {
      const errors = await checkForErrorMessages(false, '1', '1', '1999')
      expect(errors).toStrictEqual([
        {
          text: 'The hearing date must be on or after any existing offence dates in the court case',
          href: '#warrantDate',
        },
      ])
    })

    it('should only report the sentencing warrant error after a sentencing warrant', async () => {
      remandAndSentencingService.getValidationDatesForCourtCase.mockResolvedValue({
        offenceDate: '2000-01-01',
        latestRemandAppearanceDate: '2025-01-10',
        latestSentenceAppearanceDate: '2025-02-01',
      })
      expect(await checkForErrorMessages(true, '1', '3', '2025')).toStrictEqual([
        {
          text: 'The date of a hearing cannot be after the date of a sentencing warrant on the same court case',
          href: '#warrantDate',
        },
      ])
    })
  })

  describe('check offences have mandatory fields', () => {
    const urlParameters = getUrlParameters('P123')

    it('returns error when sentence is present without sentence serve type', () => {
      const courtAppearance = {
        appearanceUuid: urlParameters.appearanceReference,
        warrantType: 'SENTENCING',
        offences: [
          {
            offenceStartDate: '2023-01-01',
            sentence: {},
          },
        ],
      } as unknown as CourtAppearance

      const session = {
        courtAppearances: {
          [`${getAppearanceId(urlParameters)}`]: courtAppearance,
        },
      } as unknown as Partial<SessionData>

      const errors = service.checkOffencesHaveMandatoryFields(session, urlParameters)

      expect(errors).toEqual([
        {
          text: 'Select consecutive or concurrent',
          href: '#offences.0',
        },
      ])
    })

    it('returns error when offence start date is missing', () => {
      const courtAppearance = {
        appearanceUuid: urlParameters.appearanceReference,
        warrantType: 'NON_SENTENCING',
        offences: [{}],
      } as unknown as CourtAppearance

      const session = {
        courtAppearances: {
          [`${getAppearanceId(urlParameters)}`]: courtAppearance,
        },
      } as unknown as Partial<SessionData>

      const errors = service.checkOffencesHaveMandatoryFields(session, urlParameters)

      expect(errors).toEqual([
        {
          text: 'The offence start date is missing. Update the offence start date before continuing.',
          href: '#offences.0',
        },
      ])
    })

    it('returns no errors when offences have offence start dates', () => {
      const courtAppearance = {
        appearanceUuid: urlParameters.appearanceReference,
        warrantType: 'NON_SENTENCING',
        offences: [
          {
            offenceStartDate: '2023-01-01',
          },
        ],
      } as unknown as CourtAppearance

      const session = {
        courtAppearances: {
          [`${getAppearanceId(urlParameters)}`]: courtAppearance,
        },
      } as unknown as Partial<SessionData>

      const errors = service.checkOffencesHaveMandatoryFields(session, urlParameters)

      expect(errors).toEqual([])
    })

    it('returns no errors when offences field is empty', () => {
      const courtAppearance = {
        appearanceUuid: urlParameters.appearanceReference,
        warrantType: 'NON_SENTENCING',
        offences: [],
      } as unknown as CourtAppearance

      const session = {
        courtAppearances: {
          [`${getAppearanceId(urlParameters)}`]: courtAppearance,
        },
      } as unknown as Partial<SessionData>

      const errors = service.checkOffencesHaveMandatoryFields(session, urlParameters)

      expect(errors).toEqual([])
    })
  })
})
