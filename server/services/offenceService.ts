import type {
  ConfirmMarkSentenceAsActiveForm,
  CorrectAlternativeManyPeriodLengthsForm,
  CorrectManyPeriodLengthsForm,
  FirstSentenceConsecutiveToForm,
  IsOffenceDateSameForm,
  MarkSentencesAsInactiveReasonForm,
  OffenceAlternativePeriodLengthForm,
  OffenceConfirmOffenceForm,
  OffenceConvictionDateForm,
  OffenceCountNumberForm,
  OffenceFineAmountForm,
  OffenceOffenceCodeForm,
  OffenceOffenceDateForm,
  OffenceOffenceNameForm,
  OffenceOffenceOutcomeForm,
  OffenceSentenceServeTypeForm,
  OffenceSentenceTypeForm,
  MoreThanOneOffenceForm,
  ReviewOffencesForm,
  SentenceConsecutiveToForm,
  SentenceIsSentenceConsecutiveToForm,
  SentenceLengthForm,
  UpdateOffenceOutcomesForm,
  SelectJudicialFindingsForm,
  AppealOffenceOutcomeForm,
  OffenceValueForm,
} from 'forms'
import type { CourtAppearance, Offence, Sentence, SentenceLength, UrlParameters } from 'models'
import dayjs from 'dayjs'
import { SessionData } from 'express-session'
import { groupAndSortPeriodLengths } from '@ministryofjustice/hmpps-court-cases-release-dates-design/hmpps/utils/utils'
import validate from '../validation/validation'
import { extractKeyValue, formatDate, toDateString } from '../utils/utils'
import {
  alternativeSentenceLengthFormToSentenceLength,
  sentenceLengthFormToSentenceLength,
} from '../utils/mappingUtils'
import ManageOffencesService from './manageOffencesService'
import sentenceTypePeriodLengths from '../resources/sentenceTypePeriodLengths'
import periodLengthTypeHeadings from '../resources/PeriodLengthTypeHeadings'
import type { Offence as ApiOffence } from '../@types/manageOffencesApi'
import { ChargeOutcome } from '../@types/remandAndSentencingApi'
import RemandAndSentencingService from './remandAndSentencingService'
import sentenceServeTypes from '../resources/sentenceServeTypes'
import RefDataService from './refDataService'
import REPLACEMENT_OUTCOME_UUID, { NO_OFFENCE_VALUE, SENTENCE_VARIED_OUTCOME_UUID } from '../utils/constants'

export default class OffenceService {
  constructor(
    private readonly manageOffencesService: ManageOffencesService,
    private readonly remandAndSentencingService: RemandAndSentencingService,
    private readonly refDataService: RefDataService,
  ) {}

  setOffenceDates(
    session: Partial<SessionData>,
    nomsId: string,
    courtCaseReference: string,
    offenceOffenceDateForm: OffenceOffenceDateForm,
    warrantDate: Date,
    overallConvictionDate: Date,
    chargeUuid: string,
  ) {
    const id = this.getOffenceId(nomsId, courtCaseReference, chargeUuid)
    const offence = this.getOffence(session.offences, id)
    let convictionDateString = ''
    if (offence.sentence?.convictionDate) {
      const convictionDate = new Date(offence.sentence.convictionDate)
      convictionDateString = toDateString(
        convictionDate.getFullYear().toString(),
        (convictionDate.getMonth() + 1).toString(),
        convictionDate.getDate().toString(),
      )
    } else if (overallConvictionDate) {
      convictionDateString = toDateString(
        overallConvictionDate.getFullYear().toString(),
        (overallConvictionDate.getMonth() + 1).toString(),
        overallConvictionDate.getDate().toString(),
      )
    }
    let isValidOffenceStartDateRule = ''
    let startDateString = ''
    const warrantDateString = toDateString(
      warrantDate.getFullYear().toString(),
      (warrantDate.getMonth() + 1).toString(),
      warrantDate.getDate().toString(),
    )
    if (
      offenceOffenceDateForm['offenceStartDate-day'] &&
      offenceOffenceDateForm['offenceStartDate-month'] &&
      offenceOffenceDateForm['offenceStartDate-year']
    ) {
      startDateString = toDateString(
        offenceOffenceDateForm['offenceStartDate-year'],
        offenceOffenceDateForm['offenceStartDate-month'],
        offenceOffenceDateForm['offenceStartDate-day'],
      )
      isValidOffenceStartDateRule = `|isValidDate:${startDateString}|isPastDate:${startDateString}|isWithinLast100Years:${startDateString}|isSameOrBeforeWarrantDate:${warrantDateString},${startDateString}`
      if (convictionDateString) {
        isValidOffenceStartDateRule += `|isSameOrBeforeConvictionDate:${convictionDateString},${startDateString}`
      }
    }

    let isValidOffenceEndDateRule = ''
    let endDateString: string
    if (
      offenceOffenceDateForm['offenceEndDate-day'] &&
      offenceOffenceDateForm['offenceEndDate-month'] &&
      offenceOffenceDateForm['offenceEndDate-year']
    ) {
      endDateString = toDateString(
        offenceOffenceDateForm['offenceEndDate-year'],
        offenceOffenceDateForm['offenceEndDate-month'],
        offenceOffenceDateForm['offenceEndDate-day'],
      )
      isValidOffenceEndDateRule = `|isValidDate:${endDateString}|isPastDate:${endDateString}|isWithinLast100Years:${endDateString}|isSameOrBeforeWarrantDate:${warrantDateString},${endDateString}`
      if (startDateString) {
        isValidOffenceEndDateRule += `|isAfterDate:${startDateString},${endDateString}`
      }
      if (convictionDateString) {
        isValidOffenceEndDateRule += `|isSameOrBeforeConvictionDate:${convictionDateString},${endDateString}`
      }
    }

    const errors = validate(
      offenceOffenceDateForm,
      {
        'offenceStartDate-day': `required${isValidOffenceStartDateRule}`,
        'offenceStartDate-month': `required`,
        'offenceStartDate-year': `required`,
        'offenceEndDate-day': `requiredFieldWith:offenceEndDate-month,offenceEndDate-year${isValidOffenceEndDateRule}`,
        'offenceEndDate-month': 'requiredFieldWith:offenceEndDate-day,offenceEndDate-year',
        'offenceEndDate-year': 'requiredFieldWith:offenceEndDate-day,offenceEndDate-month',
      },
      {
        'required.offenceStartDate-year': 'Offence start date must include year',
        'required.offenceStartDate-month': 'Offence start date must include month',
        'required.offenceStartDate-day': 'Offence start date must include day',
        'isValidDate.offenceStartDate-day': 'This date does not exist.',
        'isPastDate.offenceStartDate-day': 'The offence start date must be a date from the past',
        'isWithinLast100Years.offenceStartDate-day': 'All dates must be within the last 100 years from today’s date',
        'isSameOrBeforeWarrantDate.offenceStartDate-day':
          'The offence start date must be on or before the warrant date',
        'isSameOrBeforeConvictionDate.offenceStartDate-day':
          'The offence start date must be on or before the conviction date',
        'requiredFieldWith.offenceEndDate-day': 'Offence end date must include day',
        'requiredFieldWith.offenceEndDate-month': 'Offence end date must include month',
        'requiredFieldWith.offenceEndDate-year': 'Offence end date must include year',
        'isValidDate.offenceEndDate-day': 'This date does not exist.',
        'isPastDate.offenceEndDate-day': 'The offence end date must be a date from the past',
        'isAfterDate.offenceEndDate-day': 'The offence end date must be after the offence start date',
        'isWithinLast100Years.offenceEndDate-day': 'All dates must be within the last 100 years from today’s date',
        'isSameOrBeforeWarrantDate.offenceEndDate-day': 'The offence end date must be on or before the warrant date',
        'isSameOrBeforeConvictionDate.offenceEndDate-day':
          'The offence end date must be on or before the conviction date',
      },
    )

    if (errors.length === 0) {
      const offenceStartDate = dayjs({
        year: offenceOffenceDateForm['offenceStartDate-year'],
        month: parseInt(offenceOffenceDateForm['offenceStartDate-month'], 10) - 1,
        day: offenceOffenceDateForm['offenceStartDate-day'],
      })

      offence.offenceStartDate = offenceStartDate.toDate()
      if (offenceOffenceDateForm['offenceEndDate-day']) {
        const offenceEndDate = dayjs({
          year: offenceOffenceDateForm['offenceEndDate-year'],
          month: parseInt(offenceOffenceDateForm['offenceEndDate-month'], 10) - 1,
          day: offenceOffenceDateForm['offenceEndDate-day'],
        })

        offence.offenceEndDate = offenceEndDate.toDate()
      } else {
        delete offence.offenceEndDate
      }
      // eslint-disable-next-line no-param-reassign
      session.offences[id] = offence
    }
    return errors
  }

