import type { CourtAppearance, Offence, UrlParameters } from 'models'
import { ConsecutiveToDetails } from '@ministryofjustice/hmpps-court-cases-release-dates-design/hmpps/@types'
import dayjs from 'dayjs'
import { SessionData } from 'express-session'
import fs from 'fs'
import type { UploadedDocumentForm } from 'forms'
import CourtAppearanceService from '../services/courtAppearanceService'
import OffenceService from '../services/offenceService'
import ManageOffencesService from '../services/manageOffencesService'
import RemandAndSentencingService from '../services/remandAndSentencingService'
import {
  MergedFromCase,
  ChargeOutcome,
  SentenceConsecutiveToDetailsResponse,
  SentencesAfterOnOtherCourtAppearanceDetailsResponse,
  UploadedDocument,
} from '../@types/remandAndSentencingApi'
import {
  offenceToConsecutiveToDetails,
  pageCourtCaseAppearanceToCourtAppearance,
  sentenceConsecutiveToDetailsToConsecutiveToDetails,
} from '../utils/mappingUtils'
import { formatDate, getSortedDocumentsWithUiDocumentType } from '../utils/utils'
import periodLengthTypeHeadings from '../resources/PeriodLengthTypeHeadings'
import { GroupedPeriodLengths } from './data/GroupedPeriodLengths'
import config from '../config'
import JourneyUrls from './data/JourneyUrls'
import AuditService from '../services/auditService'
import FullPageError from '../model/FullPageError'
import trimForm from '../utils/trim'
import DocumentManagementService from '../services/documentManagementService'
import logger from '../../logger'
import type { Offence as ApiOffence } from '../@types/manageOffencesApi'
import CourtRegisterService from '../services/courtRegisterService'
import AppealsJourneyUrls from './data/AppealsJourneyUrls'
import BreachJourneyUrls from './data/BreachJourneyUrls'
import SentencingJourneyUrls from './data/SetencingJourneyUrls'
import { BREACH_WARRANT_TYPES } from '../utils/constants'

export default abstract class BaseRoutes {
  courtAppearanceService: CourtAppearanceService

  offenceService: OffenceService

  remandAndSentencingService: RemandAndSentencingService

  manageOffencesService: ManageOffencesService

  auditService: AuditService

  documentManagementService: DocumentManagementService

  courtRegisterService: CourtRegisterService

  constructor(
    courtAppearanceService: CourtAppearanceService,
    offenceService: OffenceService,
    remandAndSentencingService: RemandAndSentencingService,
    manageOffencesService: ManageOffencesService,
    auditService: AuditService,
    documentManagementService: DocumentManagementService,
    courtRegisterService: CourtRegisterService,
  ) {
    this.courtAppearanceService = courtAppearanceService
    this.offenceService = offenceService
    this.remandAndSentencingService = remandAndSentencingService
    this.manageOffencesService = manageOffencesService
    this.auditService = auditService
    this.documentManagementService = documentManagementService
    this.courtRegisterService = courtRegisterService
  }

  protected isAddJourney(urlParameters: UrlParameters): boolean {
    return (
      urlParameters.addOrEditCourtCase === 'add-court-case' &&
      urlParameters.addOrEditCourtAppearance === 'add-court-appearance'
    )
  }

  protected isRepeatJourney(urlParameters: UrlParameters): boolean {
    return (
      urlParameters.addOrEditCourtCase === 'edit-court-case' &&
      urlParameters.addOrEditCourtAppearance === 'add-court-appearance'
    )
  }

  protected isEditJourney(urlParameters: UrlParameters): boolean {
    return (
      urlParameters.addOrEditCourtCase === 'edit-court-case' &&
      urlParameters.addOrEditCourtAppearance === 'edit-court-appearance'
    )
  }

  protected hasAnyRecalls(courtAppearance: CourtAppearance): boolean {
    return courtAppearance.offences.some(offence => offence.sentence?.hasRecall)
  }

