import type { AppealOffenceOutcomeForm, FinishedRecordingAppealsForm } from 'forms'
import type { UrlParameters } from 'models'
import { RequestHandler } from 'express'
import AuditService from '../../../services/auditService'
import CourtAppearanceService from '../../../services/courtAppearanceService'
import CourtRegisterService from '../../../services/courtRegisterService'
import DocumentManagementService from '../../../services/documentManagementService'
import ManageOffencesService from '../../../services/manageOffencesService'
import OffenceService from '../../../services/offenceService'
import RefDataService from '../../../services/refDataService'
import RemandAndSentencingService from '../../../services/remandAndSentencingService'
import REPLACEMENT_OUTCOME_UUID from '../../../utils/constants'
import BaseRoutes from '../../baseRoutes'
import AppealsJourneyUrls from '../../data/AppealsJourneyUrls'
import OffenceJourneyUrls from '../../data/OffenceJourneyUrls'
import { SuccessNotificationEnum } from '../../data/SuccessNotificationTypes'
import trimForm from '../../../utils/trim'
import { offencesToOffenceDescriptions, orderOffences } from '../../../utils/utils'
import JourneyUrls from '../../data/JourneyUrls'

export default class AppealRecordAppealRoutesHandler extends BaseRoutes {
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

  public getRecordAppeals: RequestHandler = async (req, res): Promise<void> => {
    const urlParameters = req.params as unknown as UrlParameters
    const { username } = res.locals.user
    const courtAppearance = this.courtAppearanceService.getSessionCourtAppearance(req.session, urlParameters)
    const consecutiveToSentenceDetails = await this.getConsecutiveToFromApi(req, urlParameters)
    const sentenceTypeIds = [
      ...new Set(
        courtAppearance.offences
          .filter(offence => offence.sentence?.sentenceTypeId)
          .map(offence => offence.sentence?.sentenceTypeId),
      ),
    ]
    const offenceCodes = [
      ...new Set(
        courtAppearance.offences
          .map(offence => offence.offenceCode)
          .concat(consecutiveToSentenceDetails.sentences.map(consecutiveToDetails => consecutiveToDetails.offenceCode)),
      ),
    ]
    const outcomeIds = [...new Set(courtAppearance.offences.map(offence => offence.outcomeUuid))]
    const courtIds = [
      ...new Set(consecutiveToSentenceDetails.sentences.map(consecutiveToDetails => consecutiveToDetails.courtCode)),
    ]
    const [offenceMap, sentenceTypeMap, outcomeMap, courtMap] = await Promise.all([
      this.manageOffencesService.getOffenceMap(
        offenceCodes,
        username,
        offencesToOffenceDescriptions(courtAppearance.offences, consecutiveToSentenceDetails.sentences),
      ),
      this.refDataService.getSentenceTypeMap(sentenceTypeIds, username),
      this.refDataService.getChargeOutcomeMap(outcomeIds, username),
      this.courtRegisterService.getCourtMap(courtIds, username),
    ])

    const offences = orderOffences(
      courtAppearance.offences.map((offence, index) => {
        return { ...offence, index }
      }),
    )

    const [updatedOffences, otherOffences] = offences.reduce(
      ([updatedList, otherList], offence) => {
        return offence.updatedOutcome === true
          ? [[...updatedList, offence], otherList]
          : [updatedList, [...otherList, offence]]
      },
      [[], []],
    )
    const consecutiveToSentenceMap = this.getConsecutiveToSentenceDetailsMap(
      offences,
      consecutiveToSentenceDetails,
      offenceMap,
      courtMap,
    )
    return res.render('pages/appeals/record-appeal', {
      ...urlParameters,
      offenceMap,
      sentenceTypeMap,
      outcomeMap,
      otherOffences,
      updatedOffences,
      courtMap,
      consecutiveToSentenceMap,
      errors: req.flash('errors') || [],
      successNotificationBanner: req.flash('successNotificationBanner')[0],
    })
  }

  public submitRecordAppeals: RequestHandler = async (req, res): Promise<void> => {
    const urlParameters = req.params as unknown as UrlParameters
    const finishedRecordingAppealsForm = trimForm<FinishedRecordingAppealsForm>(req.body)
    const errors = this.courtAppearanceService.finishRecordingAppeals(
      req.session,
      urlParameters,
      finishedRecordingAppealsForm,
    )

    if (errors.length > 0) {
      req.flash('errors', errors)
      req.flash('finishedRecordingAppealsForm', { ...finishedRecordingAppealsForm })
      return res.redirect(AppealsJourneyUrls.recordAppeal(urlParameters, 'true'))
    }
    return res.redirect(AppealsJourneyUrls.taskList(urlParameters))
  }

