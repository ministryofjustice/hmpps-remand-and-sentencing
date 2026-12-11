import type { CourtAppearance, Offence, SentenceLength, UploadedDocument, UrlParameters } from 'models'
import type {
  AppealCourtNameForm,
  AppealDateForm,
  AppealOverallCaseOutcomeForm,
  BreachCourtNameForm,
  BreachDateForm,
  BreachOffenceDateForm,
  BreachTypeForm,
  CourtCaseAlternativeSentenceLengthForm,
  CourtCaseCaseOutcomeAppliedAllForm,
  CourtCaseCourtNameForm,
  CourtCaseNextAppearanceCourtNameForm,
  CourtCaseNextAppearanceCourtSelectForm,
  CourtCaseNextAppearanceDateForm,
  CourtCaseNextAppearanceSelectForm,
  CourtCaseNextAppearanceSubtypeForm,
  CourtCaseNextAppearanceTypeForm,
  CourtCaseOverallCaseOutcomeForm,
  CourtCaseOverallConvictionDateForm,
  CourtCaseReferenceForm,
  CourtCaseSelectCourtNameForm,
  CourtCaseSelectReferenceForm,
  CourtCaseWarrantDateForm,
  CriminalOfficeReferenceForm,
  DeleteDocumentForm,
  FinishedRecordingAppealsForm,
  JudicialFindingCheckAnswersForm,
  JudicialFindingOffenceForm,
  OffenceFinishedAddingForm,
  ReceivedCustodialSentenceForm,
  SentenceLengthForm,
} from 'forms'
import dayjs from 'dayjs'
import { SessionData } from 'express-session'
import validate from '../validation/validation'
import {
  alternativeSentenceLengthFormToSentenceLength,
  chargeToOffence,
  sentenceLengthFormToSentenceLength,
} from '../utils/mappingUtils'
import RemandAndSentencingService from './remandAndSentencingService'
import { convertToTitleCase, sortByDateDesc, toDateString } from '../utils/utils'
import periodLengthTypeHeadings from '../resources/PeriodLengthTypeHeadings'
import logger from '../../logger'
import RefDataService from './refDataService'
import REPLACEMENT_OUTCOME_UUID, {
  BREACH_OF_IMPRISONABLE_OFFENCE_OFFENCE_CODE,
  DETENTION_TRAINING_ORDER_OUTCOME_UUID,
} from '../utils/constants'
import { CourtAppearance as PageCourtCaseAppearance } from '../@types/remandAndSentencingApi'

export default class CourtAppearanceService {
  constructor(
    private readonly remandAndSentencingService: RemandAndSentencingService,
    private readonly refDataService: RefDataService,
  ) {}

  setCaseReferenceNumber(
    session: Partial<SessionData>,
    urlParameters: UrlParameters,
    courtCaseReferenceForm: CourtCaseReferenceForm,
  ) {
    const errors = validate(
      courtCaseReferenceForm,
      {
        referenceNumber: [
          'required_without:noCaseReference',
          `onlyOne:${courtCaseReferenceForm.noCaseReference ?? ''}`,
          'regex:/^[A-Za-z0-9\\/\\.\\- ]+$/',
          'atLeastOneNumberInStringOr10Char',
          'max:13',
        ],
        noCaseReference: `onlyOne:${courtCaseReferenceForm.referenceNumber ?? ''}`,
      },
      {
        'required_without.referenceNumber': 'You must enter the case reference',
        'onlyOne.referenceNumber': 'Either reference number or no reference number must be submitted',
        'onlyOne.noCaseReference': 'Either reference number or no reference number must be submitted',
        'regex.referenceNumber': `html:<span aria-hidden='true' class="govuk-error-message">You can only use spaces, letters, numbers and symbols '/', '.' and '-' when entering a Case reference</span><span class="govuk-visually-hidden">You can only use spaces, letters, numbers, hyphens, forward slashes and full stops when entering a case reference.</span>`,
        'atLeastOneNumberInStringOr10Char.referenceNumber': 'Case references should include at least one number',
        'max.referenceNumber': 'Case references must not be longer than 13 characters',
      },
    )
    if (errors.length === 0) {
      const appearanceId = this.getAppearanceId(urlParameters)
      const courtAppearance = this.getCourtAppearance(session, appearanceId, urlParameters)
      if (courtCaseReferenceForm.referenceNumber) {
        courtAppearance.caseReferenceNumber = courtCaseReferenceForm.referenceNumber
      } else {
        delete courtAppearance.caseReferenceNumber
      }
      courtAppearance.noCaseReference = courtCaseReferenceForm.noCaseReference
      // eslint-disable-next-line no-param-reassign
      session.courtAppearances[appearanceId] = courtAppearance
    }
    return errors
  }

  async setCaseReferenceFromSelectCaseReference(
    session: Partial<SessionData>,
    urlParameters: UrlParameters,
    username: string,
    referenceForm: CourtCaseSelectReferenceForm,
  ) {
    const errors = validate(
      referenceForm,
      {
        referenceNumberSelect: 'required',
      },
      {
        'required.referenceNumberSelect': 'Select ‘Yes’ if this hearing uses the same case reference.',
      },
    )
    if (errors.length === 0) {
      const appearanceId = this.getAppearanceId(urlParameters)
      const courtAppearance = this.getCourtAppearance(session, appearanceId, urlParameters)
      if (referenceForm.referenceNumberSelect === 'true') {
        const latestCourtAppearance = await this.remandAndSentencingService.getLatestCourtAppearanceByCourtCaseUuid(
          username,
          urlParameters.courtCaseReference,
        )
        courtAppearance.caseReferenceNumber = latestCourtAppearance.courtCaseReference
      } else {
        delete courtAppearance.caseReferenceNumber
      }
      courtAppearance.referenceNumberSelect = referenceForm.referenceNumberSelect
      // eslint-disable-next-line no-param-reassign
      session.courtAppearances[appearanceId] = courtAppearance
    }
    return errors
  }

  setReceivedCustodialSentence(
    session: Partial<SessionData>,
    urlParameters: UrlParameters,
    receivedCustodialSentenceForm: ReceivedCustodialSentenceForm,
    prisonerName: string,
  ) {
    const errors = validate(
      receivedCustodialSentenceForm,
      { receivedCustodialSentence: 'required' },
      { 'required.receivedCustodialSentence': `You must select whether ${prisonerName} received a custodial sentence` },
    )
    if (errors.length === 0) {
      const appearanceId = this.getAppearanceId(urlParameters)
      const courtAppearance = this.getCourtAppearance(session, appearanceId, urlParameters)
      let warrantType = 'NON_SENTENCING'
      if (receivedCustodialSentenceForm.receivedCustodialSentence === 'true') {
        warrantType = 'SENTENCING'
      }
      courtAppearance.warrantType = warrantType
      // eslint-disable-next-line no-param-reassign
      courtAppearance.offences.forEach(offence => delete offence.outcomeUuid)
      // eslint-disable-next-line no-param-reassign
      session.courtAppearances[appearanceId] = courtAppearance
    }
    return errors
  }

  async getWarrantOrHearing(res, username: string, outcomeUuid: string, warrantType: string, capital: boolean = false) {
    let { warrantOrHearing } = res.locals

    if (warrantType === 'NON_SENTENCING' && outcomeUuid) {
      const outcome = await this.refDataService.getAppearanceOutcomeByUuid(outcomeUuid, username)
      if (outcome.outcomeType === 'REMAND') {
        warrantOrHearing = 'warrant'
      }
    }
    return capital ? convertToTitleCase(warrantOrHearing) : warrantOrHearing
  }

  async setWarrantDate(
    session: Partial<SessionData>,
    urlParameters: UrlParameters,
    courtCaseWarrantDateForm: CourtCaseWarrantDateForm,
    username: string,
    warrantOrHearing: string,
  ): Promise<
    {
      text?: string
      html?: string
      href: string
    }[]
  > {
    const appearanceId = this.getAppearanceId(urlParameters)
    const courtAppearance = this.getCourtAppearance(session, appearanceId, urlParameters)
    let isValidWarrantDateRule = ''
    if (
      courtCaseWarrantDateForm['warrantDate-day'] &&
      courtCaseWarrantDateForm['warrantDate-month'] &&
      courtCaseWarrantDateForm['warrantDate-year']
    ) {
      const warrantDateString = toDateString(
        courtCaseWarrantDateForm['warrantDate-year'],
        courtCaseWarrantDateForm['warrantDate-month'],
        courtCaseWarrantDateForm['warrantDate-day'],
      )
      isValidWarrantDateRule = `|isValidDate:${warrantDateString}|isPastOrCurrentDate:${warrantDateString}|isWithinLast100Years:${warrantDateString}`
    }

    const errors = validate(
      { ...courtCaseWarrantDateForm, appearanceInformationAccepted: courtAppearance.appearanceInformationAccepted },
      {
        'warrantDate-day': `required${isValidWarrantDateRule}`,
        'warrantDate-month': `required`,
        'warrantDate-year': `required`,
        ...(courtAppearance.warrantType === 'SENTENCING' && { appearanceInformationAccepted: 'isNotTrue' }),
      },
      {
        'required.warrantDate-year': `${convertToTitleCase(warrantOrHearing)} date must include year`,
        'required.warrantDate-month': `${convertToTitleCase(warrantOrHearing)} date must include month`,
        'required.warrantDate-day': `${convertToTitleCase(warrantOrHearing)} date must include day`,
        'isValidDate.warrantDate-day': 'This date does not exist.',
        'isPastOrCurrentDate.warrantDate-day': `The ${warrantOrHearing} date cannot be a date in the future`,
        'isNotTrue.appearanceInformationAccepted': 'You cannot submit after confirming appearance information',
        'isWithinLast100Years.warrantDate-day': 'All dates must be within the last 100 years from today’s date',
      },
    )
    if (errors.length === 0) {
      const warrantDate = dayjs({
        year: courtCaseWarrantDateForm['warrantDate-year'],
        month: parseInt(courtCaseWarrantDateForm['warrantDate-month'], 10) - 1,
        day: courtCaseWarrantDateForm['warrantDate-day'],
      })

      const courtCaseDatesErrors = await this.validateAgainstCourtCaseDates(
        warrantDate,
        courtAppearance.warrantType,
        urlParameters,
        username,
        session,
        warrantOrHearing,
        courtAppearance.isMissedHearing,
      )

      if (courtCaseDatesErrors.length) return courtCaseDatesErrors

      if (courtAppearance.nextAppearanceDate) {
        const nextAppearanceDate = dayjs(courtAppearance.nextAppearanceDate)
        if (!warrantDate.isBefore(nextAppearanceDate)) {
          return [
            {
              text: `The ${warrantOrHearing} date must be before the next court appearance date`,
              href: '#warrantDate',
            },
          ]
        }
      }

      courtAppearance.warrantDate = warrantDate.toDate()
      // eslint-disable-next-line no-param-reassign
      session.courtAppearances[appearanceId] = courtAppearance
    }
    return errors
  }