  protected saveAllOffencesToAppearance(
    session: Partial<SessionData>,
    urlParameters: UrlParameters,
    submittedOffence?: Offence,
  ) {
    const allOffencesData = this.offenceService.getAllOffences(
      session,
      urlParameters.nomsId,
      urlParameters.courtCaseReference,
    )
    allOffencesData
      .filter(offence => !submittedOffence || offence.replacesOffenceUuid !== submittedOffence.chargeUuid)
      .forEach(offence => {
        this.courtAppearanceService.addOffence(session, urlParameters, offence.chargeUuid, offence)
      })
    this.offenceService.clearAllOffences(session, urlParameters.nomsId, urlParameters.appearanceReference)
  }

  protected saveSessionOffenceInAppearance(req, res, urlParameters: UrlParameters, chargeUuid: string) {
    const offence = this.offenceService.getSessionOffence(
      req.session,
      urlParameters.nomsId,
      urlParameters.courtCaseReference,
      chargeUuid,
    )
    if (offence.onFinishGoToEdit) {
      return res.redirect(
        JourneyUrls.editOffence(
          urlParameters.nomsId,
          urlParameters.addOrEditCourtCase,
          urlParameters.courtCaseReference,
          urlParameters.addOrEditCourtAppearance,
          urlParameters.appearanceReference,
          chargeUuid,
        ),
      )
    }
    this.saveAllOffencesToAppearance(req.session, urlParameters, offence)
    if (this.isAddJourney(urlParameters)) {
      return res.redirect(
        JourneyUrls.checkOffenceAnswers(
          urlParameters.nomsId,
          urlParameters.addOrEditCourtCase,
          urlParameters.courtCaseReference,
          urlParameters.addOrEditCourtAppearance,
          urlParameters.appearanceReference,
        ),
      )
    }
    const warrantType = this.courtAppearanceService.getWarrantType(req.session, urlParameters)
    if (this.isEditJourney(urlParameters)) {
      if (warrantType === 'SENTENCING') {
        return res.redirect(
          JourneyUrls.sentencingHearing(
            urlParameters.nomsId,
            urlParameters.addOrEditCourtCase,
            urlParameters.courtCaseReference,
            urlParameters.addOrEditCourtAppearance,
            urlParameters.appearanceReference,
          ),
        )
      }
      if (warrantType === 'APPEAL') {
        return res.redirect(AppealsJourneyUrls.hearingDetails(urlParameters))
      }
      return res.redirect(
        JourneyUrls.nonSentencingHearing(
          urlParameters.nomsId,
          urlParameters.addOrEditCourtCase,
          urlParameters.courtCaseReference,
          urlParameters.addOrEditCourtAppearance,
          urlParameters.appearanceReference,
        ),
      )
    }
    if (warrantType === 'SENTENCING') {
      return res.redirect(
        JourneyUrls.updateOffenceOutcomes(
          urlParameters.nomsId,
          urlParameters.addOrEditCourtCase,
          urlParameters.courtCaseReference,
          urlParameters.addOrEditCourtAppearance,
          urlParameters.appearanceReference,
        ),
      )
    }
    if (warrantType === 'APPEAL') {
      return res.redirect(AppealsJourneyUrls.recordAppeal(urlParameters))
    }
    return res.redirect(
      JourneyUrls.reviewOffences(
        urlParameters.nomsId,
        urlParameters.addOrEditCourtCase,
        urlParameters.courtCaseReference,
        urlParameters.addOrEditCourtAppearance,
        urlParameters.appearanceReference,
      ),
    )
  }

