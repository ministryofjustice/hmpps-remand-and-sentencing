import { RequestHandler } from 'express'
import type { UrlParameters } from 'models'
import OffenceService from '../services/offenceService'
import BaseRoutes from './baseRoutes'
import CourtAppearanceService from '../services/courtAppearanceService'
import ManageOffencesService from '../services/manageOffencesService'

import { pageCourtCaseAppearanceToCourtAppearance } from '../utils/mappingUtils'
import RemandAndSentencingService from '../services/remandAndSentencingService'
import CourtRegisterService from '../services/courtRegisterService'
import { getSortedDocumentsWithUiDocumentType, offencesToOffenceDescriptions, orderOffences } from '../utils/utils'
import RefDataService from '../services/refDataService'
import JourneyUrls from './data/JourneyUrls'
import AuditService from '../services/auditService'
import { AppearanceType, CourtAppearanceSubtype } from '../@types/remandAndSentencingApi'
import DocumentManagementService from '../services/documentManagementService'
import NonSentencingJourneyUrls from './data/NonSentencingJourneyUrls'
import SentencingJourneyUrls from './data/SetencingJourneyUrls'

export default class RemandRoutes extends BaseRoutes {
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
    await this.setAppearanceDetailsToSession(req, urlParameters, username)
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
    const consecutiveToSentenceDetails = await this.getConsecutiveToFromApi(req, urlParameters)
    const chargeCodes = hearing.offences
      .map(offences => offences.offenceCode)
      .concat(consecutiveToSentenceDetails.sentences.map(consecutiveToDetails => consecutiveToDetails.offenceCode))
    const courtIds = [hearing.courtCode, hearing.nextAppearanceCourtCode]
      .concat(consecutiveToSentenceDetails.sentences.map(consecutiveToDetails => consecutiveToDetails.courtCode))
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
      ? this.refDataService.getAppearanceTypeByUuid(hearing.nextAppearanceTypeUuid, req.user.username)
      : Promise.resolve({
          description: 'Not entered',
          hasSubtypes: false,
        } as AppearanceType)
    const appearanceSubtypePromise =
      hearing.nextAppearanceSubTypeUuid && hearing.nextAppearanceSubTypeUuid !== 'NONE'
        ? this.refDataService.getAppearanceSubtypeByUuid(hearing.nextAppearanceSubTypeUuid, req.user.username)
        : Promise.resolve({
            description: 'Not included',
          } as CourtAppearanceSubtype)
    const sentenceUuids = hearing.offences
      .filter(offence => offence.sentence?.sentenceUuid)
      .map(offence => offence.sentence.sentenceUuid)
    const hasSentenceAfterOnOtherCourtAppearancePromise = sentenceUuids.length
      ? this.remandAndSentencingService.hasSentenceAfterOnOtherCourtAppearance(sentenceUuids, req.user.username)
      : Promise.resolve({ hasSentenceAfterOnOtherCourtAppearance: false })
    const [
      offenceMap,
      courtMap,
      sentenceTypeMap,
      overallCaseOutcome,
      outcomeMap,
      appearanceType,
      hasSentenceAfterOnOtherCourtAppearance,
      appearanceSubtype,
    ] = await Promise.all([
      this.manageOffencesService.getOffenceMap(
        Array.from(new Set(chargeCodes)),
        req.user.username,
        offencesToOffenceDescriptions(hearing.offences, consecutiveToSentenceDetails.sentences),
      ),
      this.courtRegisterService.getCourtMap(Array.from(new Set(courtIds)), req.user.username),
      this.refDataService.getSentenceTypeMap(Array.from(new Set(sentenceTypeIds)), req.user.username),
      outcomePromise,
      this.refDataService.getChargeOutcomeMap(Array.from(new Set(offenceOutcomeIds)), req.user.username),
      appearanceTypePromise,
      hasSentenceAfterOnOtherCourtAppearancePromise,
      appearanceSubtypePromise,
    ])
    const consecutiveToSentenceDetailsMap = this.getConsecutiveToSentenceDetailsMap(
      hearing.offences,
      consecutiveToSentenceDetails,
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

    let appearanceSubtypeDescription
    if (hearing.nextAppearanceSubTypeUuid || appearanceType.hasSubtypes) {
      appearanceSubtypeDescription = appearanceSubtype.description
    }

    const hasAnyRecalls = this.hasAnyRecalls(hearing)
    return res.render('pages/courtAppearance/hearing-details', {
      hasAnyRecalls,
      isReadOnly: hasAnyRecalls,
      ...urlParameters,
      hearing: { ...hearing, offences: orderOffences(hearing.offences) },
      offenceMap,
      courtMap,
      sentenceTypeMap,
      overallCaseOutcome,
      outcomeMap,
      appearanceTypeDescription: appearanceType.description,
      appearanceSubtypeDescription,
      consecutiveToSentenceDetailsMap,
      documentsWithUiType,
      mergedFromText,
      hasSentenceAfterOnOtherCourtAppearance:
        hasSentenceAfterOnOtherCourtAppearance.hasSentenceAfterOnOtherCourtAppearance,
      hasActiveSentence: hearing.offences.some(offence => offence.sentence?.status === 'ACTIVE'),
      selectSentencesToMarkAsInactiveLink: SentencingJourneyUrls.selectSentencesToMarkAsInactive(
        req.params as unknown as UrlParameters,
      ),
      errors: req.flash('errors') || [],
      backLink: `/person/${urlParameters.nomsId}/${urlParameters.addOrEditCourtCase}/${urlParameters.courtCaseReference}/details`,
    })
  }