  public getSelectOffenceAppealOutcome: RequestHandler = async (req, res): Promise<void> => {
    const urlParameters = req.params as unknown as UrlParameters
    const { username } = res.locals.user
    const { appearanceOutcomeUuid, warrantType } = this.courtAppearanceService.getSessionCourtAppearance(
      req.session,
      urlParameters,
    )
    const offence = this.courtAppearanceService.getOffence(req.session, urlParameters, urlParameters.chargeUuid)
    this.offenceService.setSessionOffences(req.session, urlParameters.nomsId, urlParameters.courtCaseReference, [
      offence,
    ])
    let appealOffenceOutcomeForm = (req.flash('appealOffenceOutcomeForm')[0] || {}) as AppealOffenceOutcomeForm
    if (Object.keys(appealOffenceOutcomeForm).length === 0) {
      appealOffenceOutcomeForm = {
        offenceOutcome: offence.outcomeUuid,
      }
    }
    const [offenceHint, primaryNonCustodialChargeOutcomes] = await Promise.all([
      this.getOffenceHint(offence, username),
      this.refDataService.getPrimaryNonCustodialChargeOutcomes(
        appearanceOutcomeUuid,
        warrantType,
        username,
        Boolean(offence.replacesOffenceUuid),
      ),
    ])
    const appealOutcomes = primaryNonCustodialChargeOutcomes.allOutcomes
    let backLink = AppealsJourneyUrls.recordAppeal(urlParameters)
    if (this.isEditJourney(urlParameters)) {
      backLink = AppealsJourneyUrls.hearingDetails(urlParameters)
    }

    return res.render('pages/appeals/select-offence-appeal-outcome', {
      ...urlParameters,
      appealOffenceOutcomeForm,
      offenceHint,
      appealOutcomes,
      backLink,
      errors: req.flash('errors') || [],
    })
  }

  public submitSelectOffenceAppealOutcome: RequestHandler = async (req, res): Promise<void> => {
    const urlParameters = req.params as unknown as UrlParameters
    const appealOffenceOutcomeForm = trimForm<AppealOffenceOutcomeForm>(req.body)
    const sentenceUuidsInChain = this.courtAppearanceService.getSentenceUuidsInChain(
      req.session,
      urlParameters,
      urlParameters.chargeUuid,
    )
    const { errors, sentenceUuid, offence, hasSentencesAfter, previousOutcomeUuid, replacedOutcomeChanged, outcome } =
      await this.offenceService.setOffenceAppealOutcome(
        req.session,
        urlParameters,
        appealOffenceOutcomeForm,
        sentenceUuidsInChain,
        req.user.username,
      )
    if (errors.length > 0) {
      req.flash('errors', errors)
      req.flash('appealOffenceOutcomeForm', { ...appealOffenceOutcomeForm })
      return res.redirect(AppealsJourneyUrls.selectOffenceAppealOutcome(urlParameters, 'true'))
    }

    if (hasSentencesAfter) {
      return res.redirect(AppealsJourneyUrls.cannotReplaceOffence(urlParameters))
    }

    if (
      appealOffenceOutcomeForm.offenceOutcome === REPLACEMENT_OUTCOME_UUID &&
      previousOutcomeUuid !== appealOffenceOutcomeForm.offenceOutcome
    ) {
      return this.initiateOffenceReplacement(
        req,
        urlParameters.nomsId,
        urlParameters.courtCaseReference,
        urlParameters.chargeUuid,
        res,
        urlParameters.addOrEditCourtCase,
        urlParameters.addOrEditCourtAppearance,
        urlParameters.appearanceReference,
        sentenceUuid,
      )
    }

    if (outcome.outcomeType === 'SENTENCING') {
      this.offenceService.setSentenceReturnUrlKey(
        req.session,
        urlParameters.nomsId,
        urlParameters.courtCaseReference,
        urlParameters.chargeUuid,
        'selectOffenceAppealOutcome',
      )
      return res.redirect(
        OffenceJourneyUrls.countNumber(
          urlParameters.nomsId,
          urlParameters.addOrEditCourtCase,
          urlParameters.courtCaseReference,
          urlParameters.addOrEditCourtAppearance,
          urlParameters.appearanceReference,
          urlParameters.chargeUuid,
        ),
      )
    }

    this.saveAllOffencesToAppearance(req.session, urlParameters, offence)
    if (replacedOutcomeChanged) {
      req.flash('successNotificationBanner', {
        type: SuccessNotificationEnum.REPLACED_OUTCOME_CHANGED,
        title: 'The outcome has been changed',
        message: 'You must now delete the sentence that was associated with the changed outcome.',
      })
    }
    if (this.isEditJourney(urlParameters)) {
      return res.redirect(AppealsJourneyUrls.hearingDetails(urlParameters))
    }

    return res.redirect(AppealsJourneyUrls.recordAppeal(urlParameters))
  }

  public getCannotReplaceOffence: RequestHandler = async (req, res) => {
    const urlParameters = req.params as unknown as UrlParameters
    const offence = this.offenceService.getSessionOffence(
      req.session,
      urlParameters.nomsId,
      urlParameters.courtCaseReference,
      urlParameters.chargeUuid,
    )
    const offenceDetails = await this.manageOffencesService.getOffenceByCode(
      offence.offenceCode,
      req.user.username,
      offence.legacyData?.offenceDescription,
    )
    let backLink = AppealsJourneyUrls.recordAppeal(urlParameters)
    if (this.isEditJourney(urlParameters)) {
      backLink = AppealsJourneyUrls.hearingDetails(urlParameters)
    }
    const backToCourtCasesLink = JourneyUrls.courtCases(urlParameters.nomsId)
    return res.render('pages/appeals/cannot-replace-offence', {
      backLink,
      backToCourtCasesLink,
      offence,
      offenceDetails,
    })
  }
}
