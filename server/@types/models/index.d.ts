import { PagedMergedFromCase } from '../remandAndSentencingApi'

declare module 'models' {
  export interface CourtCase {
    uniqueIdentifier?: string
    appearances?: CourtAppearance[]
  } // at some point this needs to change to appearance model

  export interface CourtAppearance {
    appearanceUuid: string
    isMissedHearing?: boolean
    caseReferenceNumber?: string
    noCaseReference?: string
    warrantDate?: Date
    courtCode?: string
    nextAppearanceCourtSelect?: string
    nextAppearanceCourtCode?: string
    appearanceOutcomeUuid?: string
    relatedOffenceOutcomeUuid?: string
    caseOutcomeAppliedAll?: string
    nextAppearanceSelect?: boolean
    nextAppearanceTypeUuid?: string
    nextAppearanceDate?: Date
    nextAppearanceTimeSet?: boolean
    nextAppearanceSubTypeUuid?: string
    nextHmctsCourtHearingId?: string
    offences?: Offence[]
    warrantType?: string
    referenceNumberSelect?: string
    appearanceInformationAccepted?: boolean
    warrantInformationAccepted?: boolean
    offenceSentenceAccepted?: boolean
    aggravatingFactorsAccepted?: boolean
    nextCourtAppearanceAccepted?: boolean
    overallConvictionDate?: Date
    overallConvictionDateAppliedAll?: string
    legacyData?: Record<string, never>
    hasOverallSentenceLength?: string
    uploadedDocuments?: UploadedDocument[]
    documentUploadAccepted?: boolean
    criminalAppealOfficeReference?: string
    periodLengths?: SentenceLength[]
    judicialFindingsAccepted?: boolean
    isCommonPlatformJourney?: boolean
    hmctsCourtHearingId?: string
    initialPrepopulatedHmctsAppearanceInformationDataValid?: boolean
    initialPrepopulatedHmctsOverallWarrantInformationDatavalid?: boolean
    retrialAppearance?: {
      courtCaseUuid: string
      appearanceUuid: string
    }
  }

  export interface Offence {
    offenceStartDate?: Date
    offenceEndDate?: Date
    offenceCode?: string
    outcomeUuid?: string
    chargeUuid: string
    sentence?: Sentence
    aggravatingFactors?: AggravatingFactor[]
    legacyData?: Record<string, never>
    updatedOutcome?: boolean
    updatedSentenceServeType?: boolean
    bulkOutcomeSentenceNeedsUpdate?: boolean
    mergedFromCase?: PagedMergedFromCase
    onFinishGoToEdit?: boolean
    replacesOffenceUuid?: string
    replacesSentenceUuid?: string
    createChargeOrder?: number
    replicatedFromUuid?: string
    duplicatedFromUuid?: string
    offenceDateIsSame?: string
    isGeneratedBreachOffence?: string
    findingOfDomesticAbuse?: boolean
    hmctsChargeId?: string
    offenceValue?: number
    hasOffenceValue?: string
    retrialChargeUuid?: string
  }

  export interface Sentence {
    sentenceUuid: string
    countNumber?: string
    hasCountNumber?: string
    periodLengths?: SentenceLength[]
    sentenceServeType?: string
    sentenceTypeId?: string
    sentenceTypeClassification?: string
    convictionDate?: Date
    fineAmount?: number
    legacyData?: SentenceLegacyData
    isSentenceConsecutiveToAnotherCase?: string
    consecutiveToSentenceUuid?: string
    returnUrlKey?: string
    status?: 'ACTIVE' | 'DUPLICATE' | 'DELETED' | 'MANY_CHARGES_DATA_FIX' | 'INACTIVE'
    reason?: string
    hasRecall?: boolean
  }

  export interface SentenceLength {
    years?: string
    months?: string
    weeks?: string
    days?: string
    periodOrder: string[]
    periodLengthType:
      | 'SENTENCE_LENGTH'
      | 'CUSTODIAL_TERM'
      | 'LICENCE_PERIOD'
      | 'TARIFF_LENGTH'
      | 'TERM_LENGTH'
      | 'OVERALL_SENTENCE_LENGTH'
      | 'BREACH_OF_SUPERVISION_REQUIREMENTS'
      | 'UNSUPPORTED'
    legacyData?: PeriodLengthLegacyData
    description?: string
    uuid: string
    isAlternative: boolean
  }

  export interface TaskListItem {
    title: { text: string; classes?: string }
    hint?: { text: string; classes?: string }
    href: string
    status: TaskListItemStatus
  }

  export interface TaskListItemStatus {
    text?: string
    classes?: string
    tag?: {
      text: string
      classes?: string
    }
  }

  export interface UploadedDocument {
    documentUUID: UUID
    documentType: string
    fileName: string
    courtDataIngested: boolean
  }

  export interface FileDownload {
    body: Buffer | Readable
    header: {
      [key: string]: string
    }
  }

  export interface UrlParameters {
    nomsId: string
    addOrEditCourtCase: string
    courtCaseReference: string
    addOrEditCourtAppearance: string
    appearanceReference: string
    chargeUuid?: string
    documentUuid?: string
    documentType?: string
    hmctsHearingId?: string
  }
}