  setIsOffenceDateSame(
    session: Partial<SessionData>,
    nomsId: string,
    courtCaseReference: string,
    chargeUuid: string,
    isOffenceDateSameForm: IsOffenceDateSameForm,
    originalOffence: Offence,
    warrantDate: Date,
    overallConvictionDate: Date,
  ) {
    const errors = validate(
      isOffenceDateSameForm,
      {
        offenceDateIsSame: 'required',
      },
      {
        'required.offenceDateIsSame': `You must select whether the offence date is ${formatDate(originalOffence.offenceStartDate)}${originalOffence.offenceEndDate ? ` to ${formatDate(originalOffence.offenceEndDate)}` : ''}`,
      },
    )
    if (isOffenceDateSameForm.offenceDateIsSame === 'false') {
      const offenceDateErrors = this.setOffenceDates(
        session,
        nomsId,
        courtCaseReference,
        { ...isOffenceDateSameForm },
        warrantDate,
        overallConvictionDate,
        chargeUuid,
      )
      errors.push(...offenceDateErrors)
    }
    if (errors.length === 0) {
      const id = this.getOffenceId(nomsId, courtCaseReference, chargeUuid)
      const offence = this.getOffence(session.offences, id)
      offence.offenceDateIsSame = isOffenceDateSameForm.offenceDateIsSame
      if (isOffenceDateSameForm.offenceDateIsSame === 'true') {
        offence.offenceStartDate = originalOffence.offenceStartDate
        offence.offenceEndDate = originalOffence.offenceEndDate
      }
      // eslint-disable-next-line no-param-reassign
      session.offences[id] = offence
    }
    return errors
  }

  async setOffenceCode(
    session: Partial<SessionData>,
    nomsId: string,
    courtCaseReference: string,
    username: string,
    offenceCodeForm: OffenceOffenceCodeForm,
    chargeUuid: string,
  ): Promise<{
    errors: {
      text?: string
      html?: string
      href: string
    }[]
    offence: ApiOffence
  }> {
    const errors = validate(
      offenceCodeForm,
      {
        offenceCode: `required_without:unknownCode|onlyOne:${offenceCodeForm.unknownCode ?? ''}`,
        unknownCode: `onlyOne:${offenceCodeForm.offenceCode ?? ''}`,
      },
      {
        'onlyOne.offenceCode': 'Either code or unknown must be submitted',
        'onlyOne.unknownCode': 'Either code or unknown must be submitted',
        'required_without.offenceCode': 'You must enter the offence code',
      },
    )
    let apiOffence
    if (offenceCodeForm.offenceCode && !offenceCodeForm.unknownCode) {
      apiOffence = await this.manageOffencesService.getOffenceByCode(offenceCodeForm.offenceCode, username, '')
      if (apiOffence.id === -1) {
        errors.push({ text: 'You must enter a valid offence code.', href: '#offenceCode' })
      }
    }
    if (errors.length === 0 && offenceCodeForm.offenceCode) {
      const id = this.getOffenceId(nomsId, courtCaseReference, chargeUuid)
      const offence = this.getOffence(session.offences, id)
      offence.offenceCode = apiOffence?.code ?? offenceCodeForm.offenceCode
      // eslint-disable-next-line no-param-reassign
      session.offences[id] = offence
    }
    return { errors, offence: apiOffence }
  }

  async setOffenceCodeFromLookup(
    session: Partial<SessionData>,
    nomsId: string,
    courtCaseReference: string,
    username: string,
    offenceNameForm: OffenceOffenceNameForm,
    chargeUuid: string,
  ): Promise<{
    errors: {
      text?: string
      html?: string
      href: string
    }[]
    offence: ApiOffence
  }> {
    const errors = validate(
      offenceNameForm,
      {
        offenceName: 'required',
      },
      {
        'required.offenceName': 'You must enter the offence',
      },
    )
    const [offenceCode] = offenceNameForm.offenceName.split(' ')
    let apiOffence
    if (offenceCode) {
      apiOffence = await this.manageOffencesService.getOffenceByCode(offenceCode, username, '')
      if (apiOffence.id === -1) {
        errors.push({ text: 'You must enter a valid offence.', href: '#offenceName' })
      }
    }
    if (errors.length === 0) {
      const id = this.getOffenceId(nomsId, courtCaseReference, chargeUuid)
      const offence = this.getOffence(session.offences, id)
      offence.offenceCode = apiOffence?.code ?? offenceCode
      // eslint-disable-next-line no-param-reassign
      session.offences[id] = offence
    }
    return { errors, offence: apiOffence }
  }

  setOffenceCodeFromConfirm(
    session: Partial<SessionData>,
    nomsId: string,
    courtCaseReference: string,
    confirmOffenceForm: OffenceConfirmOffenceForm,
    chargeUuid: string,
  ) {
    const id = this.getOffenceId(nomsId, courtCaseReference, chargeUuid)
    const offence = this.getOffence(session.offences, id)
    offence.offenceCode = confirmOffenceForm.offenceCode
    // eslint-disable-next-line no-param-reassign
    session.offences[id] = offence
  }

  getOffenceCode(session: Partial<SessionData>, nomsId: string, courtCaseReference: string, chargeUuid: string) {
    const id = this.getOffenceId(nomsId, courtCaseReference, chargeUuid)
    return this.getOffence(session.offences, id).offenceCode
  }

  async setCountNumber(
    session: Partial<SessionData>,
    nomsId: string,
    courtCaseReference: string,
    chargeUuid: string,
    countNumberForm: OffenceCountNumberForm,
    isRepeatJourney: boolean,
    existingCountNumbers: string[],
    username: string,
  ) {
    let checkCountNumbers = existingCountNumbers
    if (isRepeatJourney) {
      const courtCaseCountNumbers = await this.remandAndSentencingService.getCourtCaseCountNumbers(
        courtCaseReference,
        username,
      )
      checkCountNumbers = checkCountNumbers.concat(
        courtCaseCountNumbers.countNumbers.map(countNumber => countNumber.countNumber),
      )
    }
    let notInRule = ''
    if (checkCountNumbers.length && countNumberForm.countNumber && countNumberForm.hasCountNumber === 'true') {
      notInRule = `|not_in:${checkCountNumbers.join(',')}`
    }
    const errors = validate(
      countNumberForm,
      {
        countNumber: `required_if:hasCountNumber,true|minNumber:1|wholeNumber${notInRule}`,
        hasCountNumber: 'required',
      },
      {
        'required_if.countNumber': 'You must enter a count number.',
        'minNumber.countNumber': 'You must enter a number greater than zero.',
        'wholeNumber.countNumber': 'Enter a whole number for the count number.',
        'required.hasCountNumber': 'You must enter a count number.',
        'not_in.countNumber': 'You must enter a unique count number',
      },
    )
    if (errors.length === 0) {
      const id = this.getOffenceId(nomsId, courtCaseReference, chargeUuid)
      const offence = this.getOffence(session.offences, id)
      const sentence = this.getSentence(offence)
      sentence.hasCountNumber = countNumberForm.hasCountNumber
      if (sentence.hasCountNumber === 'true') {
        sentence.countNumber = countNumberForm.countNumber
      } else {
        sentence.countNumber = '-1'
      }

      offence.sentence = sentence
      // eslint-disable-next-line no-param-reassign
      session.offences[id] = offence
    }
    return errors
  }

