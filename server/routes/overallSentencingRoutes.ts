import { RequestHandler } from 'express'
import type {
  CourtCaseAlternativeSentenceLengthForm,
  CourtCaseCaseOutcomeAppliedAllForm,
  CourtCaseOverallCaseOutcomeForm,
  CourtCaseOverallConvictionDateForm,
  SentenceLengthForm,
} from 'forms'
import type { UrlParameters } from 'models'
import trimForm from '../utils/trim'
import CourtAppearanceService from '../services/courtAppearanceService'
import {
  sentenceLengthToAlternativeSentenceLengthForm,
  sentenceLengthToSentenceLengthForm,
} from '../utils/mappingUtils'
import BaseRoutes from './baseRoutes'
import OffenceService from '../services/offenceService'
import RemandAndSentencingService from '../services/remandAndSentencingService'
import { outcomeValueOrLegacy } from '../utils/utils'
import RefDataService from '../services/refDataService'
import ManageOffencesService from '../services/manageOffencesService'
import JourneyUrls, { buildReturnUrlFromKey } from './data/JourneyUrls'
import AuditService from '../services/auditService'
import DocumentManagementService from '../services/documentManagementService'
import CourtRegisterService from '../services/courtRegisterService'

export default class OverallSentencingRoutes extends BaseRoutes {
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

  public getOverallSentenceLength: RequestHandler = async (req, res): Promise<void> => {
    const urlParameters = req.params as unknown as UrlParameters
    const { submitToCheckAnswers } = req.query
    const { warrantType } = this.courtAppearanceService.getSessionCourtAppearance(req.session, urlParameters)
    let overallSentenceLengthForm = (req.flash('overallSentenceLengthForm')[0] || {}) as SentenceLengthForm
    if (Object.keys(overallSentenceLengthForm).length === 0) {
      overallSentenceLengthForm = sentenceLengthToSentenceLengthForm(
        this.courtAppearanceService.getOverallCustodialSentenceLength(req.session, urlParameters),
        this.courtAppearanceService.getHasOverallSentenceLength(req.session, urlParameters),
      )
    }
    let backLink = JourneyUrls.taskList(
      urlParameters.nomsId,
      urlParameters.addOrEditCourtCase,
      urlParameters.courtCaseReference,
      urlParameters.addOrEditCourtAppearance,
      urlParameters.appearanceReference,
    )

    if (submitToCheckAnswers) {
      backLink = JourneyUrls.sentencingCheckOverallAnswers(
        urlParameters.nomsId,
        urlParameters.addOrEditCourtCase,
        urlParameters.courtCaseReference,
        urlParameters.addOrEditCourtAppearance,
        urlParameters.appearanceReference,
      )
    }

    if (this.isEditJourney(urlParameters)) {
      if (warrantType === 'SENTENCING') {
        backLink = JourneyUrls.sentencingHearing(
          urlParameters.nomsId,
          urlParameters.addOrEditCourtCase,
          urlParameters.courtCaseReference,
          urlParameters.addOrEditCourtAppearance,
          urlParameters.appearanceReference,
        )
      } else {
        backLink = JourneyUrls.nonSentencingHearing(
          urlParameters.nomsId,
          urlParameters.addOrEditCourtCase,
          urlParameters.courtCaseReference,
          urlParameters.addOrEditCourtAppearance,
          urlParameters.appearanceReference,
        )
      }
    }

    return res.render('pages/overallSentencing/overall-sentence-length', {
      ...urlParameters,
      submitToCheckAnswers,
      overallSentenceLengthForm,
      errors: req.flash('errors') || [],
      backLink,
    })
  }