  protected async getConsecutiveToFromApi(
    req,
    urlParameters: UrlParameters,
  ): Promise<SentenceConsecutiveToDetailsResponse> {
    const appearance = this.courtAppearanceService.getSessionCourtAppearance(req.session, urlParameters)

    const sentenceUuidsInSession = appearance.offences.filter(o => o.sentence).map(o => o.sentence.sentenceUuid)
    const consecutiveToSentenceUuidsNotInSession = appearance.offences
      .filter(
        o =>
          o.sentence?.consecutiveToSentenceUuid &&
          !sentenceUuidsInSession.some(uuid => uuid === o.sentence?.consecutiveToSentenceUuid),
      )
      .map(o => o.sentence?.consecutiveToSentenceUuid)

    return this.remandAndSentencingService.getConsecutiveToDetails(
      consecutiveToSentenceUuidsNotInSession,
      req.user.username,
    )
  }

  protected getConsecutiveToSentenceDetailsMap(
    offences: Offence[],
    consecutiveToSentenceDetails: SentenceConsecutiveToDetailsResponse,
    offenceMap: { [key: string]: string },
    courtMap: { [key: string]: string },
  ): {
    [key: string]: ConsecutiveToDetails
  } {
    return offences
      .filter(offence => offence?.sentence?.consecutiveToSentenceUuid)
      .reduce(
        (consecutiveToMap, consecutiveOffence) => {
          const consecutiveToSessionOffence = offences
            .filter(offence => offence?.sentence)
            .find(offence => offence.sentence.sentenceUuid === consecutiveOffence.sentence.consecutiveToSentenceUuid)
          let consecutiveToDetails
          if (consecutiveToSessionOffence) {
            consecutiveToDetails = offenceToConsecutiveToDetails(consecutiveToSessionOffence, offenceMap)
          } else {
            const consecutiveToApiDetails = consecutiveToSentenceDetails.sentences.find(
              consecutiveToDetail =>
                consecutiveToDetail.sentenceUuid === consecutiveOffence.sentence.consecutiveToSentenceUuid,
            )
            consecutiveToDetails = sentenceConsecutiveToDetailsToConsecutiveToDetails(
              consecutiveToApiDetails,
              offenceMap,
              courtMap,
            )
          }
          return {
            ...consecutiveToMap,
            [consecutiveOffence.sentence.consecutiveToSentenceUuid]: consecutiveToDetails,
          }
        },
        {} as { [key: string]: ConsecutiveToDetails },
      )
  }

  protected async updateCourtAppearance(req, res, next, urlParameters: UrlParameters) {
    const courtAppearance = this.courtAppearanceService.getSessionCourtAppearance(req.session, urlParameters)
    const { username } = res.locals.user
    const { prisonId } = res.locals.prisoner
    try {
      await this.remandAndSentencingService.updateCourtAppearance(
        username,
        urlParameters.courtCaseReference,
        urlParameters.appearanceReference,
        courtAppearance,
        prisonId,
      )
    } catch (e) {
      const status = e?.responseStatus ?? e?.data?.status ?? e?.status
      if (status === 409) {
        throw FullPageError.appearanceDeletedError(urlParameters.nomsId)
      }
      return next(e)
    }
    const auditDetails = {
      courtCaseUuids: [urlParameters.courtCaseReference],
      courtAppearanceUuids: [urlParameters.appearanceReference],
      chargeUuids: courtAppearance.offences?.map(offence => offence.chargeUuid),
      sentenceUuids: courtAppearance.offences?.map(offence => offence.sentence?.sentenceUuid),
      periodLengthUuids: courtAppearance.offences?.flatMap(
        offence => offence.sentence?.periodLengths?.map(periodLength => periodLength.uuid) ?? [],
      ),
      documentUuids: courtAppearance.uploadedDocuments?.map(document => document.documentUUID),
    }
    await this.auditService.logEditHearing({
      who: username,
      subjectId: urlParameters.nomsId,
      subjectType: 'PRISONER_ID',
      correlationId: req.id,
      details: auditDetails,
    })
    this.courtAppearanceService.clearSessionCourtAppearance(req.session, urlParameters.nomsId)
    return res.redirect(
      `/person/${urlParameters.nomsId}/${urlParameters.addOrEditCourtCase}/${urlParameters.courtCaseReference}/appearance-updated-confirmation`,
    )
  }