  setOffenceValue(
    session: Partial<SessionData>,
    nomsId: string,
    courtCaseReference: string,
    chargeUuid: string,
    offenceValueForm: OffenceValueForm,
  ) {
    if (!offenceValueForm.hasOffenceValue) {
      return [
        {
          href: '#hasOffenceValue',
          text: 'You must select an option.',
        },
      ]
    }

    const errors = validate(
      offenceValueForm,
      {
        offenceValue: 'required_if:hasOffenceValue,true|minCurrency|min:0',
      },
      {
        'required_if.offenceValue': 'You must enter a value.',
        'minCurrency.offenceValue': 'The value must be entered in a valid format, such as £21.34',
      },
    )

    if (errors.length === 0) {
      const id = this.getOffenceId(nomsId, courtCaseReference, chargeUuid)
      const offence = this.getOffence(session.offences, id)

      offence.hasOffenceValue = offenceValueForm.hasOffenceValue
      offence.offenceValue =
        offenceValueForm.hasOffenceValue === 'true' ? Number(offenceValueForm.offenceValue) : NO_OFFENCE_VALUE

      // eslint-disable-next-line no-param-reassign
      session.offences[id] = offence
    }

    return errors
  }

  async setOffenceOutcome(
    session: Partial<SessionData>,
    nomsId: string,
    courtCaseReference: string,
    offenceOutcomeForm: OffenceOffenceOutcomeForm,
    sentenceUuidsInChain: string[],
    username: string,
    chargeUuid: string,
  ): Promise<{
    errors: {
      text?: string
      html?: string
      href: string
    }[]
    outcome: ChargeOutcome
    hasSentencesAfter: boolean
  }> {
    const errors = validate(
      offenceOutcomeForm,
      { offenceOutcome: 'required' },
      { 'required.offenceOutcome': 'You must select the offence outcome' },
    )
    let outcome: ChargeOutcome
    if (errors.length === 0) {
      const id = this.getOffenceId(nomsId, courtCaseReference, chargeUuid)
      const offence = this.getOffence(session.offences, id)
      outcome = await this.refDataService.getChargeOutcomeById(offenceOutcomeForm.offenceOutcome, username)
      if (
        outcome.outcomeType !== 'SENTENCING' &&
        offence.sentence &&
        offenceOutcomeForm.offenceOutcome !== SENTENCE_VARIED_OUTCOME_UUID
      ) {
        const hasSentencesAfter = await this.remandAndSentencingService.hasSentenceAfterOnOtherCourtAppearance(
          sentenceUuidsInChain,
          username,
        )
        if (hasSentencesAfter.hasSentenceAfterOnOtherCourtAppearance) {
          return { errors, outcome, hasSentencesAfter: hasSentencesAfter.hasSentenceAfterOnOtherCourtAppearance }
        }
        delete offence.aggravatingFactors
        delete offence.findingOfDomesticAbuse
        delete offence.sentence
      }
      offence.outcomeUuid = offenceOutcomeForm.offenceOutcome
      offence.updatedOutcome = true
      // eslint-disable-next-line no-param-reassign
      session.offences[id] = offence
    }
    return { errors, outcome, hasSentencesAfter: false }
  }

  async updateOffenceOutcome(
    session: Partial<SessionData>,
    nomsId: string,
    courtCaseReference: string,
    offenceOutcomeForm: OffenceOffenceOutcomeForm,
    chargeUuid: string,
    username: string,
    isMultipleOffences = false,
  ): Promise<{
    errors: {
      text?: string
      html?: string
      href: string
    }[]
    outcome: ChargeOutcome
  }> {
    const errors = validate(
      offenceOutcomeForm,
      { offenceOutcome: 'required' },
      {
        'required.offenceOutcome': isMultipleOffences
          ? 'You must select the new outcome for these offences'
          : 'You must select the new outcome for this offence',
      },
    )
    let outcome: ChargeOutcome
    if (errors.length === 0) {
      const id = this.getOffenceId(nomsId, courtCaseReference, chargeUuid)
      const offence = this.getOffence(session.offences, id)
      outcome = await this.refDataService.getChargeOutcomeById(offenceOutcomeForm.offenceOutcome, username)
      if (outcome.outcomeType !== 'SENTENCING' && offence.sentence) {
        delete offence.aggravatingFactors
        delete offence.findingOfDomesticAbuse
        delete offence.sentence
      }
      offence.outcomeUuid = offenceOutcomeForm.offenceOutcome
      offence.updatedOutcome = true
      // eslint-disable-next-line no-param-reassign
      session.offences[id] = offence
    }
    return { errors, outcome }
  }

  setSentenceReturnUrlKey(
    session: Partial<SessionData>,
    nomsId: string,
    courtCaseReference: string,
    chargeUuid: string,
    returnUrlKey: string,
  ) {
    const id = this.getOffenceId(nomsId, courtCaseReference, chargeUuid)
    const offence = this.getOffence(session.offences, id)
    const sentence = this.getSentence(offence)
    sentence.returnUrlKey = returnUrlKey
    offence.sentence = sentence
    // eslint-disable-next-line no-param-reassign
    session.offences[id] = offence
  }

  setSentenceType(
    session: Partial<SessionData>,
    nomsId: string,
    courtCaseReference: string,
    chargeUuid: string,
    offenceSentenceTypeForm: OffenceSentenceTypeForm,
  ) {
    const errors = validate(
      offenceSentenceTypeForm,
      {
        sentenceType: 'required',
      },
      {
        'required.sentenceType': 'You must select the sentence type',
      },
    )
    if (errors.length === 0) {
      const id = this.getOffenceId(nomsId, courtCaseReference, chargeUuid)
      const offence = this.getOffence(session.offences, id)
      const sentence = this.getSentence(offence)
      const [sentenceTypeId, sentenceTypeClassification] = offenceSentenceTypeForm.sentenceType.split('|')
      sentence.sentenceTypeId = sentenceTypeId
      sentence.sentenceTypeClassification = sentenceTypeClassification
      if (sentence.sentenceTypeClassification !== 'FINE') {
        delete sentence.fineAmount
      }
      offence.sentence = sentence
      // eslint-disable-next-line no-param-reassign
      session.offences[id] = offence
    }
    return errors
  }

  setOffenceFineAmount(
    session: Partial<SessionData>,
    nomsId: string,
    courtCaseReference: string,
    chargeUuid: string,
    offenceFineAmountForm: OffenceFineAmountForm,
  ) {
    const errors = validate(
      offenceFineAmountForm,
      {
        fineAmount: 'required|minCurrency|min:0',
      },
      {
        'required.fineAmount': 'You must provide the fine amount',
        'minCurrency.fineAmount': 'The fine amount must be entered in a valid format, such as £21.34',
      },
    )
    if (errors.length === 0) {
      const id = this.getOffenceId(nomsId, courtCaseReference, chargeUuid)
      const offence = this.getOffence(session.offences, id)
      const sentence = this.getSentence(offence)
      sentence.fineAmount = offenceFineAmountForm.fineAmount
      // eslint-disable-next-line no-param-reassign
      session.offences[id] = offence
    }
    return errors
  }

  updatePeriodLengths(
    session: Partial<SessionData>,
    nomsId: string,
    courtCaseReference: string,
    chargeUuid: string,
    currentOffence: Offence,
  ) {
    const expectedPeriodLengthTypes = sentenceTypePeriodLengths[
      currentOffence.sentence.sentenceTypeClassification
    ].periodLengths.map(periodLength => periodLength.type)
    const currentPeriodLengths =
      currentOffence.sentence?.periodLengths?.map(periodLength => periodLength.periodLengthType) ?? []
    if (!expectedPeriodLengthTypes.every(type => currentPeriodLengths.includes(type))) {
      const id = this.getOffenceId(nomsId, courtCaseReference, chargeUuid)
      const offence = this.getOffence(session.offences, id)
      const sentence = this.getSentence(offence)
      const autoAddPeriodLengths = sentenceTypePeriodLengths[
        currentOffence.sentence.sentenceTypeClassification
      ].periodLengths
        .filter(periodLengthConfig => periodLengthConfig.auto)
        .map(periodLengthConfig => {
          return { ...periodLengthConfig.periodLength, uuid: crypto.randomUUID() }
        })
      sentence.periodLengths = autoAddPeriodLengths
      offence.sentence = sentence
      // eslint-disable-next-line no-param-reassign
      session.offences[id] = offence
    }
  }

