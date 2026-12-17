import type { UrlParameters } from 'models'
import { RequestHandler } from 'express'
import AuditService from '../../../services/auditService'
import CourtAppearanceService from '../../../services/courtAppearanceService'
import CourtRegisterService from '../../../services/courtRegisterService'
import DocumentManagementService from '../../../services/documentManagementService'
import ManageOffencesService from '../../../services/manageOffencesService'
import OffenceService from '../../../services/offenceService'
import RemandAndSentencingService from '../../../services/remandAndSentencingService'
import REPLACEMENT_OUTCOME_UUID from '../../../utils/constants'
import BaseRoutes from '../../baseRoutes'
import AppealsJourneyUrls from '../../data/AppealsJourneyUrls'
import AppealsTaskListModel from '../../data/AppealsTaskListModel'
import { sortByDateDesc } from '../../../utils/utils'
import { chargeToOffence } from '../../../utils/mappingUtils'
import TaskRoutesHandler from '../TaskRoutesHandler'

export default class AppealTaskRoutesHandler extends BaseRoutes implements TaskRoutesHandler {
  constructor(
    courtAppearanceService: CourtAppearanceService,
    offenceService: OffenceService,
    remandAndSentencingService: RemandAndSentencingService,
    manageOffencesService: ManageOffencesService,
    auditService: AuditService,
    documentManagementService: DocumentManagementService,
    courtRegisterService: CourtRegisterService,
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

  public newJourney: RequestHandler = async (req, res): Promise<void> => {
    const urlParameters = req.params as unknown as UrlParameters
    this.courtAppearanceService.clearSessionCourtAppearance(req.session, urlParameters.nomsId)
    this.offenceService.clearAllOffences(req.session, urlParameters.nomsId, urlParameters.courtCaseReference)
    const sentencedCharges = await this.remandAndSentencingService.getSentencedCharges(
      urlParameters.courtCaseReference,
      ['ACTIVE'],
      req.user.username,
    )
    const sessionOffences = sentencedCharges.charges
      .sort((a, b) => {
        return sortByDateDesc(b.createdAt, a.createdAt)
      })
      .map((sentencedCharge, index) => chargeToOffence(sentencedCharge, index))
    this.courtAppearanceService.initialiseAppeals(req.session, urlParameters, sessionOffences)
    return res.redirect(AppealsJourneyUrls.taskList(urlParameters))
  }

  public taskList: RequestHandler = async (req, res): Promise<void> => {
    const urlParameters = req.params as unknown as UrlParameters
    const courtAppearance = this.courtAppearanceService.getSessionCourtAppearance(req.session, urlParameters)
    const caseReferenceSet = await this.getCaseReferenceSet(courtAppearance, req.user.username, urlParameters)
    return res.render('pages/appeals/task-list', {
      ...urlParameters,
      model: new AppealsTaskListModel(urlParameters, courtAppearance, caseReferenceSet),
    })
  }

  public submitTaskList: RequestHandler = async (req, res): Promise<void> => {
    const urlParameters = req.params as unknown as UrlParameters
    const { username } = res.locals.user
    const { prisonId } = res.locals.prisoner
    const sessionCourtAppearance = this.courtAppearanceService.getSessionCourtAppearance(req.session, urlParameters)
    const toSaveCourtAppearance = {
      ...sessionCourtAppearance,
      offences: sessionCourtAppearance.offences.map(offence => {
        if (!offence.updatedOutcome && !offence.updatedSentenceServeType) {
          const { sentence: _, ...offenceWithoutSentence } = offence
          return offenceWithoutSentence
        }
        return offence
      }),
    }
    const courtAppearanceResponse = await this.remandAndSentencingService.createCourtAppearance(
      username,
      urlParameters.courtCaseReference,
      urlParameters.appearanceReference,
      toSaveCourtAppearance,
      prisonId,
    )
    const auditDetails = {
      courtCaseUuids: [urlParameters.courtCaseReference],
      courtAppearanceUuids: [courtAppearanceResponse.appearanceUuid],
      chargesUuids: sessionCourtAppearance.offences?.map(offence => offence.chargeUuid),
      sentenceUuids: [],
      periodLengthUuids: [],
      documentUuids: (sessionCourtAppearance.uploadedDocuments ?? []).map(document => document.documentUUID),
    }
    await this.auditService.logCreateHearing({
      who: username,
      subjectId: urlParameters.nomsId,
      subjectType: 'PRISONER_ID',
      correlationId: req.id,
      details: auditDetails,
    })
    this.courtAppearanceService.clearSessionCourtAppearance(req.session, urlParameters.nomsId)
    return res.redirect(AppealsJourneyUrls.confirmation(urlParameters))
  }

  public getConfirmation: RequestHandler = async (req, res) => {
    const urlParameters = req.params as unknown as UrlParameters
    const storedAppearance = await this.remandAndSentencingService.getCourtAppearanceByAppearanceUuid(
      urlParameters.appearanceReference,
      req.user.username,
    )
    const hasReplacedOffence = storedAppearance.charges.some(
      charge => charge.outcome?.outcomeUuid === REPLACEMENT_OUTCOME_UUID,
    )
    const courtDetails = await this.courtRegisterService.findCourtById(storedAppearance.courtCode, req.user.username)
    return res.render('pages/appeals/confirmation', {
      ...urlParameters,
      caseReference: storedAppearance.courtCaseReference,
      courtDetails,
      hasReplacedOffence,
    })
  }
}
