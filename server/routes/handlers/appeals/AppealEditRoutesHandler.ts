import type { UrlParameters } from 'models'
import { RequestHandler } from 'express'
import AuditService from '../../../services/auditService'
import CourtAppearanceService from '../../../services/courtAppearanceService'
import CourtRegisterService from '../../../services/courtRegisterService'
import DocumentManagementService from '../../../services/documentManagementService'
import ManageOffencesService from '../../../services/manageOffencesService'
import OffenceService from '../../../services/offenceService'
import RemandAndSentencingService from '../../../services/remandAndSentencingService'
import BaseRoutes from '../../baseRoutes'
import AppealsJourneyUrls from '../../data/AppealsJourneyUrls'
import JourneyUrls from '../../data/JourneyUrls'
import SentencingJourneyUrls from '../../data/SetencingJourneyUrls'
import {
  getSortedDocumentsWithUiDocumentType,
  offencesToOffenceDescriptions,
  orderOffences,
} from '../../../utils/utils'
import REPLACEMENT_OUTCOME_UUID from '../../../utils/constants'
import RefDataService from '../../../services/refDataService'
import { pageCourtCaseAppearanceToCourtAppearance } from '../../../utils/mappingUtils'

export default class AppealEditRoutesHandler extends BaseRoutes {
  constructor(
    courtAppearanceService: CourtAppearanceService,
    offenceService: OffenceService,
    remandAndSentencingService: RemandAndSentencingService,
    manageOffencesService: ManageOffencesService,
    auditService: AuditService,
    documentManagementService: DocumentManagementService,
    courtRegisterService: CourtRegisterService,
    private readonly refDataService: RefDataService,
  ) {
    super(
      courtAppearanceService,
      offenceService,
      remandAndSentencingService,
      manageOffencesService,
      auditService,
      documentManagementService,
      courtRegisterService,
    )
  }

  public loadHearingDetails: RequestHandler = async (req, res): Promise<void> => {
    const urlParameters = req.params as unknown as UrlParameters
    const { username } = res.locals.user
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
    return res.redirect(AppealsJourneyUrls.hearingDetails(urlParameters))
  }