  setInitialPeriodLengths(
    session: Partial<SessionData>,
    nomsId: string,
    courtCaseReference: string,
    periodLengths: SentenceLength[],
    chargeUuid: string,
  ) {
    const id = this.getOffenceId(nomsId, courtCaseReference, chargeUuid)
    const offence = this.getOffence(session.offences, id)
    const sentence = this.getSentence(offence)
    sentence.periodLengths = periodLengths
    offence.sentence = sentence
    // eslint-disable-next-line no-param-reassign
    session.offences[id] = offence
  }

  setPeriodLength(
    session: Partial<SessionData>,
    nomsId: string,
    courtCaseReference: string,
    chargeUuid: string,
    offenceSentenceLengthForm: SentenceLengthForm,
    periodLengthType: string,
    periodLengthHeader: string,
  ) {
    const errors = validate(
      offenceSentenceLengthForm,
      {
        'sentenceLength-years': 'requireSentenceLength|minWholeNumber:0|requireOneNonZeroSentenceLength',
        'sentenceLength-months': 'minWholeNumber:0',
        'sentenceLength-weeks': 'minWholeNumber:0',
        'sentenceLength-days': 'minWholeNumber:0',
      },
      {
        'requireSentenceLength.sentenceLength-years': `You must enter the ${periodLengthHeader}`,
        'minWholeNumber.sentenceLength-years': 'The number must be a whole number, or 0',
        'minWholeNumber.sentenceLength-months': 'The number must be a whole number, or 0',
        'minWholeNumber.sentenceLength-weeks': 'The number must be a whole number, or 0',
        'minWholeNumber.sentenceLength-days': 'The number must be a whole number, or 0',
        'requireOneNonZeroSentenceLength.sentenceLength-years': `The ${periodLengthHeader} cannot be 0`,
      },
    )
    if (errors.length === 0) {
      const id = this.getOffenceId(nomsId, courtCaseReference, chargeUuid)
      const offence = this.getOffence(session.offences, id)
      const sentence = this.getSentence(offence)
      const periodLengths = sentence.periodLengths ?? []
      const sentenceLength = sentenceLengthFormToSentenceLength(
        offenceSentenceLengthForm,
        periodLengthType,
        periodLengthTypeHeadings[periodLengthType],
      )
      const index = periodLengths.findIndex(periodLength => periodLength.periodLengthType === periodLengthType)
      if (index !== -1) {
        periodLengths[index] = {
          ...sentenceLength,
          description: sentenceLength.description ?? periodLengths[index].description,
          legacyData: periodLengths[index].legacyData,
          uuid: periodLengths[index].uuid,
        }
      } else {
        periodLengths.push(sentenceLength)
      }
      sentence.periodLengths = periodLengths
      offence.sentence = sentence
      // eslint-disable-next-line no-param-reassign
      session.offences[id] = offence
    }
    return errors
  }

  correctManyPeriodLengths(
    session: Partial<SessionData>,
    nomsId: string,
    courtCaseReference: string,
    correctManyPeriodLengthsForm: CorrectManyPeriodLengthsForm,
    periodLengthType: string,
    legacyCode: string,
    chargeUuid: string,
  ) {
    const id = this.getOffenceId(nomsId, courtCaseReference, chargeUuid)
    const offence = this.getOffence(session.offences, id)
    const sentence = this.getSentence(offence)
    const periodLengths =
      sentence.periodLengths.filter(
        periodLength =>
          periodLength.periodLengthType === periodLengthType ||
          (legacyCode && periodLength.legacyData?.sentenceTermCode === legacyCode),
      ) ?? []
    const periodLengthHeader =
      periodLengthTypeHeadings[periodLengthType as string]?.toLowerCase() ??
      periodLengths.at(0)?.legacyData?.sentenceTermDescription
    if (correctManyPeriodLengthsForm.correctPeriodLengthUuid !== 'NONE') {
      // eslint-disable-next-line no-param-reassign
      delete correctManyPeriodLengthsForm['sentenceLength-days']
      // eslint-disable-next-line no-param-reassign
      delete correctManyPeriodLengthsForm['sentenceLength-months']
      // eslint-disable-next-line no-param-reassign
      delete correctManyPeriodLengthsForm['sentenceLength-years']
    }
    const errors = validate(
      correctManyPeriodLengthsForm,
      {
        correctPeriodLengthUuid: 'required',
        'sentenceLength-years':
          'requireSentenceLength_if:correctPeriodLengthUuid,NONE|requireOneNonZeroSentenceLength_if:correctPeriodLengthUuid,NONE|minWholeNumber:0',
        'sentenceLength-months': 'minWholeNumber:0',
        'sentenceLength-weeks': 'minWholeNumber:0',
        'sentenceLength-days': 'minWholeNumber:0',
      },
      {
        'required.correctPeriodLengthUuid': `You must select the correct ${periodLengthHeader} for this sentence`,
        'requireSentenceLength_if.sentenceLength-years': `You must enter the ${periodLengthHeader}`,
        'minWholeNumber.sentenceLength-years': 'The number must be a whole number, or 0',
        'minWholeNumber.sentenceLength-months': 'The number must be a whole number, or 0',
        'minWholeNumber.sentenceLength-weeks': 'The number must be a whole number, or 0',
        'minWholeNumber.sentenceLength-days': 'The number must be a whole number, or 0',
        'requireOneNonZeroSentenceLength.sentenceLength-years': `The ${periodLengthHeader} cannot be 0`,
      },
    )

    if (errors.length === 0) {
      if (correctManyPeriodLengthsForm.correctPeriodLengthUuid === 'NONE') {
        const newPeriodLength = sentenceLengthFormToSentenceLength(
          correctManyPeriodLengthsForm,
          periodLengthType,
          periodLengthHeader,
        )
        sentence.periodLengths = sentence.periodLengths
          .filter(
            periodLength =>
              periodLength.periodLengthType !== periodLengthType ||
              (legacyCode && periodLength.legacyData.sentenceTermCode !== legacyCode),
          )
          .concat(newPeriodLength)
      } else {
        sentence.periodLengths = sentence.periodLengths.filter(
          periodLength =>
            periodLength.periodLengthType !== periodLengthType ||
            (legacyCode && periodLength.legacyData.sentenceTermCode !== legacyCode) ||
            periodLength.uuid === correctManyPeriodLengthsForm.correctPeriodLengthUuid,
        )
      }
      offence.sentence = sentence
      // eslint-disable-next-line no-param-reassign
      session.offences[id] = offence
    }
    return errors
  }

  correctManyAlternativePeriodLength(
    session: Partial<SessionData>,
    nomsId: string,
    courtCaseReference: string,
    correctAlternativeManyPeriodLengthsForm: CorrectAlternativeManyPeriodLengthsForm,
    periodLengthType: string,
    legacyCode: string,
    chargeUuid: string,
  ) {
    const id = this.getOffenceId(nomsId, courtCaseReference, chargeUuid)
    const offence = this.getOffence(session.offences, id)
    const sentence = this.getSentence(offence)
    const periodLengths =
      sentence.periodLengths.filter(
        periodLength =>
          periodLength.periodLengthType === periodLengthType ||
          (legacyCode && periodLength.legacyData?.sentenceTermCode === legacyCode),
      ) ?? []
    const periodLengthHeader =
      periodLengthTypeHeadings[periodLengthType as string]?.toLowerCase() ??
      periodLengths.at(0)?.legacyData?.sentenceTermDescription
    const errors = validate(
      correctAlternativeManyPeriodLengthsForm,
      {
        'firstSentenceLength-value':
          'requireAlternativeSentenceLength|minWholeNumber:0|requireOneNonZeroAlternativeSentenceLength',
        'secondSentenceLength-value': 'minWholeNumber:0',
        'thirdSentenceLength-value': 'minWholeNumber:0',
        'fourthSentenceLength-value': 'minWholeNumber:0',
      },
      {
        'requireAlternativeSentenceLength.firstSentenceLength-value': `You must enter the ${periodLengthHeader}`,
        'minWholeNumber.firstSentenceLength-value': 'The number must be a whole number, or 0',
        'minWholeNumber.secondSentenceLength-value': 'The number must be a whole number, or 0',
        'minWholeNumber.thirdSentenceLength-value': 'The number must be a whole number, or 0',
        'minWholeNumber.fourthSentenceLength-value': 'The number must be a whole number, or 0',
        'requireOneNonZeroAlternativeSentenceLength.firstSentenceLength-value': `The ${periodLengthHeader} cannot be 0`,
      },
    )
    if (errors.length === 0) {
      const newPeriodLength = alternativeSentenceLengthFormToSentenceLength<CorrectAlternativeManyPeriodLengthsForm>(
        correctAlternativeManyPeriodLengthsForm,
        periodLengthType,
        periodLengthHeader,
      )
      sentence.periodLengths = sentence.periodLengths
        .filter(
          periodLength =>
            periodLength.periodLengthType !== periodLengthType ||
            (legacyCode && periodLength.legacyData.sentenceTermCode !== legacyCode),
        )
        .concat(newPeriodLength)
    }
    return errors
  }