  public submitOverallSentenceLength: RequestHandler = async (req, res): Promise<void> => {
    const urlParameters = req.params as unknown as UrlParameters
    const { submitToCheckAnswers } = req.query
    const courtAppearance = this.courtAppearanceService.getSessionCourtAppearance(req.session, urlParameters)
    const { warrantType } = courtAppearance
    const overallSentenceLengthForm = trimForm<SentenceLengthForm>(req.body)
    const errors = this.courtAppearanceService.setOverallSentenceLength(
      req.session,
      urlParameters,
      overallSentenceLengthForm,
    )
    if (errors.length > 0) {
      req.flash('errors', errors)
      req.flash('overallSentenceLengthForm', { ...overallSentenceLengthForm })
      return res.redirect(
        `/person/${urlParameters.nomsId}/${urlParameters.addOrEditCourtCase}/${urlParameters.courtCaseReference}/${urlParameters.addOrEditCourtAppearance}/${urlParameters.appearanceReference}/sentencing/overall-sentence-length?hasErrors=true${submitToCheckAnswers ? '&submitToCheckAnswers=true' : ''}`,
      )
    }

    if (submitToCheckAnswers) {
      return res.redirect(
        JourneyUrls.sentencingCheckOverallAnswers(
          urlParameters.nomsId,
          urlParameters.addOrEditCourtCase,
          urlParameters.courtCaseReference,
          urlParameters.addOrEditCourtAppearance,
          urlParameters.appearanceReference,
        ),
      )
    }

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

    const isHmctsJourneyWithChargeOutcomesData =
      courtAppearance.isCommonPlatformJourney && courtAppearance.offences?.length
    if (isHmctsJourneyWithChargeOutcomesData) {
      return res.redirect(
        JourneyUrls.sentencingOverallCaseOutcome(
          urlParameters.nomsId,
          urlParameters.addOrEditCourtCase,
          urlParameters.courtCaseReference,
          urlParameters.addOrEditCourtAppearance,
          urlParameters.appearanceReference,
        ),
      )
    }

    return res.redirect(
      `/person/${urlParameters.nomsId}/${urlParameters.addOrEditCourtCase}/${urlParameters.courtCaseReference}/${urlParameters.addOrEditCourtAppearance}/${urlParameters.appearanceReference}/sentencing/overall-conviction-date`,
    )
  }

  public getAlternativeSentenceLength: RequestHandler = async (req, res): Promise<void> => {
    const urlParameters = req.params as unknown as UrlParameters
    const { submitToCheckAnswers } = req.query
    let courtCaseAlternativeSentenceLengthForm = (req.flash('courtCaseAlternativeSentenceLengthForm')[0] ||
      {}) as CourtCaseAlternativeSentenceLengthForm

    if (Object.keys(courtCaseAlternativeSentenceLengthForm).length === 0) {
      courtCaseAlternativeSentenceLengthForm =
        sentenceLengthToAlternativeSentenceLengthForm<CourtCaseAlternativeSentenceLengthForm>(
          this.courtAppearanceService.getOverallCustodialSentenceLength(req.session, urlParameters),
        )
    }
    this.courtAppearanceService.setHasOverallSentenceLengthTrue(req.session, urlParameters)
    return res.render('pages/overallSentencing/alternative-sentence-length', {
      ...urlParameters,
      submitToCheckAnswers,
      courtCaseAlternativeSentenceLengthForm,
      isAddOffences: this.isAddJourney(urlParameters),
      errors: req.flash('errors') || [],
      backLink: `/person/${urlParameters.nomsId}/${urlParameters.addOrEditCourtCase}/${urlParameters.courtCaseReference}/${urlParameters.addOrEditCourtAppearance}/${urlParameters.appearanceReference}/sentencing/overall-sentence-length${submitToCheckAnswers ? '?submitToCheckAnswers=true' : ''}`,
    })
  }