  protected queryParametersToString(submitToEditOffence, invalidatedFrom): string {
    const submitQueries: string[] = []
    if (submitToEditOffence) {
      submitQueries.push('submitToEditOffence=true')
    }
    if (invalidatedFrom) {
      submitQueries.push(`invalidatedFrom=${invalidatedFrom}`)
    }
    return submitQueries.length ? `?${submitQueries.join('&')}` : ''
  }

  protected getMergedFromText(mergedFromCases: MergedFromCase[], courtMap: { [key: string]: string }): string {
    const parts = new Set<string>()
    for (const mergedFromCase of mergedFromCases) {
      const formattedDate = formatDate(mergedFromCase.mergedFromDate)
      if (mergedFromCase.caseReference != null) {
        parts.add(`offences from ${mergedFromCase.caseReference} that were merged with this case on ${formattedDate}`)
      } else {
        const courtName = courtMap[mergedFromCase.courtCode!]
        const formattedWarrantDate = formatDate(mergedFromCase.warrantDate)
        parts.add(
          `offences from ${courtName} on ${formattedWarrantDate} that were merged with this case on ${formattedDate}`,
        )
      }
    }
    if (parts.size === 0) return ''
    return `This appearance includes ${Array.from(parts).join(' and ')}`
  }

  protected async setAppearanceDetailsToSession(req, urlParameters: UrlParameters, username: string) {
    const storedAppearance = await this.remandAndSentencingService.getCourtAppearanceByAppearanceUuid(
      urlParameters.appearanceReference,
      username,
    )
    this.courtAppearanceService.clearSessionCourtAppearance(req.session, urlParameters.nomsId)
    this.offenceService.clearAllOffences(req.session, urlParameters.nomsId, urlParameters.courtCaseReference)
    this.courtAppearanceService.setSessionCourtAppearance(
      req.session,
      urlParameters,
      pageCourtCaseAppearanceToCourtAppearance(storedAppearance),
    )
  }

  protected groupPeriodLengthsByType(offence: Offence): GroupedPeriodLengths[] {
    const periodLengthsByType =
      offence.sentence?.periodLengths?.reduce((periodLengthTypes, periodLength) => {
        const [key, legacyCode] = periodLengthTypeHeadings[periodLength.periodLengthType]
          ? [periodLengthTypeHeadings[periodLength.periodLengthType]]
          : [periodLength.legacyData?.sentenceTermDescription, periodLength.legacyData?.sentenceTermCode]
        const existingPeriodLengths = periodLengthTypes[key] ?? {
          key,
          type: periodLength.periodLengthType,
          legacyCode,
          lengths: [],
        }
        existingPeriodLengths.lengths.push(periodLength)
        return { ...periodLengthTypes, [key]: existingPeriodLengths }
      }, {}) ?? {}
    return Object.values(periodLengthsByType)
  }

  protected async getOffenceHint(
    offence: Offence,
    username: string,
  ): Promise<{ text: string; attributes: { [key: string]: string } }> | undefined {
    let hint
    if (offence.offenceCode) {
      const apiOffence = await this.manageOffencesService.getOffenceByCode(
        offence.offenceCode,
        username,
        offence.legacyData?.offenceDescription,
      )
      let dateText = ''
      if (offence.offenceStartDate) {
        dateText = ` committed on ${dayjs(offence.offenceStartDate).format(config.dateFormat)}`
        if (offence.offenceEndDate) {
          dateText += ` to ${dayjs(offence.offenceEndDate).format(config.dateFormat)}`
        }
      }
      hint = {
        text: `${offence.offenceCode} - ${apiOffence.description}${dateText}`,
        attributes: {
          'data-qa': 'offenceParagraph',
        },
      }
    }
    return hint
  }