  setAlternativePeriodLength(
    session: Partial<SessionData>,
    nomsId: string,
    courtCaseReference: string,
    chargeUuid: string,
    offenceAlternativeSentenceLengthForm: OffenceAlternativePeriodLengthForm,
    periodLengthType: string,
  ) {
    const errors = validate(
      offenceAlternativeSentenceLengthForm,
      {
        'firstSentenceLength-value':
          'requireAlternativeSentenceLength|minWholeNumber:0|requireOneNonZeroAlternativeSentenceLength',
        'secondSentenceLength-value': 'minWholeNumber:0',
        'thirdSentenceLength-value': 'minWholeNumber:0',
        'fourthSentenceLength-value': 'minWholeNumber:0',
        'firstSentenceLength-period': 'isUniqueTimePeriod',
        'secondSentenceLength-period': 'isUniqueTimePeriod',
        'thirdSentenceLength-period': 'isUniqueTimePeriod',
        'fourthSentenceLength-period': 'isUniqueTimePeriod',
      },
      {
        'requireAlternativeSentenceLength.firstSentenceLength-value': 'You must enter the sentence length',
        'minWholeNumber.firstSentenceLength-value': 'The number must be a whole number, or 0',
        'minWholeNumber.secondSentenceLength-value': 'The number must be a whole number, or 0',
        'minWholeNumber.thirdSentenceLength-value': 'The number must be a whole number, or 0',
        'minWholeNumber.fourthSentenceLength-value': 'The number must be a whole number, or 0',
        'requireOneNonZeroAlternativeSentenceLength.firstSentenceLength-value': 'The sentence length cannot be 0',
      },
    )
    if (errors.length === 0) {
      const sentenceLength = alternativeSentenceLengthFormToSentenceLength<OffenceAlternativePeriodLengthForm>(
        offenceAlternativeSentenceLengthForm,
        periodLengthType,
        periodLengthTypeHeadings[periodLengthType],
      )
      const id = this.getOffenceId(nomsId, courtCaseReference, chargeUuid)
      const offence = this.getOffence(session.offences, id)
      const sentence = this.getSentence(offence)
      const periodLengths = sentence.periodLengths ?? []
      const index = periodLengths.findIndex(periodLength => periodLength.periodLengthType === periodLengthType)
      if (index !== -1) {
        periodLengths[index] = sentenceLength
      } else {
        periodLengths.push(sentenceLength)
      }
      sentence.periodLengths = periodLengths
      offence.sentence = sentence
      // eslint-disable-next-line no-param-reassign
      session.offences[id] = offence
    }
    return errors
  }

  getSentenceServeType(session: Partial<SessionData>, nomsId: string, courtCaseReference: string, chargeUuid: string) {
    const sentenceServeType = this.getSessionOffence(session, nomsId, courtCaseReference, chargeUuid)
    return sentenceServeType ? `${sentenceServeType}` : undefined
  }

  setSentenceServeType(
    session: Partial<SessionData>,
    nomsId: string,
    courtCaseReference: string,
    chargeUuid: string,
    offenceSentenceServeTypeForm: OffenceSentenceServeTypeForm,
    existingSentenceServeType: string,
    sentenceIsInChain: boolean,
  ) {
    const errors = validate(
      offenceSentenceServeTypeForm,
      {
        sentenceServeType: 'required',
      },
      {
        'required.sentenceServeType': `You must select the consecutive or concurrent`,
      },
    )
    if (errors.length === 0) {
      const id = this.getOffenceId(nomsId, courtCaseReference, chargeUuid)
      const offence = this.getOffence(session.offences, id)
      const sentence = this.getSentence(offence)
      if (
        !existingSentenceServeType ||
        !sentenceIsInChain ||
        offenceSentenceServeTypeForm.sentenceServeType !==
          extractKeyValue(sentenceServeTypes, sentenceServeTypes.CONCURRENT)
      ) {
        sentence.sentenceServeType = offenceSentenceServeTypeForm.sentenceServeType
        delete sentence.consecutiveToSentenceUuid
      }

      offence.sentence = sentence
      // eslint-disable-next-line no-param-reassign
      session.offences[id] = offence
    }
    return errors
  }

  setConvictionDate(
    session: Partial<SessionData>,
    nomsId: string,
    courtCaseReference: string,
    chargeUuid: string,
    convictionDate: Date,
  ) {
    const id = this.getOffenceId(nomsId, courtCaseReference, chargeUuid)
    const offence = this.getOffence(session.offences, id)
    const sentence = this.getSentence(offence)
    sentence.convictionDate = convictionDate
    offence.sentence = sentence
    // eslint-disable-next-line no-param-reassign
    session.offences[id] = offence
  }

  setConvictionDateForm(
    session: Partial<SessionData>,
    nomsId: string,
    courtCaseReference: string,
    chargeUuid: string,
    offenceConvictionDateForm: OffenceConvictionDateForm,
    warrantDate: Date,
  ): {
    text?: string
    html?: string
    href: string
  }[] {
    let isValidConvictionDateRule = ''
    const id = this.getOffenceId(nomsId, courtCaseReference, chargeUuid)
    const offence = this.getOffence(session.offences, id)
    if (
      offenceConvictionDateForm['convictionDate-day'] &&
      offenceConvictionDateForm['convictionDate-month'] &&
      offenceConvictionDateForm['convictionDate-year']
    ) {
      const convictionDateString = toDateString(
        offenceConvictionDateForm['convictionDate-year'],
        offenceConvictionDateForm['convictionDate-month'],
        offenceConvictionDateForm['convictionDate-day'],
      )
      const warrantDateString = toDateString(
        warrantDate.getFullYear().toString(),
        (warrantDate.getMonth() + 1).toString(),
        warrantDate.getDate().toString(),
      )
      let offenceRules = ''
      if (offence.offenceEndDate) {
        const offenceEndDate = dayjs(offence.offenceEndDate)
        const offenceEndDateString = toDateString(
          offenceEndDate.year().toString(),
          (offenceEndDate.month() + 1).toString(),
          offenceEndDate.date().toString(),
        )
        offenceRules = `|isOnOrAfterOffenceEndDate:${offenceEndDateString},${convictionDateString}`
      } else if (offence.offenceStartDate) {
        const offenceStartDate = dayjs(offence.offenceStartDate)
        const offenceStartDateString = toDateString(
          offenceStartDate.year().toString(),
          (offenceStartDate.month() + 1).toString(),
          offenceStartDate.date().toString(),
        )
        offenceRules = `|isOnOrAfterOffenceStartDate:${offenceStartDateString},${convictionDateString}`
      }
      isValidConvictionDateRule = `|isValidDate:${convictionDateString}|isPastOrCurrentDate:${convictionDateString}|isWithinLast100Years:${convictionDateString}|isSameOrBeforeWarrantDate:${warrantDateString},${convictionDateString}${offenceRules}`
    }

    const errors = validate(
      offenceConvictionDateForm,
      {
        'convictionDate-day': `required${isValidConvictionDateRule}`,
        'convictionDate-month': `required`,
        'convictionDate-year': `required`,
      },
      {
        'required.convictionDate-year': 'Conviction date must include year',
        'required.convictionDate-month': 'Conviction date must include month',
        'required.convictionDate-day': 'Conviction date must include day',
        'isValidDate.convictionDate-day': 'This date does not exist.',
        'isPastOrCurrentDate.convictionDate-day': 'The conviction date cannot be a date in the future',
        'isWithinLast100Years.convictionDate-day': 'All dates must be within the last 100 years from today’s date',
        'isSameOrBeforeWarrantDate.convictionDate-day': 'The conviction date must be on or before the warrant date',
        'isOnOrAfterOffenceEndDate.convictionDate-day':
          'The conviction date must be on or after the offence start date and offence end date',
        'isOnOrAfterOffenceStartDate.convictionDate-day':
          'The conviction date must be on or after the offence start date',
      },
    )
    if (errors.length === 0) {
      const convictionDate = dayjs({
        year: offenceConvictionDateForm['convictionDate-year'],
        month: parseInt(offenceConvictionDateForm['convictionDate-month'], 10) - 1,
        day: offenceConvictionDateForm['convictionDate-day'],
      })
      const sentence = this.getSentence(offence)

      sentence.convictionDate = convictionDate.toDate()

      offence.sentence = sentence
      // eslint-disable-next-line no-param-reassign
      session.offences[id] = offence
    }
    return errors
  }

