import type { UrlParameters } from 'models'
import AppealsJourneyUrls from './AppealsJourneyUrls'

export default class JourneyUrls {
  static updateOffenceOutcome = (
    nomsId: string,
    addOrEditCourtCase: string,
    courtCaseUuid: string,
    addOrEditCourtAppearance: string,
    courtAppearanceUuid: string,
    chargeUuid: string,
  ) => {
    return `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseUuid}/${addOrEditCourtAppearance}/${courtAppearanceUuid}/offences/${chargeUuid}/update-offence-outcome`
  }

  static sentencingHearing = (
    nomsId: string,
    addOrEditCourtCase: string,
    courtCaseUuid: string,
    addOrEditCourtAppearance: string,
    courtAppearanceUuid: string,
  ) => {
    return `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseUuid}/${addOrEditCourtAppearance}/${courtAppearanceUuid}/sentencing/hearing-details`
  }

  static updateOffenceOutcomes = (
    nomsId: string,
    addOrEditCourtCase: string,
    courtCaseUuid: string,
    addOrEditCourtAppearance: string,
    courtAppearanceUuid: string,
  ) => {
    return `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseUuid}/${addOrEditCourtAppearance}/${courtAppearanceUuid}/update-offence-outcomes`
  }

  static reviewOffences = (
    nomsId: string,
    addOrEditCourtCase: string,
    courtCaseUuid: string,
    addOrEditCourtAppearance: string,
    courtAppearanceUuid: string,
  ) => {
    return `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseUuid}/${addOrEditCourtAppearance}/${courtAppearanceUuid}/review-offences`
  }

  static editOffence = (
    nomsId: string,
    addOrEditCourtCase: string,
    courtCaseUuid: string,
    addOrEditCourtAppearance: string,
    courtAppearanceUuid: string,
    chargeUuid: string,
  ) => {
    return `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseUuid}/${addOrEditCourtAppearance}/${courtAppearanceUuid}/offences/${chargeUuid}/edit-offence`
  }

  static nonSentencingHearing = (
    nomsId: string,
    addOrEditCourtCase: string,
    courtCaseUuid: string,
    addOrEditCourtAppearance: string,
    courtAppearanceUuid: string,
  ) => {
    return `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseUuid}/${addOrEditCourtAppearance}/${courtAppearanceUuid}/non-sentencing/hearing-details`
  }

  static receivedCustodialSentence = (
    nomsId: string,
    addOrEditCourtCase: string,
    courtCaseUuid: string,
    addOrEditCourtAppearance: string,
    courtAppearanceUuid: string,
  ) => {
    return `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseUuid}/${addOrEditCourtAppearance}/${courtAppearanceUuid}/received-custodial-sentence`
  }

  static overallCaseOutcome = (
    nomsId: string,
    addOrEditCourtCase: string,
    courtCaseUuid: string,
    addOrEditCourtAppearance: string,
    courtAppearanceUuid: string,
    backLink: string = '',
  ) => {
    return `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseUuid}/${addOrEditCourtAppearance}/${courtAppearanceUuid}/overall-case-outcome${backLink !== '' ? `?backTo=${backLink}` : ''}`
  }

  static overallCaseOutcomeAppliedAll = (
    nomsId: string,
    addOrEditCourtCase: string,
    courtCaseUuid: string,
    addOrEditCourtAppearance: string,
    courtAppearanceUuid: string,
    hasErrors?: boolean,
  ) => {
    return `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseUuid}/${addOrEditCourtAppearance}/${courtAppearanceUuid}/case-outcome-applied-all${hasErrors ? '?hasErrors=true' : ''}`
  }

  static sentencingOverallCaseOutcome = (
    nomsId: string,
    addOrEditCourtCase: string,
    courtCaseUuid: string,
    addOrEditCourtAppearance: string,
    courtAppearanceUuid: string,
  ) => {
    return `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseUuid}/${addOrEditCourtAppearance}/${courtAppearanceUuid}/sentencing/overall-case-outcome`
  }

  static selectCourtName = (
    nomsId: string,
    addOrEditCourtCase: string,
    courtCaseUuid: string,
    addOrEditCourtAppearance: string,
    courtAppearanceUuid: string,
  ) => {
    return `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseUuid}/${addOrEditCourtAppearance}/${courtAppearanceUuid}/select-court-name`
  }

  static courtName = (
    nomsId: string,
    addOrEditCourtCase: string,
    courtCaseUuid: string,
    addOrEditCourtAppearance: string,
    courtAppearanceUuid: string,
  ) => {
    return `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseUuid}/${addOrEditCourtAppearance}/${courtAppearanceUuid}/court-name`
  }