  private async validateAgainstCourtCaseDates(
    warrantDate: dayjs.Dayjs,
    warrantType: string,
    urlParameters: UrlParameters,
    username: string,
    session: Partial<SessionData>,
    warrantOrHearing: string,
    isMissedHearing: boolean = false,
  ): Promise<{ text: string; href: string }[] | null> {
    let latestOffenceDate = null
    let latestRemandAppearanceDate = null
    let latestSentencingAppearanceDate = null
    const errors = []
    if (urlParameters.addOrEditCourtCase === 'edit-court-case') {
      const courtCaseValidationDates = await this.remandAndSentencingService.getValidationDatesForCourtCase(
        urlParameters.courtCaseReference,
        username,
        urlParameters.appearanceReference,
      )
      latestOffenceDate = courtCaseValidationDates.offenceDate ? dayjs(courtCaseValidationDates.offenceDate) : null
      latestRemandAppearanceDate = courtCaseValidationDates.latestRemandAppearanceDate
        ? dayjs(courtCaseValidationDates.latestRemandAppearanceDate)
        : null
      latestSentencingAppearanceDate = courtCaseValidationDates.latestSentenceAppearanceDate
        ? dayjs(courtCaseValidationDates.latestSentenceAppearanceDate)
        : null
    }

    const sessionOffenceDateRaw = this.getLatestOffenceDateInSession(session, urlParameters)
    const sessionOffenceDate = sessionOffenceDateRaw ? dayjs(sessionOffenceDateRaw) : null
    if (
      (latestOffenceDate && warrantDate.isBefore(latestOffenceDate)) ||
      (sessionOffenceDate && warrantDate.isBefore(sessionOffenceDate))
    ) {
      errors.push({
        text: `The ${warrantOrHearing} date must be on or after any existing offence dates in the court case`,
        href: '#warrantDate',
      })
    }

    if (
      latestRemandAppearanceDate &&
      warrantType === 'SENTENCING' &&
      warrantDate.isBefore(latestRemandAppearanceDate)
    ) {
      errors.push({
        text: 'The date of a sentencing warrant cannot be before the date of a remand warrant',
        href: '#warrantDate',
      })
    }

    if (
      latestSentencingAppearanceDate &&
      warrantType === 'NON_SENTENCING' &&
      warrantDate.isAfter(latestSentencingAppearanceDate)
    ) {
      errors.push({
        text: 'The date of a hearing cannot be after the date of a sentencing warrant on the same court case',
        href: '#warrantDate',
      })
    } else if (isMissedHearing) {
      const hearingDate = [latestRemandAppearanceDate, latestSentencingAppearanceDate].filter(p => p != null)
      if (hearingDate.length > 0) {
        const latestHearingDate = hearingDate.reduce((latest, current) => (current > latest ? current : latest))
        if (!warrantDate.isBefore(latestHearingDate, 'day')) {
          errors.push({
            text: 'The missed hearing must not be the most recent hearing on the case',
            href: '#warrantDate',
          })
        }
      }
    }

    return errors
  }

  private async validateOverallConvictionDateAgainstOffences(
    overallConvictionDate: dayjs.Dayjs,
    courtCaseReference: string,
    username: string,
  ): Promise<{ text: string; href: string }[] | null> {
    const latestOffenceDateResponse = await this.remandAndSentencingService.getLatestOffenceDateForCourtCase(
      courtCaseReference,
      username,
    )
    if (latestOffenceDateResponse.offenceDate) {
      const latestOffenceDate = dayjs(latestOffenceDateResponse.offenceDate)
      if (overallConvictionDate.isBefore(latestOffenceDate, 'day')) {
        return [
          {
            text: `The conviction date must be on or after any existing offence dates in the court case`,
            href: '#overallConvictionDate',
          },
        ]
      }
    }
    return null
  }

  getWarrantDate(session: Partial<SessionData>, urlParameters: UrlParameters): Date {
    const appearanceId = this.getAppearanceId(urlParameters)
    const { warrantDate } = this.getCourtAppearance(session, appearanceId, urlParameters)
    return warrantDate ? new Date(warrantDate) : undefined
  }

  setCourtName(session: Partial<SessionData>, urlParameters: UrlParameters, courtNameForm: CourtCaseCourtNameForm) {
    const errors = validate(
      courtNameForm,
      { courtCode: 'required' },
      { 'required.courtCode': 'You must enter the court name' },
    )
    if (errors.length === 0) {
      const appearanceId = this.getAppearanceId(urlParameters)
      const courtAppearance = this.getCourtAppearance(session, appearanceId, urlParameters)
      courtAppearance.courtCode = courtNameForm.courtCode
      // eslint-disable-next-line no-param-reassign
      session.courtAppearances[appearanceId] = courtAppearance
    }
    return errors
  }

  setCourtNameFromSelect(
    session: Partial<SessionData>,
    urlParameters: UrlParameters,
    selectCourtNameForm: CourtCaseSelectCourtNameForm,
  ) {
    const errors = validate(
      selectCourtNameForm,
      { courtNameSelect: 'required' },
      { 'required.courtNameSelect': "Select 'Yes' if the hearing was at this court." },
    )
    if (errors.length === 0 && selectCourtNameForm.courtNameSelect === 'true') {
      const appearanceId = this.getAppearanceId(urlParameters)
      const courtAppearance = this.getCourtAppearance(session, appearanceId, urlParameters)
      courtAppearance.courtCode = selectCourtNameForm.previousCourtCode
      // eslint-disable-next-line no-param-reassign
      session.courtAppearances[appearanceId] = courtAppearance
    }
    return errors
  }

  getCourtCode(session: Partial<SessionData>, urlParameters: UrlParameters): string {
    const appearanceId = this.getAppearanceId(urlParameters)
    return this.getCourtAppearance(session, appearanceId, urlParameters).courtCode
  }

  getWarrantType(session: Partial<SessionData>, urlParameters: UrlParameters): string {
    const appearanceId = this.getAppearanceId(urlParameters)
    return this.getCourtAppearance(session, appearanceId, urlParameters).warrantType
  }

  getNextAppearanceCourtSelect(session: Partial<SessionData>, urlParameters: UrlParameters): string {
    const appearanceId = this.getAppearanceId(urlParameters)
    return this.getCourtAppearance(session, appearanceId, urlParameters).nextAppearanceCourtSelect
  }

  setNextAppearanceCourtSelect(
    session: Partial<SessionData>,
    urlParameters: UrlParameters,
    nextAppearanceCourtSelectForm: CourtCaseNextAppearanceCourtSelectForm,
  ) {
    const errors = validate(
      nextAppearanceCourtSelectForm,
      { nextAppearanceCourtSelect: 'required' },
      { 'required.nextAppearanceCourtSelect': "Select 'Yes' if the next appearance will be at this same court." },
    )
    if (errors.length === 0) {
      const appearanceId = this.getAppearanceId(urlParameters)
      const courtAppearance = this.getCourtAppearance(session, appearanceId, urlParameters)
      courtAppearance.nextAppearanceCourtSelect = nextAppearanceCourtSelectForm.nextAppearanceCourtSelect
      if (nextAppearanceCourtSelectForm.nextAppearanceCourtSelect === 'true') {
        courtAppearance.nextAppearanceCourtCode = courtAppearance.courtCode
      }
      // eslint-disable-next-line no-param-reassign
      session.courtAppearances[appearanceId] = courtAppearance
    }
    return errors
  }

  getNextAppearanceCourtCode(session: Partial<SessionData>, urlParameters: UrlParameters): string {
    const appearanceId = this.getAppearanceId(urlParameters)
    return this.getCourtAppearance(session, appearanceId, urlParameters).nextAppearanceCourtCode
  }

  setNextAppearanceCourtName(
    session: Partial<SessionData>,
    urlParameters: UrlParameters,
    nextAppearanceCourtNameForm: CourtCaseNextAppearanceCourtNameForm,
  ) {
    const errors = validate(
      nextAppearanceCourtNameForm,
      { courtCode: 'required' },
      { 'required.courtCode': 'You must enter the court name' },
    )
    if (errors.length === 0) {
      const appearanceId = this.getAppearanceId(urlParameters)
      const courtAppearance = this.getCourtAppearance(session, appearanceId, urlParameters)
      courtAppearance.nextAppearanceCourtCode = nextAppearanceCourtNameForm.courtCode
      // eslint-disable-next-line no-param-reassign
      session.courtAppearances[appearanceId] = courtAppearance
    }

    return errors
  }

  async setAppearanceOutcomeUuid(
    session: Partial<SessionData>,
    urlParameters: UrlParameters,
    overallCaseOutcomeForm: CourtCaseOverallCaseOutcomeForm,
    username: string,
  ) {
    const appearanceId = this.getAppearanceId(urlParameters)
    const courtAppearance = this.getCourtAppearance(session, appearanceId, urlParameters)
    const errors = validate(
      { ...overallCaseOutcomeForm, appearanceInformationAccepted: courtAppearance.appearanceInformationAccepted },
      { overallCaseOutcome: 'required', appearanceInformationAccepted: 'isNotTrue' },
      {
        'required.overallCaseOutcome': 'You must select the overall case outcome',
        'isNotTrue.appearanceInformationAccepted': 'You cannot submit after confirming hearing information',
      },
    )
    if (errors.length === 0) {
      const [appearanceOutcomeUuid, relatedOffenceOutcomeUuid] = overallCaseOutcomeForm.overallCaseOutcome.split('|')

      const appearanceOutcome = await this.refDataService.getAppearanceOutcomeByUuid(appearanceOutcomeUuid, username)

      if (appearanceOutcome.outcomeType === 'NON_CUSTODIAL') {
        const chargeOutcomeUuids = courtAppearance.offences
          .filter(offence => offence.outcomeUuid)
          .map(offence => offence.outcomeUuid)
        const anyRemandChargeOutcomes = Object.values(
          await this.refDataService.getChargeOutcomeMap(chargeOutcomeUuids, username),
        )
          .map(chargeOutcome => chargeOutcome.outcomeType)
          .includes('REMAND')
        if (anyRemandChargeOutcomes) {
          return [
            {
              text: 'You cannot select a non-custodial overall case outcome as an offence with a remand outcome exists',
              href: '#overallCaseOutcome',
            },
          ]
        }
      }

      courtAppearance.appearanceOutcomeUuid = appearanceOutcomeUuid
      courtAppearance.relatedOffenceOutcomeUuid = relatedOffenceOutcomeUuid
      // eslint-disable-next-line no-param-reassign
      session.courtAppearances[appearanceId] = courtAppearance
    }
    return errors
  }

  setSentencingAppearanceOutcomeUuid(
    session: Partial<SessionData>,
    urlParameters: UrlParameters,
    overallCaseOutcomeForm: CourtCaseOverallCaseOutcomeForm,
  ) {
    const appearanceId = this.getAppearanceId(urlParameters)
    const courtAppearance = this.getCourtAppearance(session, appearanceId, urlParameters)
    const errors = validate(
      { ...overallCaseOutcomeForm },
      { overallCaseOutcome: 'required' },
      {
        'required.overallCaseOutcome': 'You must select the overall case outcome',
      },
    )
    if (errors.length === 0) {
      const [appearanceOutcomeUuid, relatedOffenceOutcomeUuid] = overallCaseOutcomeForm.overallCaseOutcome.split('|')

      courtAppearance.appearanceOutcomeUuid = appearanceOutcomeUuid
      courtAppearance.relatedOffenceOutcomeUuid = relatedOffenceOutcomeUuid
      // eslint-disable-next-line no-param-reassign
      session.courtAppearances[appearanceId] = courtAppearance
    }
    return errors
  }

  getAppearanceOutcomeUuid(session: Partial<SessionData>, urlParameters: UrlParameters): string {
    const appearanceId = this.getAppearanceId(urlParameters)
    return this.getCourtAppearance(session, appearanceId, urlParameters).appearanceOutcomeUuid
  }

  getRelatedOffenceOutcomeUuid(session: Partial<SessionData>, urlParameters: UrlParameters): string {
    const appearanceId = this.getAppearanceId(urlParameters)
    return this.getCourtAppearance(session, appearanceId, urlParameters).relatedOffenceOutcomeUuid
  }

  setCaseOutcomeAppliedAll(
    session: Partial<SessionData>,
    urlParameters: UrlParameters,
    caseOutcomeAppliedAllForm: CourtCaseCaseOutcomeAppliedAllForm,
  ) {
    const appearanceId = this.getAppearanceId(urlParameters)
    const courtAppearance = this.getCourtAppearance(session, appearanceId, urlParameters)
    const errors = validate(
      caseOutcomeAppliedAllForm,
      {
        caseOutcomeAppliedAll: 'required',
      },
      {
        'required.caseOutcomeAppliedAll': 'You must select if the outcome is the same for all offences.',
      },
    )
    if (errors.length === 0) {
      courtAppearance.caseOutcomeAppliedAll = caseOutcomeAppliedAllForm.caseOutcomeAppliedAll
      if (caseOutcomeAppliedAllForm.caseOutcomeAppliedAll === 'true') {
        courtAppearance.offences = courtAppearance.offences.map(offence => {
          // eslint-disable-next-line no-param-reassign
          offence.outcomeUuid = courtAppearance.relatedOffenceOutcomeUuid
          // eslint-disable-next-line no-param-reassign
          offence.updatedOutcome = true
          return offence
        })
      }
      // eslint-disable-next-line no-param-reassign
      session.courtAppearances[appearanceId] = courtAppearance
    }
    return errors
  }