  validateUpdateOffenceOutcomesForm(updateOffenceOutcomesForm: UpdateOffenceOutcomesForm) {
    const errors = validate(
      updateOffenceOutcomesForm,
      {
        finishedReviewOffenceOutcomes: 'required',
      },
      {
        'required.finishedReviewOffenceOutcomes': 'Select whether you have finished reviewing offences.',
      },
    )

    return errors
  }

  validateReviewOffencesForm(reviewOffenceForm: ReviewOffencesForm, isMissedHearing: boolean = false) {
    return validate(
      reviewOffenceForm,
      {
        changeOffence: 'required',
      },
      {
        'required.changeOffence': `Select whether you have finished ${isMissedHearing ? 'adding' : 'reviewing'} offences.`,
      },
    )
  }

  validateMoreThanOneOffenceForm(moreThanOneOffenceForm: MoreThanOneOffenceForm) {
    return validate(
      moreThanOneOffenceForm,
      {
        moreThanOneOffence: 'required',
      },
      {
        'required.moreThanOneOffence': 'Select whether or not the outcome applies to more than one offence',
      },
    )
  }

  setIsSentenceConsecutiveTo(
    session: Partial<SessionData>,
    nomsId: string,
    courtCaseReference: string,
    chargeUuid: string,
    sentenceIsSentenceConsecutiveToForm: SentenceIsSentenceConsecutiveToForm,
  ): {
    text?: string
    html?: string
    href: string
  }[] {
    const errors = validate(
      sentenceIsSentenceConsecutiveToForm,
      {
        isSentenceConsecutiveToAnotherCase: 'required',
      },
      {
        'required.isSentenceConsecutiveToAnotherCase':
          'Select Yes if the sentence is consecutive to a sentence on another case',
      },
    )
    if (errors.length === 0) {
      const id = this.getOffenceId(nomsId, courtCaseReference, chargeUuid)
      const offence = this.getOffence(session.offences, id)
      const sentence = this.getSentence(offence)
      sentence.isSentenceConsecutiveToAnotherCase =
        sentenceIsSentenceConsecutiveToForm.isSentenceConsecutiveToAnotherCase
      offence.sentence = sentence
      // eslint-disable-next-line no-param-reassign
      session.offences[id] = offence
    }
    return errors
  }

  setFirstSentenceConsecutiveTo(
    session: Partial<SessionData>,
    nomsId: string,
    courtCaseReference: string,
    chargeUuid: string,
    firstSentenceConsecutiveToForm: FirstSentenceConsecutiveToForm,
  ): {
    text?: string
    html?: string
    href: string
  }[] {
    const errors = validate(
      firstSentenceConsecutiveToForm,
      {
        consecutiveToSentenceUuid: 'required',
      },
      {
        'required.consecutiveToSentenceUuid': 'Select the sentence that this sentence is consecutive to',
      },
    )
    if (errors.length === 0) {
      const id = this.getOffenceId(nomsId, courtCaseReference, chargeUuid)
      const offence = this.getOffence(session.offences, id)
      const sentence = this.getSentence(offence)
      sentence.consecutiveToSentenceUuid = firstSentenceConsecutiveToForm.consecutiveToSentenceUuid
      offence.sentence = sentence
      // eslint-disable-next-line no-param-reassign
      session.offences[id] = offence
    }
    return errors
  }

  async setSentenceConsecutiveTo(
    session: Partial<SessionData>,
    nomsId: string,
    courtCaseReference: string,
    chargeUuid: string,
    sentenceConsecutiveToForm: SentenceConsecutiveToForm,
    sessionCourtAppearance: CourtAppearance,
    username: string,
  ): Promise<
    {
      text?: string
      html?: string
      href: string
    }[]
  > {
    const errors = validate(
      sentenceConsecutiveToForm,
      {
        consecutiveToSentenceUuid: 'required',
      },
      {
        'required.consecutiveToSentenceUuid': 'Select the sentence that this sentence is consecutive to',
      },
    )
    if (errors.length === 0) {
      const id = this.getOffenceId(nomsId, courtCaseReference, chargeUuid)
      const offence = this.getOffence(session.offences, id)
      const sentence = this.getSentence(offence)
      const sentenceUuid = sentenceConsecutiveToForm.consecutiveToSentenceUuid
      const sourceSentenceUuid = sentence.sentenceUuid

      const loopErrors = await this.remandAndSentencingService.validateConsecutiveLoops(
        sentenceUuid,
        sessionCourtAppearance,
        nomsId,
        sourceSentenceUuid,
        username,
      )
      if (loopErrors.length !== 0) return loopErrors

      sentence.consecutiveToSentenceUuid = sentenceUuid
      offence.sentence = sentence
      // eslint-disable-next-line no-param-reassign
      session.offences[id] = offence
    }
    return errors
  }

  getSessionOffence(
    session: Partial<SessionData>,
    nomsId: string,
    courtCaseReference: string,
    chargeUuid: string,
  ): Offence {
    const effectiveChargeUuid = chargeUuid || crypto.randomUUID()
    const id = this.getOffenceId(nomsId, courtCaseReference, effectiveChargeUuid)
    return this.getOffence(session.offences, id, effectiveChargeUuid)
  }

  private getOffence(offences: Map<string, Offence>, id: string, effectiveChargeUuid?: string): Offence {
    return offences[id] ?? { chargeUuid: effectiveChargeUuid ?? crypto.randomUUID() }
  }

  setSessionOffence(
    session: Partial<SessionData>,
    nomsId: string,
    courtCaseReference: string,
    offence: Offence,
  ): string {
    const id = this.getOffenceId(nomsId, courtCaseReference, offence.chargeUuid)
    // eslint-disable-next-line no-param-reassign
    session.offences[id] = offence
    return id
  }

  setSessionReplicatedOffence(
    session: Partial<SessionData>,
    nomsId: string,
    courtCaseReference: string,
    originalOffence: Offence,
  ): Offence {
    const replicatedOffence: Offence = {
      chargeUuid: crypto.randomUUID(),
      offenceCode: originalOffence.offenceCode,
      replicatedFromUuid: originalOffence.chargeUuid,
      legacyData: originalOffence.legacyData,
    }
    const id = this.getOffenceId(nomsId, courtCaseReference, replicatedOffence.chargeUuid)
    // eslint-disable-next-line no-param-reassign
    session.offences[id] = replicatedOffence
    return replicatedOffence
  }

  setSessionDuplicatedOffence(
    session: Partial<SessionData>,
    nomsId: string,
    courtCaseReference: string,
    originalOffence: Offence,
  ): Offence {
    const duplicatedOffence: Offence = structuredClone(originalOffence)
    duplicatedOffence.chargeUuid = crypto.randomUUID()
    duplicatedOffence.duplicatedFromUuid = originalOffence.chargeUuid
    delete duplicatedOffence.offenceStartDate
    delete duplicatedOffence.offenceEndDate
    if (duplicatedOffence.sentence) {
      duplicatedOffence.sentence.sentenceUuid = crypto.randomUUID()
      delete duplicatedOffence.sentence.sentenceServeType
      delete duplicatedOffence.sentence.consecutiveToSentenceUuid
      duplicatedOffence.sentence.periodLengths = duplicatedOffence.sentence.periodLengths?.map(periodLength => ({
        ...periodLength,
        uuid: crypto.randomUUID(),
      }))
    }
    this.setSessionOffence(session, nomsId, courtCaseReference, duplicatedOffence)
    return duplicatedOffence
  }