  static checkAppearanceAnswers = (
    nomsId: string,
    addOrEditCourtCase: string,
    courtCaseUuid: string,
    addOrEditCourtAppearance: string,
    courtAppearanceUuid: string,
  ) => {
    return `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseUuid}/${addOrEditCourtAppearance}/${courtAppearanceUuid}/check-answers`
  }

  static cancelCourtCase = (
    nomsId: string,
    addOrEditCourtCase: string,
    courtCaseUuid: string,
    addOrEditCourtAppearance: string,
    courtAppearanceUuid: string,
    returnUrl: string,
    hasErrors?: boolean,
  ) => {
    return `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseUuid}/${addOrEditCourtAppearance}/${courtAppearanceUuid}/confirm-cancel-court-case?returnUrl=${returnUrl}${hasErrors ? '&hasErrors=true' : ''}`
  }

  static taskList = (
    nomsId: string,
    addOrEditCourtCase: string,
    courtCaseUuid: string,
    addOrEditCourtAppearance: string,
    courtAppearanceUuid: string,
  ) => {
    return `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseUuid}/${addOrEditCourtAppearance}/${courtAppearanceUuid}/task-list`
  }

  static courtCases = (
    nomsId: string,
    sortBy?: string,
    appearanceDateFrom?: string,
    appearanceDateTo?: string,
    includeCasesFromPreviousPeriodsOfCustody?: string,
    pageNumber?: number | string,
  ) => {
    return `/person/${nomsId}${JourneyUrls.getCourtCasesQueryParameters(sortBy, appearanceDateFrom, appearanceDateTo, includeCasesFromPreviousPeriodsOfCustody, pageNumber)}`
  }

  private static getCourtCasesQueryParameters = (
    sortBy: string,
    appearanceDateFrom: string,
    appearanceDateTo: string,
    includeCasesFromPreviousPeriodsOfCustody: string,
    pageNumber: number | string,
  ) => {
    const queryParameters = []
    if (sortBy) {
      queryParameters.push(`sortBy=${sortBy}`)
    }
    if (appearanceDateFrom) {
      queryParameters.push(`appearanceDateFrom=${appearanceDateFrom}`)
    }
    if (appearanceDateTo) {
      queryParameters.push(`appearanceDateTo=${appearanceDateTo}`)
    }
    if (includeCasesFromPreviousPeriodsOfCustody) {
      queryParameters.push(`includeCasesFromPreviousPeriodsOfCustody=${includeCasesFromPreviousPeriodsOfCustody}`)
    }
    if (pageNumber) {
      queryParameters.push(`pageNumber=${pageNumber}`)
    }
    return queryParameters.length ? `?${queryParameters.join('&')}` : ''
  }

  static checkAutomaticSentenceFix = (
    nomsId: string,
    sortBy: string,
    appearanceDateFrom: string,
    appearanceDateTo: string,
    includeCasesFromPreviousPeriodsOfCustody: string,
    pageNumber: number | string,
  ) => {
    return `/person/${nomsId}/check-automatic-sentence-fix${JourneyUrls.getCourtCasesQueryParameters(sortBy, appearanceDateFrom, appearanceDateTo, includeCasesFromPreviousPeriodsOfCustody, pageNumber)}`
  }

  static confirmConsecutiveToSentenceFixes = (
    nomsId: string,
    sortBy: string,
    appearanceDateFrom: string,
    appearanceDateTo: string,
    includeCasesFromPreviousPeriodsOfCustody: string,
    pageNumber: number | string,
  ) => {
    return `/person/${nomsId}/confirm-consecutive-to-sentence-fix${JourneyUrls.getCourtCasesQueryParameters(sortBy, appearanceDateFrom, appearanceDateTo, includeCasesFromPreviousPeriodsOfCustody, pageNumber)}`
  }

  static sentenceType = (
    nomsId: string,
    addOrEditCourtCase: string,
    courtCaseUuid: string,
    addOrEditCourtAppearance: string,
    courtAppearanceUuid: string,
    chargeUuid: string,
    submitToEditOffence?: boolean,
  ) => {
    return `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseUuid}/${addOrEditCourtAppearance}/${courtAppearanceUuid}/offences/${chargeUuid}/sentence-type?submitToEditOffence=${submitToEditOffence}`
  }

  static reference = (
    nomsId: string,
    addOrEditCourtCase: string,
    courtCaseUuid: string,
    addOrEditCourtAppearance: string,
    courtAppearanceUuid: string,
  ) => {
    return `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseUuid}/${addOrEditCourtAppearance}/${courtAppearanceUuid}/reference`
  }