  public getHearingDetails: RequestHandler = async (req, res): Promise<void> => {
    const urlParameters = req.params as unknown as UrlParameters
    const { username } = res.locals.user
    if (!this.courtAppearanceService.sessionCourtAppearanceExists(req.session, urlParameters)) {
      const storedAppearance = await this.remandAndSentencingService.getCourtAppearanceByAppearanceUuid(
        urlParameters.appearanceReference,
        username,
      )
      this.offenceService.clearAllOffences(req.session, urlParameters.nomsId, urlParameters.courtCaseReference)
      this.courtAppearanceService.setSessionCourtAppearance(
        req.session,
        urlParameters,
        pageCourtCaseAppearanceToCourtAppearance(storedAppearance),
      )
    }
    const hearing = this.courtAppearanceService.getSessionCourtAppearance(req.session, urlParameters)
    const consecutiveToSentenceDetailsFromApi = await this.getConsecutiveToFromApi(req, urlParameters)
    const chargeCodes = hearing.offences
      .map(offences => offences.offenceCode)
      .concat(
        consecutiveToSentenceDetailsFromApi.sentences.map(consecutiveToDetails => consecutiveToDetails.offenceCode),
      )
    const courtIds = [hearing.courtCode, hearing.nextAppearanceCourtCode]
      .concat(consecutiveToSentenceDetailsFromApi.sentences.map(consecutiveToDetails => consecutiveToDetails.courtCode))
      .concat(hearing.offences.map(offence => offence.mergedFromCase?.courtCode))
      .filter(courtId => courtId !== undefined && courtId !== null)
    const sentenceTypeIds = hearing.offences
      .filter(offence => offence.sentence?.sentenceTypeId)
      .map(offence => offence.sentence?.sentenceTypeId)
    const offenceOutcomeIds = hearing.offences.map(offence => offence.outcomeUuid)
    const outcomePromise = hearing.appearanceOutcomeUuid
      ? this.refDataService
          .getAppearanceOutcomeByUuid(hearing.appearanceOutcomeUuid, req.user.username)
          .then(outcome => outcome.outcomeName)
      : Promise.resolve(hearing.legacyData?.outcomeDescription ?? 'Not entered')
    const appearanceTypePromise = hearing.nextAppearanceTypeUuid
      ? this.refDataService
          .getAppearanceTypeByUuid(hearing.nextAppearanceTypeUuid, req.user.username)
          .then(appearanceType => appearanceType.description)
      : Promise.resolve('Not entered')
    const { offences } = hearing
    const sentenceUuids = offences
      .filter(offence => offence.sentence?.sentenceUuid)
      .map(offence => offence.sentence.sentenceUuid)
    const hasSentenceAfterOnOtherCourtAppearancePromise = sentenceUuids.length
      ? this.remandAndSentencingService.hasSentenceAfterOnOtherCourtAppearance(sentenceUuids, username)
      : Promise.resolve({ hasSentenceAfterOnOtherCourtAppearance: false })
    const [
      offenceMap,
      courtMap,
      sentenceTypeMap,
      overallCaseOutcome,
      outcomeMap,
      appearanceTypeDescription,
      hasSentenceAfterOnOtherCourtAppearance,
    ] = await Promise.all([
      this.manageOffencesService.getOffenceMap(
        Array.from(new Set(chargeCodes)),
        req.user.username,
        offencesToOffenceDescriptions(hearing.offences, consecutiveToSentenceDetailsFromApi.sentences),
      ),
      this.courtRegisterService.getCourtMap(Array.from(new Set(courtIds)), username),
      this.refDataService.getSentenceTypeMap(Array.from(new Set(sentenceTypeIds)), username),
      outcomePromise,
      this.refDataService.getChargeOutcomeMap(Array.from(new Set(offenceOutcomeIds)), username),
      appearanceTypePromise,
      hasSentenceAfterOnOtherCourtAppearancePromise,
    ])
    const [appealedOffences, nonAppealedOffences] = offences
      .map((offence, index) => ({ ...offence, index })) // Add an index to each offence
      .reduce(
        ([appealedList, nonAppealedList], offence) => {
          const outcome = outcomeMap[offence.outcomeUuid]
          if (
            outcome?.outcomeType === 'APPEAL' ||
            offence.sentence ||
            offence.outcomeUuid === REPLACEMENT_OUTCOME_UUID
          ) {
            return [[...appealedList, offence], nonAppealedList]
          }
          return [appealedList, [...nonAppealedList, offence]]
        },
        [[], []] as [typeof offences, typeof offences],
      )
    const consecutiveToSentenceMap = this.getConsecutiveToSentenceDetailsMap(
      hearing.offences,
      consecutiveToSentenceDetailsFromApi,
      offenceMap,
      courtMap,
    )

    const documentsWithUiType = getSortedDocumentsWithUiDocumentType(
      this.courtAppearanceService.getUploadedDocuments(req.session, urlParameters),
      hearing.warrantType,
    )

    const mergedFromText = this.getMergedFromText(
      hearing.offences?.filter(offence => offence.mergedFromCase != null).map(offence => offence.mergedFromCase),
      courtMap,
    )

    const showEditHearingDate = !hearing.offences?.some(offence => offence.sentence)

    const hasAnyRecalls = this.hasAnyRecalls(hearing)
    return res.render('pages/appeals/hearing-details', {
      ...urlParameters,
      hasAnyRecalls,
      isReadOnly: hasAnyRecalls,
      hearing,
      offenceMap,
      courtMap,
      sentenceTypeMap,
      overallCaseOutcome,
      outcomeMap,
      appearanceTypeDescription,
      appealedOffences: orderOffences(appealedOffences),
      nonAppealedOffences: orderOffences(nonAppealedOffences),
      consecutiveToSentenceMap,
      documentsWithUiType,
      mergedFromText,
      hasSentenceAfterOnOtherCourtAppearance:
        hasSentenceAfterOnOtherCourtAppearance.hasSentenceAfterOnOtherCourtAppearance,
      hasActiveSentence: hearing.offences.some(offence => offence.sentence?.status === 'ACTIVE'),
      selectSentencesToMarkAsInactiveLink: SentencingJourneyUrls.selectSentencesToMarkAsInactive(urlParameters),
      errors: req.flash('errors') || [],
      successNotificationBanner: req.flash('successNotificationBanner')[0],
      showEditHearingDate,
      backLink: JourneyUrls.courtCaseDetails(urlParameters),
    })
  }

  public submitHearingDetails: RequestHandler = async (req, res, next): Promise<void> => {
    const urlParameters = req.params as unknown as UrlParameters
    const errors = this.courtAppearanceService.checkOffencesHaveMandatoryFields(req.session, urlParameters)
    if (errors.length > 0) {
      req.flash('errors', errors)
      return res.redirect(AppealsJourneyUrls.hearingDetails(urlParameters, 'true'))
    }
    return this.updateCourtAppearance(req, res, next, urlParameters)
  }

  public checkDeleteOffence: RequestHandler = async (req, res): Promise<void> => {
    const urlParameters = req.params as unknown as UrlParameters
    return this.canDeleteOffence(
      req,
      res,
      urlParameters,
      AppealsJourneyUrls.cannotDeleteConsecutiveOffence(urlParameters),
      AppealsJourneyUrls.cannotDeletePeriodLengthOffence(urlParameters),
      JourneyUrls.deleteOffence(urlParameters),
    )
  }

  public getCannotDeleteConsecutiveOffence: RequestHandler = async (req, res): Promise<void> => {
    const urlParameters = req.params as unknown as UrlParameters
    const cannotDeleteInformation = await this.getCannotDeleteConsecutiveOffenceData(req, res)
    const backLink = AppealsJourneyUrls.hearingDetails(urlParameters)
    return res.render('pages/appeals/cannot-delete-consecutive-offence', {
      ...urlParameters,
      backLink,
      ...cannotDeleteInformation,
    })
  }

  public getCannotDeletePeriodLengthOffence: RequestHandler = async (req, res): Promise<void> => {
    const urlParameters = req.params as unknown as UrlParameters
    const { appearanceUuid } = req.query
    const backLink = AppealsJourneyUrls.hearingDetails(urlParameters)
    return res.render('pages/appeals/cannot-delete-period-length-offence', {
      ...urlParameters,
      appearanceUuid,
      backLink,
    })
  }
}