  getCaseOutcomeAppliedAll(session: Partial<SessionData>, urlParameters: UrlParameters): string {
    const appearanceId = this.getAppearanceId(urlParameters)
    return this.getCourtAppearance(session, appearanceId, urlParameters).caseOutcomeAppliedAll
  }

  getOverallCustodialSentenceLength(session: Partial<SessionData>, urlParameters: UrlParameters): SentenceLength {
    const appearanceId = this.getAppearanceId(urlParameters)
    const courtAppearance = this.getCourtAppearance(session, appearanceId, urlParameters)
    const periodLengths = courtAppearance.periodLengths ?? []
    return periodLengths.find(periodLength => periodLength.periodLengthType === 'OVERALL_SENTENCE_LENGTH')
  }

  getHasOverallSentenceLength(session: Partial<SessionData>, urlParameters: UrlParameters): string {
    const appearanceId = this.getAppearanceId(urlParameters)
    return this.getCourtAppearance(session, appearanceId, urlParameters).hasOverallSentenceLength
  }

  setHasOverallSentenceLengthTrue(session: Partial<SessionData>, urlParameters: UrlParameters) {
    const appearanceId = this.getAppearanceId(urlParameters)
    const courtAppearance = this.getCourtAppearance(session, appearanceId, urlParameters)
    courtAppearance.hasOverallSentenceLength = 'true'
    // eslint-disable-next-line no-param-reassign
    session.courtAppearances[appearanceId] = courtAppearance
  }

  setOverallSentenceLength(
    session: Partial<SessionData>,
    urlParameters: UrlParameters,
    courtCaseOverallSentenceLengthForm: SentenceLengthForm,
  ) {
    const errors = validate(
      courtCaseOverallSentenceLengthForm,
      {
        hasOverallSentenceLength: 'required',
        'sentenceLength-years':
          'requireSentenceLength_if:hasOverallSentenceLength,true|minWholeNumber:0|requireOneNonZeroSentenceLength_if:hasOverallSentenceLength,true',
        'sentenceLength-months': 'minWholeNumber:0',
        'sentenceLength-weeks': 'minWholeNumber:0',
        'sentenceLength-days': 'minWholeNumber:0',
      },
      {
        'required.hasOverallSentenceLength': 'You must select if there is an overall sentence length or not',
        'requireSentenceLength_if.sentenceLength-years': 'You must enter the overall sentence length',
        'minWholeNumber.sentenceLength-years': 'The number must be a whole number, or 0',
        'minWholeNumber.sentenceLength-months': 'The number must be a whole number, or 0',
        'minWholeNumber.sentenceLength-weeks': 'The number must be a whole number, or 0',
        'minWholeNumber.sentenceLength-days': 'The number must be a whole number, or 0',
        'requireOneNonZeroSentenceLength_if.sentenceLength-years': 'The sentence length cannot be 0',
      },
    )

    if (errors.length === 0) {
      const appearanceId = this.getAppearanceId(urlParameters)
      const courtAppearance = this.getCourtAppearance(session, appearanceId, urlParameters)
      const periodLengths = courtAppearance.periodLengths ?? []
      const overallSentenceLengthIndex = periodLengths.findIndex(
        periodLength => periodLength.periodLengthType === 'OVERALL_SENTENCE_LENGTH',
      )
      const overallSentenceLength = sentenceLengthFormToSentenceLength(
        courtCaseOverallSentenceLengthForm,
        'OVERALL_SENTENCE_LENGTH',
        periodLengthTypeHeadings.OVERALL_SENTENCE_LENGTH,
      )
      if (courtCaseOverallSentenceLengthForm.hasOverallSentenceLength === 'true') {
        if (overallSentenceLengthIndex !== -1) {
          periodLengths[overallSentenceLengthIndex] = {
            ...overallSentenceLength,
            uuid: periodLengths[overallSentenceLengthIndex].uuid,
            legacyData: periodLengths[overallSentenceLengthIndex].legacyData,
          }
        } else {
          periodLengths.push(overallSentenceLength)
        }
        courtAppearance.hasOverallSentenceLength = 'true'
      } else {
        periodLengths.splice(overallSentenceLengthIndex, 1)
      }
      courtAppearance.periodLengths = periodLengths
      // eslint-disable-next-line no-param-reassign
      session.courtAppearances[appearanceId] = courtAppearance
    }
    return errors
  }