  protected async autoSetOutcome(
    req,
    urlParameters: UrlParameters,
  ): Promise<{
    outcomeAutoApplied: boolean
    outcome?: ChargeOutcome
  }> {
    const caseOutcomeAppliedAll = this.courtAppearanceService.getCaseOutcomeAppliedAll(req.session, urlParameters)
    if (caseOutcomeAppliedAll === 'true') {
      const sentenceUuidsInChain = this.courtAppearanceService.getSentenceUuidsInChain(
        req.session,
        urlParameters,
        urlParameters.chargeUuid,
      )
      const { outcome } = await this.offenceService.setOffenceOutcome(
        req.session,
        urlParameters.nomsId,
        urlParameters.courtCaseReference,
        {
          offenceOutcome: this.courtAppearanceService.getRelatedOffenceOutcomeUuid(req.session, urlParameters),
        },
        sentenceUuidsInChain,
        req.user.username,
        urlParameters.chargeUuid,
      )
      return { outcomeAutoApplied: true, outcome }
    }
    return { outcomeAutoApplied: false }
  }

  protected async uploadTemporaryDocument(
    req,
    res,
    urlParameters: UrlParameters,
    documentTypeName: string,
    redirectErrorsToPath: string,
    redirectSuccessToPath: string,
  ): Promise<void> {
    const { username } = req.user
    const uploadedDocumentForm = trimForm<UploadedDocumentForm>(req.body)
    const uploadedFile = (req.files as Express.Multer.File[])?.[0]
    try {
      if (!uploadedFile) {
        req.flash('errors', [{ text: 'Select a document to upload.', href: '#document-upload' }])
        req.flash('uploadedDocumentForm', { ...uploadedDocumentForm })
        return res.redirect(redirectErrorsToPath)
      }

      const documentUuid = await this.documentManagementService.uploadDocument(
        urlParameters.nomsId,
        uploadedFile,
        username,
        documentTypeName,
      )

      const uploadedDocument: UploadedDocument = {
        documentUUID: documentUuid,
        documentType: documentTypeName,
        fileName: uploadedFile.originalname,
        courtDataIngested: false,
      }
      await this.remandAndSentencingService.createUploadDocument(uploadedDocument, username)
      this.courtAppearanceService.addUploadedDocument(req.session, urlParameters, uploadedDocument)
    } catch (error) {
      logger.error(`Error uploading document: ${error.message}`)
      req.flash('errors', [{ text: this.getDocumentErrorMessage(error.message), href: '#document-upload' }])
      return res.redirect(redirectErrorsToPath)
    } finally {
      if (req.file && req.file.path) {
        fs.unlink(req.file.path, err => {
          if (err) logger.error('Error deleting temp file:', err)
        })
      }
    }
    return res.redirect(redirectSuccessToPath)
  }

  protected getDocumentRowMetadata(req, urlParameters: UrlParameters, expectedDocumentTypes) {
    const courtAppearance = this.courtAppearanceService.getSessionCourtAppearance(req.session, urlParameters)
    const uploadedDocuments = this.courtAppearanceService.getUploadedDocuments(req.session, urlParameters)
    const uploadedDocumentRows = getSortedDocumentsWithUiDocumentType(uploadedDocuments, courtAppearance.warrantType)
    return {
      uploadedDocumentRows,
      expectedDocumentTypes,
    }
  }

