import { RequestHandler } from 'express'
import type { UrlParameters } from 'models'
import type {
  AppealAnyChargesRetrialedForm,
  AppealCourtNameForm,
  AppealDateForm,
  AppealOverallCaseOutcomeForm,
  AppealOverallRetrialOutcomeForm,
  AppealRetrialOutcomeAppliedAllForm,
  CriminalOfficeReferenceForm,
} from 'forms'
import AuditService from '../../../services/auditService'
import CourtAppearanceService from '../../../services/courtAppearanceService'
import CourtRegisterService from '../../../services/courtRegisterService'
import DocumentManagementService from '../../../services/documentManagementService'
import ManageOffencesService from '../../../services/manageOffencesService'
import OffenceService from '../../../services/offenceService'
import RefDataService from '../../../services/refDataService'
import RemandAndSentencingService from '../../../services/remandAndSentencingService'
import BaseRoutes from '../../baseRoutes'
import AppealsJourneyUrls from '../../data/AppealsJourneyUrls'
import trimForm from '../../../utils/trim'
import { outcomeValueOrLegacy } from '../../../utils/utils'
import logger from '../../../../logger'
import JourneyUrls from '../../data/JourneyUrls'
import AppealsService from '../../../services/appealsService'
import config from '../../../config'
import { ANY_CHARGES_RETRIALED_OUTCOME_UUIDS, OVERALL_RETRIAL_ORDERED_OUTCOME_UUID } from '../../../utils/constants'

export default class AppealHearingInformationRoutesHandler extends BaseRoutes {
  private static readonly backToAnyChargesRetrialed = 'anyChargesRetrialed'