  public submitAlternativeSentenceLength: RequestHandler = async (req, res): Promise<void> => {
    const urlParameters = req.params as unknown as UrlParameters
    const { submitToCheckAnswers } = req.query
    const courtCaseAlternativeSentenceLengthForm = trimForm<CourtCaseAlternativeSentenceLengthForm>(req.body)
    const errors = this.courtAppearanceService.setOverallAlternativeSentenceLength(
      req.session,
      urlParameters,
      courtCaseAlternativeSentenceLengthForm,
    )
    if (errors.length > 0) {
      req.flash('errors', errors)
      req.flash('courtCaseAlternativeSentenceLengthForm', { ...courtCaseAlternativeSentenceLengthForm })
      return res.redirect(
        `/person/${urlParameters.nomsId}/${urlParameters.addOrEditCourtCase}/${urlParameters.courtCaseReference}/${urlParameters.addOrEditCourtAppearance}/${urlParameters.appearanceReference}/sentencing/alternative-overall-sentence-length?hasErrors=true${submitToCheckAnswers ? '&submitToCheckAnswers=true' : ''}`,
      )
    }
    if (submitToCheckAnswers) {
      return res.redirect(
        JourneyUrls.sentencingCheckOverallAnswers(
          urlParameters.nomsId,
          urlParameters.addOrEditCourtCase,
          urlParameters.courtCaseReference,
          urlParameters.addOrEditCourtAppearance,
          urlParameters.appearanceReference,
        ),
      )
    }
    const { warrantType } = this.courtAppearanceService.getSessionCourtAppearance(req.session, urlParameters)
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

    return res.redirect(
      `/person/${urlParameters.nomsId}/${urlParameters.addOrEditCourtCase}/${urlParameters.courtCaseReference}/${urlParameters.addOrEditCourtAppearance}/${urlParameters.appearanceReference}/sentencing/overall-conviction-date`,
    )
  }

  public getOverallConvictionDate: RequestHandler = async (req, res): Promise<void> => {
    const urlParameters = req.params as unknown as UrlParameters
    const { submitToCheckAnswers } = req.query
    const overallConvictionDateForm = (req.flash('overallConvictionDateForm')[0] ||
      {}) as CourtCaseOverallConvictionDateForm
    let overallConvictionDateDay: number | string = overallConvictionDateForm['overallConvictionDate-day']
    let overallConvictionDateMonth: number | string = overallConvictionDateForm['overallConvictionDate-month']
    let overallConvictionDateYear: number | string = overallConvictionDateForm['overallConvictionDate-year']
    let { overallConvictionDateAppliedAll } = overallConvictionDateForm
    const {
      overallConvictionDate: overallConvictionDateValue,
      overallConvictionDateAppliedAll: overallConvictionDateAppliedAllValue,
    } = this.courtAppearanceService.getSessionCourtAppearance(req.session, urlParameters)
    if (overallConvictionDateValue && Object.keys(overallConvictionDateForm).length === 0) {
      const overallConvictionDate = new Date(overallConvictionDateValue)
      overallConvictionDateDay = overallConvictionDate.getDate()
      overallConvictionDateMonth = overallConvictionDate.getMonth() + 1
      overallConvictionDateYear = overallConvictionDate.getFullYear()
      overallConvictionDateAppliedAll = overallConvictionDateAppliedAllValue
    }

    let backLink = JourneyUrls.sentencingOverallSentenceLength(
      urlParameters.nomsId,
      urlParameters.addOrEditCourtCase,
      urlParameters.courtCaseReference,
      urlParameters.addOrEditCourtAppearance,
      urlParameters.appearanceReference,
    )
    if (submitToCheckAnswers) {
      backLink = JourneyUrls.sentencingCheckOverallAnswers(
        urlParameters.nomsId,
        urlParameters.addOrEditCourtCase,
        urlParameters.courtCaseReference,
        urlParameters.addOrEditCourtAppearance,
        urlParameters.appearanceReference,
      )
    }

    return res.render('pages/overallSentencing/overall-conviction-date', {
      ...urlParameters,
      submitToCheckAnswers,
      overallConvictionDateDay,
      overallConvictionDateMonth,
      overallConvictionDateYear,
      overallConvictionDateAppliedAll,
      errors: req.flash('errors') || [],
      backLink,
    })
  }