  invalidateFromOffenceDate(
    session: Partial<SessionData>,
    nomsId: string,
    courtCaseReference: string,
    chargeUuid: string,
  ) {
    const id = this.getOffenceId(nomsId, courtCaseReference, chargeUuid)
    const offence = this.getOffence(session.offences, id)
    const sentence = this.getSentence(offence)
    delete sentence.sentenceTypeClassification
    delete sentence.sentenceTypeId
    delete sentence.periodLengths
    offence.sentence = sentence
    // eslint-disable-next-line no-param-reassign
    session.offences[id] = offence
  }

  invalidateFromConvictionDate(
    session: Partial<SessionData>,
    nomsId: string,
    courtCaseReference: string,
    chargeUuid: string,
  ) {
    const id = this.getOffenceId(nomsId, courtCaseReference, chargeUuid)
    const offence = this.getOffence(session.offences, id)
    const sentence = this.getSentence(offence)
    delete sentence.sentenceTypeClassification
    delete sentence.sentenceTypeId
    delete sentence.periodLengths
    offence.sentence = sentence
    // eslint-disable-next-line no-param-reassign
    session.offences[id] = offence
  }

  setOnFinishGoToEdit(session: Partial<SessionData>, nomsId: string, courtCaseReference: string, chargeUuid: string) {
    const offence = this.getSessionOffence(session, nomsId, courtCaseReference, chargeUuid)
    offence.onFinishGoToEdit = true
  }

  setOutcomeUpdateChargeUuids(session: Partial<SessionData>, chargeUuids: string[]) {
    // eslint-disable-next-line no-param-reassign
    session.outcomeUpdateChargeUuids = chargeUuids
  }

  getOutcomeUpdateChargeUuids(session: Partial<SessionData>): string[] {
    return session.outcomeUpdateChargeUuids || []
  }

  clearOutcomeUpdateChargeUuids(session: Partial<SessionData>) {
    // eslint-disable-next-line no-param-reassign
    delete session.outcomeUpdateChargeUuids
  }

  setSentencesToMarkAsInactiveSentenceUuids(session: Partial<SessionData>, sentenceUuids: string[]) {
    const errors = validate(
      { sentenceUuids },
      { sentenceUuids: 'required' },
      { 'required.sentenceUuids': 'Mark at least one sentence as inactive' },
    )
    if (errors.length === 0) {
      // eslint-disable-next-line no-param-reassign
      session.sentencesToMarkAsInactiveSentenceUuids = sentenceUuids
    }
    return errors
  }

  getSentencesToMarkAsInactiveSentenceUuids(session: Partial<SessionData>): string[] {
    return session.sentencesToMarkAsInactiveSentenceUuids || []
  }

  markSentencesAsInactive(offences: Offence[], markSentencesAsInactiveReasonForm: MarkSentencesAsInactiveReasonForm) {
    const errors = validate(
      markSentencesAsInactiveReasonForm,
      { reason: 'required|max:200' },
      {
        'required.reason': 'Enter a reason for marking as inactive',
        'max.reason': 'Reason must be 200 characters or less',
      },
    )
    if (errors.length > 0) {
      return errors
    }
    offences.forEach(offence => {
      const sentence = this.getSentence(offence)
      sentence.status = 'INACTIVE'
      sentence.reason = markSentencesAsInactiveReasonForm.reason
      // eslint-disable-next-line no-param-reassign
      offence.sentence = sentence
    })
    return errors
  }

  markSentenceAsActive(offence: Offence, confirmMarkSentenceAsActiveForm: ConfirmMarkSentenceAsActiveForm) {
    const errors = validate(
      confirmMarkSentenceAsActiveForm,
      { confirmMarkAsActive: 'required' },
      { 'required.confirmMarkAsActive': 'Select yes if you want to mark this sentence as active' },
    )
    if (errors.length > 0) {
      return errors
    }
    if (confirmMarkSentenceAsActiveForm.confirmMarkAsActive === 'true') {
      const sentence = this.getSentence(offence)
      sentence.status = 'ACTIVE'
      sentence.reason = undefined
      // eslint-disable-next-line no-param-reassign
      offence.sentence = sentence
    }
    return errors
  }

  clearSentencesToMarkAsInactive(session: Partial<SessionData>) {
    // eslint-disable-next-line no-param-reassign
    delete session.sentencesToMarkAsInactiveSentenceUuids
    // eslint-disable-next-line no-param-reassign
    delete session.sentenceUuidsWithActiveSentencesAfter
  }

  setSentenceUuidsWithActiveSentencesAfter(session: Partial<SessionData>, sentenceUuids: string[]) {
    // eslint-disable-next-line no-param-reassign
    session.sentenceUuidsWithActiveSentencesAfter = sentenceUuids
  }

  getSentenceUuidsWithActiveSentencesAfter(session: Partial<SessionData>): string[] {
    return session.sentenceUuidsWithActiveSentencesAfter || []
  }

  setSentenceToConcurrent(
    session: Partial<SessionData>,
    nomsId: string,
    courtCaseReference: string,
    chargeUuid: string,
  ) {
    this.updateSentenceServType(nomsId, courtCaseReference, session, chargeUuid, sentenceServeTypes.CONCURRENT)
  }

  setSentenceToForthwith(
    session: Partial<SessionData>,
    nomsId: string,
    courtCaseReference: string,
    chargeUuid: string,
  ) {
    this.updateSentenceServType(nomsId, courtCaseReference, session, chargeUuid, sentenceServeTypes.FORTHWITH)
  }

  setSentenceToConsecutive(
    session: Partial<SessionData>,
    nomsId: string,
    courtCaseReference: string,
    chargeUuid: string,
  ) {
    this.updateSentenceServType(nomsId, courtCaseReference, session, chargeUuid, sentenceServeTypes.CONSECUTIVE)
  }

  private updateSentenceServType(
    nomsId: string,
    courtCaseReference: string,
    session: Partial<SessionData>,
    chargeUuid: string,
    sentenceServeType: string,
  ) {
    const id = this.getOffenceId(nomsId, courtCaseReference, chargeUuid)
    const offence = this.getOffence(session.offences, id)
    const sentence = this.getSentence(offence)
    sentence.sentenceServeType = extractKeyValue(sentenceServeTypes, sentenceServeType)
    delete sentence.consecutiveToSentenceUuid
    offence.sentence = sentence
    // eslint-disable-next-line no-param-reassign
    session.offences[id] = offence
  }

  clearOffence(session: Partial<SessionData>, nomsId: string, courtCaseReference: string, chargeUuid: string) {
    const id = this.getOffenceId(nomsId, courtCaseReference, chargeUuid)
    // eslint-disable-next-line no-param-reassign
    delete session.offences[id]
  }

  private getSentence(offence: Offence): Sentence {
    return offence.sentence ?? { sentenceUuid: offence.replacesSentenceUuid ?? crypto.randomUUID() }
  }

  private getOffenceId(nomsId: string, courtCaseReference: string, chargeUuid: string): string {
    return `${nomsId}-${courtCaseReference}-${chargeUuid}`
  }

  clearAllOffences(session: Partial<SessionData>, nomsId: string, courtCaseReference: string) {
    const prefix = `${nomsId}-${courtCaseReference}-`

    for (const id of Object.keys(session.offences)) {
      if (id.startsWith(prefix)) {
        // eslint-disable-next-line no-param-reassign
        delete session.offences[id]
      }
    }
  }

  validateDuplicatedOffenceMandatoryFields(offence: Offence): { text: string; href: string }[] {
    const offenceDateErrorText = 'You must enter a committed on date'
    if (!offence.sentence) {
      return offence.offenceStartDate ? [] : [{ text: offenceDateErrorText, href: '#edit-offence-date-cta' }]
    }
    const errors = this.validateOffenceMandatoryFields(offence, offenceDateErrorText, '#edit-offence-date-cta')
    if (!offence.sentence.sentenceServeType) {
      const offenceDateErrorIndex = errors.findIndex(error => error.href === '#edit-offence-date-cta')
      errors.splice(offenceDateErrorIndex + 1, 0, {
        text: 'You must enter whether this offence is consecutive or concurrent',
        href: '#edit-sentence-serve-type-cta',
      })
    }
    return errors
  }