  constructor(
    courtAppearanceService: CourtAppearanceService,
    offenceService: OffenceService,
    remandAndSentencingService: RemandAndSentencingService,
    manageOffencesService: ManageOffencesService,
    auditService: AuditService,
    documentManagementService: DocumentManagementService,
    courtRegisterService: CourtRegisterService,
    private readonly refDataService: RefDataService,
    private readonly appealsService: AppealsService,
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

  public getCriminalOfficeReference: RequestHandler = async (req, res): Promise<void> => {
    const urlParameters = req.params as unknown as UrlParameters
    const { submitToCheckAnswers } = req.query
    let criminalOfficeReferenceForm = (req.flash('criminalOfficeReferenceForm')[0] || {}) as CriminalOfficeReferenceForm
    const { criminalAppealOfficeReference, referenceNumberSelect } =
      this.courtAppearanceService.getSessionCourtAppearance(req.session, urlParameters)
    if (Object.keys(criminalOfficeReferenceForm).length === 0) {
      criminalOfficeReferenceForm = {
        referenceNumber: criminalAppealOfficeReference,
      }
    }
    let backLink = JourneyUrls.reference(
      urlParameters.nomsId,
      urlParameters.addOrEditCourtCase,
      urlParameters.courtCaseReference,
      urlParameters.addOrEditCourtAppearance,
      urlParameters.appearanceReference,
    )
    if (submitToCheckAnswers) {
      backLink = AppealsJourneyUrls.checkHearingAnswers(urlParameters)
    } else if (this.isEditJourney(urlParameters)) {
      backLink = AppealsJourneyUrls.hearingDetails(urlParameters)
    } else if (referenceNumberSelect !== undefined) {
      backLink = JourneyUrls.selectReference(
        urlParameters.nomsId,
        urlParameters.addOrEditCourtCase,
        urlParameters.courtCaseReference,
        urlParameters.addOrEditCourtAppearance,
        urlParameters.appearanceReference,
      )
    }
    return res.render('pages/appeals/criminal-office-reference', {
      ...urlParameters,
      criminalOfficeReferenceForm,
      errors: req.flash('errors') || [],
      backLink,
      showHearingDetails: this.isEditJourney(urlParameters),
    })
  }

  public submitCriminalOfficeReference: RequestHandler = async (req, res): Promise<void> => {
    const urlParameters = req.params as unknown as UrlParameters
    const { submitToCheckAnswers } = req.query as { submitToCheckAnswers: string }
    const criminalOfficeReferenceForm = trimForm<CriminalOfficeReferenceForm>(req.body)
    const errors = this.courtAppearanceService.setCriminalOfficeReference(
      req.session,
      urlParameters,
      criminalOfficeReferenceForm,
    )
    if (errors.length > 0) {
      req.flash('errors', errors)
      req.flash('criminalOfficeReferenceForm', { ...criminalOfficeReferenceForm })
      return res.redirect(AppealsJourneyUrls.criminalOfficeReference(urlParameters, 'true', submitToCheckAnswers))
    }
    return this.submitRedirect(res, urlParameters, submitToCheckAnswers, AppealsJourneyUrls.appealDate(urlParameters))
  }

  public getAppealDate: RequestHandler = async (req, res): Promise<void> => {
    const urlParameters = req.params as unknown as UrlParameters
    const { submitToCheckAnswers } = req.query
    const appealDateForm = (req.flash('appealDateForm')[0] || {}) as AppealDateForm
    let appealDateDay: number | string = appealDateForm['appealDate-day']
    let appealDateMonth: number | string = appealDateForm['appealDate-month']
    let appealDateYear: number | string = appealDateForm['appealDate-year']
    const warrantDateValue = this.courtAppearanceService.getWarrantDate(req.session, urlParameters)
    if (warrantDateValue && Object.keys(appealDateForm).length === 0) {
      const appealDate = new Date(warrantDateValue)
      appealDateDay = appealDate.getDate()
      appealDateMonth = appealDate.getMonth() + 1
      appealDateYear = appealDate.getFullYear()
    }
    let backLink = AppealsJourneyUrls.criminalOfficeReference(urlParameters)
    if (this.isEditJourney(urlParameters)) {
      backLink = AppealsJourneyUrls.hearingDetails(urlParameters)
    } else if (submitToCheckAnswers) {
      backLink = AppealsJourneyUrls.checkHearingAnswers(urlParameters)
    }
    return res.render('pages/appeals/appeal-date', {
      ...urlParameters,
      appealDateDay,
      appealDateMonth,
      appealDateYear,
      errors: req.flash('errors') || [],
      backLink,
      showHearingDetails: this.isEditJourney(urlParameters),
    })
  }

  public submitAppealDate: RequestHandler = async (req, res): Promise<void> => {
    const urlParameters = req.params as unknown as UrlParameters
    const { submitToCheckAnswers } = req.query as { submitToCheckAnswers: string }
    const appealDateForm = trimForm<AppealDateForm>(req.body)
    const { username } = res.locals.user
    const errors = await this.courtAppearanceService.setAppealDate(req.session, urlParameters, appealDateForm, username)
    if (errors.length) {
      req.flash('errors', errors)
      req.flash('appealDateForm', { ...appealDateForm })
      return res.redirect(AppealsJourneyUrls.appealDate(urlParameters, 'true', submitToCheckAnswers))
    }
    return this.submitRedirect(res, urlParameters, submitToCheckAnswers, AppealsJourneyUrls.appealCourt(urlParameters))
  }

  public getAppealCourt: RequestHandler = async (req, res): Promise<void> => {
    const urlParameters = req.params as unknown as UrlParameters
    const { submitToCheckAnswers } = req.query
    let appealCourtNameForm = (req.flash('courtNameForm')[0] || {}) as AppealCourtNameForm
    if (Object.keys(appealCourtNameForm).length === 0) {
      appealCourtNameForm = {
        courtCode: this.courtAppearanceService.getCourtCode(req.session, urlParameters),
      }
    }
    if (appealCourtNameForm.courtCode && appealCourtNameForm.courtName === undefined) {
      try {
        const court = await this.courtRegisterService.findCourtById(appealCourtNameForm.courtCode, req.user.username)
        appealCourtNameForm.courtName = court.courtName
      } catch (e) {
        logger.error(e)
      }
    }
    let backLink = AppealsJourneyUrls.appealDate(urlParameters)
    if (this.isEditJourney(urlParameters)) {
      backLink = AppealsJourneyUrls.hearingDetails(urlParameters)
    } else if (submitToCheckAnswers) {
      backLink = AppealsJourneyUrls.checkHearingAnswers(urlParameters)
    }
    return res.render('pages/appeals/appeal-court', {
      ...urlParameters,
      appealCourtNameForm,
      errors: req.flash('errors') || [],
      backLink,
      showHearingDetails: this.isEditJourney(urlParameters),
    })
  }

  public submitAppealCourt: RequestHandler = async (req, res): Promise<void> => {
    const urlParameters = req.params as unknown as UrlParameters
    const { submitToCheckAnswers } = req.query as { submitToCheckAnswers: string }
    const appealCourtNameForm = trimForm<AppealCourtNameForm>(req.body)
    const errors = this.courtAppearanceService.setAppealCourtName(req.session, urlParameters, appealCourtNameForm)
    if (errors.length > 0) {
      req.flash('errors', errors)
      req.flash('appealCourtNameForm', { ...appealCourtNameForm })
      return res.redirect(AppealsJourneyUrls.appealCourt(urlParameters, 'true', submitToCheckAnswers))
    }
    return this.submitRedirect(
      res,
      urlParameters,
      submitToCheckAnswers,
      AppealsJourneyUrls.overallCaseOutcome(urlParameters),
    )
  }

  public getOverallCaseOutcome: RequestHandler = async (req, res): Promise<void> => {
    const urlParameters = req.params as unknown as UrlParameters
    const { submitToCheckAnswers } = req.query
    let overallCaseOutcomeForm = (req.flash('overallCaseOutcomeForm')[0] || {}) as AppealOverallCaseOutcomeForm
    const courtAppearance = this.courtAppearanceService.getSessionCourtAppearance(req.session, urlParameters)
    if (Object.keys(overallCaseOutcomeForm).length === 0) {
      overallCaseOutcomeForm = {
        overallCaseOutcome: `${courtAppearance.appearanceOutcomeUuid}`,
      }
    }
    const { appearanceOutcomeUuid } = courtAppearance
    const caseOutcomes = await this.refDataService.getAllAppearanceOutcomes(req.user.username)
    const outcomes = caseOutcomes
      .filter(caseOutcome => caseOutcome.outcomeType === 'APPEAL')
      .sort((a, b) => a.displayOrder - b.displayOrder)
    let legacyCaseOutcome
    if (appearanceOutcomeUuid && !outcomes.map(outcome => outcome.outcomeUuid).includes(appearanceOutcomeUuid)) {
      const outcome = await this.refDataService.getAppearanceOutcomeByUuid(appearanceOutcomeUuid, req.user.username)
      legacyCaseOutcome = outcome.outcomeName
    } else if (!appearanceOutcomeUuid && !res.locals.isAddCourtAppearance) {
      legacyCaseOutcome = outcomeValueOrLegacy(undefined, courtAppearance.legacyData)
    }
    let backLink = AppealsJourneyUrls.appealCourt(urlParameters)
    if (this.isEditJourney(urlParameters)) {
      backLink = AppealsJourneyUrls.hearingDetails(urlParameters)
    } else if (submitToCheckAnswers) {
      backLink = AppealsJourneyUrls.checkHearingAnswers(urlParameters)
    }
    return res.render('pages/appeals/overall-case-outcome', {
      ...urlParameters,
      overallCaseOutcomeForm,
      legacyCaseOutcome,
      outcomes,
      errors: req.flash('errors') || [],
      backLink,
      showHearingDetails: this.isEditJourney(urlParameters),
    })
  }

  public submitOverallCaseOutcome: RequestHandler = async (req, res): Promise<void> => {
    const urlParameters = req.params as unknown as UrlParameters
    const { submitToCheckAnswers } = req.query as { submitToCheckAnswers: string }
    const overallCaseOutcomeForm = trimForm<AppealOverallCaseOutcomeForm>(req.body)
    const errors = this.courtAppearanceService.setAppealAppearanceOutcome(
      req.session,
      urlParameters,
      overallCaseOutcomeForm,
    )

    if (errors.length > 0) {
      req.flash('errors', errors)
      req.flash('overallCaseOutcomeForm', { ...overallCaseOutcomeForm })
      return res.redirect(AppealsJourneyUrls.overallCaseOutcome(urlParameters, 'true', submitToCheckAnswers))
    }

    if (config.featureToggles.appealRetrial && this.isRepeatJourney(urlParameters)) {
      if (ANY_CHARGES_RETRIALED_OUTCOME_UUIDS.includes(overallCaseOutcomeForm.overallCaseOutcome)) {
        return res.redirect(AppealsJourneyUrls.anyChargesRetrialed(urlParameters))
      }

      if (overallCaseOutcomeForm.overallCaseOutcome === OVERALL_RETRIAL_ORDERED_OUTCOME_UUID) {
        return res.redirect(AppealsJourneyUrls.overallRetrialOutcome(urlParameters))
      }
    }

    return this.submitRedirect(
      res,
      urlParameters,
      submitToCheckAnswers,
      AppealsJourneyUrls.checkHearingAnswers(urlParameters),
    )
  }

  public getCheckHearingAnswers: RequestHandler = async (req, res): Promise<void> => {
    const urlParameters = req.params as unknown as UrlParameters
    const { username } = res.locals.user
    const courtAppearance = this.courtAppearanceService.getSessionCourtAppearance(req.session, urlParameters)
    const [courtDetails, appearanceOutcome] = await Promise.all([
      this.courtRegisterService.findCourtById(courtAppearance.courtCode, username),
      this.refDataService.getAppearanceOutcomeByUuid(courtAppearance.appearanceOutcomeUuid, username),
    ])

    return res.render('pages/appeals/check-hearing-answers', {
      ...urlParameters,
      courtName: courtDetails.courtName,
      overallCaseOutcome: appearanceOutcome.outcomeName,
    })
  }

  public submitCheckHearingAnswers: RequestHandler = async (req, res): Promise<void> => {
    const urlParameters = req.params as unknown as UrlParameters
    this.courtAppearanceService.setAppearanceInformationAcceptedTrue(req.session, urlParameters)
    return res.redirect(AppealsJourneyUrls.taskList(urlParameters))
  }

  public getAnyChargesRetrialed: RequestHandler = async (req, res): Promise<void> => {
    const urlParameters = req.params as unknown as UrlParameters
    const { username } = res.locals.user
    const courtAppearance = this.courtAppearanceService.getSessionCourtAppearance(req.session, urlParameters)
    const appearanceOutcome = await this.refDataService.getAppearanceOutcomeByUuid(
      courtAppearance.appearanceOutcomeUuid,
      username,
    )
    const anyChargesRetrialedForm = (req.flash('anyChargesRetrialedForm')[0] || {}) as AppealAnyChargesRetrialedForm

    const backLink = AppealsJourneyUrls.overallCaseOutcome(urlParameters)
    return res.render('pages/appeals/any-charges-retrialed', {
      ...urlParameters,
      anyChargesRetrialedForm,
      appearanceOutcome,
      errors: req.flash('errors') || [],
      backLink,
      showHearingDetails: false,
    })
  }

  public submitAnyChargesRetrialed: RequestHandler = async (req, res): Promise<void> => {
    const urlParameters = req.params as unknown as UrlParameters
    const anyChargesRetrialedForm = trimForm<AppealAnyChargesRetrialedForm>(req.body)
    const errors = this.appealsService.checkAnyChargesRetrialed(req.session, urlParameters, anyChargesRetrialedForm)
    if (errors.length > 0) {
      req.flash('errors', errors)
      req.flash('anyChargesRetrialedForm', { ...anyChargesRetrialedForm })
      return res.redirect(AppealsJourneyUrls.anyChargesRetrialed(urlParameters, 'true'))
    }

    if (anyChargesRetrialedForm.anyRetrialed === 'true') {
      return res.redirect(
        AppealsJourneyUrls.overallRetrialOutcome(
          urlParameters,
          undefined,
          undefined,
          AppealHearingInformationRoutesHandler.backToAnyChargesRetrialed,
        ),
      )
    }
    return res.redirect(AppealsJourneyUrls.checkHearingAnswers(urlParameters))
  }

  public getOverallRetrialOutcome: RequestHandler = async (req, res): Promise<void> => {
    const urlParameters = req.params as unknown as UrlParameters
    const { submitToCheckAnswers, backTo } = req.query as { submitToCheckAnswers: string; backTo: string }
    let overallRetrialOutcomeForm = (req.flash('overallRetrialOutcomeForm')[0] || {}) as AppealOverallRetrialOutcomeForm
    const courtAppearance = this.courtAppearanceService.getSessionCourtAppearance(req.session, urlParameters)
    const { retrialAppearance: retrialCourtAppearance } = this.courtAppearanceService.getSessionRetrialCourtAppearance(
      req.session,
      urlParameters,
    )
    if (Object.keys(overallRetrialOutcomeForm).length === 0) {
      overallRetrialOutcomeForm = {
        overallRetrialOutcome: `${retrialCourtAppearance.appearanceOutcomeUuid}`,
      }
    }
    const { appearanceOutcomeUuid } = courtAppearance
    const caseOutcomes = await this.refDataService.getAllAppearanceOutcomes(req.user.username)
    const outcomes = caseOutcomes
      .filter(caseOutcome =>
        ['REMAND', 'BAIL'].some(expectedOutcomeType => expectedOutcomeType === caseOutcome.outcomeType),
      )
      .sort((a, b) => a.displayOrder - b.displayOrder)
    const courtAppearanceOutcome = caseOutcomes.find(caseOutcome => caseOutcome.outcomeUuid === appearanceOutcomeUuid)

    let backLink = AppealsJourneyUrls.overallCaseOutcome(urlParameters)
    if (submitToCheckAnswers) {
      backLink = AppealsJourneyUrls.checkHearingAnswers(urlParameters)
    } else if (backTo === AppealHearingInformationRoutesHandler.backToAnyChargesRetrialed) {
      backLink = AppealsJourneyUrls.anyChargesRetrialed(urlParameters)
    }
    return res.render('pages/appeals/overall-retrial-outcome', {
      ...urlParameters,
      overallRetrialOutcomeForm,
      courtAppearanceOutcome,
      outcomes,
      errors: req.flash('errors') || [],
      backLink,
      showHearingDetails: false,
    })
  }

  public submitOverallRetrialOutcome: RequestHandler = async (req, res): Promise<void> => {
    const urlParameters = req.params as unknown as UrlParameters
    const { submitToCheckAnswers, backTo } = req.query as { submitToCheckAnswers: string; backTo: string }
    const appealOverallRetrialOutcomeForm = trimForm<AppealOverallRetrialOutcomeForm>(req.body)
    const errors = this.appealsService.setAppealRetrialOutcome(
      req.session,
      urlParameters,
      appealOverallRetrialOutcomeForm,
    )

    if (errors.length > 0) {
      req.flash('errors', errors)
      req.flash('appealOverallRetrialOutcomeForm', { ...appealOverallRetrialOutcomeForm })
      return res.redirect(AppealsJourneyUrls.overallRetrialOutcome(urlParameters, 'true', submitToCheckAnswers, backTo))
    }

    return this.submitRedirect(
      res,
      urlParameters,
      submitToCheckAnswers,
      AppealsJourneyUrls.retrialOutcomeAppliedAll(urlParameters, undefined, undefined, backTo),
    )
  }

  public getRetrialOutcomeAppliedAll: RequestHandler = async (req, res): Promise<void> => {
    const urlParameters = req.params as unknown as UrlParameters
    const { submitToCheckAnswers, backTo } = req.query as { submitToCheckAnswers: string; backTo: string }
    const { username } = res.locals.user
    const { retrialAppearance } = this.courtAppearanceService.getSessionRetrialCourtAppearance(
      req.session,
      urlParameters,
    )
    const retrialOutcome = await this.refDataService.getAppearanceOutcomeByUuid(
      retrialAppearance.appearanceOutcomeUuid,
      username,
    )
    let retrialOutcomeAppliedAllForm = (req.flash('retrialOutcomeAppliedAllForm')[0] ||
      {}) as AppealRetrialOutcomeAppliedAllForm

    if (Object.keys(retrialOutcomeAppliedAllForm).length === 0) {
      retrialOutcomeAppliedAllForm = {
        outcomeAppliedAll: retrialAppearance.caseOutcomeAppliedAll,
      }
    }

    let backLink = AppealsJourneyUrls.overallRetrialOutcome(urlParameters, undefined, undefined, backTo)

    if (submitToCheckAnswers) {
      backLink = AppealsJourneyUrls.hearingDetails(urlParameters)
    }

    return res.render('pages/appeals/retrial-outcome-applied-all', {
      ...urlParameters,
      retrialOutcomeAppliedAllForm,
      retrialOutcome,
      errors: req.flash('errors') || [],
      backLink,
      showHearingDetails: false,
    })
  }

  public submitRetrialOutcomeAppliedAll: RequestHandler = async (req, res): Promise<void> => {
    const urlParameters = req.params as unknown as UrlParameters
    const { submitToCheckAnswers, backTo } = req.query as { submitToCheckAnswers: string; backTo: string }
    const retrialOutcomeAppliedAllForm = trimForm<AppealRetrialOutcomeAppliedAllForm>(req.body)
    const errors = this.appealsService.setRetrialOutcomeAppliedAll(
      req.session,
      urlParameters,
      retrialOutcomeAppliedAllForm,
    )
    if (errors.length > 0) {
      req.flash('errors', errors)
      req.flash('retrialOutcomeAppliedAllForm', { ...retrialOutcomeAppliedAllForm })
      return res.redirect(
        AppealsJourneyUrls.retrialOutcomeAppliedAll(urlParameters, 'true', submitToCheckAnswers, backTo),
      )
    }

    return res.redirect(AppealsJourneyUrls.checkHearingAnswers(urlParameters))
  }

  private submitRedirect(res, urlParameters: UrlParameters, submitToCheckAnswers, fallbackUrl) {
    if (this.isEditJourney(urlParameters)) {
      return res.redirect(AppealsJourneyUrls.hearingDetails(urlParameters))
    }
    if (submitToCheckAnswers) {
      return res.redirect(AppealsJourneyUrls.checkHearingAnswers(urlParameters))
    }
    return res.redirect(fallbackUrl)
  }
}