  public submitOverallConvictionDate: RequestHandler = async (req, res): Promise<void> => {
    const urlParameters = req.params as unknown as UrlParameters
    const { submitToCheckAnswers } = req.query
    const { username } = res.locals.user
    const overallConvictionDateForm = trimForm<CourtCaseOverallConvictionDateForm>(req.body)
    const errors = await this.courtAppearanceService.setOverallConvictionDate(
      req.session,
      urlParameters,
      overallConvictionDateForm,
      username,
    )
    if (errors.length > 0) {
      req.flash('errors', errors)
      req.flash('overallConvictionDateForm', { ...overallConvictionDateForm })
      return res.redirect(
        `/person/${urlParameters.nomsId}/${urlParameters.addOrEditCourtCase}/${urlParameters.courtCaseReference}/${urlParameters.addOrEditCourtAppearance}/${urlParameters.appearanceReference}/sentencing/overall-conviction-date?hasErrors=true${submitToCheckAnswers ? '&submitToCheckAnswers=true' : ''}`,
      )
    }

    if (submitToCheckAnswers) {
      return res.redirect(
        JourneyUrls.sentencingCheckOverallAnswers(
          urlParameters.nomsId,
          urlParameters.addOrEditCourtCase,
          urlParameters.courtCaseReference,
          urlParameters.addOrEditCourtAppearance,
          urlParameters.appearanceReference,
        ),
      )
    }

    return res.redirect(
      JourneyUrls.sentencingOverallCaseOutcome(
        urlParameters.nomsId,
        urlParameters.addOrEditCourtCase,
        urlParameters.courtCaseReference,
        urlParameters.addOrEditCourtAppearance,
        urlParameters.appearanceReference,
      ),
    )
  }

  public getOverallCaseOutcome: RequestHandler = async (req, res): Promise<void> => {
    const urlParameters = req.params as unknown as UrlParameters
    const { submitToCheckAnswers, backTo } = req.query

    let backLink = `/person/${urlParameters.nomsId}/${urlParameters.addOrEditCourtCase}/${urlParameters.courtCaseReference}/${urlParameters.addOrEditCourtAppearance}/${urlParameters.appearanceReference}/sentencing/overall-conviction-date?backNav=true`

    if (backTo) {
      backLink = buildReturnUrlFromKey(
        backTo.toString(),
        urlParameters.nomsId,
        urlParameters.addOrEditCourtCase,
        urlParameters.courtCaseReference,
        urlParameters.addOrEditCourtAppearance,
        urlParameters.appearanceReference,
        '',
      )
    } else if (submitToCheckAnswers) {
      backLink = JourneyUrls.sentencingCheckOverallAnswers(
        urlParameters.nomsId,
        urlParameters.addOrEditCourtCase,
        urlParameters.courtCaseReference,
        urlParameters.addOrEditCourtAppearance,
        urlParameters.appearanceReference,
      )
    }

    let overallCaseOutcomeForm = (req.flash('overallCaseOutcomeForm')[0] || {}) as CourtCaseOverallCaseOutcomeForm
    const courtAppearance = this.courtAppearanceService.getSessionCourtAppearance(req.session, urlParameters)
    if (Object.keys(overallCaseOutcomeForm).length === 0) {
      overallCaseOutcomeForm = {
        overallCaseOutcome: `${courtAppearance.appearanceOutcomeUuid}|${courtAppearance.relatedOffenceOutcomeUuid}`,
      }
    }
    const { warrantType, appearanceOutcomeUuid } = courtAppearance
    const caseOutcomes = await this.refDataService.getAllAppearanceOutcomes(req.user.username)
    const [subListOutcomes, mainOutcomes] = caseOutcomes
      .filter(caseOutcome => caseOutcome.outcomeType === warrantType)
      .sort((a, b) => a.displayOrder - b.displayOrder)
      .reduce(
        ([subList, mainList], caseOutcome) => {
          return caseOutcome.isSubList ? [[...subList, caseOutcome], mainList] : [subList, [...mainList, caseOutcome]]
        },
        [[], []],
      )
    let legacyCaseOutcome
    if (
      appearanceOutcomeUuid &&
      !mainOutcomes
        .concat(subListOutcomes)
        .map(outcome => outcome.outcomeUuid)
        .includes(appearanceOutcomeUuid)
    ) {
      const outcome = await this.refDataService.getAppearanceOutcomeByUuid(appearanceOutcomeUuid, req.user.username)
      legacyCaseOutcome = outcome.outcomeName
    } else if (!appearanceOutcomeUuid && !res.locals.isAddCourtAppearance) {
      legacyCaseOutcome = outcomeValueOrLegacy(undefined, courtAppearance.legacyData)
    }

    return res.render('pages/overallSentencing/overall-case-outcome', {
      ...urlParameters,
      submitToCheckAnswers,
      overallCaseOutcomeForm,
      errors: req.flash('errors') || [],
      backLink,
      mainOutcomes,
      subListOutcomes,
      legacyCaseOutcome,
    })
  }