  validateOffenceMandatoryFields(
    offence: Offence,
    offenceDateErrorText: string = 'You must enter the offence date',
    offenceDateHref: string = '#',
  ): { text: string; href: string }[] {
    const errors: { text: string; href: string }[] = []
    if (!offence.sentence) {
      return errors
    }
    if (!offence.sentence?.sentenceTypeClassification) {
      errors.push({ text: 'You must enter the sentence type', href: '#' })
    } else {
      const expectedPeriodLengthType =
        sentenceTypePeriodLengths[offence.sentence?.sentenceTypeClassification]?.periodLengths ?? []

      expectedPeriodLengthType.forEach(expectedPeriodLength => {
        if (
          (!offence.sentence.periodLengths ||
            !offence.sentence.periodLengths.some(pl => pl.periodLengthType === expectedPeriodLength.type)) &&
          !offence.isGeneratedBreachOffence
        ) {
          errors.push({
            text: `You must enter the ${periodLengthTypeHeadings[expectedPeriodLength.type].toLowerCase()}`,
            href: '#',
          })
        }
      })

      if (offence.sentence.periodLengths) {
        const groupedPeriodLengths = groupAndSortPeriodLengths(offence.sentence.periodLengths)
        if (groupedPeriodLengths.find(groupedPeriodLength => groupedPeriodLength.lengths.length > 1)) {
          errors.push({
            text: `This sentence has an invalid number of period lengths`,
            href: '#',
          })
        }
      }
    }

    if (!offence.offenceStartDate) {
      errors.push({
        text: offenceDateErrorText,
        href: offenceDateHref,
      })
    }

    if (offence.sentence?.sentenceServeType === 'CONSECUTIVE' && !offence.sentence?.consecutiveToSentenceUuid) {
      errors.push({ text: 'You must enter consecutive to details', href: '#' })
    }
    return errors
  }

  validateUnknownRecallSentenceMandatoryFields(offence: Offence): { text: string; href: string }[] {
    const errors: { text: string; href: string }[] = []
    if (!offence.offenceStartDate) {
      errors.push({
        text: `Enter the offence date`,
        href: '#',
      })
    }

    if (!offence.sentence?.convictionDate) {
      errors.push({
        text: `Enter the conviction date`,
        href: '#',
      })
    }

    if (
      !offence.sentence?.sentenceTypeId ||
      offence.sentence?.sentenceTypeId === 'f9a1551e-86b1-425b-96f7-23465a0f05fc'
    ) {
      errors.push({
        text: `Enter the sentence type`,
        href: '#',
      })
    }
    if (offence.sentence?.sentenceTypeClassification) {
      const requiredPeriodLengthTypes =
        sentenceTypePeriodLengths[offence.sentence?.sentenceTypeClassification]?.periodLengths ?? []
      requiredPeriodLengthTypes
        .filter(
          requiredPeriodLengthType =>
            !offence.sentence?.periodLengths.some(
              periodLength => periodLength.periodLengthType === requiredPeriodLengthType.type,
            ),
        )
        .forEach(missingPeriodLengthType => {
          errors.push({
            text: `Enter the ${periodLengthTypeHeadings[missingPeriodLengthType.type].toLowerCase()}`,
            href: '#',
          })
        })

      if (offence.sentence?.sentenceTypeClassification === 'FINE' && !offence.sentence?.fineAmount) {
        errors.push({
          text: 'Enter the fine amount',
          href: '#',
        })
      }
    }

    return errors
  }

  getAllOffences(session: Partial<SessionData>, nomsId: string, courtCaseReference: string): Offence[] {
    const allOffences: Offence[] = []
    const prefix = `${nomsId}-${courtCaseReference}-`

    for (const id of Object.keys(session.offences)) {
      if (id.startsWith(prefix)) {
        allOffences.push(session.offences[id])
      }
    }
    return allOffences
  }

  setSessionOffences(session: Partial<SessionData>, nomsId: string, courtCaseReference: string, offences: Offence[]) {
    const prefix = `${nomsId}-${courtCaseReference}-`

    if (session.offences) {
      Object.keys(session.offences).forEach(key => {
        if (key.startsWith(prefix)) {
          // eslint-disable-next-line no-param-reassign
          delete session.offences[key]
        }
      })
    }

    offences.forEach(offence => {
      this.setSessionOffence(session, nomsId, courtCaseReference, offence)
    })
  }

  setJudicialFindings(
    session: Partial<SessionData>,
    urlParameters: UrlParameters,
    selectJudicialFindingsForm: SelectJudicialFindingsForm,
  ) {
    const id = this.getOffenceId(urlParameters.nomsId, urlParameters.courtCaseReference, urlParameters.chargeUuid)
    const offence = this.getOffence(session.offences, id)
    if (selectJudicialFindingsForm.judicialFindings?.includes('FINDING_OF_DOMESTIC_ABUSE')) {
      offence.findingOfDomesticAbuse = true
    } else {
      delete offence.findingOfDomesticAbuse
    }
    // eslint-disable-next-line no-param-reassign
    session.offences[id] = offence
  }

  async setOffenceAppealOutcome(
    session: Partial<SessionData>,
    urlParameters: UrlParameters,
    appealOffenceOutcomeForm: AppealOffenceOutcomeForm,
    sentenceUuidsInChain: string[],
    username: string,
  ): Promise<{
    errors: {
      text?: string
      html?: string
      href: string
    }[]
    sentenceUuid: string
    offence: Offence
    hasSentencesAfter: boolean
    previousOutcomeUuid: string
    replacedOutcomeChanged: boolean
    outcome: ChargeOutcome
  }> {
    const errors = validate(
      appealOffenceOutcomeForm,
      {
        offenceOutcome: 'required',
      },
      {
        'required.offenceOutcome': 'You must select an appeal outcome for this offence',
      },
    )
    let sentenceUuid
    let offence
    let previousOutcomeUuid
    let replacedOutcomeChanged = false
    let outcome: ChargeOutcome
    if (errors.length === 0) {
      const id = this.getOffenceId(urlParameters.nomsId, urlParameters.courtCaseReference, urlParameters.chargeUuid)
      offence = this.getOffence(session.offences, id)
      previousOutcomeUuid = offence.outcomeUuid
      if (appealOffenceOutcomeForm.offenceOutcome === REPLACEMENT_OUTCOME_UUID && offence.sentence) {
        const hasSentencesAfter = await this.remandAndSentencingService.hasSentenceAfterOnOtherCourtAppearance(
          sentenceUuidsInChain,
          username,
        )
        if (hasSentencesAfter.hasSentenceAfterOnOtherCourtAppearance) {
          return {
            errors,
            sentenceUuid,
            offence,
            hasSentencesAfter: hasSentencesAfter.hasSentenceAfterOnOtherCourtAppearance,
            previousOutcomeUuid,
            replacedOutcomeChanged,
            outcome,
          }
        }
      }
      replacedOutcomeChanged =
        previousOutcomeUuid === REPLACEMENT_OUTCOME_UUID &&
        previousOutcomeUuid !== appealOffenceOutcomeForm.offenceOutcome
      outcome = await this.refDataService.getChargeOutcomeById(appealOffenceOutcomeForm.offenceOutcome, username)
      offence.outcomeUuid = appealOffenceOutcomeForm.offenceOutcome
      offence.updatedOutcome = true
      sentenceUuid = offence.sentence?.sentenceUuid
      if (outcome.outcomeType !== 'SENTENCING' && offence.sentence) {
        delete offence.sentence
        delete offence.aggravatingFactors
        delete offence.findingOfDomesticAbuse
      }

      // eslint-disable-next-line no-param-reassign
      session.offences[id] = offence
    }
    return {
      errors,
      sentenceUuid,
      offence,
      hasSentencesAfter: false,
      previousOutcomeUuid,
      replacedOutcomeChanged,
      outcome,
    }
  }
}