  public submitHearingDetailsEdit: RequestHandler = async (req, res, next): Promise<void> => {
    const urlParameters = req.params as unknown as UrlParameters

    const errors = this.courtAppearanceService.checkOffencesHaveMandatoryFields(req.session, urlParameters)

    if (errors.length > 0) {
      req.flash('errors', errors)
      return res.redirect(
        `/person/${urlParameters.nomsId}/${urlParameters.addOrEditCourtCase}/${urlParameters.courtCaseReference}/${urlParameters.addOrEditCourtAppearance}/${urlParameters.appearanceReference}/non-sentencing/hearing-details?hasErrors=true`,
      )
    }
    return this.updateCourtAppearance(req, res, next, urlParameters)
  }

  public checkDeleteOffence: RequestHandler = async (req, res): Promise<void> => {
    const urlParameters = req.params as unknown as UrlParameters
    return this.canDeleteOffence(
      req,
      res,
      urlParameters,
      NonSentencingJourneyUrls.cannotDeleteConsecutiveOffence(urlParameters),
      NonSentencingJourneyUrls.cannotDeletePeriodLengthOffence(urlParameters),
      JourneyUrls.deleteOffence(urlParameters),
    )
  }

  public getCannotDeleteConsecutiveOffence: RequestHandler = async (req, res): Promise<void> => {
    const { nomsId, courtCaseReference, appearanceReference, addOrEditCourtCase, addOrEditCourtAppearance } = req.params
    const cannotDeleteInformation = await this.getCannotDeleteConsecutiveOffenceData(req, res)
    const backLink = JourneyUrls.nonSentencingHearing(
      nomsId,
      addOrEditCourtCase,
      courtCaseReference,
      addOrEditCourtAppearance,
      appearanceReference,
    )
    return res.render('pages/courtAppearance/cannot-delete-consecutive-offence', {
      nomsId,
      courtCaseReference,
      appearanceReference,
      addOrEditCourtCase,
      addOrEditCourtAppearance,
      backLink,
      ...cannotDeleteInformation,
    })
  }

  public getCannotDeletePeriodLengthOffence: RequestHandler = async (req, res): Promise<void> => {
    const urlParameters = req.params as unknown as UrlParameters
    const { appearanceUuid } = req.query
    const backLink = JourneyUrls.nonSentencingHearing(
      urlParameters.nomsId,
      urlParameters.addOrEditCourtCase,
      urlParameters.courtCaseReference,
      urlParameters.addOrEditCourtAppearance,
      urlParameters.appearanceReference,
    )
    return res.render('pages/offence/cannot-delete-period-length-offence', {
      ...urlParameters,
      appearanceUuid,
      backLink,
    })
  }
}