  static selectReference = (
    nomsId: string,
    addOrEditCourtCase: string,
    courtCaseUuid: string,
    addOrEditCourtAppearance: string,
    courtAppearanceUuid: string,
  ) => {
    return `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseUuid}/${addOrEditCourtAppearance}/${courtAppearanceUuid}/select-reference`
  }

  static addAnotherOffence = (
    nomsId: string,
    addOrEditCourtCase: string,
    courtCaseUuid: string,
    addOrEditCourtAppearance: string,
    courtAppearanceUuid: string,
    chargeUuid: string,
  ) => {
    return `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseUuid}/${addOrEditCourtAppearance}/${courtAppearanceUuid}/offences/${chargeUuid}/add-another-offence`
  }

  static checkOffenceAnswers = (
    nomsId: string,
    addOrEditCourtCase: string,
    courtCaseUuid: string,
    addOrEditCourtAppearance: string,
    courtAppearanceUuid: string,
  ) => {
    return `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseUuid}/${addOrEditCourtAppearance}/${courtAppearanceUuid}/offences/check-offence-answers`
  }

  static nextAppearanceSelect = (
    nomsId: string,
    addOrEditCourtCase: string,
    courtCaseUuid: string,
    addOrEditCourtAppearance: string,
    courtAppearanceUuid: string,
  ) => {
    return `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseUuid}/${addOrEditCourtAppearance}/${courtAppearanceUuid}/next-appearance-select`
  }

  static checkNextAppearanceAnswers = (
    nomsId: string,
    addOrEditCourtCase: string,
    courtCaseUuid: string,
    addOrEditCourtAppearance: string,
    courtAppearanceUuid: string,
  ) => {
    return `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseUuid}/${addOrEditCourtAppearance}/${courtAppearanceUuid}/check-next-appearance-answers`
  }

  static nextAppearanceCourtSelect = (
    nomsId: string,
    addOrEditCourtCase: string,
    courtCaseUuid: string,
    addOrEditCourtAppearance: string,
    courtAppearanceUuid: string,
  ) => {
    return `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseUuid}/${addOrEditCourtAppearance}/${courtAppearanceUuid}/next-appearance-court-select`
  }

  static nextAppearanceCourtName = (
    nomsId: string,
    addOrEditCourtCase: string,
    courtCaseUuid: string,
    addOrEditCourtAppearance: string,
    courtAppearanceUuid: string,
  ) => {
    return `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseUuid}/${addOrEditCourtAppearance}/${courtAppearanceUuid}/next-appearance-court-name`
  }

  static uploadCourtDocuments = (
    nomsId: string,
    addOrEditCourtCase: string,
    courtCaseUuid: string,
    addOrEditCourtAppearance: string,
    courtAppearanceUuid: string,
  ) => {
    return `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseUuid}/${addOrEditCourtAppearance}/${courtAppearanceUuid}/upload-court-documents`
  }

  static sentencingCheckOverallAnswers = (
    nomsId: string,
    addOrEditCourtCase: string,
    courtCaseUuid: string,
    addOrEditCourtAppearance: string,
    courtAppearanceUuid: string,
  ) => {
    return `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseUuid}/${addOrEditCourtAppearance}/${courtAppearanceUuid}/sentencing/check-overall-answers`
  }

  static sentencingOverallSentenceLength = (
    nomsId: string,
    addOrEditCourtCase: string,
    courtCaseUuid: string,
    addOrEditCourtAppearance: string,
    courtAppearanceUuid: string,
  ) => {
    return `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseUuid}/${addOrEditCourtAppearance}/${courtAppearanceUuid}/sentencing/overall-sentence-length`
  }

  static sentencingUploadCourtDocuments = (
    nomsId: string,
    addOrEditCourtCase: string,
    courtCaseUuid: string,
    addOrEditCourtAppearance: string,
    courtAppearanceUuid: string,
  ) => {
    return `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseUuid}/${addOrEditCourtAppearance}/${courtAppearanceUuid}/sentencing/upload-court-documents`
  }

  static courtCaseDetails = (urlParameters: UrlParameters) => {
    return `/person/${urlParameters.nomsId}/${urlParameters.addOrEditCourtCase}/${urlParameters.courtCaseReference}/details`
  }

  static deleteOffence = (urlParameters: UrlParameters) => {
    return `/person/${urlParameters.nomsId}/${urlParameters.addOrEditCourtCase}/${urlParameters.courtCaseReference}/${urlParameters.addOrEditCourtAppearance}/${urlParameters.appearanceReference}/offences/${urlParameters.chargeUuid}/delete-offence`
  }