  protected async canDeleteOffence(
    req,
    res,
    urlParameters: UrlParameters,
    cannotDeleteConsecutivePath,
    cannotDeletePeriodLength,
    canDeletePath,
  ): Promise<void> {
    const charge = this.courtAppearanceService.getOffence(req.session, urlParameters, urlParameters.chargeUuid)
    if (charge.sentence) {
      const sentenceUuidsInChain = this.courtAppearanceService.getSentenceUuidsInChain(
        req.session,
        urlParameters,
        urlParameters.chargeUuid,
      )
      const deleteStatus = await this.remandAndSentencingService.getSentenceDeleteStatus(
        charge.sentence.sentenceUuid,
        sentenceUuidsInChain,
        req.user.user,
      )

      if (deleteStatus.status === 'NOT_SUPPORTED') {
        if (
          deleteStatus.reasons.some(
            deleteReason => deleteReason.reason === 'HAS_SENTENCES_AFTER_ON_OTHER_COURT_APPEARANCE',
          )
        ) {
          return res.redirect(cannotDeleteConsecutivePath)
        }
        if (deleteStatus.reasons.some(deleteReason => deleteReason.reason === 'HAS_APPEARANCE_PERIOD_LENGTH')) {
          const reasonDetails = deleteStatus.reasons.find(
            deleteReason => deleteReason.reason === 'HAS_APPEARANCE_PERIOD_LENGTH',
          )
          if (
            !charge.isGeneratedBreachOffence &&
            reasonDetails.metadata.periodLengthType !== 'BREACH_OF_IMPRISONABLE_OFFENCE'
          ) {
            return res.redirect(
              `${cannotDeletePeriodLength}?appearanceUuid=${reasonDetails.metadata.appearanceUuid}&periodLengthType=${reasonDetails.metadata.periodLengthType}`,
            )
          }
        }
      }
    }
    return res.redirect(canDeletePath)
  }

  protected async canMarkSentenceAsActive(req, res, urlParameters: UrlParameters): Promise<void> {
    const { username } = req.user
    const courtCaseDetails = await this.remandAndSentencingService.getCourtCaseDetails(
      urlParameters.courtCaseReference,
      username,
    )
    if (courtCaseDetails.status === 'INACTIVE') {
      return res.redirect(SentencingJourneyUrls.cannotMarkSentenceAsActiveInactiveCase(urlParameters))
    }

    const offence = this.courtAppearanceService.getOffence(req.session, urlParameters, urlParameters.chargeUuid)
    const consecutiveToSentenceUuid = offence?.sentence?.consecutiveToSentenceUuid
    if (consecutiveToSentenceUuid) {
      const consecutiveToOffence = this.courtAppearanceService.getSessionOffenceBySentenceUuid(
        req.session,
        urlParameters,
        consecutiveToSentenceUuid,
      )
      let consecutiveToStatus = consecutiveToOffence?.sentence?.status
      if (!consecutiveToStatus) {
        const consecutiveToDetails = await this.remandAndSentencingService.getConsecutiveToDetails(
          [consecutiveToSentenceUuid],
          username,
        )
        consecutiveToStatus = consecutiveToDetails.sentences.find(
          sentence => sentence.sentenceUuid === consecutiveToSentenceUuid,
        )?.status
      }
      if (consecutiveToStatus === 'INACTIVE') {
        return res.redirect(SentencingJourneyUrls.cannotMarkSentenceAsActiveConsecutiveChain(urlParameters))
      }
    }

    return res.redirect(SentencingJourneyUrls.confirmMarkSentenceAsActive(urlParameters))
  }

  protected getHearingDetailsLink(urlParameters: UrlParameters, warrantType: string): string {
    if (warrantType === 'APPEAL') {
      return AppealsJourneyUrls.hearingDetails(urlParameters)
    }
    if (BREACH_WARRANT_TYPES.includes(warrantType)) {
      return BreachJourneyUrls.hearingDetails(urlParameters)
    }
    if (warrantType === 'SENTENCING') {
      return JourneyUrls.sentencingHearing(
        urlParameters.nomsId,
        urlParameters.addOrEditCourtCase,
        urlParameters.courtCaseReference,
        urlParameters.addOrEditCourtAppearance,
        urlParameters.appearanceReference,
      )
    }
    return JourneyUrls.nonSentencingHearing(
      urlParameters.nomsId,
      urlParameters.addOrEditCourtCase,
      urlParameters.courtCaseReference,
      urlParameters.addOrEditCourtAppearance,
      urlParameters.appearanceReference,
    )
  }