  setOverallAlternativeSentenceLength(
    session: Partial<SessionData>,
    urlParameters: UrlParameters,
    courtCaseAlternativeSentenceLengthForm: CourtCaseAlternativeSentenceLengthForm,
  ) {
    const errors = validate(
      courtCaseAlternativeSentenceLengthForm,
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
        'requireAlternativeSentenceLength.firstSentenceLength-value': 'You must enter the overall sentence length',
        'minWholeNumber.firstSentenceLength-value': 'The number must be a whole number, or 0',
        'minWholeNumber.secondSentenceLength-value': 'The number must be a whole number, or 0',
        'minWholeNumber.thirdSentenceLength-value': 'The number must be a whole number, or 0',
        'minWholeNumber.fourthSentenceLength-value': 'The number must be a whole number, or 0',
        'requireOneNonZeroAlternativeSentenceLength.firstSentenceLength-value': 'The sentence length cannot be 0',
      },
    )
    if (errors.length === 0) {
      const sentenceLength = alternativeSentenceLengthFormToSentenceLength<CourtCaseAlternativeSentenceLengthForm>(
        courtCaseAlternativeSentenceLengthForm,
        'OVERALL_SENTENCE_LENGTH',
        periodLengthTypeHeadings.OVERALL_SENTENCE_LENGTH,
      )
      const appearanceId = this.getAppearanceId(urlParameters)
      const courtAppearance = this.getCourtAppearance(session, appearanceId, urlParameters)
      const periodLengths = courtAppearance.periodLengths ?? []
      const overallSentenceLengthIndex = periodLengths.findIndex(
        periodLength => periodLength.periodLengthType === 'OVERALL_SENTENCE_LENGTH',
      )
      if (overallSentenceLengthIndex !== -1) {
        periodLengths[overallSentenceLengthIndex] = {
          ...sentenceLength,
          uuid: periodLengths[overallSentenceLengthIndex].uuid,
          legacyData: periodLengths[overallSentenceLengthIndex].legacyData,
        }
      } else {
        courtAppearance.periodLengths.push(sentenceLength)
      }
      courtAppearance.hasOverallSentenceLength = 'true'
      courtAppearance.periodLengths = periodLengths
      // eslint-disable-next-line no-param-reassign
      session.courtAppearances[appearanceId] = courtAppearance
    }
    return errors
  }

  setAppearanceInformationAcceptedTrue(session: Partial<SessionData>, urlParameters: UrlParameters) {
    const appearanceId = this.getAppearanceId(urlParameters)
    const courtAppearance = this.getCourtAppearance(session, appearanceId, urlParameters)
    courtAppearance.appearanceInformationAccepted = true
    // eslint-disable-next-line no-param-reassign
    session.courtAppearances[appearanceId] = courtAppearance
  }

  setWarrantInformationAccepted(session: Partial<SessionData>, urlParameters: UrlParameters) {
    const appearanceId = this.getAppearanceId(urlParameters)
    const courtAppearance = this.getCourtAppearance(session, appearanceId, urlParameters)
    courtAppearance.warrantInformationAccepted = true
    // eslint-disable-next-line no-param-reassign
    session.courtAppearances[appearanceId] = courtAppearance
  }

  setOffenceSentenceAccepted(session: Partial<SessionData>, urlParameters: UrlParameters, completed: boolean) {
    const appearanceId = this.getAppearanceId(urlParameters)
    const courtAppearance = this.getCourtAppearance(session, appearanceId, urlParameters)

    courtAppearance.offenceSentenceAccepted = completed
    // eslint-disable-next-line no-param-reassign
    session.courtAppearances[appearanceId] = courtAppearance
  }

  setAggravatingFactors(session: Partial<SessionData>, urlParameters: UrlParameters, completed: boolean) {
    const appearanceId = this.getAppearanceId(urlParameters)
    const courtAppearance = this.getCourtAppearance(session, appearanceId, urlParameters)
    courtAppearance.aggravatingFactorsAccepted = completed
    // eslint-disable-next-line no-param-reassign
    session.courtAppearances[appearanceId] = courtAppearance
  }

  setNextCourtAppearanceAcceptedTrue(session: Partial<SessionData>, urlParameters: UrlParameters) {
    const appearanceId = this.getAppearanceId(urlParameters)
    const courtAppearance = this.getCourtAppearance(session, appearanceId, urlParameters)
    courtAppearance.nextCourtAppearanceAccepted = true
    // eslint-disable-next-line no-param-reassign
    session.courtAppearances[appearanceId] = courtAppearance
  }

  isNextCourtAppearanceAccepted(session: Partial<SessionData>, urlParameters: UrlParameters): boolean {
    const appearanceId = this.getAppearanceId(urlParameters)
    const courtAppearance = this.getCourtAppearance(session, appearanceId, urlParameters)
    return courtAppearance.nextCourtAppearanceAccepted
  }

  getNextAppearanceSelect(session: Partial<SessionData>, urlParameters: UrlParameters): boolean {
    const appearanceId = this.getAppearanceId(urlParameters)
    return this.getCourtAppearance(session, appearanceId, urlParameters).nextAppearanceSelect
  }

  setNextAppearanceSelect(
    session: Partial<SessionData>,
    urlParameters: UrlParameters,
    nextAppearanceSelectForm: CourtCaseNextAppearanceSelectForm,
  ) {
    const errors = validate(
      nextAppearanceSelectForm,
      {
        nextAppearanceSelect: 'required',
      },
      {
        'required.nextAppearanceSelect': 'You must select whether the appearance has been set',
      },
    )
    if (errors.length === 0) {
      const appearanceId = this.getAppearanceId(urlParameters)
      const courtAppearance = this.getCourtAppearance(session, appearanceId, urlParameters)
      const previousNextHearingSelect = courtAppearance.nextAppearanceSelect
      courtAppearance.nextAppearanceSelect = nextAppearanceSelectForm.nextAppearanceSelect === 'true'
      if (!courtAppearance.nextAppearanceSelect) {
        delete courtAppearance.nextAppearanceCourtCode
        delete courtAppearance.nextAppearanceDate
        delete courtAppearance.nextAppearanceTimeSet
        delete courtAppearance.nextAppearanceTypeUuid
      }
      if (previousNextHearingSelect !== courtAppearance.nextAppearanceSelect || !courtAppearance.nextAppearanceSelect) {
        courtAppearance.nextCourtAppearanceAccepted = !courtAppearance.nextAppearanceSelect
      }
      // eslint-disable-next-line no-param-reassign
      session.courtAppearances[appearanceId] = courtAppearance
    }
    return errors
  }

  getNextAppearanceTypeUuid(session: Partial<SessionData>, urlParameters: UrlParameters): string {
    const appearanceId = this.getAppearanceId(urlParameters)
    return this.getCourtAppearance(session, appearanceId, urlParameters).nextAppearanceTypeUuid
  }

  setNextAppearanceType(
    session: Partial<SessionData>,
    urlParameters: UrlParameters,
    nextAppearanceTypeForm: CourtCaseNextAppearanceTypeForm,
  ) {
    const errors = validate(
      nextAppearanceTypeForm,
      {
        nextAppearanceType: 'required',
      },
      {
        'required.nextAppearanceType': 'You must select the next appearance type',
      },
    )
    if (errors.length === 0) {
      const appearanceId = this.getAppearanceId(urlParameters)
      const courtAppearance = this.getCourtAppearance(session, appearanceId, urlParameters)
      if (courtAppearance.nextAppearanceTypeUuid !== nextAppearanceTypeForm.nextAppearanceType) {
        delete courtAppearance.nextAppearanceSubTypeUuid
      }
      courtAppearance.nextAppearanceTypeUuid = nextAppearanceTypeForm.nextAppearanceType
      // eslint-disable-next-line no-param-reassign
      session.courtAppearances[appearanceId] = courtAppearance
    }
    return errors
  }

  setNextAppearanceSubtype(
    session: Partial<SessionData>,
    urlParameters: UrlParameters,
    nextAppearanceSubtypeForm: CourtCaseNextAppearanceSubtypeForm,
  ) {
    const errors = validate(
      nextAppearanceSubtypeForm,
      {
        nextAppearanceSubtype: 'required',
      },
      {
        'required.nextAppearanceSubtype': 'You must select the type of discharge',
      },
    )
    if (errors.length === 0) {
      const appearanceId = this.getAppearanceId(urlParameters)
      const courtAppearance = this.getCourtAppearance(session, appearanceId, urlParameters)
      if (nextAppearanceSubtypeForm.nextAppearanceSubtype) {
        courtAppearance.nextAppearanceSubTypeUuid = nextAppearanceSubtypeForm.nextAppearanceSubtype
      } else {
        delete courtAppearance.nextAppearanceSubTypeUuid
      }

      // eslint-disable-next-line no-param-reassign
      session.courtAppearances[appearanceId] = courtAppearance
    }
    return errors
  }

  getNextAppearanceDate(session: Partial<SessionData>, urlParameters: UrlParameters): Date {
    const appearanceId = this.getAppearanceId(urlParameters)
    return this.getCourtAppearance(session, appearanceId, urlParameters).nextAppearanceDate
  }

  hasNextHearingTimeSet(session: Partial<SessionData>, urlParameters: UrlParameters): boolean {
    const appearanceId = this.getAppearanceId(urlParameters)
    return this.getCourtAppearance(session, appearanceId, urlParameters).nextAppearanceTimeSet
  }

  setNextAppearanceDate(
    session: Partial<SessionData>,
    urlParameters: UrlParameters,
    nextAppearanceDateForm: CourtCaseNextAppearanceDateForm,
  ) {
    let isValidDateRule = ''
    if (
      nextAppearanceDateForm['nextAppearanceDate-day'] !== undefined &&
      nextAppearanceDateForm['nextAppearanceDate-month'] !== undefined &&
      nextAppearanceDateForm['nextAppearanceDate-year'] !== undefined
    ) {
      const nextAppearanceDateString = toDateString(
        nextAppearanceDateForm['nextAppearanceDate-year'],
        nextAppearanceDateForm['nextAppearanceDate-month'],
        nextAppearanceDateForm['nextAppearanceDate-day'],
      )
      isValidDateRule = `|isValidDate:${nextAppearanceDateString}|isFutureOrCurrentDate:${nextAppearanceDateString}|isWithinNextThreeYears:${nextAppearanceDateString}`
    }
    const errors = validate(
      nextAppearanceDateForm,
      {
        'nextAppearanceDate-day': `required${isValidDateRule}`,
        'nextAppearanceDate-month': `required`,
        'nextAppearanceDate-year': `required`,
        nextAppearanceTime: ['regex:/^([0-9]|0[0-9]|1[0-9]|2[0-3]):[0-5][0-9]$/'],
      },
      {
        'required.nextAppearanceDate-year': 'Next court date must include year',
        'required.nextAppearanceDate-month': 'Next court date must include month',
        'required.nextAppearanceDate-day': 'Next court date must include day',
        'isValidDate.nextAppearanceDate-day': 'This date does not exist.',
        'regex.nextAppearanceTime': 'Time must be in 1:00 or 13:00 format',
        'isFutureOrCurrentDate.nextAppearanceDate-day': 'The next court date must be in the future',
        'isWithinNextThreeYears.nextAppearanceDate-day':
          'The next court appearance must be within 3 years of today’s date',
      },
    )
    if (errors.length === 0) {
      let nextAppearanceDate = dayjs({
        year: nextAppearanceDateForm['nextAppearanceDate-year'],
        month: parseInt(nextAppearanceDateForm['nextAppearanceDate-month'], 10) - 1,
        day: nextAppearanceDateForm['nextAppearanceDate-day'],
      })
      if (nextAppearanceDateForm.nextAppearanceTime) {
        const [nextAppearanceHour, nextAppearanceMinute] = nextAppearanceDateForm.nextAppearanceTime.split(':')
        nextAppearanceDate = nextAppearanceDate.set('hour', parseInt(nextAppearanceHour, 10))
        nextAppearanceDate = nextAppearanceDate.set('minute', parseInt(nextAppearanceMinute, 10))
      }
      const appearanceId = this.getAppearanceId(urlParameters)
      const courtAppearance = this.getCourtAppearance(session, appearanceId, urlParameters)
      courtAppearance.nextAppearanceDate = nextAppearanceDate.toDate()
      courtAppearance.nextAppearanceTimeSet = Boolean(nextAppearanceDateForm.nextAppearanceTime)
      // eslint-disable-next-line no-param-reassign
      session.courtAppearances[appearanceId] = courtAppearance
    }
    return errors
  }

  async setOverallConvictionDate(
    session: Partial<SessionData>,
    urlParameters: UrlParameters,
    overallConvictionDateForm: CourtCaseOverallConvictionDateForm,
    username: string,
  ): Promise<
    {
      text?: string
      html?: string
      href: string
    }[]
  > {
    let isValidOverallConvictionDateRule = ''
    if (
      overallConvictionDateForm['overallConvictionDate-day'] &&
      overallConvictionDateForm['overallConvictionDate-month'] &&
      overallConvictionDateForm['overallConvictionDate-year']
    ) {
      const overallConvictionDateString = toDateString(
        overallConvictionDateForm['overallConvictionDate-year'],
        overallConvictionDateForm['overallConvictionDate-month'],
        overallConvictionDateForm['overallConvictionDate-day'],
      )
      isValidOverallConvictionDateRule = `|isValidDate:${overallConvictionDateString}|isPastOrCurrentDate:${overallConvictionDateString}|isWithinLast100Years:${overallConvictionDateString}`
    }
    const appearanceId = this.getAppearanceId(urlParameters)
    const courtAppearance = this.getCourtAppearance(session, appearanceId, urlParameters)
    const errors = validate(
      { ...overallConvictionDateForm, warrantInformationAccepted: courtAppearance.warrantInformationAccepted },
      {
        'overallConvictionDate-day': `required_if:overallConvictionDateAppliedAll,true${isValidOverallConvictionDateRule}`,
        'overallConvictionDate-month': `required_if:overallConvictionDateAppliedAll,true`,
        'overallConvictionDate-year': `required_if:overallConvictionDateAppliedAll,true`,
        overallConvictionDateAppliedAll: 'required',
        warrantInformationAccepted: 'isNotTrue',
      },
      {
        'required_if.overallConvictionDate-year': 'Conviction date must include year',
        'required_if.overallConvictionDate-month': 'Conviction date must include month',
        'required_if.overallConvictionDate-day': 'Conviction date must include day',
        'isValidDate.overallConvictionDate-day': 'This date does not exist.',
        'isPastOrCurrentDate.overallConvictionDate-day': 'The conviction date cannot be a date in the future',
        'isWithinLast100Years.overallConvictionDate-day':
          'All dates must be within the last 100 years from today’s date',
        'required.overallConvictionDateAppliedAll':
          'Select yes if the conviction date is the same for all offences on the warrant',
        'isNotTrue.warrantInformationAccepted': 'You cannot submit after confirming overall warrant information',
      },
    )
    if (errors.length === 0) {
      courtAppearance.overallConvictionDateAppliedAll = overallConvictionDateForm.overallConvictionDateAppliedAll
      if (overallConvictionDateForm.overallConvictionDateAppliedAll === 'true') {
        const overallConvictionDate = dayjs({
          year: overallConvictionDateForm['overallConvictionDate-year'],
          month: parseInt(overallConvictionDateForm['overallConvictionDate-month'], 10) - 1,
          day: overallConvictionDateForm['overallConvictionDate-day'],
        })
        const warrantDate = dayjs(courtAppearance.warrantDate)
        if (courtAppearance.warrantDate && overallConvictionDate.isAfter(warrantDate)) {
          return [
            {
              text: 'The conviction date must be on or before the warrant date',
              href: '#overallConvictionDate',
            },
          ]
        }

        // This validation related to the latestOffenceDate only applies in the REMAND-to-SENTENCING journey
        // That was defined as being when latest court appearance is REMAND and the new appearance being created is SENTENCING
        if (
          urlParameters.addOrEditCourtCase === 'edit-court-case' &&
          urlParameters.addOrEditCourtAppearance === 'add-court-appearance' &&
          this.getCourtAppearance(session, appearanceId, urlParameters).warrantType === 'SENTENCING'
        ) {
          const latestCourtAppearance = await this.remandAndSentencingService.getLatestCourtAppearanceByCourtCaseUuid(
            username,
            urlParameters.courtCaseReference,
          )

          if (latestCourtAppearance.warrantType === 'NON_SENTENCING') {
            const offenceDateErrors = await this.validateOverallConvictionDateAgainstOffences(
              overallConvictionDate,
              urlParameters.courtCaseReference,
              username,
            )
            if (offenceDateErrors) return offenceDateErrors
          }
        }

        courtAppearance.overallConvictionDate = overallConvictionDate.toDate()
      } else {
        delete courtAppearance.overallConvictionDate
      }
      // eslint-disable-next-line no-param-reassign
      session.courtAppearances[appearanceId] = courtAppearance
    }
    return errors
  }

  getOverallConvictionDate(session: Partial<SessionData>, urlParameters: UrlParameters): Date {
    const appearanceId = this.getAppearanceId(urlParameters)
    const { overallConvictionDate } = this.getCourtAppearance(session, appearanceId, urlParameters)
    return overallConvictionDate ? new Date(overallConvictionDate) : undefined
  }

  sessionCourtAppearanceExists(session: Partial<SessionData>, urlParameters: UrlParameters): boolean {
    const appearanceId = this.getAppearanceId(urlParameters)
    return (
      (session.courtAppearances[appearanceId] !== undefined &&
        session.courtAppearances[appearanceId].appearanceUuid === urlParameters.appearanceReference) ||
      (session.courtAppearances[urlParameters.nomsId] !== undefined &&
        session.courtAppearances[urlParameters.nomsId].appearanceUuid === urlParameters.appearanceReference)
    )
  }

  setSessionCourtAppearance(
    session: Partial<SessionData>,
    urlParameters: UrlParameters,
    courtAppearance: CourtAppearance,
  ) {
    const appearanceId = this.getAppearanceId(urlParameters)
    // eslint-disable-next-line no-param-reassign
    session.courtAppearances[appearanceId] = courtAppearance
  }

  getSessionCourtAppearance(session: Partial<SessionData>, urlParameters: UrlParameters): CourtAppearance {
    const appearanceId = this.getAppearanceId(urlParameters)
    return this.getCourtAppearance(session, appearanceId, urlParameters)
  }

  getSentenceUuidsInChain(session: Partial<SessionData>, urlParameters: UrlParameters, chargeUuid: string): string[] {
    const appearanceId = this.getAppearanceId(urlParameters)
    const courtAppearance = this.getCourtAppearance(session, appearanceId, urlParameters)
    const { offences } = courtAppearance
    const offence = offences.find(sessionOffence => sessionOffence.chargeUuid === chargeUuid)
    const sentenceUuids: string[] = []
    if (offence?.sentence) {
      sentenceUuids.push(offence.sentence.sentenceUuid)
      const checkedSentenceUuids = [offence.sentence.sentenceUuid]
      while (checkedSentenceUuids.length) {
        const nextChainSentenceUuid = checkedSentenceUuids.pop()
        offences
          .flatMap(sessionOffence => {
            if (
              sessionOffence.sentence?.consecutiveToSentenceUuid === nextChainSentenceUuid &&
              !sentenceUuids.includes(sessionOffence.sentence.sentenceUuid)
            ) {
              return sessionOffence.sentence.sentenceUuid
            }
            return []
          })
          .forEach(sentenceUuid => {
            sentenceUuids.push(sentenceUuid)
            checkedSentenceUuids.push(sentenceUuid)
          })
      }
    }
    return sentenceUuids
  }

  isForthwithAlreadySelected(session: Partial<SessionData>, urlParameters: UrlParameters, chargeUuid: string): boolean {
    const appearanceId = this.getAppearanceId(urlParameters)
    const courtAppearance = this.getCourtAppearance(session, appearanceId, urlParameters)
    const offences = Object.assign([], courtAppearance.offences)
    const index = courtAppearance.offences.findIndex(o => o.chargeUuid === chargeUuid)
    if (index !== -1) {
      offences.splice(index, 1)
    }

    return offences.some(offence => offence.sentence?.sentenceServeType === 'FORTHWITH')
  }

  anySentenceConsecutiveToAnotherCase(
    session: Partial<SessionData>,
    urlParameters: UrlParameters,
    chargeUuid: string,
  ): boolean {
    const appearanceId = this.getAppearanceId(urlParameters)
    const courtAppearance = this.getCourtAppearance(session, appearanceId, urlParameters)
    const offences = Object.assign([], courtAppearance.offences)
    const index = courtAppearance.offences.findIndex(o => o.chargeUuid === chargeUuid)
    if (index !== -1) {
      offences.splice(index, 1)
    }

    const sentenceUuidsInSession = courtAppearance.offences.filter(o => o.sentence).map(o => o.sentence.sentenceUuid)
    return offences.some(
      offence =>
        offence.sentence?.consecutiveToSentenceUuid &&
        !sentenceUuidsInSession.some(uuid => uuid === offence.sentence?.consecutiveToSentenceUuid),
    )
  }

  hasNoSentences(session: Partial<SessionData>, urlParameters: UrlParameters): boolean {
    const appearanceId = this.getAppearanceId(urlParameters)
    const courtAppearance = this.getCourtAppearance(session, appearanceId, urlParameters)
    return !courtAppearance.offences.some(offence => offence.sentence)
  }

  addOffence(session: Partial<SessionData>, urlParameters: UrlParameters, chargeUuid: string, offence: Offence) {
    const appearanceId = this.getAppearanceId(urlParameters)
    const courtAppearance = this.getCourtAppearance(session, appearanceId, urlParameters)
    const offenceReference = courtAppearance.offences.findIndex(o => o.chargeUuid === chargeUuid)
    if (offenceReference === -1 || offenceReference > courtAppearance.offences.length) {
      // eslint-disable-next-line no-param-reassign
      offence.createChargeOrder = this.getNextCreateChargeOrder(courtAppearance)
      courtAppearance.offences.push(offence)
    } else {
      const existingOffence = courtAppearance.offences.find(o => o.chargeUuid === chargeUuid)
      courtAppearance.offences[offenceReference] = offence
      if (this.shouldResetChain(courtAppearance, offence, existingOffence)) {
        this.resetChain(existingOffence.sentence.sentenceUuid, courtAppearance)
      }
      offence.sentence?.periodLengths?.forEach(sentencePeriodLength => {
        const appearancePeriodLengthIndex =
          courtAppearance.periodLengths?.findIndex(
            appearancePeriodLength => appearancePeriodLength.uuid === sentencePeriodLength.uuid,
          ) ?? -1
        if (appearancePeriodLengthIndex !== -1) {
          courtAppearance.periodLengths[appearancePeriodLengthIndex] = sentencePeriodLength
        }
      })
    }

    // eslint-disable-next-line no-param-reassign
    session.courtAppearances[appearanceId] = courtAppearance
  }

  getNextCreateChargeOrder(courtAppearance: CourtAppearance): number {
    const allCreateChargeOrderNumbers = courtAppearance.offences
      .filter(offence => offence.createChargeOrder !== undefined)
      .map(offence => offence.createChargeOrder)
    if (allCreateChargeOrderNumbers.length) {
      return Math.max(...allCreateChargeOrderNumbers) + 1
    }
    return 0
  }

  deleteOffence(session: Partial<SessionData>, urlParameters: UrlParameters, chargeUuid: string): Offence {
    const appearanceId = this.getAppearanceId(urlParameters)
    const courtAppearance = this.getCourtAppearance(session, appearanceId, urlParameters)
    const index = courtAppearance.offences.findIndex(o => o.chargeUuid === chargeUuid)
    let offence: Offence
    if (index !== -1) {
      offence = courtAppearance.offences[index]
      courtAppearance.offences.splice(index, 1)
      if (offence.sentence?.periodLengths && courtAppearance.periodLengths) {
        offence.sentence?.periodLengths.forEach(periodLength => {
          const appearancePeriodLengthIndex = courtAppearance.periodLengths?.findIndex(
            appearancePeriodLength => appearancePeriodLength.uuid === periodLength.uuid,
          )
          if (appearancePeriodLengthIndex !== -1) {
            courtAppearance.periodLengths.splice(appearancePeriodLengthIndex, 1)
          }
        })
      }
    }
    // eslint-disable-next-line no-param-reassign
    session.courtAppearances[appearanceId] = courtAppearance
    return offence
  }

  getOffence(session: Partial<SessionData>, urlParameters: UrlParameters, chargeUuid: string): Offence {
    const appearanceId = this.getAppearanceId(urlParameters)
    const courtAppearance = this.getCourtAppearance(session, appearanceId, urlParameters)
    return courtAppearance.offences.find(offence => offence.chargeUuid === chargeUuid)
  }

  getSessionOffenceBySentenceUuid(
    session: Partial<SessionData>,
    urlParameters: UrlParameters,
    sentenceUuid: string,
  ): Offence {
    const appearanceId = this.getAppearanceId(urlParameters)
    const courtAppearance = this.getCourtAppearance(session, appearanceId, urlParameters)
    return courtAppearance.offences.find(offence => offence.sentence?.sentenceUuid === sentenceUuid)
  }

  getCountNumbers(session: Partial<SessionData>, urlParameters: UrlParameters, excludeChargeUuid: string): string[] {
    const appearanceId = this.getAppearanceId(urlParameters)
    const courtAppearance = this.getCourtAppearance(session, appearanceId, urlParameters)
    const { offences } = courtAppearance
    return offences
      .filter(
        offence =>
          offence.sentence?.countNumber &&
          offence.sentence?.countNumber !== '-1' &&
          offence.chargeUuid !== excludeChargeUuid,
      )
      .map(offence => offence.sentence.countNumber)
  }

  addUploadedDocument(session: Partial<SessionData>, urlParameters: UrlParameters, document: UploadedDocument) {
    const appearanceId = this.getAppearanceId(urlParameters)
    const courtAppearance = this.getCourtAppearance(session, appearanceId, urlParameters)
    // Ensure courtAppearance.uploadedDocuments is an array, then push
    if (!courtAppearance.uploadedDocuments) {
      courtAppearance.uploadedDocuments = [] // Initialize if null/undefined
    }
    courtAppearance.uploadedDocuments.push(document)
    // eslint-disable-next-line no-param-reassign
    session.courtAppearances[appearanceId] = courtAppearance
  }

  getUploadedDocuments(session: Partial<SessionData>, urlParameters: UrlParameters): UploadedDocument[] {
    const appearanceId = this.getAppearanceId(urlParameters)
    return this.getCourtAppearance(session, appearanceId, urlParameters).uploadedDocuments ?? []
  }

  getUploadedDocument(session: Partial<SessionData>, urlParameters: UrlParameters): UploadedDocument | undefined {
    const appearanceId = this.getAppearanceId(urlParameters)
    const courtAppearance = this.getCourtAppearance(session, appearanceId, urlParameters)
    return courtAppearance.uploadedDocuments?.find(doc => doc.documentUUID === urlParameters.documentUuid)
  }

  removeUploadedDocument(
    session: Partial<SessionData>,
    urlParameters: UrlParameters,
    deleteDocumentForm: DeleteDocumentForm,
  ): {
    text?: string
    html?: string
    href: string
  }[] {
    let errors = validate(
      deleteDocumentForm,
      {
        deleteDocument: 'required',
      },
      {
        'required.deleteDocument': 'You must select an option.',
      },
    )
    if (deleteDocumentForm.deleteDocument === 'true') {
      try {
        const appearanceId = this.getAppearanceId(urlParameters)
        const courtAppearance = this.getCourtAppearance(session, appearanceId, urlParameters)
        if (courtAppearance.uploadedDocuments) {
          courtAppearance.uploadedDocuments = courtAppearance.uploadedDocuments.filter(
            doc => doc.documentUUID !== urlParameters.documentUuid,
          )
          // eslint-disable-next-line no-param-reassign
          session.courtAppearances[appearanceId] = courtAppearance
        }
      } catch (error) {
        logger.error(`Error deleting document: ${error.message}`)
        errors = [{ text: 'File could not be deleted', href: '#document-upload' }]
      }
    }
    return errors
  }

  setDocumentUploadedTrue(session: Partial<SessionData>, urlParameters: UrlParameters) {
    const appearanceId = this.getAppearanceId(urlParameters)
    const courtAppearance = this.getCourtAppearance(session, appearanceId, urlParameters)
    if (courtAppearance.uploadedDocuments?.length > 0) courtAppearance.documentUploadAccepted = true
    // eslint-disable-next-line no-param-reassign
    session.courtAppearances[appearanceId] = courtAppearance
  }

  async checkOffenceDatesHaveInvalidatedOffence(
    session: Partial<SessionData>,
    urlParameters: UrlParameters,
    chargeUuid: string,
    offence: Offence,
    dateOfBirth: string,
    username: string,
  ): Promise<boolean> {
    let hasInvalidated: boolean = false
    const appearanceId = this.getAppearanceId(urlParameters)
    const courtAppearance = this.getCourtAppearance(session, appearanceId, urlParameters)
    const offenceReference = courtAppearance.offences.findIndex(o => o.chargeUuid === chargeUuid)
    if (offenceReference !== -1 && courtAppearance.offences.length > offenceReference) {
      if (offence.sentence && offence.sentence.convictionDate) {
        const { sentence } = offence
        const offenceDate = dayjs(offence.offenceEndDate ?? offence.offenceStartDate)
        const convictionDate = dayjs(sentence.convictionDate)
        if (sentence.sentenceTypeId) {
          const prisonerDateOfBirth = dayjs(dateOfBirth)
          const ageAtConviction = convictionDate.diff(prisonerDateOfBirth, 'years')
          const sentenceTypeStillValid = await this.remandAndSentencingService.getIsSentenceTypeStillValid(
            sentence.sentenceTypeId,
            ageAtConviction,
            convictionDate,
            offenceDate,
            username,
          )
          hasInvalidated = !sentenceTypeStillValid.isStillValid
        }
      }
    }
    return hasInvalidated
  }

  async checkConvictionDateHasInvalidatedOffence(
    session: Partial<SessionData>,
    urlParameters: UrlParameters,
    chargeUuid: string,
    offence: Offence,
    dateOfBirth: string,
    username: string,
  ): Promise<boolean> {
    let hasInvalidated: boolean = false
    const appearanceId = this.getAppearanceId(urlParameters)
    const courtAppearance = this.getCourtAppearance(session, appearanceId, urlParameters)
    const offenceReference = courtAppearance.offences.findIndex(o => o.chargeUuid === chargeUuid)
    if (offenceReference !== -1 && courtAppearance.offences.length > offenceReference) {
      const { sentence } = offence
      const offenceDate = dayjs(offence.offenceEndDate ?? offence.offenceStartDate)
      const potentialConvictionDate = dayjs(offence.sentence.convictionDate)
      if (sentence.sentenceTypeId) {
        const prisonerDateOfBirth = dayjs(dateOfBirth)
        const ageAtConviction = potentialConvictionDate.diff(prisonerDateOfBirth, 'years')
        const sentenceTypeStillValid = await this.remandAndSentencingService.getIsSentenceTypeStillValid(
          sentence.sentenceTypeId,
          ageAtConviction,
          potentialConvictionDate,
          offenceDate,
          username,
        )
        hasInvalidated = !sentenceTypeStillValid.isStillValid
      }
    }
    return hasInvalidated
  }

  sentenceIsInChain(session: Partial<SessionData>, urlParameters: UrlParameters, chargeUuid: string): boolean {
    let sentenceInChain: boolean = false
    const appearanceId = this.getAppearanceId(urlParameters)
    const courtAppearance = this.getCourtAppearance(session, appearanceId, urlParameters)
    const offenceReference = courtAppearance.offences.findIndex(o => o.chargeUuid === chargeUuid)
    if (offenceReference !== -1 && courtAppearance.offences.length > offenceReference) {
      const offence = courtAppearance.offences[offenceReference]
      const { sentence } = offence
      if (sentence) {
        sentenceInChain = courtAppearance.offences.some(
          otherOffence => otherOffence.sentence?.consecutiveToSentenceUuid === sentence.sentenceUuid,
        )
      }
    }
    return sentenceInChain
  }

  deleteSentenceInChain(session: Partial<SessionData>, urlParameters: UrlParameters, chargeUuid: string) {
    const appearanceId = this.getAppearanceId(urlParameters)
    const courtAppearance = this.getCourtAppearance(session, appearanceId, urlParameters)
    const { offences } = courtAppearance
    const offenceReference = courtAppearance.offences.findIndex(o => o.chargeUuid === chargeUuid)
    if (offenceReference !== -1 && courtAppearance.offences.length > offenceReference) {
      const { sentenceUuid } = courtAppearance.offences[offenceReference].sentence
      offences.splice(offenceReference, 1)
      this.resetChain(sentenceUuid, courtAppearance)
      courtAppearance.offences = offences
      // eslint-disable-next-line no-param-reassign
      session.courtAppearances[appearanceId] = courtAppearance
    }
  }

  private resetChain(deletedSentenceUuid: string, courtAppearance: CourtAppearance) {
    const { offences } = courtAppearance
    const nextSentencesInChainIndexes = offences.flatMap((offence, index) =>
      offence.sentence?.consecutiveToSentenceUuid === deletedSentenceUuid ? index : [],
    )
    while (nextSentencesInChainIndexes.length) {
      const nextChainIndex = nextSentencesInChainIndexes.pop()
      const nextChainOffence = courtAppearance.offences[nextChainIndex]
      const { sentence } = nextChainOffence
      const nextSentenceInChainUuid = sentence.sentenceUuid
      delete sentence.consecutiveToSentenceUuid
      delete sentence.sentenceServeType
      delete sentence.isSentenceConsecutiveToAnotherCase
      nextChainOffence.sentence = sentence
      offences[nextChainIndex] = nextChainOffence
      offences
        .flatMap((offence, index) => {
          if (
            offence.sentence?.consecutiveToSentenceUuid === nextSentenceInChainUuid &&
            !nextSentencesInChainIndexes.includes(index)
          ) {
            return index
          }
          return []
        })
        .forEach(index => nextSentencesInChainIndexes.push(index))
    }
  }

  checkFinishingOffences(offenceFinishedAddingForm: OffenceFinishedAddingForm): {
    text?: string
    html?: string
    href: string
  }[] {
    return validate(
      offenceFinishedAddingForm,
      {
        finishedAddingOffences: 'required',
      },
      {
        'required.finishedAddingOffences': `You must select whether you have finished adding offences`,
      },
    )
  }

  validateAllOffences(
    session: Partial<SessionData>,
    urlParameters: UrlParameters,
  ): {
    text?: string
    html?: string
    href: string
    chargeId: string
  }[] {
    const appearanceId = this.getAppearanceId(urlParameters)
    const courtAppearance = this.getCourtAppearance(session, appearanceId, urlParameters)
    const validatorErrors = validate(
      courtAppearance,
      {
        'offences.*.outcomeUuid': 'required_with:offences',
        'offences.*.offenceStartDate': 'required_with:offences',
        'offences.*.sentence.sentenceServeType': 'required_with:offences.*.sentence',
        'offences.*.sentence.sentenceTypeId': 'required_with:offences.*.sentence',
        'offences.*.sentence.convictionDate': 'required_with:offences.*.sentence',
        'offences.*.sentence.periodLengths': 'required_with:offences.*.sentence',
      },
      {
        'required_with.offences.*.outcomeUuid': 'Update the offence outcome',
        'required_with.offences.*.offenceStartDate': 'Update the offence dates',
        'required_with.offences.*.sentence.sentenceServeType': 'Select consecutive or concurrent',
        'required_with.offences.*.sentence.sentenceTypeId': 'Select a sentence type',
        'required_with.offences.*.sentence.convictionDate': 'Enter a conviction date',
        'required_with.offences.*.sentence.periodLengths': 'Enter a sentence length',
      },
    )

    const errors = validatorErrors.map(error => {
      const match = error.href.match(/^#offences\.(\d+)\./)
      const offenceIndex = Number(match[1])
      const offence = courtAppearance.offences[offenceIndex]
      return { ...error, href: `#offences.${offenceIndex}`, chargeId: offence?.chargeUuid }
    })

    courtAppearance.offences?.forEach((offence, index) => {
      if (offence.sentence) {
        if (
          offence.sentence.sentenceServeType === 'CONSECUTIVE' &&
          offence.sentence.consecutiveToSentenceUuid == null
        ) {
          errors.push({
            text: 'Consecutive to sentence is not set',
            href: `#offences.${index}`,
            chargeId: offence.chargeUuid,
          })
        }
      }
    })
    return errors
  }

  checkOffencesHaveMandatoryFields(
    session: Partial<SessionData>,
    urlParameters: UrlParameters,
  ): {
    text?: string
    html?: string
    href: string
  }[] {
    const appearanceId = this.getAppearanceId(urlParameters)
    const courtAppearance = this.getCourtAppearance(session, appearanceId, urlParameters)
    const errors = validate(
      courtAppearance,
      {
        'offences.*.sentence.sentenceServeType': 'required_with:offences.*.sentence',
        'offences.*.offenceStartDate': 'required',
      },
      {
        'required_with.offences.*.sentence.sentenceServeType': 'Select consecutive or concurrent',
        'required.offences.*.offenceStartDate':
          'The offence start date is missing. Update the offence start date before continuing.',
      },
    )
    return errors.map(error => {
      const href = error.href.replace('.sentence.sentenceServeType', '').replace('.offenceStartDate', '')
      return { ...error, href }
    })
  }

  checkAppearanceCanEditOffences(
    session: Partial<SessionData>,
    urlParameters: UrlParameters,
  ): {
    text?: string
    html?: string
    href: string
  }[] {
    const appearanceId = this.getAppearanceId(urlParameters)
    const courtAppearance = this.getCourtAppearance(session, appearanceId, urlParameters)
    const errors = validate(
      courtAppearance,
      {
        appearanceOutcomeUuid: 'required_without:legacyData.nomisOutcomeCode',
      },
      {
        'required_without.appearanceOutcomeUuid': 'You must enter an overall case outcome before editing an offence',
      },
    )
    return errors
  }

  checkAllOffencesHaveUpdatedOutcomes(
    session: Partial<SessionData>,
    urlParameters: UrlParameters,
  ): {
    text?: string
    html?: string
    href: string
  }[] {
    const appearanceId = this.getAppearanceId(urlParameters)
    const courtAppearance = this.getCourtAppearance(session, appearanceId, urlParameters)
    const errors = validate(
      courtAppearance,
      {
        'offences.*.outcomeUuid': 'required_with:offences',
      },
      {
        'required_with.offences.*.outcomeUuid': 'Update the offence outcome',
      },
    )
    return errors.map(error => {
      const href = error.href.replace('.outcomeUuid', '')
      return { ...error, href }
    })
  }

  startMissedHearing(session: Partial<SessionData>, urlParameters: UrlParameters) {
    const appearanceId = this.getAppearanceId(urlParameters)
    const { courtAppearances } = session
    courtAppearances[appearanceId] = {
      offences: [],
      appearanceUuid: urlParameters.appearanceReference,
      warrantType: 'NON_SENTENCING',
      isMissedHearing: true,
    }
  }

  setMissedHearingOffences(session: Partial<SessionData>, urlParameters: UrlParameters, selectedOffences: Offence[]) {
    const appearanceId = this.getAppearanceId(urlParameters)
    const courtAppearance: CourtAppearance = this.getCourtAppearance(session, appearanceId, urlParameters)
    const existingOffences = new Map(courtAppearance.offences.map(offence => [offence.chargeUuid, offence]))
    courtAppearance.offences = selectedOffences.map((offence, index) => ({
      ...(existingOffences.get(offence.chargeUuid) ?? offence),
      createChargeOrder: index,
    }))
    // eslint-disable-next-line no-param-reassign
    session.courtAppearances[appearanceId] = courtAppearance
  }

  clearSessionCourtAppearance(session: Partial<SessionData>, nomsId: string) {
    for (const id of Object.keys(session.courtAppearances)) {
      if (id.startsWith(nomsId)) {
        // eslint-disable-next-line no-param-reassign
        delete session.courtAppearances[id]
      }
    }
  }

  private getAppearanceId(urlParameters: UrlParameters): string {
    return `${urlParameters.nomsId}-${urlParameters.courtCaseReference}-${urlParameters.appearanceReference}`
  }

  private getCourtAppearance(session: Partial<SessionData>, id: string, urlParameters: UrlParameters): CourtAppearance {
    return (
      session.courtAppearances[id] ??
      session.courtAppearances[urlParameters.nomsId] ?? {
        offences: [],
        appearanceUuid: urlParameters.appearanceReference,
      }
    )
  }

  private getLatestOffenceDateInSession(session: Partial<SessionData>, urlParameters: UrlParameters): Date | null {
    const appearanceId = this.getAppearanceId(urlParameters)
    const courtAppearance = this.getCourtAppearance(session, appearanceId, urlParameters)
    if (!courtAppearance?.offences?.length) return null

    const offenceDates: Date[] = courtAppearance.offences.map(
      offence => offence.offenceEndDate || offence.offenceStartDate,
    )

    return offenceDates.reduce((latest, current) => (current > latest ? current : latest))
  }

  initialiseAppeals(session: Partial<SessionData>, urlParameters: UrlParameters, offences: Offence[]) {
    const appearanceId = this.getAppearanceId(urlParameters)
    const courtAppearance = this.getCourtAppearance(session, appearanceId, urlParameters)
    courtAppearance.warrantType = 'APPEAL'
    courtAppearance.offences = offences
    // eslint-disable-next-line no-param-reassign
    session.courtAppearances[appearanceId] = courtAppearance
  }

  setCriminalOfficeReference(
    session: Partial<SessionData>,
    urlParameters: UrlParameters,
    criminalOfficeReferenceForm: CriminalOfficeReferenceForm,
  ): {
    text?: string
    html?: string
    href: string
  }[] {
    const errors = validate(
      criminalOfficeReferenceForm,
      {
        referenceNumber: ['required', 'regex:/^[A-Za-z0-9\\/\\.\\- ]+$/'],
      },
      {
        'required.referenceNumber': 'You must enter the Criminal Appeal Office reference number',
        'regex.referenceNumber': `html:<span aria-hidden='true' class="govuk-error-message">You can only use spaces, letters, numbers and symbols '/', '.' and '-' when entering a Criminal Appeal Office reference number</span><span class="govuk-visually-hidden">You can only use spaces, letters, numbers, hyphens, forward slashes and full stops when entering a criminal appeal office reference number.</span>`,
      },
    )
    if (errors.length === 0) {
      const appearanceId = this.getAppearanceId(urlParameters)
      const courtAppearance = this.getCourtAppearance(session, appearanceId, urlParameters)
      courtAppearance.criminalAppealOfficeReference = criminalOfficeReferenceForm.referenceNumber
      // eslint-disable-next-line no-param-reassign
      session.courtAppearances[appearanceId] = courtAppearance
    }
    return errors
  }

  async setAppealDate(
    session: Partial<SessionData>,
    urlParameters: UrlParameters,
    appealDateForm: AppealDateForm,
    username: string,
  ): Promise<
    {
      text?: string
      html?: string
      href: string
    }[]
  > {
    let isValidWarrantDateRule = ''
    if (appealDateForm['appealDate-day'] && appealDateForm['appealDate-month'] && appealDateForm['appealDate-year']) {
      const appealDateString = toDateString(
        appealDateForm['appealDate-year'],
        appealDateForm['appealDate-month'],
        appealDateForm['appealDate-day'],
      )
      isValidWarrantDateRule = `|isValidDate:${appealDateString}|isPastOrCurrentDate:${appealDateString}|isWithinLast100Years:${appealDateString}`
    }
    const errors = validate(
      appealDateForm,
      {
        'appealDate-day': `required${isValidWarrantDateRule}`,
        'appealDate-month': `required`,
        'appealDate-year': `required`,
      },
      {
        'required.appealDate-year': 'Appeal hearing date must include year',
        'required.appealDate-month': 'Appeal hearing date must include month',
        'required.appealDate-day': 'Appeal hearing date must include day',
        'isValidDate.appealDate-day': 'This date does not exist.',
        'isPastOrCurrentDate.appealDate-day': `The appeal hearing date cannot be a date in the future`,
        'isWithinLast100Years.appealDate-day': 'All dates must be within the last 100 years from today’s date',
      },
    )

    if (errors.length === 0) {
      const appealDate = dayjs({
        year: appealDateForm['appealDate-year'],
        month: parseInt(appealDateForm['appealDate-month'], 10) - 1,
        day: appealDateForm['appealDate-day'],
      })
      let latestSentencingAppearanceDate
      const courtCaseValidationDates = await this.remandAndSentencingService.getValidationDatesForCourtCase(
        urlParameters.courtCaseReference,
        username,
        urlParameters.appearanceReference,
      )
      if (courtCaseValidationDates.latestSentenceAppearanceDate) {
        latestSentencingAppearanceDate = dayjs(courtCaseValidationDates.latestSentenceAppearanceDate)
        if (appealDate.isBefore(latestSentencingAppearanceDate)) {
          errors.push({
            text: 'The appeal hearing date must be after the sentence date in the court case',
            href: '#appealDate',
          })
        }
      }

      if (errors.length === 0) {
        const appearanceId = this.getAppearanceId(urlParameters)
        const courtAppearance = this.getCourtAppearance(session, appearanceId, urlParameters)
        courtAppearance.warrantDate = appealDate.toDate()
        // eslint-disable-next-line no-param-reassign
        session.courtAppearances[appearanceId] = courtAppearance
      }
    }
    return errors
  }

  setAppealCourtName(
    session: Partial<SessionData>,
    urlParameters: UrlParameters,
    appealCourtNameForm: AppealCourtNameForm,
  ): {
    text?: string
    html?: string
    href: string
  }[] {
    const errors = validate(
      appealCourtNameForm,
      { courtCode: 'required' },
      { 'required.courtCode': 'You must enter the court that heard the appeal' },
    )
    if (errors.length === 0) {
      const appearanceId = this.getAppearanceId(urlParameters)
      const courtAppearance = this.getCourtAppearance(session, appearanceId, urlParameters)
      courtAppearance.courtCode = appealCourtNameForm.courtCode
      // eslint-disable-next-line no-param-reassign
      session.courtAppearances[appearanceId] = courtAppearance
    }
    return errors
  }

  setAppealAppearanceOutcome(
    session: Partial<SessionData>,
    urlParameters: UrlParameters,
    overallCaseOutcomeForm: AppealOverallCaseOutcomeForm,
  ): {
    text?: string
    html?: string
    href: string
  }[] {
    const errors = validate(
      overallCaseOutcomeForm,
      {
        overallCaseOutcome: 'required',
      },
      {
        'required.overallCaseOutcome': 'You must select the overall case outcome',
      },
    )
    if (errors.length === 0) {
      const appearanceId = this.getAppearanceId(urlParameters)
      const courtAppearance = this.getCourtAppearance(session, appearanceId, urlParameters)
      courtAppearance.appearanceOutcomeUuid = overallCaseOutcomeForm.overallCaseOutcome
      // eslint-disable-next-line no-param-reassign
      session.courtAppearances[appearanceId] = courtAppearance
    }
    return errors
  }

  finishRecordingAppeals(
    session: Partial<SessionData>,
    urlParameters: UrlParameters,
    finishedRecordingAppealsForm: FinishedRecordingAppealsForm,
  ): {
    text?: string
    html?: string
    href: string
  }[] {
    const appearanceId = this.getAppearanceId(urlParameters)
    const courtAppearance = this.getCourtAppearance(session, appearanceId, urlParameters)
    const errors = validate(
      finishedRecordingAppealsForm,
      {
        finishedRecordAppeal: 'required',
      },
      {
        'required.finishedRecordAppeal':
          'You must confirm that you have finished recording appeal outcomes before you can continue.',
      },
    )
    if (
      finishedRecordingAppealsForm.finishedRecordAppeal === 'true' &&
      !courtAppearance.offences.some(offence => offence.updatedOutcome)
    ) {
      errors.push({
        text: 'You must record at least one appeal outcome before you can continue.',
        href: '#withoutAppealHeading',
      })
    }
    errors.push(...this.checkOffencesHaveMandatoryFields(session, urlParameters))
    if (errors.length === 0) {
      courtAppearance.offenceSentenceAccepted = finishedRecordingAppealsForm.finishedRecordAppeal === 'true'
      // eslint-disable-next-line no-param-reassign
      session.courtAppearances[appearanceId] = courtAppearance
    }
    return errors
  }

  setBreachType(
    session: Partial<SessionData>,
    urlParameters: UrlParameters,
    breachTypeForm: BreachTypeForm,
  ): {
    text?: string
    html?: string
    href: string
  }[] {
    const errors = validate(
      breachTypeForm,
      {
        breachType: 'required',
      },
      {
        'required.breachType': 'You must select the type of breach',
      },
    )
    if (errors.length === 0) {
      const appearanceId = this.getAppearanceId(urlParameters)
      const courtAppearance = this.getCourtAppearance(session, appearanceId, urlParameters)
      courtAppearance.warrantType = breachTypeForm.breachType
      if (breachTypeForm.breachType === 'BREACH_OF_IMPRISONABLE_OFFENCE') {
        const existingBreachOffence = this.getGeneratedBreachOffence(session, urlParameters)
        const breachOffence = this.generateBreachOfImprisonableOffenceOffence(existingBreachOffence?.chargeUuid)
        this.addOffence(session, urlParameters, breachOffence.chargeUuid, breachOffence)
      }
      // eslint-disable-next-line no-param-reassign
      session.courtAppearances[appearanceId] = courtAppearance
    }
    return errors
  }

  async setBreachDate(
    session: Partial<SessionData>,
    urlParameters: UrlParameters,
    breachDateForm: BreachDateForm,
    username: string,
  ): Promise<
    {
      text?: string
      html?: string
      href: string
    }[]
  > {
    let isValidWarrantDateRule = ''
    if (breachDateForm['breachDate-day'] && breachDateForm['breachDate-month'] && breachDateForm['breachDate-year']) {
      const breachDateString = toDateString(
        breachDateForm['breachDate-year'],
        breachDateForm['breachDate-month'],
        breachDateForm['breachDate-day'],
      )
      isValidWarrantDateRule = `|isValidDate:${breachDateString}|isPastOrCurrentDate:${breachDateString}|isWithinLast100Years:${breachDateString}`
    }
    const errors = validate(
      breachDateForm,
      {
        'breachDate-day': `required${isValidWarrantDateRule}`,
        'breachDate-month': `required`,
        'breachDate-year': `required`,
      },
      {
        'required.breachDate-year': 'The breach hearing date must include year',
        'required.breachDate-month': 'The breach hearing date must include month',
        'required.breachDate-day': 'The breach hearing date must include day',
        'isValidDate.breachDate-day': 'This date does not exist.',
        'isPastOrCurrentDate.breachDate-day': `The breach hearing date cannot be a date in the future`,
        'isWithinLast100Years.breachDate-day': 'All dates must be within the last 100 years from today’s date',
      },
    )

    if (errors.length === 0) {
      const breachDate = dayjs({
        year: breachDateForm['breachDate-year'],
        month: parseInt(breachDateForm['breachDate-month'], 10) - 1,
        day: breachDateForm['breachDate-day'],
      })
      let latestSentencingAppearanceDate
      const courtCaseValidationDates = await this.remandAndSentencingService.getValidationDatesForCourtCase(
        urlParameters.courtCaseReference,
        username,
        urlParameters.appearanceReference,
      )
      if (courtCaseValidationDates.latestSentenceAppearanceDate) {
        latestSentencingAppearanceDate = dayjs(courtCaseValidationDates.latestSentenceAppearanceDate)
        if (breachDate.isBefore(latestSentencingAppearanceDate)) {
          errors.push({
            text: 'The breach hearing date must be after the sentence date in the court case',
            href: '#breachDate',
          })
        }
      }

      if (errors.length === 0) {
        const appearanceId = this.getAppearanceId(urlParameters)
        const courtAppearance = this.getCourtAppearance(session, appearanceId, urlParameters)
        courtAppearance.warrantDate = breachDate.toDate()
        // eslint-disable-next-line no-param-reassign
        session.courtAppearances[appearanceId] = courtAppearance
      }
    }
    return errors
  }

  setBreachCourtName(
    session: Partial<SessionData>,
    urlParameters: UrlParameters,
    breachCourtNameForm: BreachCourtNameForm,
  ): {
    text?: string
    html?: string
    href: string
  }[] {
    const errors = validate(
      breachCourtNameForm,
      { courtCode: 'required' },
      { 'required.courtCode': 'You must enter the court that heard the breach' },
    )
    if (errors.length === 0) {
      const appearanceId = this.getAppearanceId(urlParameters)
      const courtAppearance = this.getCourtAppearance(session, appearanceId, urlParameters)
      courtAppearance.courtCode = breachCourtNameForm.courtCode
      // eslint-disable-next-line no-param-reassign
      session.courtAppearances[appearanceId] = courtAppearance
    }
    return errors
  }

  initialiseBreach(session: Partial<SessionData>, urlParameters: UrlParameters, offences: Offence[]) {
    const appearanceId = this.getAppearanceId(urlParameters)
    const courtAppearance = this.getCourtAppearance(session, appearanceId, urlParameters)
    courtAppearance.appearanceOutcomeUuid = DETENTION_TRAINING_ORDER_OUTCOME_UUID
    courtAppearance.offences = offences
    // eslint-disable-next-line no-param-reassign
    session.courtAppearances[appearanceId] = courtAppearance
  }

  getBreachTerm(session: Partial<SessionData>, urlParameters: UrlParameters) {
    const appearanceId = this.getAppearanceId(urlParameters)
    const courtAppearance = this.getCourtAppearance(session, appearanceId, urlParameters)
    const { warrantType } = courtAppearance
    const periodLengths = courtAppearance.periodLengths ?? []
    return periodLengths.find(periodLength => periodLength.periodLengthType === warrantType)
  }

  setBreachTerm(
    session: Partial<SessionData>,
    urlParameters: UrlParameters,
    breachTermLengthForm: SentenceLengthForm,
  ): {
    text?: string
    html?: string
    href: string
  }[] {
    const errors = validate(
      breachTermLengthForm,
      {
        'sentenceLength-years': 'requireSentenceLength|minWholeNumber:0|requireOneNonZeroSentenceLength',
        'sentenceLength-months': 'minWholeNumber:0',
        'sentenceLength-weeks': 'minWholeNumber:0',
        'sentenceLength-days': 'minWholeNumber:0',
      },
      {
        'requireSentenceLength.sentenceLength-years': 'You must enter the term length of the breach',
        'minWholeNumber.sentenceLength-years': 'The number must be a whole number, or 0',
        'minWholeNumber.sentenceLength-months': 'The number must be a whole number, or 0',
        'minWholeNumber.sentenceLength-weeks': 'The number must be a whole number, or 0',
        'minWholeNumber.sentenceLength-days': 'The number must be a whole number, or 0',
        'requireOneNonZeroSentenceLength.sentenceLength-years': `The term length of the breach cannot be 0`,
      },
    )
    if (errors.length === 0) {
      const appearanceId = this.getAppearanceId(urlParameters)
      const courtAppearance = this.getCourtAppearance(session, appearanceId, urlParameters)
      const { warrantType } = courtAppearance
      const periodLengths = courtAppearance.periodLengths ?? []
      const breachTerm = sentenceLengthFormToSentenceLength(
        breachTermLengthForm,
        warrantType,
        'term length of the breach',
      )
      this.addOrUpdateBreachTerm(periodLengths, warrantType, breachTerm)

      courtAppearance.offences
        .filter(offence => offence.isGeneratedBreachOffence === 'true')
        .forEach(offence => {
          const sentencePeriodLengths = offence.sentence?.periodLengths ?? []
          this.addOrUpdateBreachTerm(sentencePeriodLengths, warrantType, breachTerm)
          // eslint-disable-next-line no-param-reassign
          offence.sentence.periodLengths = sentencePeriodLengths
        })
      courtAppearance.periodLengths = periodLengths
      // eslint-disable-next-line no-param-reassign
      session.courtAppearances[appearanceId] = courtAppearance
    }
    return errors
  }

  private addOrUpdateBreachTerm(periodLengths: SentenceLength[], warrantType: string, breachTerm: SentenceLength) {
    const breachTermIndex = periodLengths.findIndex(periodLength => periodLength.periodLengthType === warrantType)
    if (breachTermIndex !== -1) {
      // eslint-disable-next-line no-param-reassign
      periodLengths[breachTermIndex] = {
        ...breachTerm,
        legacyData: periodLengths[breachTermIndex].legacyData,
        uuid: periodLengths[breachTermIndex].uuid,
      }
    } else {
      periodLengths.push(breachTerm)
    }
  }

  setAlternativeBreachTerm(
    session: Partial<SessionData>,
    urlParameters: UrlParameters,
    breachTermLengthForm: CourtCaseAlternativeSentenceLengthForm,
  ): {
    text?: string
    html?: string
    href: string
  }[] {
    const errors = validate(
      breachTermLengthForm,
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
        'requireAlternativeSentenceLength.firstSentenceLength-value': 'You must enter the term length of the breach',
        'minWholeNumber.firstSentenceLength-value': 'The number must be a whole number, or 0',
        'minWholeNumber.secondSentenceLength-value': 'The number must be a whole number, or 0',
        'minWholeNumber.thirdSentenceLength-value': 'The number must be a whole number, or 0',
        'minWholeNumber.fourthSentenceLength-value': 'The number must be a whole number, or 0',
        'requireOneNonZeroAlternativeSentenceLength.firstSentenceLength-value':
          'The term length of the breach cannot be 0',
      },
    )
    if (errors.length === 0) {
      const appearanceId = this.getAppearanceId(urlParameters)
      const courtAppearance = this.getCourtAppearance(session, appearanceId, urlParameters)
      const { warrantType } = courtAppearance
      const periodLengths = courtAppearance.periodLengths ?? []
      const breachTerm = alternativeSentenceLengthFormToSentenceLength<CourtCaseAlternativeSentenceLengthForm>(
        breachTermLengthForm,
        warrantType,
        'term length of the breach',
      )
      this.addOrUpdateBreachTerm(periodLengths, warrantType, breachTerm)

      courtAppearance.offences
        .filter(offence => offence.isGeneratedBreachOffence === 'true')
        .forEach(offence => {
          const sentencePeriodLengths = offence.sentence?.periodLengths ?? []
          this.addOrUpdateBreachTerm(sentencePeriodLengths, warrantType, breachTerm)
          // eslint-disable-next-line no-param-reassign
          offence.sentence.periodLengths = sentencePeriodLengths
        })
      courtAppearance.periodLengths = periodLengths
      // eslint-disable-next-line no-param-reassign
      session.courtAppearances[appearanceId] = courtAppearance
    }
    return errors
  }

  getGeneratedBreachOffence(session: Partial<SessionData>, urlParameters: UrlParameters): Offence {
    const appearanceId = this.getAppearanceId(urlParameters)
    const courtAppearance = this.getCourtAppearance(session, appearanceId, urlParameters)
    return courtAppearance.offences.find(offence => offence.isGeneratedBreachOffence === 'true') ?? ({} as Offence)
  }

  setBreachOffenceDate(
    session: Partial<SessionData>,
    urlParameters: UrlParameters,
    breachOffenceDateForm: BreachOffenceDateForm,
  ): {
    text?: string
    html?: string
    href: string
  }[] {
    const appearanceId = this.getAppearanceId(urlParameters)
    const courtAppearance = this.getCourtAppearance(session, appearanceId, urlParameters)
    const warrantDate = this.getWarrantDate(session, urlParameters)
    let isValidOffenceStartDateRule = ''
    let startDateString = ''
    const warrantDateString = toDateString(
      warrantDate.getFullYear().toString(),
      (warrantDate.getMonth() + 1).toString(),
      warrantDate.getDate().toString(),
    )
    if (
      breachOffenceDateForm['offenceStartDate-day'] &&
      breachOffenceDateForm['offenceStartDate-month'] &&
      breachOffenceDateForm['offenceStartDate-year']
    ) {
      startDateString = toDateString(
        breachOffenceDateForm['offenceStartDate-year'],
        breachOffenceDateForm['offenceStartDate-month'],
        breachOffenceDateForm['offenceStartDate-day'],
      )
      isValidOffenceStartDateRule = `|isValidDate:${startDateString}|isPastDate:${startDateString}|isWithinLast100Years:${startDateString}|isSameOrBeforeWarrantDate:${warrantDateString},${startDateString}`
    }

    let isValidOffenceEndDateRule = ''
    let endDateString
    if (
      breachOffenceDateForm['offenceEndDate-day'] &&
      breachOffenceDateForm['offenceEndDate-month'] &&
      breachOffenceDateForm['offenceEndDate-year']
    ) {
      endDateString = toDateString(
        breachOffenceDateForm['offenceEndDate-year'],
        breachOffenceDateForm['offenceEndDate-month'],
        breachOffenceDateForm['offenceEndDate-day'],
      )
      isValidOffenceEndDateRule = `|isValidDate:${endDateString}|isPastDate:${endDateString}|isWithinLast100Years:${endDateString}|isSameOrBeforeWarrantDate:${warrantDateString},${endDateString}`
      if (startDateString) {
        isValidOffenceEndDateRule += `|isAfterDate:${startDateString},${endDateString}`
      }
    }

    const errors = validate(
      breachOffenceDateForm,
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
          'The offence start date must be on or before the hearing date of the breach',
        'requiredFieldWith.offenceEndDate-day': 'Offence end date must include day',
        'requiredFieldWith.offenceEndDate-month': 'Offence end date must include month',
        'requiredFieldWith.offenceEndDate-year': 'Offence end date must include year',
        'isValidDate.offenceEndDate-day': 'This date does not exist.',
        'isPastDate.offenceEndDate-day': 'The offence end date must be a date from the past',
        'isAfterDate.offenceEndDate-day': 'The offence end date must be after the offence start date',
        'isWithinLast100Years.offenceEndDate-day': 'All dates must be within the last 100 years from today’s date',
        'isSameOrBeforeWarrantDate.offenceEndDate-day':
          'The offence end date must be on or before the hearing date of the breach',
      },
    )
    if (errors.length === 0) {
      const offenceStartDate = dayjs({
        year: breachOffenceDateForm['offenceStartDate-year'],
        month: parseInt(breachOffenceDateForm['offenceStartDate-month'], 10) - 1,
        day: breachOffenceDateForm['offenceStartDate-day'],
      })
      courtAppearance.offences
        .filter(offence => offence.isGeneratedBreachOffence === 'true')
        .forEach(offence => {
          // eslint-disable-next-line no-param-reassign
          offence.offenceStartDate = offenceStartDate.toDate()
        })
      if (breachOffenceDateForm['offenceEndDate-day']) {
        const offenceEndDate = dayjs({
          year: breachOffenceDateForm['offenceEndDate-year'],
          month: parseInt(breachOffenceDateForm['offenceEndDate-month'], 10) - 1,
          day: breachOffenceDateForm['offenceEndDate-day'],
        })
        courtAppearance.offences
          .filter(offence => offence.isGeneratedBreachOffence === 'true')
          .forEach(offence => {
            // eslint-disable-next-line no-param-reassign
            offence.offenceEndDate = offenceEndDate.toDate()
          })
      } else {
        courtAppearance.offences
          .filter(offence => offence.isGeneratedBreachOffence === 'true')
          .forEach(offence => {
            // eslint-disable-next-line no-param-reassign
            delete offence.offenceEndDate
          })
      }
      // eslint-disable-next-line no-param-reassign
      session.courtAppearances[appearanceId] = courtAppearance
    }
    return errors
  }

  addChargesFromPreviousAppearance(
    session: Partial<SessionData>,
    urlParameters: UrlParameters,
    previousCourtAppearance: PageCourtCaseAppearance,
  ) {
    previousCourtAppearance.charges
      .filter(charge => {
        const dispositionCode = charge.outcome?.dispositionCode ?? charge.legacyData?.outcomeDispositionCode
        return !dispositionCode || dispositionCode === 'INTERIM' || dispositionCode === 'I'
      })
      .sort((a, b) => {
        return sortByDateDesc(b.createdAt, a.createdAt)
      })
      .map((charge, index) => chargeToOffence(charge, index))
      .forEach(offence => this.addOffence(session, urlParameters, offence.chargeUuid, offence))
  }

  setFindingsOfDomesticAbuse(
    session: Partial<SessionData>,
    urlParameters: UrlParameters,
    judicialFindingOffenceForm: JudicialFindingOffenceForm,
  ): {
    text?: string
    html?: string
    href: string
  }[] {
    const errors = validate(
      judicialFindingOffenceForm,
      {
        chargeUuids: 'required',
      },
      {
        'required.chargeUuids': 'Select at least one offence to apply judicial findings to',
      },
    )
    if (errors.length === 0) {
      const appearanceId = this.getAppearanceId(urlParameters)
      const courtAppearance = this.getCourtAppearance(session, appearanceId, urlParameters)
      courtAppearance.offences
        .filter(offence => judicialFindingOffenceForm.chargeUuids.includes(offence.chargeUuid))
        .forEach(offence => {
          // eslint-disable-next-line no-param-reassign
          offence.findingOfDomesticAbuse = true
        })
      // eslint-disable-next-line no-param-reassign
      session.courtAppearances[appearanceId] = courtAppearance
    }
    return errors
  }

  setJudicialFindingsAccepted(
    session: Partial<SessionData>,
    urlParameters: UrlParameters,
    judicialFindingCheckAnswersForm: JudicialFindingCheckAnswersForm,
  ): {
    text?: string
    html?: string
    href: string
  }[] {
    const errors = validate(
      judicialFindingCheckAnswersForm,
      {
        finishedAddingJudicialFindings: 'required',
      },
      {
        'required.finishedAddingJudicialFindings': 'You must select whether you have finished adding judicial findings',
      },
    )

    if (errors.length === 0) {
      const appearanceId = this.getAppearanceId(urlParameters)
      const courtAppearance = this.getCourtAppearance(session, appearanceId, urlParameters)
      courtAppearance.judicialFindingsAccepted =
        judicialFindingCheckAnswersForm.finishedAddingJudicialFindings === 'true'
      // eslint-disable-next-line no-param-reassign
      session.courtAppearances[appearanceId] = courtAppearance
    }
    return errors
  }

  deleteOffenceJudicialFindings(session: Partial<SessionData>, urlParameters: UrlParameters) {
    const appearanceId = this.getAppearanceId(urlParameters)
    const courtAppearance = this.getCourtAppearance(session, appearanceId, urlParameters)
    const offenceIndex = courtAppearance.offences.findIndex(offence => offence.chargeUuid === urlParameters.chargeUuid)
    if (offenceIndex !== -1) {
      const offence = courtAppearance.offences[offenceIndex]
      delete offence.findingOfDomesticAbuse
      courtAppearance.offences[offenceIndex] = offence
      delete courtAppearance.judicialFindingsAccepted
      // eslint-disable-next-line no-param-reassign
      session.courtAppearances[appearanceId] = courtAppearance
    }
  }

  private generateBreachOfImprisonableOffenceOffence(chargeUuid: string): Offence {
    return {
      offenceCode: BREACH_OF_IMPRISONABLE_OFFENCE_OFFENCE_CODE,
      outcomeUuid: '0460ad51-04ea-402a-a249-b152b052a385', // detention training order outcome
      chargeUuid: chargeUuid ?? crypto.randomUUID(),
      isGeneratedBreachOffence: 'true',
      sentence: {
        countNumber: '-1',
        sentenceUuid: crypto.randomUUID(),
        periodLengths: [],
        sentenceServeType: 'CONCURRENT',
        sentenceTypeClassification: 'DTO',
        sentenceTypeId: 'cab9e914-e0de-48d0-9e72-0e1fc9a19cf4', // detention training order 2020 sentence type
      },
    }
  }

  private shouldResetChain(courtAppearance: CourtAppearance, offence: Offence, existingOffence: Offence): boolean {
    // On an appeal only a replacement moves the sentence to the appeal hearing which makes the chain invalid
    const keepsChain = courtAppearance.warrantType === 'APPEAL' && offence.outcomeUuid !== REPLACEMENT_OUTCOME_UUID
    return !!(existingOffence.sentence && !offence.sentence && !keepsChain)
  }
}