  static courtDataIngestionStart = (nomsId: string, hearingId: string, courtCase?: string) => {
    return `/person/${nomsId}/review-new-documents/${hearingId}/start${courtCase ? `/${courtCase}` : ''}`
  }

  static courtDataIngestionLanding = (nomsId: string, hearingId: string, existingCase: boolean) => {
    return `/person/${nomsId}/review-new-documents/${hearingId}/landing${existingCase ? '/existing-case' : ''}`
  }

  static courtDataIngestionSelectCase = (nomsId: string, hearingId: string) => {
    return `/person/${nomsId}/review-new-documents/${hearingId}/select-court-case`
  }

  static selectMissedHearingOffences = (
    nomsId: string,
    addOrEditCourtCase: string,
    courtCaseUuid: string,
    addOrEditCourtAppearance: string,
    courtAppearanceUuid: string,
  ) => {
    return `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseUuid}/${addOrEditCourtAppearance}/${courtAppearanceUuid}/select-missed-hearing-offences`
  }
}

export const urlMapByName = {
  updateOffenceOutcome: (
    nomsId: string,
    addOrEditCourtCase: string,
    courtCaseUuid: string,
    addOrEditCourtAppearance: string,
    courtAppearanceUuid: string,
    chargeUuid: string,
  ) =>
    JourneyUrls.updateOffenceOutcome(
      nomsId,
      addOrEditCourtCase,
      courtCaseUuid,
      addOrEditCourtAppearance,
      courtAppearanceUuid,
      chargeUuid,
    ),
  sentencingHearing: (
    nomsId: string,
    addOrEditCourtCase: string,
    courtCaseUuid: string,
    addOrEditCourtAppearance: string,
    courtAppearanceUuid: string,
  ) =>
    JourneyUrls.sentencingHearing(
      nomsId,
      addOrEditCourtCase,
      courtCaseUuid,
      addOrEditCourtAppearance,
      courtAppearanceUuid,
    ),
  sentencingCourtAppearance: (
    nomsId: string,
    addOrEditCourtCase: string,
    courtCaseUuid: string,
    addOrEditCourtAppearance: string,
    courtAppearanceUuid: string,
  ) =>
    JourneyUrls.sentencingHearing(
      nomsId,
      addOrEditCourtCase,
      courtCaseUuid,
      addOrEditCourtAppearance,
      courtAppearanceUuid,
    ),
  updateOffenceOutcomes: (
    nomsId: string,
    addOrEditCourtCase: string,
    courtCaseUuid: string,
    addOrEditCourtAppearance: string,
    courtAppearanceUuid: string,
  ) =>
    JourneyUrls.updateOffenceOutcomes(
      nomsId,
      addOrEditCourtCase,
      courtCaseUuid,
      addOrEditCourtAppearance,
      courtAppearanceUuid,
    ),
  reviewOffences: (
    nomsId: string,
    addOrEditCourtCase: string,
    courtCaseUuid: string,
    addOrEditCourtAppearance: string,
    courtAppearanceUuid: string,
  ) =>
    JourneyUrls.reviewOffences(
      nomsId,
      addOrEditCourtCase,
      courtCaseUuid,
      addOrEditCourtAppearance,
      courtAppearanceUuid,
    ),
  editOffence: (
    nomsId: string,
    addOrEditCourtCase: string,
    courtCaseUuid: string,
    addOrEditCourtAppearance: string,
    courtAppearanceUuid: string,
    chargeUuid: string,
  ) =>
    JourneyUrls.editOffence(
      nomsId,
      addOrEditCourtCase,
      courtCaseUuid,
      addOrEditCourtAppearance,
      courtAppearanceUuid,
      chargeUuid,
    ),
  nonSentencingHearing: (
    nomsId: string,
    addOrEditCourtCase: string,
    courtCaseUuid: string,
    addOrEditCourtAppearance: string,
    courtAppearanceUuid: string,
  ) =>
    JourneyUrls.nonSentencingHearing(
      nomsId,
      addOrEditCourtCase,
      courtCaseUuid,
      addOrEditCourtAppearance,
      courtAppearanceUuid,
    ),
  nonSentencingCourtAppearance: (
    nomsId: string,
    addOrEditCourtCase: string,
    courtCaseUuid: string,
    addOrEditCourtAppearance: string,
    courtAppearanceUuid: string,
  ) =>
    JourneyUrls.nonSentencingHearing(
      nomsId,
      addOrEditCourtCase,
      courtCaseUuid,
      addOrEditCourtAppearance,
      courtAppearanceUuid,
    ),
  receivedCustodialSentence: (
    nomsId: string,
    addOrEditCourtCase: string,
    courtCaseUuid: string,
    addOrEditCourtAppearance: string,
    courtAppearanceUuid: string,
  ) =>
    JourneyUrls.receivedCustodialSentence(
      nomsId,
      addOrEditCourtCase,
      courtCaseUuid,
      addOrEditCourtAppearance,
      courtAppearanceUuid,
    ),
  overallCaseOutcome: (
    nomsId: string,
    addOrEditCourtCase: string,
    courtCaseUuid: string,
    addOrEditCourtAppearance: string,
    courtAppearanceUuid: string,
  ) =>
    JourneyUrls.overallCaseOutcome(
      nomsId,
      addOrEditCourtCase,
      courtCaseUuid,
      addOrEditCourtAppearance,
      courtAppearanceUuid,
    ),
  sentencingOverallCaseOutcome: (
    nomsId: string,
    addOrEditCourtCase: string,
    courtCaseUuid: string,
    addOrEditCourtAppearance: string,
    courtAppearanceUuid: string,
  ) =>
    JourneyUrls.sentencingOverallCaseOutcome(
      nomsId,
      addOrEditCourtCase,
      courtCaseUuid,
      addOrEditCourtAppearance,
      courtAppearanceUuid,
    ),
  selectCourtName: (
    nomsId: string,
    addOrEditCourtCase: string,
    courtCaseUuid: string,
    addOrEditCourtAppearance: string,
    courtAppearanceUuid: string,
  ) =>
    JourneyUrls.selectCourtName(
      nomsId,
      addOrEditCourtCase,
      courtCaseUuid,
      addOrEditCourtAppearance,
      courtAppearanceUuid,
    ),
  courtName: (
    nomsId: string,
    addOrEditCourtCase: string,
    courtCaseUuid: string,
    addOrEditCourtAppearance: string,
    courtAppearanceUuid: string,
  ) => JourneyUrls.courtName(nomsId, addOrEditCourtCase, courtCaseUuid, addOrEditCourtAppearance, courtAppearanceUuid),
  checkAppearanceAnswers: (
    nomsId: string,
    addOrEditCourtCase: string,
    courtCaseUuid: string,
    addOrEditCourtAppearance: string,
    courtAppearanceUuid: string,
  ) =>
    JourneyUrls.checkAppearanceAnswers(
      nomsId,
      addOrEditCourtCase,
      courtCaseUuid,
      addOrEditCourtAppearance,
      courtAppearanceUuid,
    ),
  taskList: (
    nomsId: string,
    addOrEditCourtCase: string,
    courtCaseUuid: string,
    addOrEditCourtAppearance: string,
    courtAppearanceUuid: string,
  ) => JourneyUrls.taskList(nomsId, addOrEditCourtCase, courtCaseUuid, addOrEditCourtAppearance, courtAppearanceUuid),
  sentenceType: (
    nomsId: string,
    addOrEditCourtCase: string,
    courtCaseUuid: string,
    addOrEditCourtAppearance: string,
    courtAppearanceUuid: string,
    chargeUuid: string,
    submitToEditOffence?: boolean,
  ) =>
    JourneyUrls.sentenceType(
      nomsId,
      addOrEditCourtCase,
      courtCaseUuid,
      addOrEditCourtAppearance,
      courtAppearanceUuid,
      chargeUuid,
      submitToEditOffence,
    ),
  selectOffenceAppealOutcome: (
    nomsId: string,
    addOrEditCourtCase: string,
    courtCaseUuid: string,
    addOrEditCourtAppearance: string,
    courtAppearanceUuid: string,
    chargeUuid: string,
  ) =>
    AppealsJourneyUrls.selectOffenceAppealOutcome({
      nomsId,
      addOrEditCourtCase,
      courtCaseReference: courtCaseUuid,
      addOrEditCourtAppearance,
      appearanceReference: courtAppearanceUuid,
      chargeUuid,
    }),
}

export type ReturnKey = keyof typeof urlMapByName

export const buildReturnUrlFromKey = (
  key: string,
  nomsId: string,
  addOrEditCourtCase: string,
  courtCaseUuid: string,
  addOrEditCourtAppearance: string,
  courtAppearanceUuid: string,
  chargeUuid: string,
): string | undefined => {
  const createUrlFunction = urlMapByName[key as ReturnKey]
  if (createUrlFunction) {
    return createUrlFunction(
      nomsId,
      addOrEditCourtCase,
      courtCaseUuid,
      addOrEditCourtAppearance,
      courtAppearanceUuid,
      chargeUuid,
    )
  }
  return undefined
}
