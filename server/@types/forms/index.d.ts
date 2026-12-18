declare module 'forms' {
  export interface CourtCaseReferenceForm {
    referenceNumber?: string
    noCaseReference?: string
  }

  export interface CourtCaseSelectReferenceForm {
    referenceNumberSelect?: string
  }

  export interface CourtCaseWarrantDateForm {
    'warrantDate-day'?: string
    'warrantDate-month'?: string
    'warrantDate-year'?: string
  }

  export interface CourtCaseSelectCourtNameForm {
    courtNameSelect?: string
    previousCourtCode?: string
  }

  export interface CourtCaseCourtNameForm {
    courtName?: string
    courtCode?: string
  }

  export interface CourtCaseOverallCaseOutcomeForm {
    overallCaseOutcome?: string
  }

  export interface CourtCaseCaseOutcomeAppliedAllForm {
    caseOutcomeAppliedAll?: string
  }

  export interface CourtCaseNextAppearanceSelectForm {
    nextAppearanceSelect?: string
  }

  export interface CourtCaseNextAppearanceTypeForm {
    nextAppearanceType?: string
  }

  export interface CourtCaseNextAppearanceSubtypeForm {
    nextAppearanceSubtype?: string
  }

  export interface CourtCaseNextAppearanceDateForm {
    'nextAppearanceDate-year'?: string
    'nextAppearanceDate-month'?: string
    'nextAppearanceDate-day'?: string
    nextAppearanceTime?: string
  }

  export interface CourtCaseNextAppearanceCourtSelectForm {
    nextAppearanceCourtSelect?: string
  }

  export interface CourtCaseNextAppearanceCourtNameForm {
    nextAppearanceCourtName?: string
    courtCode?: string
  }

  export interface OffenceOffenceDateForm {
    'offenceStartDate-day'?: string
    'offenceStartDate-month'?: string
    'offenceStartDate-year'?: string
    'offenceEndDate-day'?: string
    'offenceEndDate-month'?: string
    'offenceEndDate-year'?: string
  }

  export interface OffenceOffenceCodeForm {
    offenceCode?: string
    unknownCode?: string
  }

  export interface OffenceOffenceNameForm {
    offenceName?: string
  }

  export interface OffenceConfirmOffenceForm {
    offenceCode?: string
    offenceName?: string
  }

  export interface OffenceOffenceOutcomeForm {
    offenceOutcome?: string
  }

  export interface DeleteDocumentForm {
    deleteDocument?: string
  }

  export interface DeleteHearingForm {
    deleteHearing?: string
  }

  export interface CancelCourtCaseForm {
    cancelCourtCase?: string
  }

  export interface OffenceFinishedAddingForm {
    finishedAddingOffences?: string
  }

  export interface ReviewOffencesForm {
    changeOffence?: string
  }

  export interface UpdateOffenceOutcomesForm {
    finishedReviewOffenceOutcomes?: string
  }

  export interface ReceivedCustodialSentenceForm {
    receivedCustodialSentence?: string
  }

  export interface OffenceCountNumberForm {
    countNumber?: string
    hasCountNumber?: string
  }

  export interface OffenceValueForm {
    offenceValue?: number
    hasOffenceValue?: string
  }

  export interface MoreThanOneOffenceForm {
    moreThanOneOffence?: string
  }
  export interface AggravatingFactorsFinishedAddingForm {
    finishedAddingAggravatingFactors?: string
  }

  export interface OffenceAlternativePeriodLengthForm {
    'firstSentenceLength-value'?: string
    'firstSentenceLength-period'?: string
    'secondSentenceLength-value'?: string
    'secondSentenceLength-period'?: string
    'thirdSentenceLength-value'?: string
    'thirdSentenceLength-period'?: string
    'fourthSentenceLength-value'?: string
    'fourthSentenceLength-period'?: string
  }

  export interface OffenceSentenceServeTypeForm {
    sentenceServeType?: string
  }

  export interface CourtCaseAlternativeSentenceLengthForm {
    'firstSentenceLength-value'?: string
    'firstSentenceLength-period'?: string
    'secondSentenceLength-value'?: string
    'secondSentenceLength-period'?: string
    'thirdSentenceLength-value'?: string
    'thirdSentenceLength-period'?: string
    'fourthSentenceLength-value'?: string
    'fourthSentenceLength-period'?: string
  }

  export interface SentenceLengthForm {
    'sentenceLength-years'?: string
    'sentenceLength-months'?: string
    'sentenceLength-weeks'?: string
    'sentenceLength-days'?: string
    hasOverallSentenceLength?: string
  }

  export interface OffenceSentenceTypeForm {
    sentenceType?: string
  }

  export interface OffenceFineAmountForm {
    fineAmount?: number
  }

  export interface CourtCaseOverallConvictionDateForm {
    'overallConvictionDate-day'?: string
    'overallConvictionDate-month'?: string
    'overallConvictionDate-year'?: string
    overallConvictionDateAppliedAll?: string
  }

  export interface OffenceConvictionDateForm {
    'convictionDate-day'?: string
    'convictionDate-month'?: string
    'convictionDate-year'?: string
  }

  export interface SentenceIsSentenceConsecutiveToForm {
    isSentenceConsecutiveToAnotherCase?: string
  }

  export interface IsOffenceAggravatedByTerroristConnectionForm {
    isOffenceAggravatedByTerroristConnection?: string
  }

  export interface FirstSentenceConsecutiveToForm {
    consecutiveToSentenceUuid?: string
  }

  export interface SentenceConsecutiveToForm {
    consecutiveToSentenceUuid?: string
  }

  export interface MarkSentencesAsInactiveReasonForm {
    reason?: string
  }

  export interface MarkCourtCaseAsInactiveReasonForm {
    reason?: string
  }

  export interface ConfirmMarkSentenceAsActiveForm {
    confirmMarkAsActive?: string
  }

  export interface ConfirmMarkCourtCaseStatusForm {
    confirmMarkCourtCaseStatus?: string
  }

  export interface UploadedDocumentForm {
    _csrf?: string
  }

  export interface OffenceWithAggravatingFactorsForm {
    aggravatedOffenceUuids?: string[]
  }

  export interface SelectWhichAggravatingFactorsForm {
    aggravatedFactors?: string[]
  }

  export interface CorrectManyPeriodLengthsForm {
    correctPeriodLengthUuid?: string
    'sentenceLength-years'?: string
    'sentenceLength-months'?: string
    'sentenceLength-weeks'?: string
    'sentenceLength-days'?: string
    hasOverallSentenceLength?: string
  }

  export interface CorrectAlternativeManyPeriodLengthsForm {
    'firstSentenceLength-value'?: string
    'firstSentenceLength-period'?: string
    'secondSentenceLength-value'?: string
    'secondSentenceLength-period'?: string
    'thirdSentenceLength-value'?: string
    'thirdSentenceLength-period'?: string
    'fourthSentenceLength-value'?: string
    'fourthSentenceLength-period'?: string
  }

  export interface IsOffenceDateSameForm {
    'offenceStartDate-day'?: string
    'offenceStartDate-month'?: string
    'offenceStartDate-year'?: string
    'offenceEndDate-day'?: string
    'offenceEndDate-month'?: string
    'offenceEndDate-year'?: string
    offenceDateIsSame?: string
  }

  export interface SentenceTypeSearchForm {
    convictionDate?: string
    offenceDate?: string
    ageAtConviction?: string
    chargeOutcomeUuid?: string
    searchSubmitted?: string
  }

  export interface CriminalOfficeReferenceForm {
    referenceNumber?: string
  }

  export interface AppealDateForm {
    'appealDate-day'?: string
    'appealDate-month'?: string
    'appealDate-year'?: string
  }

  export interface AppealCourtNameForm {
    courtName?: string
    courtCode?: string
  }

  export interface AppealOverallCaseOutcomeForm {
    overallCaseOutcome?: string
  }

  export interface AppealOffenceOutcomeForm {
    offenceOutcome?: string
  }

  export interface FinishedRecordingAppealsForm {
    finishedRecordAppeal?: string
  }

  export interface AppealAnyChargesRetrialedForm {
    anyRetrialed?: string
  }

  export interface AppealOverallRetrialOutcomeForm {
    overallRetrialOutcome?: string
  }

  export interface AppealRetrialOutcomeAppliedAllForm {
    outcomeAppliedAll?: string
  }

  export interface BreachTypeForm {
    breachType?: string
  }

  export interface BreachDateForm {
    'breachDate-day'?: string
    'breachDate-month'?: string
    'breachDate-year'?: string
  }

  export interface BreachCourtNameForm {
    courtName?: string
    courtCode?: string
  }

  export interface CourtDataLandingForm {
    addToExistingCase: string
  }

  export interface CourtDataSelectCaseForm {
    courtCase: string
  }

  export interface BreachOffenceDateForm {
    'offenceStartDate-day'?: string
    'offenceStartDate-month'?: string
    'offenceStartDate-year'?: string
    'offenceEndDate-day'?: string
    'offenceEndDate-month'?: string
    'offenceEndDate-year'?: string
  }

  export interface JudicialFindingOffenceForm {
    chargeUuids?: string[]
  }

  export interface JudicialFindingCheckAnswersForm {
    finishedAddingJudicialFindings?: string
  }

  export interface SelectJudicialFindingsForm {
    judicialFindings?: string[]
  }

  export interface ViewGeneratedDocumentForm {
    documentSelected?: string
  }

  export interface ConfirmConsecutiveToSentenceFixesForm {
    sentenceUuids?: string[]
  }
}