  protected async getCannotDeleteConsecutiveOffenceData(
    req,
    res,
  ): Promise<{
    offence: Offence
    courtMap: { [key: string]: string }
    offenceDetails: ApiOffence
    sentencesAfterDetails: SentencesAfterOnOtherCourtAppearanceDetailsResponse
  }> {
    const urlParameters = req.params as unknown as UrlParameters
    const { username } = req.user
    const sentenceUuidsInChain = this.courtAppearanceService.getSentenceUuidsInChain(
      req.session,
      urlParameters,
      urlParameters.chargeUuid,
    )
    const offence = this.courtAppearanceService.getOffence(req.session, urlParameters, urlParameters.chargeUuid)
    const sentencesAfterDetails = await this.remandAndSentencingService.getSentencesAfterOnOtherCourtAppearanceDetails(
      sentenceUuidsInChain,
      username,
    )
    const courtIds = Array.from(new Set(sentencesAfterDetails.appearances.map(appearance => appearance.courtCode)))
    const [courtMap, offenceDetails] = await Promise.all([
      this.courtRegisterService.getCourtMap(courtIds, username),
      this.manageOffencesService.getOffenceByCode(
        offence.offenceCode,
        username,
        offence.legacyData?.offenceDescription,
      ),
    ])
    return {
      offence,
      courtMap,
      offenceDetails,
      sentencesAfterDetails,
    }
  }

  protected async getCaseReferenceSet(
    courtAppearance: CourtAppearance,
    username: string,
    urlParameters: UrlParameters,
  ): Promise<boolean> {
    let caseReferenceSet = !!courtAppearance.referenceNumberSelect
    if (!this.isAddJourney(urlParameters) && !caseReferenceSet) {
      const latestCourtAppearance = await this.remandAndSentencingService.getLatestCourtAppearanceByCourtCaseUuid(
        username,
        urlParameters.courtCaseReference,
      )
      caseReferenceSet = !!latestCourtAppearance.courtCaseReference
    }
    return caseReferenceSet
  }

  private getDocumentErrorMessage(errorMessage: string): string {
    const match = Object.keys(BaseRoutes.documentErrorMessages).find(key => errorMessage.includes(key))
    if (match) {
      return BaseRoutes.documentErrorMessages[match]
    }
    return 'The selected file could not be uploaded - try again.'
  }

  private static readonly documentErrorMessages: Record<string, string> = {
    'Payload Too Large': 'The selected document must be smaller than 50MB.',
    'virus scan': 'The selected file contains a virus',
  }

  protected initiateOffenceReplacement(
    req,
    nomsId: string,
    courtCaseReference: string,
    chargeUuid: string,
    res,
    addOrEditCourtCase: string,
    addOrEditCourtAppearance: string,
    appearanceReference: string,
    replacedSentenceUuid?: string,
  ) {
    const oldOffence = this.offenceService.getSessionOffence(req.session, nomsId, courtCaseReference, chargeUuid)
    const newOffenceUuid = crypto.randomUUID()
    const newOffence = this.offenceService.getSessionOffence(req.session, nomsId, courtCaseReference, newOffenceUuid)
    newOffence.onFinishGoToEdit = oldOffence.onFinishGoToEdit
    newOffence.replacesOffenceUuid = oldOffence.chargeUuid
    newOffence.replacesSentenceUuid = replacedSentenceUuid
    this.offenceService.setSessionOffence(req.session, nomsId, courtCaseReference, newOffence)

    return res.redirect(
      `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseReference}/${addOrEditCourtAppearance}/${appearanceReference}/offences/${newOffenceUuid}/offence-date`,
    )
  }
}
