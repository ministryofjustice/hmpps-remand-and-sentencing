import type { Offence } from 'models'
import type {
  CorrectAlternativeManyPeriodLengthsForm,
  CorrectManyPeriodLengthsForm,
  OffenceOffenceDateForm,
} from 'forms'
import { SessionData } from 'express-session'
import dayjs from 'dayjs'
import objectSupport from 'dayjs/plugin/objectSupport'
import utc from 'dayjs/plugin/utc'
import timezone from 'dayjs/plugin/timezone'
import customParseFormat from 'dayjs/plugin/customParseFormat'
import isSameOrBefore from 'dayjs/plugin/isSameOrBefore'
import OffenceService from './offenceService'
import ManageOffencesService from './manageOffencesService'
import RemandAndSentencingService from './remandAndSentencingService'
import RefDataService from './refDataService'

dayjs.extend(isSameOrBefore)
dayjs.extend(customParseFormat)
dayjs.extend(objectSupport)
dayjs.extend(utc)
dayjs.extend(timezone)
dayjs.tz.setDefault('Europe/London')

jest.mock('./manageOffencesService')
jest.mock('./refDataService')
jest.mock('./remandAndSentencingService')

describe('offenceService', () => {
  let manageOffencesService: jest.Mocked<ManageOffencesService>
  let refDataService: jest.Mocked<RefDataService>
  let remandAndSentencingService: jest.Mocked<RemandAndSentencingService>
  let service: OffenceService

  beforeEach(() => {
    manageOffencesService = new ManageOffencesService(null) as jest.Mocked<ManageOffencesService>
    refDataService = new RefDataService(null) as jest.Mocked<RefDataService>
    remandAndSentencingService = new RemandAndSentencingService(null) as jest.Mocked<RemandAndSentencingService>
    service = new OffenceService(manageOffencesService, remandAndSentencingService, refDataService)
  })

  it.each([
    [false, 'You must select the new outcome for this offence'],
    [true, 'You must select the new outcome for these offences'],
  ])('uses the correct outcome validation message when multiple offences is %s', async (multiple, message) => {
    const { errors } = await service.updateOffenceOutcome({}, 'P123', '1', {}, '1', 'user1', multiple)
    expect(errors).toEqual([{ href: '#offenceOutcome', text: message }])
    expect(refDataService.getChargeOutcomeById).not.toHaveBeenCalled()
  })

  it('must clear offence end date', () => {
    const nomsId = 'P123'
    const courtCaseReference = '1'
    const chargeUuid = '1' // Define chargeUuid
    const offence = {
      chargeUuid,
      offenceStartDate: new Date(),
      offenceEndDate: new Date(),
    } as Offence
    const session = {
      offences: {
        [`${nomsId}-${courtCaseReference}-${chargeUuid}`]: offence,
      },
    } as unknown as Partial<SessionData>
    const offenceOffenceDateForm = {
      'offenceStartDate-day': '12',
      'offenceStartDate-month': '5',
      'offenceStartDate-year': '2025',
    } as OffenceOffenceDateForm

    const errors = service.setOffenceDates(
      session,
      nomsId,
      courtCaseReference,
      offenceOffenceDateForm,
      dayjs().add(10, 'days').toDate(),
      dayjs().add(10, 'days').toDate(),
      chargeUuid,
    )
    expect(errors.length).toBe(0)
    expect(offence.offenceEndDate).toBeUndefined()
  })

  describe('setSessionDuplicatedOffence', () => {
    it.each(['FORTHWITH', 'CONCURRENT', 'CONSECUTIVE'] as const)(
      'requires new dates and sentence serve type when duplicating a %s sentence',
      sentenceServeType => {
        const originalOffence = {
          chargeUuid: 'original-charge',
          offenceCode: 'PS90037',
          offenceStartDate: new Date('2023-05-10'),
          offenceEndDate: new Date('2023-05-11'),
          sentence: {
            sentenceUuid: 'original-sentence',
            countNumber: '1',
            convictionDate: new Date('2023-05-20'),
            sentenceTypeClassification: 'UNKNOWN',
            sentenceServeType,
            consecutiveToSentenceUuid: sentenceServeType === 'CONSECUTIVE' ? 'previous-sentence' : undefined,
          },
        } as Offence
        const session = { offences: {} } as unknown as Partial<SessionData>

        const duplicate = service.setSessionDuplicatedOffence(session, 'P123', '1', originalOffence)

        expect(duplicate.offenceStartDate).toBeUndefined()
        expect(duplicate.offenceEndDate).toBeUndefined()
        expect(originalOffence.offenceStartDate).toEqual(new Date('2023-05-10'))
        expect(originalOffence.offenceEndDate).toEqual(new Date('2023-05-11'))
        expect(duplicate.offenceCode).toBe(originalOffence.offenceCode)
        expect(duplicate.sentence.countNumber).toBe('1')
        expect(duplicate.sentence.convictionDate).toEqual(originalOffence.sentence.convictionDate)
        expect(duplicate.chargeUuid).not.toBe(originalOffence.chargeUuid)
        expect(duplicate.duplicatedFromUuid).toBe(originalOffence.chargeUuid)
        expect(originalOffence.duplicatedFromUuid).toBeUndefined()
        expect(duplicate.sentence.sentenceUuid).not.toBe(originalOffence.sentence.sentenceUuid)
        expect(duplicate.sentence.sentenceServeType).toBeUndefined()
        expect(duplicate.sentence.consecutiveToSentenceUuid).toBeUndefined()
        expect(originalOffence.sentence.sentenceServeType).toBe(sentenceServeType)
        expect(originalOffence.sentence.consecutiveToSentenceUuid).toBe(
          sentenceServeType === 'CONSECUTIVE' ? 'previous-sentence' : undefined,
        )
        expect(service.validateDuplicatedOffenceMandatoryFields(duplicate)).toEqual([
          { text: 'You must enter a committed on date', href: '#edit-offence-date-cta' },
          {
            text: 'You must enter whether this offence is consecutive or concurrent',
            href: '#edit-sentence-serve-type-cta',
          },
        ])

        const errors = service.setOffenceDates(
          session,
          'P123',
          '1',
          {
            'offenceStartDate-day': '12',
            'offenceStartDate-month': '5',
            'offenceStartDate-year': '2023',
          } as OffenceOffenceDateForm,
          new Date('2023-05-20'),
          undefined,
          duplicate.chargeUuid,
        )

        expect(errors).toEqual([])
        expect(service.validateDuplicatedOffenceMandatoryFields(duplicate)).toEqual([
          {
            text: 'You must enter whether this offence is consecutive or concurrent',
            href: '#edit-sentence-serve-type-cta',
          },
        ])
        duplicate.sentence.sentenceServeType = 'CONCURRENT'
        expect(service.validateDuplicatedOffenceMandatoryFields(duplicate)).toEqual([])
        expect(dayjs(duplicate.offenceStartDate).format('YYYY-MM-DD')).toBe('2023-05-12')
        expect(originalOffence.offenceStartDate).toEqual(new Date('2023-05-10'))
        expect(originalOffence.sentence.sentenceServeType).toBe(sentenceServeType)
      },
    )
  })

  describe('setSessionDuplicatedOffence for a non-custodial offence', () => {
    it('copies everything except the offence dates', () => {
      const originalOffence = {
        chargeUuid: 'original-charge',
        offenceCode: 'PS90037',
        offenceStartDate: new Date('2023-05-10'),
        offenceEndDate: new Date('2023-05-11'),
        outcomeUuid: 'non-custodial-outcome',
      } as Offence
      const session = { offences: {} } as unknown as Partial<SessionData>

      const duplicate = service.setSessionDuplicatedOffence(session, 'P123', '1', originalOffence)

      expect(duplicate.chargeUuid).not.toBe(originalOffence.chargeUuid)
      expect(duplicate.duplicatedFromUuid).toBe(originalOffence.chargeUuid)
      expect(duplicate.offenceCode).toBe('PS90037')
      expect(duplicate.outcomeUuid).toBe('non-custodial-outcome')
      expect(duplicate.offenceStartDate).toBeUndefined()
      expect(duplicate.offenceEndDate).toBeUndefined()
      expect(duplicate.sentence).toBeUndefined()
      expect(originalOffence.offenceStartDate).toEqual(new Date('2023-05-10'))
      expect(service.validateDuplicatedOffenceMandatoryFields(duplicate)).toEqual([
        { text: 'You must enter a committed on date', href: '#edit-offence-date-cta' },
      ])
    })
  })

  describe('markSentenceAsActive', () => {
    it('sets the sentence status to ACTIVE and clears any previously stored reason', () => {
      const offence = {
        chargeUuid: '1',
        sentence: {
          sentenceUuid: '1',
          status: 'INACTIVE',
          reason: 'Sentence quashed on appeal',
        },
      } as Offence

      const errors = service.markSentenceAsActive(offence, { confirmMarkAsActive: 'true' })

      expect(errors.length).toBe(0)
      expect(offence.sentence.status).toBe('ACTIVE')
      expect(offence.sentence.reason).toBeUndefined()
    })

    it('does not change the sentence when the user selects no', () => {
      const offence = {
        chargeUuid: '1',
        sentence: {
          sentenceUuid: '1',
          status: 'INACTIVE',
          reason: 'Sentence quashed on appeal',
        },
      } as Offence

      const errors = service.markSentenceAsActive(offence, { confirmMarkAsActive: 'false' })

      expect(errors.length).toBe(0)
      expect(offence.sentence.status).toBe('INACTIVE')
      expect(offence.sentence.reason).toBe('Sentence quashed on appeal')
    })
  })

  describe('validateDuplicatedOffenceMandatoryFields', () => {
    const completeSentence = {
      sentenceTypeClassification: 'UNKNOWN',
      sentenceServeType: 'FORTHWITH',
    } as Offence['sentence']

    it('returns no errors when committed on and consecutive or concurrent are entered', () => {
      const offence = { offenceStartDate: new Date(), sentence: completeSentence } as Offence
      expect(service.validateDuplicatedOffenceMandatoryFields(offence)).toEqual([])
    })

    it('requires only the committed on date for a non-custodial offence', () => {
      const offence = { offenceCode: 'PS90037', outcomeUuid: 'outcome' } as Offence
      expect(service.validateDuplicatedOffenceMandatoryFields(offence)).toEqual([
        { text: 'You must enter a committed on date', href: '#edit-offence-date-cta' },
      ])
    })

    it('returns no errors for a non-custodial offence with an offence date', () => {
      const offence = { offenceCode: 'PS90037', outcomeUuid: 'outcome', offenceStartDate: new Date() } as Offence
      expect(service.validateDuplicatedOffenceMandatoryFields(offence)).toEqual([])
    })

    it('requires consecutive or concurrent', () => {
      const offence = {
        offenceStartDate: new Date(),
        sentence: { ...completeSentence, sentenceServeType: undefined },
      } as Offence
      expect(service.validateDuplicatedOffenceMandatoryFields(offence)).toEqual([
        {
          text: 'You must enter whether this offence is consecutive or concurrent',
          href: '#edit-sentence-serve-type-cta',
        },
      ])
    })

    it('requires committed on even after consecutive or concurrent is entered', () => {
      const offence = { sentence: completeSentence } as Offence
      expect(service.validateDuplicatedOffenceMandatoryFields(offence)).toEqual([
        { text: 'You must enter a committed on date', href: '#edit-offence-date-cta' },
      ])
    })

    it('requires committed on before consecutive or concurrent', () => {
      const offence = { sentence: { ...completeSentence, sentenceServeType: undefined } } as Offence
      expect(service.validateDuplicatedOffenceMandatoryFields(offence)).toEqual([
        { text: 'You must enter a committed on date', href: '#edit-offence-date-cta' },
        {
          text: 'You must enter whether this offence is consecutive or concurrent',
          href: '#edit-sentence-serve-type-cta',
        },
      ])
    })

    it('keeps other sentence errors when committed on and consecutive or concurrent are missing', () => {
      const offence = { sentence: {} } as Offence
      expect(service.validateDuplicatedOffenceMandatoryFields(offence)).toEqual([
        { text: 'You must enter the sentence type', href: '#' },
        { text: 'You must enter a committed on date', href: '#edit-offence-date-cta' },
        {
          text: 'You must enter whether this offence is consecutive or concurrent',
          href: '#edit-sentence-serve-type-cta',
        },
      ])
    })
  })

  describe('validateOffenceMandatoryFields', () => {
    it('uses the supplied offence date error text', () => {
      const offence = { sentence: {} } as Offence
      const errors = service.validateOffenceMandatoryFields(offence, 'You must enter a committed on date')
      expect(errors).toContainEqual({ href: '#', text: 'You must enter a committed on date' })
      expect(errors).not.toContainEqual({ href: '#', text: 'You must enter the offence date' })
    })

    it('no errors for if no sentence on offence', () => {
      const offence = {} as Offence
      const errors = service.validateOffenceMandatoryFields(offence)
      expect(errors.length).toBe(0)
    })

    it('the correct errors are returned if no sentence type and no sentence length', () => {
      const offence = { sentence: {}, offenceStartDate: new Date() } as Offence
      const errors = service.validateOffenceMandatoryFields(offence)
      expect(errors).toEqual([
        {
          href: '#',
          text: 'You must enter the sentence type',
        },
      ])
    })

    it('the correct error is returned if no offence date is entered', () => {
      const offence = { sentence: {} } as Offence
      const errors = service.validateOffenceMandatoryFields(offence)
      expect(errors).toContainEqual({
        href: '#',
        text: 'You must enter the offence date',
      })
    })

    it('the correct errors are returned if there is a sentence type of STANDARD and no sentence lengths', () => {
      const offence = {
        sentence: {
          sentenceServeType: 'CONSECUTIVE',
          consecutiveToSentenceUuid: 'uuid1',
          sentenceTypeClassification: 'STANDARD',
          periodLengths: [],
        },
        offenceStartDate: new Date(),
      } as Offence
      const errors = service.validateOffenceMandatoryFields(offence)
      expect(errors).toEqual([
        {
          href: '#',
          text: 'You must enter the sentence length',
        },
      ])
    })

    it('no errors are returned if there is an unknown sentence type (legacy) and no sentence lengths', () => {
      const offence = {
        sentence: {
          sentenceServeType: 'CONSECUTIVE',
          consecutiveToSentenceUuid: 'uuid1',
          sentenceTypeClassification: 'LEGACY_UNKNOWN',
          periodLengths: [],
        },
        offenceStartDate: new Date(),
      } as Offence
      const errors = service.validateOffenceMandatoryFields(offence)
      expect(errors).toEqual([])
    })

    it('the correct errors are returned if there is a sentence type of SOPC and no sentence lengths', () => {
      const offence = {
        sentence: {
          sentenceServeType: 'CONSECUTIVE',
          consecutiveToSentenceUuid: 'uuid1',
          sentenceTypeClassification: 'SOPC',
          periodLengths: [],
        },
        offenceStartDate: new Date(),
      } as Offence
      const errors = service.validateOffenceMandatoryFields(offence)
      expect(errors).toEqual([
        {
          href: '#',
          text: 'You must enter the sentence length',
        },
        {
          href: '#',
          text: 'You must enter the licence period',
        },
      ])
    })

    it('correct errors returned if sentence type is CONSECUTIVE but sentence-consec-to is not set', () => {
      const offence = {
        sentence: {
          sentenceServeType: 'CONSECUTIVE',
          sentenceTypeClassification: 'UNKNOWN',
          periodLengths: [{ periodLengthType: 'SENTENCE_LENGTH' }],
        },
        offenceStartDate: new Date(),
      } as Offence
      const errors = service.validateOffenceMandatoryFields(offence)
      expect(errors).toEqual([
        {
          href: '#',
          text: 'You must enter consecutive to details',
        },
      ])
    })

    it('correct errors returned if many period lengths of the same type', () => {
      const offence = {
        sentence: {
          sentenceServeType: 'FORTHWITH',
          sentenceTypeClassification: 'UNKNOWN',
          periodLengths: [
            {
              uuid: '5',
              periodOrder: ['years', 'months', 'weeks', 'days'],
              periodLengthType: 'SENTENCE_LENGTH',
            },
            {
              uuid: '6',
              periodOrder: ['years', 'months', 'weeks', 'days'],
              periodLengthType: 'SENTENCE_LENGTH',
            },
          ],
        },
        offenceStartDate: new Date(),
      } as Offence
      const errors = service.validateOffenceMandatoryFields(offence)
      expect(errors).toEqual([
        {
          href: '#',
          text: 'This sentence has an invalid number of period lengths',
        },
      ])
    })

    it('no errors returned if all sentence mandatory details populated', () => {
      const offence = {
        sentence: {
          sentenceServeType: 'CONSECUTIVE',
          sentenceTypeClassification: 'UNKNOWN',
          consecutiveToSentenceUuid: 'uuid1',
          periodLengths: [{ periodLengthType: 'SENTENCE_LENGTH' }],
        },
        offenceStartDate: new Date(),
      } as Offence
      const errors = service.validateOffenceMandatoryFields(offence)
      expect(errors).toEqual([])
    })
  })

  describe('correctManyPeriodLengths', () => {
    it('clear all other period length types and keep uuid', () => {
      const nomsId = 'P123'
      const courtCaseReference = '1'
      const chargeUuid = '1'
      const offence = {
        chargeUuid,
        sentence: {
          sentenceUuid: '2',
          periodLengths: [
            {
              uuid: '5',
              periodOrder: ['years', 'months', 'weeks', 'days'],
              periodLengthType: 'SENTENCE_LENGTH',
            },
            {
              uuid: '6',
              periodOrder: ['years', 'months', 'weeks', 'days'],
              periodLengthType: 'SENTENCE_LENGTH',
            },
            {
              uuid: '7',
              periodOrder: ['years', 'months', 'weeks', 'days'],
              periodLengthType: 'SENTENCE_LENGTH',
            },
          ],
        },
      } as Offence
      const session = {
        offences: {
          [`${nomsId}-${courtCaseReference}-${chargeUuid}`]: offence,
        },
      } as unknown as Partial<SessionData>
      const correctManyPeriodLengthsForm = {
        correctPeriodLengthUuid: '6',
        'sentenceLength-years': 'c',
      } as CorrectManyPeriodLengthsForm
      const errors = service.correctManyPeriodLengths(
        session,
        nomsId,
        courtCaseReference,
        correctManyPeriodLengthsForm,
        'SENTENCE_LENGTH',
        undefined,
        chargeUuid, // Pass chargeUuid
      )
      expect(errors.length).toBe(0)
      expect(offence.sentence.periodLengths.length).toBe(1)
      const periodLength = offence.sentence.periodLengths[0]
      expect(periodLength.uuid).toBe(correctManyPeriodLengthsForm.correctPeriodLengthUuid)
    })

    it('clear only legacy code period length types keeping other legacy code', () => {
      const nomsId = 'P123'
      const courtCaseReference = '1'
      const chargeUuid = '1'
      const offence = {
        chargeUuid,
        sentence: {
          sentenceUuid: '2',
          periodLengths: [
            {
              uuid: '5',
              periodOrder: ['years', 'months', 'weeks', 'days'],
              periodLengthType: 'UNSUPPORTED',
              legacyData: {
                sentenceTermCode: 'UNSUPPORTED123',
              },
            },
            {
              uuid: '6',
              periodOrder: ['years', 'months', 'weeks', 'days'],
              periodLengthType: 'UNSUPPORTED',
              legacyData: {
                sentenceTermCode: 'UNSUPPORTED123',
              },
            },
            {
              uuid: '7',
              periodOrder: ['years', 'months', 'weeks', 'days'],
              periodLengthType: 'UNSUPPORTED',
              legacyData: {
                sentenceTermCode: 'UNSUPPORTED999',
              },
            },
          ],
        },
      } as Offence
      const session = {
        offences: {
          [`${nomsId}-${courtCaseReference}-${chargeUuid}`]: offence,
        },
      } as unknown as Partial<SessionData>
      const correctManyPeriodLengthsForm = {
        correctPeriodLengthUuid: '6',
      } as CorrectManyPeriodLengthsForm
      const errors = service.correctManyPeriodLengths(
        session,
        nomsId,
        courtCaseReference,
        correctManyPeriodLengthsForm,
        'UNSUPPORTED',
        'UNSUPPORTED123',
        chargeUuid, // Pass chargeUuid
      )
      expect(errors.length).toBe(0)
      expect(offence.sentence.periodLengths.length).toBe(2)
      expect(offence.sentence.periodLengths.map(periodLength => periodLength.uuid).sort()).toEqual(['6', '7'])
    })

    it('clear all types and replace with new period length', () => {
      const nomsId = 'P123'
      const courtCaseReference = '1'
      const chargeUuid = '1'
      const offence = {
        chargeUuid,
        sentence: {
          sentenceUuid: '2',
          periodLengths: [
            {
              uuid: '5',
              years: '5',
              periodOrder: ['years', 'months', 'weeks', 'days'],
              periodLengthType: 'SENTENCE_LENGTH',
            },
            {
              uuid: '6',
              years: '6',
              periodOrder: ['years', 'months', 'weeks', 'days'],
              periodLengthType: 'SENTENCE_LENGTH',
            },
            {
              uuid: '7',
              years: '7',
              periodOrder: ['years', 'months', 'weeks', 'days'],
              periodLengthType: 'SENTENCE_LENGTH',
            },
          ],
        },
      } as Offence
      const session = {
        offences: {
          [`${nomsId}-${courtCaseReference}-${chargeUuid}`]: offence,
        },
      } as unknown as Partial<SessionData>
      const correctManyPeriodLengthsForm = {
        correctPeriodLengthUuid: 'NONE',
        'sentenceLength-years': '1',
      } as CorrectManyPeriodLengthsForm
      const errors = service.correctManyPeriodLengths(
        session,
        nomsId,
        courtCaseReference,
        correctManyPeriodLengthsForm,
        'SENTENCE_LENGTH',
        undefined,
        chargeUuid, // Pass chargeUuid
      )
      expect(errors.length).toBe(0)
      expect(offence.sentence.periodLengths.length).toBe(1)
      const periodLength = offence.sentence.periodLengths[0]
      expect(periodLength.years).toBe(correctManyPeriodLengthsForm['sentenceLength-years'])
    })
  })

  it('clear all types and replace with new alternative period length', () => {
    const nomsId = 'P123'
    const courtCaseReference = '1'
    const chargeUuid = '1'
    const offence = {
      chargeUuid,
      sentence: {
        sentenceUuid: '2',
        periodLengths: [
          {
            uuid: '5',
            years: '5',
            periodOrder: ['years', 'months', 'weeks', 'days'],
            periodLengthType: 'SENTENCE_LENGTH',
          },
          {
            uuid: '6',
            years: '6',
            periodOrder: ['years', 'months', 'weeks', 'days'],
            periodLengthType: 'SENTENCE_LENGTH',
          },
          {
            uuid: '7',
            years: '7',
            periodOrder: ['years', 'months', 'weeks', 'days'],
            periodLengthType: 'SENTENCE_LENGTH',
          },
        ],
      },
    } as Offence
    const session = {
      offences: {
        [`${nomsId}-${courtCaseReference}-${chargeUuid}`]: offence,
      },
    } as unknown as Partial<SessionData>
    const correctManyAlterantivePeriodLengthsForm = {
      'firstSentenceLength-value': '5',
      'firstSentenceLength-period': 'months',
      'secondSentenceLength-value': '2',
      'secondSentenceLength-period': 'years',
    } as CorrectAlternativeManyPeriodLengthsForm

    const errors = service.correctManyAlternativePeriodLength(
      session,
      nomsId,
      courtCaseReference,
      correctManyAlterantivePeriodLengthsForm,
      'SENTENCE_LENGTH',
      undefined,
      chargeUuid, // Pass chargeUuid
    )
    expect(errors.length).toBe(0)
    expect(offence.sentence.periodLengths.length).toBe(1)
    const periodLength = offence.sentence.periodLengths[0]
    expect(periodLength.years).toBe(correctManyAlterantivePeriodLengthsForm['secondSentenceLength-value'])
  })

  describe('validateUnknownRecallSentenceMandatoryFields', () => {
    it('all errors for nothing on offence', () => {
      const offence = {} as Offence
      const errors = service.validateUnknownRecallSentenceMandatoryFields(offence)
      expect(errors).toEqual([
        {
          href: '#',
          text: 'Enter the offence date',
        },
        {
          href: '#',
          text: 'Enter the conviction date',
        },
        {
          href: '#',
          text: 'Enter the sentence type',
        },
      ])
    })

    it('error when sentence type is unknown pre recall', () => {
      const offence = {
        offenceStartDate: new Date(),
        sentence: {
          convictionDate: new Date(),
          sentenceTypeId: 'f9a1551e-86b1-425b-96f7-23465a0f05fc',
          sentenceTypeClassification: 'LEGACY_RECALL',
        },
      } as Offence
      const errors = service.validateUnknownRecallSentenceMandatoryFields(offence)
      expect(errors).toEqual([
        {
          href: '#',
          text: 'Enter the sentence type',
        },
      ])
    })

    it('error when not all required period lengths are entered', () => {
      const offence = {
        offenceStartDate: new Date(),
        sentence: {
          convictionDate: new Date(),
          sentenceTypeId: '123',
          sentenceTypeClassification: 'STANDARD',
          periodLengths: [],
        },
      } as Offence
      const errors = service.validateUnknownRecallSentenceMandatoryFields(offence)
      expect(errors).toEqual([
        {
          href: '#',
          text: 'Enter the sentence length',
        },
      ])
    })

    it('error when fine sentence type selected but no fine amount', () => {
      const offence = {
        offenceStartDate: new Date(),
        sentence: {
          convictionDate: new Date(),
          sentenceTypeId: '123',
          sentenceTypeClassification: 'FINE',
          periodLengths: [
            {
              uuid: '1',
              periodLengthType: 'TERM_LENGTH',
            },
          ],
        },
      } as Offence
      const errors = service.validateUnknownRecallSentenceMandatoryFields(offence)
      expect(errors).toEqual([
        {
          href: '#',
          text: 'Enter the fine amount',
        },
      ])
    })
  })

  describe('setOffenceValue', () => {
    it('sets offence value to -1 when no is selected', () => {
      const nomsId = 'P123'
      const courtCaseReference = '1'
      const chargeUuid = '1'

      const offence = {
        chargeUuid,
        hasOffenceValue: 'true',
        offenceValue: 1000,
      } as Offence

      const session = {
        offences: {
          [`${nomsId}-${courtCaseReference}-${chargeUuid}`]: offence,
        },
      } as unknown as Partial<SessionData>

      const errors = service.setOffenceValue(session, nomsId, courtCaseReference, chargeUuid, {
        hasOffenceValue: 'false',
        offenceValue: 1000,
      })

      expect(errors).toEqual([])
      expect(offence.hasOffenceValue).toBe('false')
      expect(offence.offenceValue).toBe(-1)
    })

    it('sets numeric offence value when yes is selected', () => {
      const nomsId = 'P123'
      const courtCaseReference = '1'
      const chargeUuid = '1'

      const offence = {
        chargeUuid,
      } as Offence

      const session = {
        offences: {
          [`${nomsId}-${courtCaseReference}-${chargeUuid}`]: offence,
        },
      } as unknown as Partial<SessionData>

      const errors = service.setOffenceValue(session, nomsId, courtCaseReference, chargeUuid, {
        hasOffenceValue: 'true',
        offenceValue: 250.5,
      })

      expect(errors).toEqual([])
      expect(offence.hasOffenceValue).toBe('true')
      expect(offence.offenceValue).toBe(250.5)
    })
  })

  describe('outcome changes retain offenceValue and hasOffenceValue', () => {
    it('retains offenceValue and hasOffenceValue in setOffenceOutcome when changing to non-sentencing outcome', async () => {
      const nomsId = 'P123'
      const courtCaseReference = '1'
      const chargeUuid = '1'

      const offence = {
        chargeUuid,
        hasOffenceValue: 'true',
        offenceValue: 500,
        findingOfDomesticAbuse: true,
        aggravatingFactors: [{ code: 'AF1' }],
        sentence: {
          sentenceUuid: 's1',
        },
      } as unknown as Offence

      const session = {
        offences: {
          [`${nomsId}-${courtCaseReference}-${chargeUuid}`]: offence,
        },
      } as unknown as Partial<SessionData>

      refDataService.getChargeOutcomeById.mockResolvedValue({
        outcomeUuid: 'non-sentencing-uuid',
        outcomeName: 'Remanded in custody',
        outcomeType: 'REMAND',
        displayOrder: 1,
        dispositionCode: 'I',
        nomisCode: '10',
        status: 'ACTIVE',
      })
      remandAndSentencingService.hasSentenceAfterOnOtherCourtAppearance.mockResolvedValue({
        hasSentenceAfterOnOtherCourtAppearance: false,
      })

      const { errors } = await service.setOffenceOutcome(
        session,
        nomsId,
        courtCaseReference,
        { offenceOutcome: 'non-sentencing-uuid' },
        [],
        'user1',
        chargeUuid,
      )

      expect(errors).toEqual([])
      expect(offence.sentence).toBeUndefined()
      expect(offence.findingOfDomesticAbuse).toBeUndefined()
      expect(offence.aggravatingFactors).toBeUndefined()
      expect(offence.offenceValue).toBe(500)
      expect(offence.hasOffenceValue).toBe('true')
    })

    it('retains offenceValue and hasOffenceValue in updateOffenceOutcome when changing to non-sentencing outcome', async () => {
      const nomsId = 'P123'
      const courtCaseReference = '1'
      const chargeUuid = '1'

      const offence = {
        chargeUuid,
        hasOffenceValue: 'true',
        offenceValue: 750,
        findingOfDomesticAbuse: true,
        aggravatingFactors: [{ code: 'AF1' }],
        sentence: {
          sentenceUuid: 's1',
        },
      } as unknown as Offence

      const session = {
        offences: {
          [`${nomsId}-${courtCaseReference}-${chargeUuid}`]: offence,
        },
      } as unknown as Partial<SessionData>

      refDataService.getChargeOutcomeById.mockResolvedValue({
        outcomeUuid: 'non-sentencing-uuid',
        outcomeName: 'Dismissed',
        outcomeType: 'NON_CUSTODIAL',
        displayOrder: 1,
        dispositionCode: 'F',
        nomisCode: '20',
        status: 'ACTIVE',
      })

      const { errors } = await service.updateOffenceOutcome(
        session,
        nomsId,
        courtCaseReference,
        { offenceOutcome: 'non-sentencing-uuid' },
        chargeUuid,
        'user1',
      )

      expect(errors).toEqual([])
      expect(offence.sentence).toBeUndefined()
      expect(offence.findingOfDomesticAbuse).toBeUndefined()
      expect(offence.aggravatingFactors).toBeUndefined()
      expect(offence.offenceValue).toBe(750)
      expect(offence.hasOffenceValue).toBe('true')
    })

    it('retains offenceValue and hasOffenceValue in setOffenceAppealOutcome when changing to non-sentencing outcome', async () => {
      const nomsId = 'P123'
      const courtCaseReference = '1'
      const chargeUuid = '1'

      const offence = {
        chargeUuid,
        hasOffenceValue: 'true',
        offenceValue: 300,
        findingOfDomesticAbuse: true,
        aggravatingFactors: [{ code: 'AF1' }],
        sentence: {
          sentenceUuid: 's1',
        },
      } as unknown as Offence

      const session = {
        offences: {
          [`${nomsId}-${courtCaseReference}-${chargeUuid}`]: offence,
        },
      } as unknown as Partial<SessionData>

      refDataService.getChargeOutcomeById.mockResolvedValue({
        outcomeUuid: 'non-sentencing-uuid',
        outcomeName: 'Quashed',
        outcomeType: 'NON_CUSTODIAL',
        displayOrder: 1,
        dispositionCode: 'F',
        nomisCode: '30',
        status: 'ACTIVE',
      })

      const { errors } = await service.setOffenceAppealOutcome(
        session,
        {
          nomsId,
          courtCaseReference,
          chargeUuid,
          addOrEditCourtCase: 'edit-court-case',
          addOrEditCourtAppearance: 'add-court-appearance',
          appearanceReference: '1',
        },
        { offenceOutcome: 'non-sentencing-uuid' },
        [],
        'user1',
      )

      expect(errors).toEqual([])
      expect(offence.sentence).toBeUndefined()
      expect(offence.findingOfDomesticAbuse).toBeUndefined()
      expect(offence.aggravatingFactors).toBeUndefined()
      expect(offence.offenceValue).toBe(300)
      expect(offence.hasOffenceValue).toBe('true')
    })
  })
})
