import { RequestHandler } from 'express'
import type {
  AggravatingFactorsFinishedAddingForm,
  OffenceWithAggravatingFactorsForm,
  SelectWhichAggravatingFactorsForm,
} from 'forms'
import type { Offence, UrlParameters } from 'models'
import BaseRoutes from './baseRoutes'
import CourtAppearanceService from '../services/courtAppearanceService'
import OffenceService from '../services/offenceService'
import RemandAndSentencingService from '../services/remandAndSentencingService'
import ManageOffencesService from '../services/manageOffencesService'
import AuditService from '../services/auditService'
import { offencesToOffenceDescriptions, orderOffences } from '../utils/utils'
import trimForm, { normaliseToArray } from '../utils/trim'
import JourneyUrls from './data/JourneyUrls'
import AggravatingFactorsJourneyUrls from './data/AggravatingFactorsJourneyUrls'
import AggravatingFactorsService from '../services/aggravatingFactorsService'
import DocumentManagementService from '../services/documentManagementService'
import CourtRegisterService from '../services/courtRegisterService'
import RefDataService from '../services/refDataService'

export default class AggravatingFactorsRoutes extends BaseRoutes {
  constructor(
    courtAppearanceService: CourtAppearanceService,
    offenceService: OffenceService,
    remandAndSentencingService: RemandAndSentencingService,
    manageOffencesService: ManageOffencesService,
    auditService: AuditService,
    documentManagementService: DocumentManagementService,
    courtRegisterService: CourtRegisterService,
    private readonly aggravatingFactorsService: AggravatingFactorsService,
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

  public getSelectOffenceWithAggravatedFactors: RequestHandler = async (req, res): Promise<void> => {
    const { nomsId, courtCaseReference, appearanceReference, addOrEditCourtCase, addOrEditCourtAppearance } = req.params
    const urlParameters = req.params as unknown as UrlParameters
    const fromCheckAnswers = req.query.fromCheckAnswers === 'true'

    const courtAppearance = this.courtAppearanceService.getSessionCourtAppearance(req.session, urlParameters)

    if (this.aggravatingFactorsService.getAggravatingOffenceQueue(req.session).length === 0)
      this.offenceService.setSessionOffences(req.session, nomsId, courtCaseReference, courtAppearance.offences)

    const allOffences = this.offenceService
      .getAllOffences(req.session, nomsId, courtCaseReference)
      .filter(offence => offence.sentence)

    const orderedOffences = orderOffences(allOffences)

    const consecutiveToSentenceDetails = await this.getConsecutiveToFromApi(req, urlParameters)
    const offenceCodes = Array.from(
      new Set(
        orderedOffences
          .map(offence => offence.offenceCode)
          .concat(consecutiveToSentenceDetails.sentences.map(consecutiveToDetails => consecutiveToDetails.offenceCode)),
      ),
    )

    const aggravatingOffenceFactorForm = req.flash('aggravatingOffenceFactorForm')[0] || {}

    const offenceMap = await this.manageOffencesService.getOffenceMap(
      offenceCodes,
      req.user.username,
      offencesToOffenceDescriptions(courtAppearance.offences, consecutiveToSentenceDetails.sentences),
    )

    const selectedChargeUuids = this.aggravatingFactorsService
      .getAggravatingOffenceQueue(req.session)
      .filter(entry => entry.processed)
      .map(entry => entry.chargeUuid)

    const hasAggravatingFactors = (offence: Offence) => (offence.aggravatingFactors?.length ?? 0) > 0

    const offences = fromCheckAnswers
      ? orderedOffences.filter(
          offence => !selectedChargeUuids.includes(offence.chargeUuid) && !hasAggravatingFactors(offence),
        )
      : orderedOffences.filter(offence => !hasAggravatingFactors(offence))

    let backLink = JourneyUrls.taskList(
      nomsId,
      addOrEditCourtCase,
      courtCaseReference,
      addOrEditCourtAppearance,
      appearanceReference,
    )

    if (fromCheckAnswers) {
      backLink = AggravatingFactorsJourneyUrls.checkAggravatingFactorsAnswers(
        nomsId,
        addOrEditCourtCase,
        courtCaseReference,
        addOrEditCourtAppearance,
        appearanceReference,
      )
    }

    return res.render('pages/offenceWithAggravatingFactors/select-offence-with-aggravating-factors', {
      nomsId,
      courtCaseReference,
      appearanceReference,
      addOrEditCourtCase,
      addOrEditCourtAppearance,
      aggravatingOffenceFactorForm,
      offences,
      offenceMap,
      fromCheckAnswers,
      selectedOffenceUuids: selectedChargeUuids,
      backLink,
      errors: req.flash('errors') || [],
    })
  }

  public submitSelectOffenceWithAggravatedFactors: RequestHandler = async (req, res): Promise<void> => {
    const { nomsId, courtCaseReference, appearanceReference, addOrEditCourtCase, addOrEditCourtAppearance } = req.params
    const fromCheckAnswers = req.query.fromCheckAnswers === 'true'
    const normalised = normaliseToArray(req.body.aggravatedOffenceUuids ?? req.body.aggravatedOffenceUuids)
    const offenceWithAggravatingFactorsForm = trimForm<OffenceWithAggravatingFactorsForm>({
      aggravatedOffenceUuids: normalised,
    } as unknown as Record<string, unknown>)

    const errors = this.aggravatingFactorsService.setAggravatingOffenceIds(
      req.session,
      offenceWithAggravatingFactorsForm,
    )
    if (errors.length > 0) {
      req.flash('errors', errors)
      req.flash('offenceWithAggravatingFactorsForm', { ...offenceWithAggravatingFactorsForm })
      return res.redirect(
        AggravatingFactorsJourneyUrls.selectOffenceWithAggravatingFactors(
          nomsId,
          addOrEditCourtCase,
          courtCaseReference,
          addOrEditCourtAppearance,
          appearanceReference,
          'true',
        ),
      )
    }
    const chargeUuid = this.aggravatingFactorsService.getNextUnprocessedAggravatingOffenceId(req.session, null)
    if (chargeUuid) {
      return res.redirect(
        AggravatingFactorsJourneyUrls.selectWhichAggravatingFactorsApply(
          nomsId,
          addOrEditCourtCase,
          courtCaseReference,
          addOrEditCourtAppearance,
          appearanceReference,
          chargeUuid,
          fromCheckAnswers ? 'true' : undefined,
        ),
      )
    }
    // No unprocessed offences — go to check answers
    return res.redirect(
      AggravatingFactorsJourneyUrls.checkAggravatingFactorsAnswers(
        nomsId,
        addOrEditCourtCase,
        courtCaseReference,
        addOrEditCourtAppearance,
        appearanceReference,
      ),
    )
  }

  public getSelectWhichAggravatingFactorsApply: RequestHandler = async (req, res): Promise<void> => {
    const {
      nomsId,
      courtCaseReference,
      appearanceReference,
      addOrEditCourtCase,
      addOrEditCourtAppearance,
      chargeUuid,
    } = req.params
    const urlParameters = req.params as unknown as UrlParameters

    const isEditing = req.query.isEditing === 'true'
    const returnTo = (req.query.returnTo as string) || undefined
    const fromCheckAnswers: string | undefined = req.query.fromCheckAnswers === 'true' && 'true'

    const selectWhichAggravatingFactorsForm = req.flash('selectWhichAggravatingFactorsForm')[0] || {}

    let backLink = AggravatingFactorsJourneyUrls.selectOffenceWithAggravatingFactors(
      nomsId,
      addOrEditCourtCase,
      courtCaseReference,
      addOrEditCourtAppearance,
      appearanceReference,
      undefined,
      fromCheckAnswers,
    )

    const queue = this.aggravatingFactorsService.getAggravatingOffenceQueue(req.session)
    const currentIndex = queue.findIndex(e => e.chargeUuid === chargeUuid)

    if (currentIndex > 0) {
      const previousChargeUuid = queue[currentIndex - 1]?.chargeUuid
      if (previousChargeUuid) {
        backLink = AggravatingFactorsJourneyUrls.selectWhichAggravatingFactorsApply(
          nomsId,
          addOrEditCourtCase,
          courtCaseReference,
          addOrEditCourtAppearance,
          appearanceReference,
          previousChargeUuid,
          fromCheckAnswers,
        )
      }
    }

    if (returnTo === 'editOffence') {
      backLink = `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseReference}/${addOrEditCourtAppearance}/${appearanceReference}/offences/${chargeUuid}/load-edit-offence`
    } else if (returnTo === 'checkAnswers') {
      backLink = AggravatingFactorsJourneyUrls.checkAggravatingFactorsAnswers(
        nomsId,
        addOrEditCourtCase,
        courtCaseReference,
        addOrEditCourtAppearance,
        appearanceReference,
      )
    } else if (isEditing) {
      backLink = AggravatingFactorsJourneyUrls.checkAggravatingFactorsAnswers(
        nomsId,
        addOrEditCourtCase,
        courtCaseReference,
        addOrEditCourtAppearance,
        appearanceReference,
        undefined,
        fromCheckAnswers,
      )
    }

    if (isEditing) {
      const offenceToEdit = this.courtAppearanceService
        .getSessionCourtAppearance(req.session, urlParameters)
        .offences.find(o => o.chargeUuid === chargeUuid)

      if (offenceToEdit) {
        this.offenceService.setSessionOffence(req.session, nomsId, courtCaseReference, offenceToEdit)
      }
    }

    const offence = this.offenceService.getSessionOffence(req.session, nomsId, courtCaseReference, chargeUuid)
    const offenceHint = await this.getOffenceHint(offence, req.user.username)
    const aggravatingFactorsOptions = await this.refDataService.getAllAggravatingFactors(req.user.username)
    const selectedFactors = offence?.aggravatingFactors?.map(f => f.code) || []

    return res.render('pages/offenceWithAggravatingFactors/select-which-aggravating-factors-apply', {
      nomsId,
      courtCaseReference,
      appearanceReference,
      addOrEditCourtCase,
      addOrEditCourtAppearance,
      offenceHint,
      chargeUuid,
      backLink,
      selectWhichAggravatingFactorsForm,
      selectedFactors,
      aggravatingFactorsOptions,
      isEditing,
      returnTo,
      errors: req.flash('errors') || [],
    })
  }

  public submitSelectWhichAggravatingFactorsApply: RequestHandler = async (req, res): Promise<void> => {
    const {
      nomsId,
      courtCaseReference,
      appearanceReference,
      addOrEditCourtCase,
      addOrEditCourtAppearance,
      chargeUuid,
    } = req.params
    const urlParameters = req.params as unknown as UrlParameters

    const isEditing = req.query.isEditing === 'true'
    const returnTo = (req.query.returnTo as string) || undefined

    const selected = Array.from(new Set(normaliseToArray(req.body.aggravatedFactors)))

    const selectWhichAggravatingFactorsForm = trimForm<SelectWhichAggravatingFactorsForm>({
      aggravatedFactors: selected,
    } as unknown as Record<string, unknown>)

    const errors = await this.aggravatingFactorsService.setAggravatingFactors(
      req.session,
      nomsId,
      courtCaseReference,
      selectWhichAggravatingFactorsForm,
      chargeUuid,
      isEditing,
      selected,
      this.isEditJourney(urlParameters),
      req.user.username,
    )

    if (errors.length > 0) {
      req.flash('errors', errors)
      req.flash('selectWhichAggravatingFactorsForm', { ...selectWhichAggravatingFactorsForm })

      let redirectUrl = AggravatingFactorsJourneyUrls.selectWhichAggravatingFactorsApply(
        nomsId,
        addOrEditCourtCase,
        courtCaseReference,
        addOrEditCourtAppearance,
        appearanceReference,
        chargeUuid,
        undefined,
        'true',
      )

      if (returnTo) redirectUrl += `&returnTo=${returnTo}`
      if (isEditing) redirectUrl += `&isEditing=true`

      return res.redirect(redirectUrl)
    }

    const nextChargeUuid = this.aggravatingFactorsService.getNextUnprocessedAggravatingOffenceId(
      req.session,
      chargeUuid,
    )

    if (!nextChargeUuid || isEditing) {
      if (returnTo === 'editOffence') {
        return res.redirect(
          `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseReference}/${addOrEditCourtAppearance}/${appearanceReference}/offences/${chargeUuid}/edit-offence?submitToEditOffence=true`,
        )
      }

      this.saveAllOffencesToAppearance(req.session, urlParameters)
      this.aggravatingFactorsService.clearAggravatingFactors(req.session)

      return res.redirect(
        AggravatingFactorsJourneyUrls.checkAggravatingFactorsAnswers(
          nomsId,
          addOrEditCourtCase,
          courtCaseReference,
          addOrEditCourtAppearance,
          appearanceReference,
        ),
      )
    }

    return res.redirect(
      AggravatingFactorsJourneyUrls.selectWhichAggravatingFactorsApply(
        nomsId,
        addOrEditCourtCase,
        courtCaseReference,
        addOrEditCourtAppearance,
        appearanceReference,
        nextChargeUuid,
      ),
    )
  }

  public getCheckAggravatingFactorsAnswers: RequestHandler = async (req, res): Promise<void> => {
    const { nomsId, courtCaseReference, appearanceReference, addOrEditCourtCase, addOrEditCourtAppearance } = req.params
    const urlParameters = req.params as unknown as UrlParameters

    const { offences } = this.courtAppearanceService.getSessionCourtAppearance(req.session, urlParameters)

    // Filter using correct unified logic
    const orderedOffences = orderOffences(offences.filter(o => (o.aggravatingFactors?.length ?? 0) > 0))

    const consecutiveToSentenceDetails = await this.getConsecutiveToFromApi(req, urlParameters)

    const sentenceTypeIds = Array.from(
      new Set(
        offences.filter(offence => offence.sentence?.sentenceTypeId).map(offence => offence.sentence?.sentenceTypeId),
      ),
    )
    const offenceCodes = Array.from(
      new Set(
        offences
          .map(offence => offence.offenceCode)
          .concat(consecutiveToSentenceDetails.sentences.map(consecutiveToDetails => consecutiveToDetails.offenceCode)),
      ),
    )
    const outcomeIds = Array.from(new Set(offences.map(offence => offence.outcomeUuid)))
    const courtIds = Array.from(
      new Set(
        consecutiveToSentenceDetails.sentences
          .map(consecutiveToDetails => consecutiveToDetails.courtCode)
          .concat(offences.map(offence => offence.mergedFromCase?.courtCode))
          .filter(courtId => courtId !== undefined && courtId !== null),
      ),
    )

    const [offenceMap, sentenceTypeMap, outcomeMap, courtMap] = await Promise.all([
      this.manageOffencesService.getOffenceMap(
        offenceCodes,
        req.user.username,
        offencesToOffenceDescriptions(offences, consecutiveToSentenceDetails.sentences),
      ),
      this.refDataService.getSentenceTypeMap(sentenceTypeIds, req.user.username),
      this.refDataService.getChargeOutcomeMap(outcomeIds, req.user.username),
      this.courtRegisterService.getCourtMap(courtIds, req.user.username),
    ])
    const consecutiveToSentenceMap = this.getConsecutiveToSentenceDetailsMap(
      offences,
      consecutiveToSentenceDetails,
      offenceMap,
      courtMap,
    )

    // Use SAME logic to determine "unprocessed"
    const unprocessedOffenceExists = offences.some(o => (o.aggravatingFactors?.length ?? 0) === 0)

    const orderedOffencesCount = orderedOffences.length

    let aggravatedFactorsText: string

    if (orderedOffencesCount === 0) {
      aggravatedFactorsText = 'There are no sentences with aggravating factors.'
    } else if (orderedOffencesCount === 1) {
      aggravatedFactorsText = 'There is 1 sentence with aggravating factors.'
    } else {
      aggravatedFactorsText = `There are ${orderedOffencesCount} sentences with aggravating factors.`
    }

    return res.render('pages/offenceWithAggravatingFactors/check-aggravating-factors-answers', {
      nomsId,
      courtCaseReference,
      appearanceReference,
      addOrEditCourtCase,
      addOrEditCourtAppearance,
      offences: orderedOffences,
      offenceMap,
      sentenceTypeMap,
      outcomeMap,
      consecutiveToSentenceMap,
      unprocessedOffenceExists,
      aggravatedFactorsText,
      errors: req.flash('errors') || [],
    })
  }

  public submitCheckAggravatingFactorsAnswers: RequestHandler = async (req, res): Promise<void> => {
    const { nomsId, courtCaseReference, appearanceReference, addOrEditCourtCase, addOrEditCourtAppearance } = req.params
    const urlParameters = req.params as unknown as UrlParameters
    const aggravatingFactorsFinishedAddingForm = trimForm<AggravatingFactorsFinishedAddingForm>(req.body)
    const errors = this.aggravatingFactorsService.checkFinishingAggravatingFactors(aggravatingFactorsFinishedAddingForm)
    if (errors.length > 0) {
      req.flash('errors', errors)
      return res.redirect(
        `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseReference}/${addOrEditCourtAppearance}/${appearanceReference}/aggravating-factors/check-aggravating-factors-answers?hasErrors=true`,
      )
    }

    const finishedAddingAggravatingFactors =
      aggravatingFactorsFinishedAddingForm.finishedAddingAggravatingFactors === 'true'

    this.courtAppearanceService.setAggravatingFactors(req.session, urlParameters, finishedAddingAggravatingFactors)
    return res.redirect(
      JourneyUrls.taskList(
        nomsId,
        addOrEditCourtCase,
        courtCaseReference,
        addOrEditCourtAppearance,
        appearanceReference,
      ),
    )
  }

  public getDeleteAggravatingFactor: RequestHandler = async (req, res): Promise<void> => {
    const {
      nomsId,
      courtCaseReference,
      appearanceReference,
      addOrEditCourtCase,
      addOrEditCourtAppearance,
      chargeUuid,
    } = req.params

    const offence = this.offenceService.getSessionOffence(req.session, nomsId, courtCaseReference, chargeUuid)

    const cancelLink = AggravatingFactorsJourneyUrls.checkAggravatingFactorsAnswers(
      nomsId,
      addOrEditCourtCase,
      courtCaseReference,
      addOrEditCourtAppearance,
      appearanceReference,
    )

    return res.render('pages/offenceWithAggravatingFactors/delete-aggravating-factor', {
      nomsId,
      courtCaseReference,
      appearanceReference,
      addOrEditCourtCase,
      addOrEditCourtAppearance,
      chargeUuid,
      offence,
      cancelLink,
      errors: req.flash('errors') || [],
    })
  }

  public submitDeleteAggravatingFactor: RequestHandler = async (req, res): Promise<void> => {
    const {
      nomsId,
      courtCaseReference,
      appearanceReference,
      addOrEditCourtCase,
      addOrEditCourtAppearance,
      chargeUuid,
    } = req.params
    const urlParameters = req.params as unknown as UrlParameters

    const offence = this.offenceService.getSessionOffence(req.session, nomsId, courtCaseReference, chargeUuid)
    if (offence) {
      this.offenceService.setSessionOffence(req.session, nomsId, courtCaseReference, {
        ...offence,
        aggravatingFactors: [],
      })
    }

    this.saveAllOffencesToAppearance(req.session, urlParameters)
    this.aggravatingFactorsService.clearAggravatingFactors(req.session)

    return res.redirect(
      AggravatingFactorsJourneyUrls.checkAggravatingFactorsAnswers(
        nomsId,
        addOrEditCourtCase,
        courtCaseReference,
        addOrEditCourtAppearance,
        appearanceReference,
      ),
    )
  }
}