  public submitOverallCaseOutcome: RequestHandler = async (req, res): Promise<void> => {
    const urlParameters = req.params as unknown as UrlParameters
    const { submitToCheckAnswers } = req.query
    const overallCaseOutcomeForm = trimForm<CourtCaseOverallCaseOutcomeForm>(req.body)
    const errors = this.courtAppearanceService.setSentencingAppearanceOutcomeUuid(
      req.session,
      urlParameters,
      overallCaseOutcomeForm,
    )
    if (errors.length > 0) {
      req.flash('errors', errors)
      req.flash('overallCaseOutcomeForm', { ...overallCaseOutcomeForm })
      return res.redirect(
        `/person/${urlParameters.nomsId}/${urlParameters.addOrEditCourtCase}/${urlParameters.courtCaseReference}/${urlParameters.addOrEditCourtAppearance}/${urlParameters.appearanceReference}/sentencing/overall-case-outcome?hasErrors=true${submitToCheckAnswers ? '&submitToCheckAnswers=true' : ''}`,
      )
    }
    if (this.isEditJourney(urlParameters)) {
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
    const courtAppearance = this.courtAppearanceService.getSessionCourtAppearance(req.session, urlParameters)
    const isHmctsJourneyWithChargeData = courtAppearance.isCommonPlatformJourney && courtAppearance.offences?.length
    if (!isHmctsJourneyWithChargeData && this.isAddJourney(urlParameters) && !submitToCheckAnswers) {
      return res.redirect(
        `/person/${urlParameters.nomsId}/${urlParameters.addOrEditCourtCase}/${urlParameters.courtCaseReference}/${urlParameters.addOrEditCourtAppearance}/${urlParameters.appearanceReference}/sentencing/case-outcome-applied-all`,
      )
    }
    return res.redirect(
      JourneyUrls.sentencingCheckOverallAnswers(
        urlParameters.nomsId,
        urlParameters.addOrEditCourtCase,
        urlParameters.courtCaseReference,
        urlParameters.addOrEditCourtAppearance,
        urlParameters.appearanceReference,
      ),
    )
  }

  public getCaseOutcomeAppliedAll: RequestHandler = async (req, res): Promise<void> => {
    const urlParameters = req.params as unknown as UrlParameters
    const { submitToCheckAnswers } = req.query
    const appearanceOutcomeUuid = this.courtAppearanceService.getAppearanceOutcomeUuid(req.session, urlParameters)
    const overallCaseOutcome = (
      await this.refDataService.getAppearanceOutcomeByUuid(appearanceOutcomeUuid, req.user.username)
    ).outcomeName

    let caseOutcomeAppliedAllForm = (req.flash('caseOutcomeAppliedAllForm')[0] ||
      {}) as CourtCaseCaseOutcomeAppliedAllForm
    if (Object.keys(caseOutcomeAppliedAllForm).length === 0) {
      caseOutcomeAppliedAllForm = {
        caseOutcomeAppliedAll: this.courtAppearanceService.getCaseOutcomeAppliedAll(req.session, urlParameters),
      }
    }

    let backLink = JourneyUrls.sentencingOverallCaseOutcome(
      urlParameters.nomsId,
      urlParameters.addOrEditCourtCase,
      urlParameters.courtCaseReference,
      urlParameters.addOrEditCourtAppearance,
      urlParameters.appearanceReference,
    )

    if (submitToCheckAnswers) {
      backLink = JourneyUrls.sentencingCheckOverallAnswers(
        urlParameters.nomsId,
        urlParameters.addOrEditCourtCase,
        urlParameters.courtCaseReference,
        urlParameters.addOrEditCourtAppearance,
        urlParameters.appearanceReference,
      )
    }

    return res.render('pages/overallSentencing/case-outcome-applied-all', {
      ...urlParameters,
      submitToCheckAnswers,
      overallCaseOutcome,
      caseOutcomeAppliedAllForm,
      isAddOffences: this.isAddJourney(urlParameters),
      errors: req.flash('errors') || [],
      backLink,
    })
  }

  public submitCaseOutcomeAppliedAll: RequestHandler = async (req, res): Promise<void> => {
    const urlParameters = req.params as unknown as UrlParameters
    const caseOutcomeAppliedAllForm = trimForm<CourtCaseCaseOutcomeAppliedAllForm>(req.body)
    const { submitToCheckAnswers } = req.query
    const errors = this.courtAppearanceService.setCaseOutcomeAppliedAll(
      req.session,
      urlParameters,
      caseOutcomeAppliedAllForm,
    )
    if (errors.length > 0) {
      req.flash('errors', errors)
      req.flash('caseOutcomeAppliedAllForm', { ...caseOutcomeAppliedAllForm })
      return res.redirect(
        `/person/${urlParameters.nomsId}/${urlParameters.addOrEditCourtCase}/${urlParameters.courtCaseReference}/${urlParameters.addOrEditCourtAppearance}/${urlParameters.appearanceReference}/sentencing/case-outcome-applied-all?hasErrors=true${submitToCheckAnswers ? '&submitToCheckAnswers=true' : ''}`,
      )
    }
    return res.redirect(
      JourneyUrls.sentencingCheckOverallAnswers(
        urlParameters.nomsId,
        urlParameters.addOrEditCourtCase,
        urlParameters.courtCaseReference,
        urlParameters.addOrEditCourtAppearance,
        urlParameters.appearanceReference,
      ),
    )
  }

  public getCheckOverallAnswers: RequestHandler = async (req, res): Promise<void> => {
    const urlParameters = req.params as unknown as UrlParameters
    const courtAppearance = this.courtAppearanceService.getSessionCourtAppearance(req.session, urlParameters)
    const { appearanceOutcomeUuid } = courtAppearance
    const overallCaseOutcome = (
      await this.refDataService.getAppearanceOutcomeByUuid(appearanceOutcomeUuid, req.user.username)
    ).outcomeName
    const isAddJourney = this.isAddJourney(urlParameters)
    const overallSentenceLength = this.courtAppearanceService.getOverallCustodialSentenceLength(
      req.session,
      urlParameters,
    )

    const isHmctsJourneyWithChargeData = courtAppearance.isCommonPlatformJourney && courtAppearance.offences?.length
    return res.render('pages/overallSentencing/check-overall-answers', {
      ...urlParameters,
      courtAppearance,
      overallCaseOutcome,
      isAddJourney,
      overallSentenceLength,
      isHmctsJourneyWithChargeData,
    })
  }

  public submitCheckOverallAnswers: RequestHandler = async (req, res): Promise<void> => {
    const urlParameters = req.params as unknown as UrlParameters
    this.courtAppearanceService.setWarrantInformationAccepted(req.session, urlParameters)
    return res.redirect(
      JourneyUrls.taskList(
        urlParameters.nomsId,
        urlParameters.addOrEditCourtCase,
        urlParameters.courtCaseReference,
        urlParameters.addOrEditCourtAppearance,
        urlParameters.appearanceReference,
      ),
    )
  }
}
