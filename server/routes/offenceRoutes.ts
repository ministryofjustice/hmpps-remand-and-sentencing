import { Request, RequestHandler } from 'express'
import type {
  OffenceAlternativePeriodLengthForm,
  OffenceConfirmOffenceForm,
  OffenceConvictionDateForm,
  OffenceCountNumberForm,
  OffenceFineAmountForm,
  OffenceFinishedAddingForm,
  OffenceOffenceCodeForm,
  OffenceOffenceDateForm,
  OffenceOffenceNameForm,
  OffenceOffenceOutcomeForm,
  OffenceSentenceServeTypeForm,
  OffenceSentenceTypeForm,
  MoreThanOneOffenceForm,
  ReviewOffencesForm,
  SentenceLengthForm,
  UpdateOffenceOutcomesForm,
  OffenceValueForm,
} from 'forms'
import type { Offence, UrlParameters } from 'models'
import dayjs from 'dayjs'
import { PERIOD_TYPE_PRIORITY } from '@ministryofjustice/hmpps-court-cases-release-dates-design/hmpps/@types'
import { isMonetaryValueOffence } from '@ministryofjustice/hmpps-court-cases-release-dates-design/hmpps/utils/utils'
import trimForm, { normaliseToArray } from '../utils/trim'
import OffenceService from '../services/offenceService'
import ManageOffencesService from '../services/manageOffencesService'
import CourtAppearanceService from '../services/courtAppearanceService'
import RemandAndSentencingService from '../services/remandAndSentencingService'
import {
  offenceToConsecutiveToDetails,
  sentenceConsecutiveToDetailsToConsecutiveToDetails,
  sentenceLengthToAlternativeSentenceLengthForm,
  sentenceLengthToSentenceLengthForm,
} from '../utils/mappingUtils'
import periodLengthTypeHeadings from '../resources/PeriodLengthTypeHeadings'
import sentenceTypePeriodLengths from '../resources/sentenceTypePeriodLengths'
import {
  allPeriodLengthTypesEntered,
  extractKeyValue,
  getNextPeriodLengthType,
  offencesToOffenceDescriptions,
  orderOffences,
  outcomeValueOrLegacy,
  sentenceTypeValueOrLegacy,
} from '../utils/utils'
import CalculateReleaseDatesService from '../services/calculateReleaseDatesService'
import CourtRegisterService from '../services/courtRegisterService'
import BaseRoutes from './baseRoutes'
import sentenceServeTypes from '../resources/sentenceServeTypes'
import InvalidatedFrom from '../resources/invalidatedFromTypes'
import OutcomeFlow from '../resources/outcomeFlowTypes'
import { SentenceConsecutiveToDetails, SentenceType } from '../@types/remandAndSentencingApi'
import RefDataService from '../services/refDataService'
import REPLACEMENT_OUTCOME_UUID, { BREACH_WARRANT_TYPES, NO_OFFENCE_VALUE } from '../utils/constants'
import JourneyUrls, { buildReturnUrlFromKey } from './data/JourneyUrls'
import AuditService, { Page } from '../services/auditService'
import { Offence as APIOffence } from '../@types/manageOffencesApi'
import OffenceJourneyUrls from './data/OffenceJourneyUrls'
import DocumentManagementService from '../services/documentManagementService'
import AppealsJourneyUrls from './data/AppealsJourneyUrls'
import BreachJourneyUrls from './data/BreachJourneyUrls'
import config from '../config'
import { SuccessNotificationEnum } from './data/SuccessNotificationTypes'

const multipleOutcomeQuestionPage = (backTo: string) =>
  backTo === 'updateOffenceOutcomes' ? 'outcome-to-multiple-offences' : 'more-than-one-offence-to-be-updated'

export default class OffenceRoutes extends BaseRoutes {
  constructor(
    offenceService: OffenceService,
    manageOffencesService: ManageOffencesService,
    courtAppearanceService: CourtAppearanceService,
    remandAndSentencingService: RemandAndSentencingService,
    auditService: AuditService,
    documentManagementService: DocumentManagementService,
    courtRegisterService: CourtRegisterService,
    private readonly calculateReleaseDatesService: CalculateReleaseDatesService,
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

  public validateSentenceTypeAccess: RequestHandler = async (req, res): Promise<void> => {
    const {
      nomsId,
      courtCaseReference,
      chargeUuid,
      addOrEditCourtCase,
      addOrEditCourtAppearance,
      appearanceReference,
    } = req.params
    const offence = this.offenceService.getSessionOffence(req.session, nomsId, courtCaseReference, chargeUuid)

    const offenceDateMissing = !(offence?.offenceEndDate ?? offence?.offenceStartDate)
    const convictionDateMissing = !offence.sentence?.convictionDate

    let errorMessage = ''
    const action = offence.sentence?.sentenceTypeId ? 'editing' : 'adding'

    if (offenceDateMissing) {
      errorMessage = `You must enter the offence date before ${action} a sentence type`
    } else if (convictionDateMissing) {
      errorMessage = `You must enter the conviction date before ${action} a sentence type`
    }

    if (errorMessage) {
      const errors = [
        {
          text: errorMessage,
        },
      ]
      req.flash('errors', errors)
      const editOffencePageUrl = JourneyUrls.editOffence(
        nomsId,
        addOrEditCourtCase,
        courtCaseReference,
        addOrEditCourtAppearance,
        appearanceReference,
        chargeUuid,
      )
      return res.redirect(editOffencePageUrl)
    }
    const sentenceTypePage = JourneyUrls.sentenceType(
      nomsId,
      addOrEditCourtCase,
      courtCaseReference,
      addOrEditCourtAppearance,
      appearanceReference,
      chargeUuid,
      true,
    )
    return res.redirect(sentenceTypePage)
  }

  public getOffenceDate: RequestHandler = async (req, res): Promise<void> => {
    const {
      nomsId,
      courtCaseReference,
      chargeUuid,
      appearanceReference,
      addOrEditCourtCase,
      addOrEditCourtAppearance,
    } = req.params
    const { submitToEditOffence, invalidatedFrom } = req.query
    const offenceDateForm = (req.flash('offenceDateForm')[0] || {}) as OffenceOffenceDateForm
    let offenceStartDateDay: number | string = offenceDateForm['offenceStartDate-day']
    let offenceStartDateMonth: number | string = offenceDateForm['offenceStartDate-month']
    let offenceStartDateYear: number | string = offenceDateForm['offenceStartDate-year']
    let offenceEndDateDay: number | string = offenceDateForm['offenceEndDate-day']
    let offenceEndDateMonth: number | string = offenceDateForm['offenceEndDate-month']
    let offenceEndDateYear: number | string = offenceDateForm['offenceEndDate-year']
    const offence = this.offenceService.getSessionOffence(req.session, nomsId, courtCaseReference, chargeUuid)

    if (offence.offenceStartDate && Object.keys(offenceDateForm).length === 0) {
      const offenceStartDate = new Date(offence.offenceStartDate)
      offenceStartDateDay = offenceStartDate.getDate()
      offenceStartDateMonth = offenceStartDate.getMonth() + 1
      offenceStartDateYear = offenceStartDate.getFullYear()
    }
    if (offence.offenceEndDate && Object.keys(offenceDateForm).length === 0) {
      const offenceEndDate = new Date(offence.offenceEndDate)
      offenceEndDateDay = offenceEndDate.getDate()
      offenceEndDateMonth = offenceEndDate.getMonth() + 1
      offenceEndDateYear = offenceEndDate.getFullYear()
    }
    let backLink = JourneyUrls.checkOffenceAnswers(
      nomsId,
      addOrEditCourtCase,
      courtCaseReference,
      addOrEditCourtAppearance,
      appearanceReference,
    )
    const { warrantType, offences } = this.courtAppearanceService.getSessionCourtAppearance(
      req.session,
      nomsId,
      appearanceReference,
    )
    const isFirstOffence = offences.length === 0
    const submitQuery = this.queryParametersToString(submitToEditOffence, invalidatedFrom)
    const offenceName = await this.getOffenceDescription(
      req,
      res,
      nomsId,
      courtCaseReference,
      offence.replacesOffenceUuid,
    )
    if (submitToEditOffence || invalidatedFrom) {
      backLink = `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseReference}/${addOrEditCourtAppearance}/${appearanceReference}/offences/${chargeUuid}/edit-offence?submitToEditOffence=${submitToEditOffence}`
    } else if (this.isRepeatJourney(addOrEditCourtCase, addOrEditCourtAppearance)) {
      if (warrantType === 'NON_SENTENCING') {
        backLink = JourneyUrls.reviewOffences(
          nomsId,
          addOrEditCourtCase,
          courtCaseReference,
          addOrEditCourtAppearance,
          appearanceReference,
        )
      } else if (warrantType === 'APPEAL' && offence.replacesOffenceUuid) {
        backLink = AppealsJourneyUrls.selectOffenceAppealOutcome({
          nomsId,
          addOrEditCourtCase,
          courtCaseReference,
          addOrEditCourtAppearance,
          appearanceReference,
          chargeUuid: offence.replacesOffenceUuid,
        })
      } else {
        backLink = JourneyUrls.updateOffenceOutcomes(
          nomsId,
          addOrEditCourtCase,
          courtCaseReference,
          addOrEditCourtAppearance,
          appearanceReference,
        )
      }
    } else if (this.isEditJourney(addOrEditCourtCase, addOrEditCourtAppearance)) {
      if (warrantType === 'NON_SENTENCING') {
        backLink = JourneyUrls.nonSentencingHearing(
          nomsId,
          addOrEditCourtCase,
          courtCaseReference,
          addOrEditCourtAppearance,
          appearanceReference,
        )
      } else if (warrantType === 'APPEAL' && offence.replacesOffenceUuid) {
        backLink = AppealsJourneyUrls.selectOffenceAppealOutcome({
          nomsId,
          addOrEditCourtCase,
          courtCaseReference,
          addOrEditCourtAppearance,
          appearanceReference,
          chargeUuid: offence.replacesOffenceUuid,
        })
      } else {
        backLink = JourneyUrls.sentencingHearing(
          nomsId,
          addOrEditCourtCase,
          courtCaseReference,
          addOrEditCourtAppearance,
          appearanceReference,
        )
      }
    } else if (isFirstOffence) {
      backLink = JourneyUrls.taskList(
        nomsId,
        addOrEditCourtCase,
        courtCaseReference,
        addOrEditCourtAppearance,
        appearanceReference,
      )
    }

    return res.render('pages/offence/offence-date', {
      nomsId,
      courtCaseReference,
      chargeUuid,
      appearanceReference,
      addOrEditCourtCase,
      addOrEditCourtAppearance,
      offenceStartDateDay,
      offenceStartDateMonth,
      offenceStartDateYear,
      offenceEndDateDay,
      offenceEndDateMonth,
      offenceEndDateYear,
      submitToEditOffence,
      isAddOffences: this.isAddJourney(addOrEditCourtCase, addOrEditCourtAppearance),
      isFirstOffence,
      errors: req.flash('errors') || [],
      backLink,
      submitQuery,
      offenceName,
    })
  }

  public submitOffenceDate: RequestHandler = async (req, res): Promise<void> => {
    const {
      nomsId,
      courtCaseReference,
      chargeUuid,
      appearanceReference,
      addOrEditCourtCase,
      addOrEditCourtAppearance,
    } = req.params
    const { submitToEditOffence, invalidatedFrom } = req.query
    const submitQuery = this.queryParametersToString(submitToEditOffence, invalidatedFrom)
    const offenceDateForm = trimForm<OffenceOffenceDateForm>(req.body)
    const errors = this.offenceService.setOffenceDates(
      req.session,
      nomsId,
      courtCaseReference,
      offenceDateForm,
      this.courtAppearanceService.getWarrantDate(req.session, nomsId, appearanceReference),
      this.courtAppearanceService.getOverallConvictionDate(req.session, nomsId, appearanceReference),
      chargeUuid,
    )
    if (errors.length > 0) {
      req.flash('errors', errors)
      req.flash('offenceDateForm', { ...offenceDateForm })
      return res.redirect(
        `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseReference}/${addOrEditCourtAppearance}/${appearanceReference}/offences/${chargeUuid}/offence-date${submitQuery.length > 0 ? `${submitQuery}&hasErrors=true` : '?hasErrors=true'}`,
      )
    }
    if (submitToEditOffence) {
      const offence = this.offenceService.getSessionOffence(req.session, nomsId, courtCaseReference, chargeUuid)
      const hasInvalidatedOffence = await this.courtAppearanceService.checkOffenceDatesHaveInvalidatedOffence(
        req.session,
        nomsId,
        chargeUuid,
        offence,
        res.locals.prisoner.dateOfBirth,
        req.user.username,
        appearanceReference,
      )
      if (hasInvalidatedOffence) {
        this.offenceService.invalidateFromOffenceDate(req.session, nomsId, courtCaseReference, chargeUuid)
        return res.redirect(
          `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseReference}/${addOrEditCourtAppearance}/${appearanceReference}/offences/${chargeUuid}/sentence-type?invalidatedFrom=${InvalidatedFrom.OFFENCE_DATE}`,
        )
      }
      return res.redirect(
        `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseReference}/${addOrEditCourtAppearance}/${appearanceReference}/offences/${chargeUuid}/edit-offence?submitToEditOffence=true`,
      )
    }
    return res.redirect(
      `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseReference}/${addOrEditCourtAppearance}/${appearanceReference}/offences/${chargeUuid}/offence-code`,
    )
  }

  public loadUpdateOffenceOutcome: RequestHandler = async (req, res): Promise<void> => {
    const {
      nomsId,
      courtCaseReference,
      chargeUuid,
      appearanceReference,
      addOrEditCourtCase,
      addOrEditCourtAppearance,
    } = req.params
    const { backTo, bulkOffenceTobeUpdated } = req.query as { backTo: string; bulkOffenceTobeUpdated: string }

    if (bulkOffenceTobeUpdated === 'true') {
      return res.redirect(
        `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseReference}/${addOrEditCourtAppearance}/${appearanceReference}/offences/${chargeUuid}/more-than-one-offence-to-be-updated?backTo=${backTo}`,
      )
    }
    return res.redirect(
      `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseReference}/${addOrEditCourtAppearance}/${appearanceReference}/offences/${chargeUuid}/update-offence-outcome?backTo=${backTo}`,
    )
  }

  private canUseMultipleOutcomePages(req: Request): boolean {
    const { nomsId, appearanceReference } = req.params
    const isSentencing =
      this.courtAppearanceService.getWarrantType(req.session, nomsId, appearanceReference) === 'SENTENCING'
    if (isSentencing) {
      return req.query.backTo === 'updateOffenceOutcomes' && config.featureToggles.applyOutcomeToMultipleOffences
    }
    return req.query.backTo !== 'updateOffenceOutcomes'
  }

  public loadUpdateOffenceSentence: RequestHandler = async (req, res): Promise<void> => {
    const {
      nomsId,
      courtCaseReference,
      chargeUuid,
      appearanceReference,
      addOrEditCourtCase,
      addOrEditCourtAppearance,
    } = req.params
    const returnUrl = JourneyUrls.updateOffenceOutcomes(
      nomsId,
      addOrEditCourtCase,
      courtCaseReference,
      addOrEditCourtAppearance,
      appearanceReference,
    )
    const offence = this.courtAppearanceService.getOffence(req.session, nomsId, chargeUuid, appearanceReference)
    if (
      !config.featureToggles.applyOutcomeToMultipleOffences ||
      this.courtAppearanceService.getWarrantType(req.session, nomsId, appearanceReference) !== 'SENTENCING' ||
      !offence?.updatedOutcome ||
      !offence.sentence
    ) {
      return res.redirect(returnUrl)
    }
    const outcome = await this.refDataService.getChargeOutcomeById(offence.outcomeUuid, req.user.username)
    if (outcome.outcomeType !== 'SENTENCING') {
      return res.redirect(returnUrl)
    }
    this.offenceService.clearAllOffences(req.session, nomsId, courtCaseReference)
    this.offenceService.setSessionOffence(req.session, nomsId, courtCaseReference, structuredClone(offence))
    this.offenceService.setSentenceReturnUrlKey(
      req.session,
      nomsId,
      courtCaseReference,
      chargeUuid,
      'updateOffenceOutcomes',
    )
    return res.redirect(
      `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseReference}/${addOrEditCourtAppearance}/${appearanceReference}/offences/${chargeUuid}/count-number`,
    )
  }

  public getMoreThanOneOffenceToBeUpdated: RequestHandler = async (req, res): Promise<void> => {
    const {
      nomsId,
      courtCaseReference,
      chargeUuid,
      appearanceReference,
      addOrEditCourtCase,
      addOrEditCourtAppearance,
    } = req.params
    const { backTo } = req.query as { backTo: string }
    this.offenceService.clearOutcomeUpdateChargeUuids(req.session)
    if (!this.canUseMultipleOutcomePages(req)) {
      return res.redirect(
        `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseReference}/${addOrEditCourtAppearance}/${appearanceReference}/offences/${chargeUuid}/update-offence-outcome?backTo=${backTo}`,
      )
    }
    const backLink = buildReturnUrlFromKey(
      backTo,
      nomsId,
      addOrEditCourtCase,
      courtCaseReference,
      addOrEditCourtAppearance,
      appearanceReference,
      chargeUuid,
    )
    return res.render('pages/offence/outcome-apply-to-more-than-one-offence', {
      nomsId,
      courtCaseReference,
      chargeUuid,
      appearanceReference,
      addOrEditCourtCase,
      addOrEditCourtAppearance,
      backLink,
      backTo,
      errors: req.flash('errors') || [],
    })
  }

  public submitMoreThanOneOffenceToBeUpdated: RequestHandler = async (req, res): Promise<void> => {
    const {
      nomsId,
      courtCaseReference,
      chargeUuid,
      appearanceReference,
      addOrEditCourtCase,
      addOrEditCourtAppearance,
    } = req.params
    const { backTo } = req.query as { backTo: string }

    if (!this.canUseMultipleOutcomePages(req)) {
      this.offenceService.clearOutcomeUpdateChargeUuids(req.session)
      return res.redirect(
        `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseReference}/${addOrEditCourtAppearance}/${appearanceReference}/offences/${chargeUuid}/update-offence-outcome?backTo=${backTo}`,
      )
    }
    const moreThanOneOffenceForm = trimForm<MoreThanOneOffenceForm>(req.body)

    const errors = this.offenceService.validateMoreThanOneOffenceForm(moreThanOneOffenceForm)

    if (errors.length > 0) {
      req.flash('errors', errors)
      return res.redirect(req.originalUrl)
    }

    if (moreThanOneOffenceForm.moreThanOneOffence === 'true') {
      return res.redirect(
        `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseReference}/${addOrEditCourtAppearance}/${appearanceReference}/offences/${chargeUuid}/which-offences-outcome-applies-to?backTo=${backTo}`,
      )
    }
    this.offenceService.clearOutcomeUpdateChargeUuids(req.session)
    return res.redirect(
      `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseReference}/${addOrEditCourtAppearance}/${appearanceReference}/offences/${chargeUuid}/update-offence-outcome?backTo=${backTo}&outcomeFlow=${OutcomeFlow.MORE_THAN_ONE_OFFENCE}`,
    )
  }

  public getWhichOffencesOutcomeAppliesTo: RequestHandler = async (req, res): Promise<void> => {
    const {
      nomsId,
      courtCaseReference,
      chargeUuid,
      appearanceReference,
      addOrEditCourtCase,
      addOrEditCourtAppearance,
    } = req.params
    const { backTo } = req.query as { backTo: string }
    if (!this.canUseMultipleOutcomePages(req)) {
      this.offenceService.clearOutcomeUpdateChargeUuids(req.session)
      return res.redirect(
        `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseReference}/${addOrEditCourtAppearance}/${appearanceReference}/offences/${chargeUuid}/update-offence-outcome?backTo=${backTo}`,
      )
    }
    const backLink = `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseReference}/${addOrEditCourtAppearance}/${appearanceReference}/offences/${chargeUuid}/${multipleOutcomeQuestionPage(backTo)}?backTo=${backTo}`

    const courtAppearance = this.courtAppearanceService.getSessionCourtAppearance(
      req.session,
      nomsId,
      appearanceReference,
    )
    const remainingOffences = courtAppearance.offences.filter(
      offence => !(offence.outcomeUuid && offence.updatedOutcome) && offence.chargeUuid !== chargeUuid,
    )
    const selectedOffence = courtAppearance.offences.find(offence => offence.chargeUuid === chargeUuid)
    const offencesToUpdate = [selectedOffence, ...orderOffences(remainingOffences)]
    const selectedChargeUuids = this.offenceService.getOutcomeUpdateChargeUuids(req.session)

    return res.render('pages/offence/which-offences-outcome-applies-to', {
      nomsId,
      courtCaseReference,
      chargeUuid,
      appearanceReference,
      addOrEditCourtCase,
      addOrEditCourtAppearance,
      backLink,
      backTo,
      offencesToUpdate,
      selectedChargeUuids,
      errors: req.flash('errors') || [],
    })
  }

  public submitWhichOffencesOutcomeAppliesTo: RequestHandler = async (req, res): Promise<void> => {
    const {
      nomsId,
      courtCaseReference,
      chargeUuid,
      appearanceReference,
      addOrEditCourtCase,
      addOrEditCourtAppearance,
    } = req.params
    const { backTo } = req.query as { backTo: string }
    if (!this.canUseMultipleOutcomePages(req)) {
      this.offenceService.clearOutcomeUpdateChargeUuids(req.session)
      return res.redirect(
        `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseReference}/${addOrEditCourtAppearance}/${appearanceReference}/offences/${chargeUuid}/update-offence-outcome?backTo=${backTo}`,
      )
    }
    const selectedChargeUuids = Array.from(new Set(normaliseToArray(req.body.offenceChargeUuids)))
    if (backTo === 'updateOffenceOutcomes') {
      const courtAppearance = this.courtAppearanceService.getSessionCourtAppearance(
        req.session,
        nomsId,
        appearanceReference,
      )
      const eligibleChargeUuids = new Set(
        courtAppearance.offences.filter(offence => !offence.updatedOutcome).map(offence => offence.chargeUuid),
      )
      if (
        !selectedChargeUuids.includes(chargeUuid) ||
        selectedChargeUuids.some(uuid => !eligibleChargeUuids.has(uuid))
      ) {
        req.flash('errors', [{ text: 'Select valid offences to update', href: '#offenceChargeUuids' }])
        return res.redirect(
          `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseReference}/${addOrEditCourtAppearance}/${appearanceReference}/offences/${chargeUuid}/which-offences-outcome-applies-to?backTo=${backTo}`,
        )
      }
    }

    if (selectedChargeUuids.length > 1 || backTo === 'updateOffenceOutcomes') {
      this.offenceService.setOutcomeUpdateChargeUuids(req.session, selectedChargeUuids)
    } else {
      this.offenceService.clearOutcomeUpdateChargeUuids(req.session)
    }

    return res.redirect(
      `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseReference}/${addOrEditCourtAppearance}/${appearanceReference}/offences/${chargeUuid}/update-offence-outcome?backTo=${backTo}&outcomeFlow=${OutcomeFlow.WHICH_OFFENCES}`,
    )
  }

  public getUpdateOffenceOutcome: RequestHandler = async (req, res): Promise<void> => {
    const {
      nomsId,
      courtCaseReference,
      chargeUuid, // The charge UUID of the offence being updated
      appearanceReference,
      addOrEditCourtCase,
      addOrEditCourtAppearance,
    } = req.params
    const {
      submitToEditOffence,
      backTo,
      outcomeFlow: requestedOutcomeFlow,
    } = req.query as {
      submitToEditOffence: string
      backTo: string
      outcomeFlow: OutcomeFlow
    }
    const outcomeFlow =
      backTo === 'updateOffenceOutcomes' && !config.featureToggles.applyOutcomeToMultipleOffences
        ? undefined
        : requestedOutcomeFlow
    if (
      (backTo === 'updateOffenceOutcomes' ||
        this.courtAppearanceService.getWarrantType(req.session, nomsId, appearanceReference) === 'SENTENCING') &&
      !this.canUseMultipleOutcomePages(req)
    ) {
      this.offenceService.clearOutcomeUpdateChargeUuids(req.session)
    }
    if (backTo === 'updateOffenceOutcomes' && outcomeFlow !== OutcomeFlow.WHICH_OFFENCES) {
      this.offenceService.clearOutcomeUpdateChargeUuids(req.session)
    }
    const isMultipleOffences = this.offenceService.getOutcomeUpdateChargeUuids(req.session).length > 1

    let offence = this.offenceService.getSessionOffence(req.session, nomsId, courtCaseReference, chargeUuid)
    if (
      (Object.keys(offence).length === 1 && Object.keys(offence).includes('chargeUuid')) ||
      offence.chargeUuid !== chargeUuid
    ) {
      this.offenceService.clearAllOffences(req.session, nomsId, courtCaseReference)
      const existingOffence = this.courtAppearanceService.getOffence(
        req.session,
        nomsId,
        chargeUuid,
        appearanceReference,
      )
      const offenceToUpdate =
        backTo === 'updateOffenceOutcomes' && config.featureToggles.applyOutcomeToMultipleOffences
          ? structuredClone(existingOffence)
          : existingOffence
      delete offenceToUpdate.outcomeUuid
      this.offenceService.setSessionOffence(req.session, nomsId, courtCaseReference, offenceToUpdate)
      offence = offenceToUpdate
    }
    let offenceOutcomeForm = (req.flash('offenceOutcomeForm')[0] || {}) as OffenceOffenceOutcomeForm
    if (Object.keys(offenceOutcomeForm).length === 0) {
      offenceOutcomeForm = {
        offenceOutcome: offence.outcomeUuid,
      }
    }
    const courtAppearance = this.courtAppearanceService.getSessionCourtAppearance(
      req.session,
      nomsId,
      appearanceReference,
    )

    const [primaryNonCustodialOutcomes, offenceHint] = await Promise.all([
      this.refDataService.getPrimaryNonCustodialChargeOutcomes(
        courtAppearance.appearanceOutcomeUuid,
        courtAppearance.warrantType,
        req.user.username,
        Boolean(offence.replacesOffenceUuid),
      ),
      isMultipleOffences ? undefined : this.getOffenceHint(offence, req.user.username),
    ])

    let backLink: string
    if (isMultipleOffences || outcomeFlow === OutcomeFlow.WHICH_OFFENCES) {
      backLink = `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseReference}/${addOrEditCourtAppearance}/${appearanceReference}/offences/${chargeUuid}/which-offences-outcome-applies-to?backTo=${backTo}`
    } else if (outcomeFlow === OutcomeFlow.MORE_THAN_ONE_OFFENCE) {
      backLink = `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseReference}/${addOrEditCourtAppearance}/${appearanceReference}/offences/${chargeUuid}/${multipleOutcomeQuestionPage(backTo)}?backTo=${backTo}`
    } else {
      backLink = buildReturnUrlFromKey(
        backTo,
        nomsId,
        addOrEditCourtCase,
        courtCaseReference,
        addOrEditCourtAppearance,
        appearanceReference,
        chargeUuid,
      )
    }

    return res.render('pages/offence/update-outcome', {
      nomsId,
      courtCaseReference,
      chargeUuid,
      appearanceReference,
      addOrEditCourtCase,
      addOrEditCourtAppearance,
      errors: req.flash('errors') || [],
      backLink,
      primaryOutcomes: primaryNonCustodialOutcomes.primaryOutcomes,
      nonCustodialOutcomes: primaryNonCustodialOutcomes.nonCustodialOutcomes,
      offenceHint,
      isMultipleOffences,
      offence,
      submitToEditOffence,
      backTo,
      outcomeFlow,
      offenceOutcomeForm,
    })
  }

  public submitUpdateOffenceOutcome: RequestHandler = async (req, res): Promise<void> => {
    const {
      nomsId,
      courtCaseReference,
      chargeUuid,
      appearanceReference,
      addOrEditCourtCase,
      addOrEditCourtAppearance,
    } = req.params
    const { submitToEditOffence, backTo, outcomeFlow: requestedOutcomeFlow } = req.query
    const outcomeFlow =
      backTo === 'updateOffenceOutcomes' && !config.featureToggles.applyOutcomeToMultipleOffences
        ? undefined
        : requestedOutcomeFlow

    const offenceOutcomeForm = trimForm<OffenceOffenceOutcomeForm>(req.body)
    if (
      (backTo === 'updateOffenceOutcomes' ||
        this.courtAppearanceService.getWarrantType(req.session, nomsId, appearanceReference) === 'SENTENCING') &&
      !this.canUseMultipleOutcomePages(req)
    ) {
      this.offenceService.clearOutcomeUpdateChargeUuids(req.session)
    }
    if (backTo === 'updateOffenceOutcomes' && outcomeFlow !== OutcomeFlow.WHICH_OFFENCES) {
      this.offenceService.clearOutcomeUpdateChargeUuids(req.session)
    }
    const outcomeUpdateChargeUuids = this.offenceService.getOutcomeUpdateChargeUuids(req.session)
    const isMultipleOffences = outcomeUpdateChargeUuids.length > 1
    const isSentencingBulkUpdate =
      backTo === 'updateOffenceOutcomes' &&
      config.featureToggles.applyOutcomeToMultipleOffences &&
      outcomeFlow === OutcomeFlow.WHICH_OFFENCES &&
      outcomeUpdateChargeUuids.length > 0

    if (
      backTo === 'updateOffenceOutcomes' &&
      config.featureToggles.applyOutcomeToMultipleOffences &&
      outcomeFlow === OutcomeFlow.WHICH_OFFENCES &&
      outcomeUpdateChargeUuids.length === 0
    ) {
      req.flash('errors', [{ text: 'Select valid offences to update', href: '#offenceChargeUuids' }])
      return res.redirect(
        `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseReference}/${addOrEditCourtAppearance}/${appearanceReference}/offences/${chargeUuid}/which-offences-outcome-applies-to?backTo=${backTo}`,
      )
    }
    if (isSentencingBulkUpdate) {
      const courtAppearance = this.courtAppearanceService.getSessionCourtAppearance(
        req.session,
        nomsId,
        appearanceReference,
      )
      const eligibleChargeUuids = new Set(
        courtAppearance.offences.filter(offence => !offence.updatedOutcome).map(offence => offence.chargeUuid),
      )
      if (
        !outcomeUpdateChargeUuids.includes(chargeUuid) ||
        outcomeUpdateChargeUuids.some(uuid => !eligibleChargeUuids.has(uuid))
      ) {
        this.offenceService.clearOutcomeUpdateChargeUuids(req.session)
        req.flash('errors', [{ text: 'Select valid offences to update', href: '#offenceChargeUuids' }])
        return res.redirect(
          `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseReference}/${addOrEditCourtAppearance}/${appearanceReference}/offences/${chargeUuid}/which-offences-outcome-applies-to?backTo=${backTo}`,
        )
      }
    }
    const { errors, outcome } = await this.offenceService.updateOffenceOutcome(
      req.session,
      nomsId,
      courtCaseReference,
      offenceOutcomeForm,
      chargeUuid,
      req.user.username,
    )

    if (errors.length > 0) {
      req.flash('errors', errors)
      req.flash('offenceOutcomeForm', { ...offenceOutcomeForm })
      return res.redirect(
        `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseReference}/${addOrEditCourtAppearance}/${appearanceReference}/offences/${chargeUuid}/update-offence-outcome?hasErrors=true&backTo=${backTo}${submitToEditOffence ? '&submitToEditOffence=true' : ''}${outcomeFlow ? `&outcomeFlow=${outcomeFlow}` : ''}`,
      )
    }

    if ((isMultipleOffences && backTo !== 'updateOffenceOutcomes') || isSentencingBulkUpdate) {
      const otherChargeUuids = outcomeUpdateChargeUuids.filter(uuid => uuid && uuid !== chargeUuid)
      otherChargeUuids.forEach(otherChargeUuid => {
        const existingOffence = this.courtAppearanceService.getOffence(
          req.session,
          nomsId,
          otherChargeUuid,
          appearanceReference,
        )
        this.offenceService.setSessionOffence(
          req.session,
          nomsId,
          courtCaseReference,
          backTo === 'updateOffenceOutcomes' ? structuredClone(existingOffence) : existingOffence,
        )
      })
      await Promise.all(
        otherChargeUuids.map(otherChargeUuid =>
          this.offenceService.updateOffenceOutcome(
            req.session,
            nomsId,
            courtCaseReference,
            offenceOutcomeForm,
            otherChargeUuid,
            req.user.username,
          ),
        ),
      )
      if (isSentencingBulkUpdate && outcome.outcomeType === 'SENTENCING') {
        outcomeUpdateChargeUuids.forEach(uuid =>
          this.offenceService.setSentenceReturnUrlKey(
            req.session,
            nomsId,
            courtCaseReference,
            uuid,
            'updateOffenceOutcomes',
          ),
        )
      }
      this.saveAllOffencesToAppearance(req.session, nomsId, appearanceReference, courtCaseReference)
      this.offenceService.clearOutcomeUpdateChargeUuids(req.session)
      if (isSentencingBulkUpdate) {
        return res.redirect(
          JourneyUrls.updateOffenceOutcomes(
            nomsId,
            addOrEditCourtCase,
            courtCaseReference,
            addOrEditCourtAppearance,
            appearanceReference,
          ),
        )
      }
      return res.redirect(
        JourneyUrls.reviewOffences(
          nomsId,
          addOrEditCourtCase,
          courtCaseReference,
          addOrEditCourtAppearance,
          appearanceReference,
        ),
      )
    }

    if (offenceOutcomeForm.offenceOutcome === REPLACEMENT_OUTCOME_UUID) {
      return this.initiateOffenceReplacement(
        req,
        nomsId,
        courtCaseReference,
        chargeUuid,
        res,
        addOrEditCourtCase,
        addOrEditCourtAppearance,
        appearanceReference,
      )
    }

    if (submitToEditOffence) {
      this.offenceService.setOnFinishGoToEdit(req.session, nomsId, courtCaseReference, chargeUuid)
    }

    if (outcome.outcomeType === 'SENTENCING') {
      this.offenceService.setSentenceReturnUrlKey(
        req.session,
        nomsId,
        courtCaseReference,
        chargeUuid,
        'updateOffenceOutcome',
      )
      return res.redirect(
        `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseReference}/${addOrEditCourtAppearance}/${appearanceReference}/offences/${chargeUuid}/count-number`,
      )
    }
    const sessionOffence = this.offenceService.getSessionOffence(req.session, nomsId, courtCaseReference, chargeUuid)
    this.saveAllOffencesToAppearance(req.session, nomsId, appearanceReference, courtCaseReference, sessionOffence)

    const warrantType = this.courtAppearanceService.getWarrantType(req.session, nomsId, appearanceReference)
    if (warrantType === 'SENTENCING') {
      return res.redirect(
        `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseReference}/${addOrEditCourtAppearance}/${appearanceReference}/update-offence-outcomes?backTo=OUTCOME&chargeUuid=${chargeUuid}`,
      )
    }
    return res.redirect(
      JourneyUrls.reviewOffences(
        nomsId,
        addOrEditCourtCase,
        courtCaseReference,
        addOrEditCourtAppearance,
        appearanceReference,
      ),
    )
  }

  public getOffenceOutcome: RequestHandler = async (req, res): Promise<void> => {
    const {
      nomsId,
      courtCaseReference,
      chargeUuid,
      appearanceReference,
      addOrEditCourtCase,
      addOrEditCourtAppearance,
    } = req.params
    const { submitToEditOffence } = req.query
    let offenceOutcomeForm = (req.flash('offenceOutcomeForm')[0] || {}) as OffenceOffenceOutcomeForm
    const offence = this.offenceService.getSessionOffence(req.session, nomsId, courtCaseReference, chargeUuid)
    if (Object.keys(offenceOutcomeForm).length === 0) {
      offenceOutcomeForm = {
        offenceOutcome: offence.outcomeUuid,
      }
    }

    const warrantType: string = this.courtAppearanceService.getWarrantType(req.session, nomsId, appearanceReference)
    const outcomeUuid = this.courtAppearanceService.getAppearanceOutcomeUuid(req.session, nomsId, appearanceReference)
    const [primaryNonCustodialOutcomes, offenceHint] = await Promise.all([
      this.refDataService.getPrimaryNonCustodialChargeOutcomes(
        outcomeUuid,
        warrantType,
        req.user.username,
        Boolean(offence.replacesOffenceUuid),
      ),
      this.getOffenceHint(offence, req.user.username),
    ])

    let legacyCaseOutcome
    if (
      offence.outcomeUuid &&
      !primaryNonCustodialOutcomes.allOutcomes.map(outcome => outcome.outcomeUuid).includes(offence.outcomeUuid)
    ) {
      const outcome = await this.refDataService.getChargeOutcomeById(offence.outcomeUuid, req.user.username)
      legacyCaseOutcome = outcome.outcomeName
    } else if (!offence.outcomeUuid && submitToEditOffence) {
      legacyCaseOutcome = outcomeValueOrLegacy(undefined, offence.legacyData)
    }

    let backLink = `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseReference}/${addOrEditCourtAppearance}/${appearanceReference}/offences/${chargeUuid}/confirm-offence-code`
    if (submitToEditOffence || offence.onFinishGoToEdit === true) {
      backLink = `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseReference}/${addOrEditCourtAppearance}/${appearanceReference}/offences/${chargeUuid}/edit-offence?submitToEditOffence=${submitToEditOffence}`
    } else if (this.isRepeatJourney(addOrEditCourtCase, addOrEditCourtAppearance) && !offence.replacesOffenceUuid) {
      if (warrantType === 'SENTENCING') {
        backLink = JourneyUrls.updateOffenceOutcomes(
          nomsId,
          addOrEditCourtCase,
          courtCaseReference,
          addOrEditCourtAppearance,
          appearanceReference,
        )
      } else {
        backLink = JourneyUrls.reviewOffences(
          nomsId,
          addOrEditCourtCase,
          courtCaseReference,
          addOrEditCourtAppearance,
          appearanceReference,
        )
      }
    }

    return res.render('pages/offence/offence-outcome', {
      nomsId,
      courtCaseReference,
      offenceOutcomeForm,
      chargeUuid,
      appearanceReference,
      addOrEditCourtCase,
      addOrEditCourtAppearance,
      submitToEditOffence,
      errors: req.flash('errors') || [],
      backLink,
      primaryOutcomes: primaryNonCustodialOutcomes.primaryOutcomes,
      nonCustodialOutcomes: primaryNonCustodialOutcomes.nonCustodialOutcomes,
      legacyCaseOutcome,
      offenceHint,
      isAddOffences: this.isAddJourney(addOrEditCourtCase, addOrEditCourtAppearance),
    })
  }

  public submitOffenceOutcome: RequestHandler = async (req, res): Promise<void> => {
    const {
      nomsId,
      courtCaseReference,
      chargeUuid,
      appearanceReference,
      addOrEditCourtCase,
      addOrEditCourtAppearance,
    } = req.params
    const { submitToEditOffence } = req.query
    const offenceOutcomeForm = trimForm<OffenceOffenceOutcomeForm>(req.body)
    const isEditingExistingOffence =
      this.isEditJourney(addOrEditCourtCase, addOrEditCourtAppearance) ||
      this.isRepeatJourney(addOrEditCourtCase, addOrEditCourtAppearance) ||
      submitToEditOffence
    const existingOffence = this.courtAppearanceService.getOffence(
      req.session,
      nomsId,
      chargeUuid,
      appearanceReference,
    ) ?? { chargeUuid: crypto.randomUUID() }
    const sentenceUuidsInChain = this.courtAppearanceService.getSentenceUuidsInChain(
      req.session,
      nomsId,
      appearanceReference,
      chargeUuid,
    )

    const { errors, outcome, hasSentencesAfter } = await this.offenceService.setOffenceOutcome(
      req.session,
      nomsId,
      courtCaseReference,
      offenceOutcomeForm,
      sentenceUuidsInChain,
      req.user.username,
      chargeUuid,
    )

    if (errors.length > 0) {
      req.flash('errors', errors)
      req.flash('offenceOutcomeForm', { ...offenceOutcomeForm })
      return res.redirect(
        `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseReference}/${addOrEditCourtAppearance}/${appearanceReference}/offences/${chargeUuid}/offence-outcome?hasErrors=true${submitToEditOffence ? '&submitToEditOffence=true' : ''}`,
      )
    }

    if (isEditingExistingOffence && offenceOutcomeForm.offenceOutcome === REPLACEMENT_OUTCOME_UUID) {
      return this.initiateOffenceReplacement(
        req,
        nomsId,
        courtCaseReference,
        chargeUuid,
        res,
        addOrEditCourtCase,
        addOrEditCourtAppearance,
        appearanceReference,
      )
    }

    if (hasSentencesAfter) {
      return res.redirect(
        `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseReference}/${addOrEditCourtAppearance}/${appearanceReference}/sentencing/offences/${chargeUuid}/cannot-remove-sentence-outcome`,
      )
    }

    const potentialOffence = this.offenceService.getSessionOffence(req.session, nomsId, courtCaseReference, chargeUuid)

    if (submitToEditOffence) {
      if (outcome.outcomeType === 'SENTENCING' && !existingOffence.sentence && !potentialOffence.sentence) {
        this.offenceService.setOnFinishGoToEdit(req.session, nomsId, courtCaseReference, chargeUuid)
        return res.redirect(
          `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseReference}/${addOrEditCourtAppearance}/${appearanceReference}/offences/${chargeUuid}/count-number`,
        )
      }
      return res.redirect(
        `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseReference}/${addOrEditCourtAppearance}/${appearanceReference}/offences/${chargeUuid}/edit-offence?submitToEditOffence=true`,
      )
    }
    if (config.featureToggles.chargeValue && isMonetaryValueOffence(potentialOffence.offenceCode)) {
      return res.redirect(
        OffenceJourneyUrls.offenceValue(
          nomsId,
          addOrEditCourtCase,
          courtCaseReference,
          addOrEditCourtAppearance,
          appearanceReference,
          chargeUuid,
        ),
      )
    }
    if (outcome.outcomeType === 'SENTENCING') {
      return res.redirect(
        `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseReference}/${addOrEditCourtAppearance}/${appearanceReference}/offences/${chargeUuid}/count-number`,
      )
    }
    return this.saveSessionOffenceInAppearance(
      req,
      res,
      nomsId,
      addOrEditCourtCase,
      courtCaseReference,
      addOrEditCourtAppearance,
      appearanceReference,
      chargeUuid,
    )
  }

  public getCountNumber: RequestHandler = async (req, res): Promise<void> => {
    const {
      nomsId,
      courtCaseReference,
      chargeUuid,
      appearanceReference,
      addOrEditCourtCase,
      addOrEditCourtAppearance,
    } = req.params
    const { submitToEditOffence } = req.query
    let countNumberForm = (req.flash('countNumberForm')[0] || {}) as OffenceCountNumberForm
    const offence = this.offenceService.getSessionOffence(req.session, nomsId, courtCaseReference, chargeUuid)
    if (Object.keys(countNumberForm).length === 0) {
      const { countNumber, hasCountNumber } = offence?.sentence || {}
      countNumberForm = {
        hasCountNumber,
        ...(countNumber && countNumber !== '-1' ? { countNumber } : {}),
      }
    }
    const courtAppearance = this.courtAppearanceService.getSessionCourtAppearance(
      req.session,
      nomsId,
      appearanceReference,
    )

    let backLink = `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseReference}/${addOrEditCourtAppearance}/${appearanceReference}/offences/${chargeUuid}/confirm-offence-code`
    if (submitToEditOffence) {
      backLink = `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseReference}/${addOrEditCourtAppearance}/${appearanceReference}/offences/${chargeUuid}/edit-offence?submitToEditOffence=true`
    } else if (offence.sentence?.returnUrlKey) {
      backLink = buildReturnUrlFromKey(
        offence.sentence.returnUrlKey,
        nomsId,
        addOrEditCourtCase,
        courtCaseReference,
        addOrEditCourtAppearance,
        appearanceReference,
        chargeUuid,
      )
    } else if (offence.onFinishGoToEdit) {
      backLink = `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseReference}/${addOrEditCourtAppearance}/${appearanceReference}/offences/${chargeUuid}/offence-outcome`
    } else if (config.featureToggles.chargeValue && isMonetaryValueOffence(offence.offenceCode)) {
      backLink = OffenceJourneyUrls.offenceValue(
        nomsId,
        addOrEditCourtCase,
        courtCaseReference,
        addOrEditCourtAppearance,
        appearanceReference,
        chargeUuid,
      )
    } else if (courtAppearance.caseOutcomeAppliedAll !== 'true') {
      backLink = `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseReference}/${addOrEditCourtAppearance}/${appearanceReference}/offences/${chargeUuid}/offence-outcome`
    }

    const offenceHint = await this.getOffenceHint(offence, req.user.username)
    return res.render('pages/offence/count-number', {
      nomsId,
      courtCaseReference,
      chargeUuid,
      appearanceReference,
      addOrEditCourtCase,
      addOrEditCourtAppearance,
      countNumberForm,
      submitToEditOffence,
      isAddOffences: this.isAddJourney(addOrEditCourtCase, addOrEditCourtAppearance),
      errors: req.flash('errors') || [],
      backLink,
      offence,
      offenceHint,
    })
  }

  public submitCountNumber: RequestHandler = async (req, res): Promise<void> => {
    const {
      nomsId,
      courtCaseReference,
      chargeUuid,
      appearanceReference,
      addOrEditCourtCase,
      addOrEditCourtAppearance,
    } = req.params
    const { submitToEditOffence } = req.query
    const countNumberForm = trimForm<OffenceCountNumberForm>(req.body)
    const existingCountNumbers = this.courtAppearanceService.getCountNumbers(
      req.session,
      nomsId,
      chargeUuid,
      appearanceReference,
    )
    const errors = await this.offenceService.setCountNumber(
      req.session,
      nomsId,
      courtCaseReference,
      chargeUuid,
      countNumberForm,
      this.isRepeatJourney(addOrEditCourtCase, addOrEditCourtAppearance),
      existingCountNumbers,
      req.user.username,
    )
    if (errors.length > 0) {
      req.flash('errors', errors)
      req.flash('countNumberForm', { ...countNumberForm })
      return res.redirect(
        `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseReference}/${addOrEditCourtAppearance}/${appearanceReference}/offences/${chargeUuid}/count-number?hasErrors=true${submitToEditOffence ? '&submitToEditOffence=true' : ''}`,
      )
    }

    if (submitToEditOffence) {
      return res.redirect(
        `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseReference}/${addOrEditCourtAppearance}/${appearanceReference}/offences/${chargeUuid}/edit-offence?submitToEditOffence=true`,
      )
    }
    const courtAppearance = this.courtAppearanceService.getSessionCourtAppearance(
      req.session,
      nomsId,
      appearanceReference,
    )
    if (courtAppearance.overallConvictionDateAppliedAll === 'true') {
      this.offenceService.setConvictionDate(
        req.session,
        nomsId,
        courtCaseReference,
        chargeUuid,
        courtAppearance.overallConvictionDate,
      )
      return res.redirect(
        `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseReference}/${addOrEditCourtAppearance}/${appearanceReference}/offences/${chargeUuid}/sentence-type`,
      )
    }
    return res.redirect(
      `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseReference}/${addOrEditCourtAppearance}/${appearanceReference}/offences/${chargeUuid}/conviction-date`,
    )
  }

  public getOffenceCode: RequestHandler = async (req, res): Promise<void> => {
    const {
      nomsId,
      courtCaseReference,
      chargeUuid,
      appearanceReference,
      addOrEditCourtCase,
      addOrEditCourtAppearance,
    } = req.params
    const { submitToEditOffence } = req.query
    const offenceCodeForm = (req.flash('offenceCodeForm')[0] || {}) as OffenceOffenceCodeForm
    const offenceCode =
      offenceCodeForm.offenceCode ||
      this.offenceService.getSessionOffence(req.session, nomsId, courtCaseReference, chargeUuid)?.offenceCode
    const offence = this.offenceService.getSessionOffence(req.session, nomsId, courtCaseReference, chargeUuid)
    let backLink = `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseReference}/${addOrEditCourtAppearance}/${appearanceReference}/offences/${chargeUuid}/offence-date`
    const offenceName = await this.getOffenceDescription(
      req,
      res,
      nomsId,
      courtCaseReference,
      offence.replacesOffenceUuid,
    )
    if (submitToEditOffence) {
      backLink = `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseReference}/${addOrEditCourtAppearance}/${appearanceReference}/offences/${chargeUuid}/edit-offence?submitToEditOffence=true`
    }
    return res.render('pages/offence/offence-code', {
      nomsId,
      courtCaseReference,
      chargeUuid,
      appearanceReference,
      isAddOffences: this.isAddJourney(addOrEditCourtCase, addOrEditCourtAppearance),
      errors: req.flash('errors') || [],
      offenceCode,
      unknownCode: offenceCodeForm.unknownCode,
      addOrEditCourtCase,
      addOrEditCourtAppearance,
      submitToEditOffence,
      backLink,
      offenceName,
    })
  }

  public submitOffenceCode: RequestHandler = async (req, res): Promise<void> => {
    const {
      nomsId,
      courtCaseReference,
      chargeUuid,
      appearanceReference,
      addOrEditCourtCase,
      addOrEditCourtAppearance,
    } = req.params
    const { submitToEditOffence } = req.query
    const offenceCodeForm = trimForm<OffenceOffenceCodeForm>(req.body)
    const { errors, offence } = await this.offenceService.setOffenceCode(
      req.session,
      nomsId,
      courtCaseReference,
      req.user.username,
      offenceCodeForm,
      chargeUuid,
    )
    if (errors.length > 0) {
      req.flash('errors', errors)
      req.flash('offenceCodeForm', { ...offenceCodeForm })
      return res.redirect(
        `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseReference}/${addOrEditCourtAppearance}/${appearanceReference}/offences/${chargeUuid}/offence-code?hasErrors=true${submitToEditOffence ? '&submitToEditOffence=true' : ''}`,
      )
    }

    if (offenceCodeForm.unknownCode) {
      return res.redirect(
        `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseReference}/${addOrEditCourtAppearance}/${appearanceReference}/offences/${chargeUuid}/offence-name${submitToEditOffence ? '?submitToEditOffence=true' : ''}`,
      )
    }

    const sessionOffence = this.offenceService.getSessionOffence(req.session, nomsId, courtCaseReference, chargeUuid)
    if (this.showOffenceInactive(offence, sessionOffence)) {
      return res.redirect(
        `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseReference}/${addOrEditCourtAppearance}/${appearanceReference}/offences/${chargeUuid}/inactive-offence?backTo=CODE${submitToEditOffence ? '&submitToEditOffence=true' : ''}`,
      )
    }

    return res.redirect(
      `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseReference}/${addOrEditCourtAppearance}/${appearanceReference}/offences/${chargeUuid}/confirm-offence-code${submitToEditOffence ? '?submitToEditOffence=true' : ''}`,
    )
  }

  private showOffenceInactive(apiOffence: APIOffence, sessionOffence: Offence): boolean {
    if (apiOffence.endDate) {
      const apiOffenceEndDate = dayjs(apiOffence.endDate)
      const enteredStartDate = dayjs(sessionOffence.offenceStartDate)
      return apiOffenceEndDate.isBefore(enteredStartDate)
    }
    return false
  }

  public getOffenceName: RequestHandler = async (req, res): Promise<void> => {
    const {
      nomsId,
      courtCaseReference,
      chargeUuid,
      appearanceReference,
      addOrEditCourtCase,
      addOrEditCourtAppearance,
    } = req.params
    const { submitToEditOffence } = req.query
    let offenceNameForm = (req.flash('offenceNameForm')[0] || {}) as OffenceOffenceNameForm
    if (Object.keys(offenceNameForm).length === 0) {
      const { offenceCode, legacyData } = this.offenceService.getSessionOffence(
        req.session,
        nomsId,
        courtCaseReference,
        chargeUuid,
      )
      if (offenceCode) {
        const offence = await this.manageOffencesService.getOffenceByCode(
          offenceCode,
          res.locals.user.username,
          legacyData?.offenceDescription,
        )

        offenceNameForm = {
          offenceName: `${offence.code} ${offence.description}`,
        }
      }
    }
    return res.render('pages/offence/offence-name', {
      nomsId,
      courtCaseReference,
      chargeUuid,
      appearanceReference,
      addOrEditCourtCase,
      addOrEditCourtAppearance,
      submitToEditOffence,
      offenceNameForm,
      isAddOffences: this.isAddJourney(addOrEditCourtCase, addOrEditCourtAppearance),
      errors: req.flash('errors') || [],
      backLink: `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseReference}/${addOrEditCourtAppearance}/${appearanceReference}/offences/${chargeUuid}/offence-code`,
    })
  }

  public submitOffenceName: RequestHandler = async (req, res): Promise<void> => {
    const {
      nomsId,
      courtCaseReference,
      chargeUuid,
      appearanceReference,
      addOrEditCourtCase,
      addOrEditCourtAppearance,
    } = req.params
    const { submitToEditOffence } = req.query
    const offenceNameForm = trimForm<OffenceOffenceNameForm>(req.body)
    const { errors, offence } = await this.offenceService.setOffenceCodeFromLookup(
      req.session,
      nomsId,
      courtCaseReference,
      res.locals.user.username,
      offenceNameForm,
      chargeUuid,
    )
    if (errors.length > 0) {
      req.flash('errors', errors)
      req.flash('offenceNameForm', { ...offenceNameForm })
      return res.redirect(
        `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseReference}/${addOrEditCourtAppearance}/${appearanceReference}/offences/${chargeUuid}/offence-name?hasErrors=true${submitToEditOffence ? '&submitToEditOffence=true' : ''}`,
      )
    }

    if (offence.endDate) {
      const sessionOffence = this.offenceService.getSessionOffence(req.session, nomsId, courtCaseReference, chargeUuid)
      const offenceEndDate = dayjs(offence.endDate)
      const enteredStartDate = dayjs(sessionOffence.offenceStartDate)
      if (offenceEndDate.isBefore(enteredStartDate)) {
        return res.redirect(
          `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseReference}/${addOrEditCourtAppearance}/${appearanceReference}/offences/${chargeUuid}/inactive-offence?backTo=NAME${submitToEditOffence ? '&submitToEditOffence=true' : ''}`,
        )
      }
    }

    if (submitToEditOffence) {
      return res.redirect(
        `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseReference}/${addOrEditCourtAppearance}/${appearanceReference}/offences/${chargeUuid}/edit-offence?submitToEditOffence=true`,
      )
    }
    return res.redirect(
      `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseReference}/${addOrEditCourtAppearance}/${appearanceReference}/offences/${chargeUuid}/confirm-offence-code`,
    )
  }

  public getInactiveOffenceCode: RequestHandler = async (req, res): Promise<void> => {
    const {
      nomsId,
      courtCaseReference,
      chargeUuid,
      appearanceReference,
      addOrEditCourtCase,
      addOrEditCourtAppearance,
    } = req.params
    const { submitToEditOffence, backTo } = req.query as { submitToEditOffence: string; backTo: string }
    const offence = await this.manageOffencesService.getOffenceByCode(
      this.offenceService.getOffenceCode(req.session, nomsId, courtCaseReference, chargeUuid),
      req.user.username,
      '',
    )

    const continueLink = OffenceJourneyUrls.confirmOffenceCode(
      nomsId,
      addOrEditCourtCase,
      courtCaseReference,
      addOrEditCourtAppearance,
      appearanceReference,
      chargeUuid,
      submitToEditOffence,
    )

    return res.render('pages/offence/inactive-offence', {
      nomsId,
      courtCaseReference,
      offence,
      chargeUuid,
      appearanceReference,
      addOrEditCourtCase,
      addOrEditCourtAppearance,
      submitToEditOffence,
      backTo,
      isAddOffences: this.isAddJourney(addOrEditCourtCase, addOrEditCourtAppearance),
      continueLink,
      backLink:
        backTo === 'NAME'
          ? `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseReference}/${addOrEditCourtAppearance}/${appearanceReference}/offences/${chargeUuid}/offence-name${submitToEditOffence ? '?submitToEditOffence=true' : ''}`
          : `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseReference}/${addOrEditCourtAppearance}/${appearanceReference}/offences/${chargeUuid}/offence-code${submitToEditOffence ? '?submitToEditOffence=true' : ''}`,
    })
  }

  public getConfirmOffenceCode: RequestHandler = async (req, res): Promise<void> => {
    const {
      nomsId,
      courtCaseReference,
      chargeUuid,
      appearanceReference,
      addOrEditCourtCase,
      addOrEditCourtAppearance,
    } = req.params
    const { submitToEditOffence } = req.query
    const sessionOffence = this.offenceService.getSessionOffence(req.session, nomsId, courtCaseReference, chargeUuid)
    const offence = await this.manageOffencesService.getOffenceByCode(
      sessionOffence.offenceCode,
      req.user.username,
      sessionOffence.legacyData?.offenceDescription,
    )

    const backLink = `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseReference}/${addOrEditCourtAppearance}/${appearanceReference}/offences/${chargeUuid}/offence-code${submitToEditOffence ? '?submitToEditOffence=true' : ''}`

    return res.render('pages/offence/confirm-offence', {
      nomsId,
      courtCaseReference,
      offence,
      chargeUuid,
      appearanceReference,
      addOrEditCourtCase,
      addOrEditCourtAppearance,
      submitToEditOffence,
      isAddOffences: this.isAddJourney(addOrEditCourtCase, addOrEditCourtAppearance),
      backLink,
    })
  }

  public submitConfirmOffenceCode: RequestHandler = async (req, res): Promise<void> => {
    const {
      nomsId,
      courtCaseReference,
      chargeUuid,
      appearanceReference,
      addOrEditCourtCase,
      addOrEditCourtAppearance,
    } = req.params
    const confirmOffenceForm = trimForm<OffenceConfirmOffenceForm>(req.body)
    this.offenceService.setOffenceCodeFromConfirm(
      req.session,
      nomsId,
      courtCaseReference,
      confirmOffenceForm,
      chargeUuid,
    )
    const { submitToEditOffence } = req.query
    const { outcomeAutoApplied, outcome } = await this.autoSetOutcome(
      req,
      nomsId,
      courtCaseReference,
      appearanceReference,
      chargeUuid,
    )

    const offence = this.offenceService.getSessionOffence(req.session, nomsId, courtCaseReference, chargeUuid)

    if (submitToEditOffence) {
      return res.redirect(
        `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseReference}/${addOrEditCourtAppearance}/${appearanceReference}/offences/${chargeUuid}/edit-offence?submitToEditOffence=true`,
      )
    }
    if (outcomeAutoApplied) {
      if (config.featureToggles.chargeValue && isMonetaryValueOffence(offence.offenceCode)) {
        return res.redirect(
          OffenceJourneyUrls.offenceValue(
            nomsId,
            addOrEditCourtCase,
            courtCaseReference,
            addOrEditCourtAppearance,
            appearanceReference,
            chargeUuid,
          ),
        )
      }
      if (outcome.outcomeType === 'SENTENCING') {
        return res.redirect(
          `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseReference}/${addOrEditCourtAppearance}/${appearanceReference}/offences/${chargeUuid}/count-number`,
        )
      }
      return this.saveSessionOffenceInAppearance(
        req,
        res,
        nomsId,
        addOrEditCourtCase,
        courtCaseReference,
        addOrEditCourtAppearance,
        appearanceReference,
        chargeUuid,
      )
    }
    return res.redirect(
      `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseReference}/${addOrEditCourtAppearance}/${appearanceReference}/offences/${chargeUuid}/offence-outcome`,
    )
  }

  public getOffenceValue: RequestHandler = async (req, res): Promise<void> => {
    const {
      nomsId,
      courtCaseReference,
      chargeUuid,
      appearanceReference,
      addOrEditCourtCase,
      addOrEditCourtAppearance,
    } = req.params

    const { submitToEditOffence } = req.query

    let offenceValueForm = (req.flash('offenceValueForm')[0] || {}) as OffenceValueForm

    const offence = this.offenceService.getSessionOffence(req.session, nomsId, courtCaseReference, chargeUuid)

    if (Object.keys(offenceValueForm).length === 0) {
      const { offenceValue, hasOffenceValue } = offence || {}

      offenceValueForm = {
        hasOffenceValue: offenceValue === NO_OFFENCE_VALUE ? 'false' : hasOffenceValue,
        ...(offenceValue !== undefined && offenceValue !== null && offenceValue !== NO_OFFENCE_VALUE
          ? { offenceValue }
          : {}),
      }
    }

    const courtAppearance = this.courtAppearanceService.getSessionCourtAppearance(
      req.session,
      nomsId,
      appearanceReference,
    )

    let backLink = `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseReference}/${addOrEditCourtAppearance}/${appearanceReference}/offences/${chargeUuid}/confirm-offence-code`
    if (submitToEditOffence) {
      backLink = `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseReference}/${addOrEditCourtAppearance}/${appearanceReference}/offences/${chargeUuid}/edit-offence?submitToEditOffence=true`
    } else if (offence.sentence?.returnUrlKey) {
      backLink = buildReturnUrlFromKey(
        offence.sentence?.returnUrlKey,
        nomsId,
        addOrEditCourtCase,
        courtCaseReference,
        addOrEditCourtAppearance,
        appearanceReference,
        chargeUuid,
      )
    } else if (courtAppearance.caseOutcomeAppliedAll !== 'true' || offence.onFinishGoToEdit) {
      backLink = `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseReference}/${addOrEditCourtAppearance}/${appearanceReference}/offences/${chargeUuid}/offence-outcome`
    }

    const offenceHint = await this.getOffenceHint(offence, req.user.username)

    return res.render('pages/offence/offence-value', {
      nomsId,
      courtCaseReference,
      chargeUuid,
      appearanceReference,
      addOrEditCourtCase,
      addOrEditCourtAppearance,
      offenceValueForm,
      submitToEditOffence,
      offence,
      offenceHint,
      backLink,
      isAddOffences: this.isAddJourney(addOrEditCourtCase, addOrEditCourtAppearance),
      errors: req.flash('errors') || [],
    })
  }

  public submitOffenceValue: RequestHandler = async (req, res): Promise<void> => {
    const {
      nomsId,
      courtCaseReference,
      chargeUuid,
      appearanceReference,
      addOrEditCourtCase,
      addOrEditCourtAppearance,
    } = req.params

    const { submitToEditOffence } = req.query

    const offenceValueForm = trimForm<OffenceValueForm>(req.body)

    const errors = await this.offenceService.setOffenceValue(
      req.session,
      nomsId,
      courtCaseReference,
      chargeUuid,
      offenceValueForm,
    )

    if (errors.length > 0) {
      req.flash('errors', errors)
      req.flash('offenceValueForm', { ...offenceValueForm })

      return res.redirect(
        OffenceJourneyUrls.offenceValue(
          nomsId,
          addOrEditCourtCase,
          courtCaseReference,
          addOrEditCourtAppearance,
          appearanceReference,
          chargeUuid,
          'true',
          'true',
        ),
      )
    }

    if (submitToEditOffence) {
      return res.redirect(
        `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseReference}/${addOrEditCourtAppearance}/${appearanceReference}/offences/${chargeUuid}/edit-offence?submitToEditOffence=true`,
      )
    }

    const offence = this.offenceService.getSessionOffence(req.session, nomsId, courtCaseReference, chargeUuid)
    if (offence.outcomeUuid) {
      const outcome = await this.refDataService.getChargeOutcomeById(offence.outcomeUuid, req.user.username)
      if (outcome && outcome.outcomeType !== 'SENTENCING') {
        return this.saveSessionOffenceInAppearance(
          req,
          res,
          nomsId,
          addOrEditCourtCase,
          courtCaseReference,
          addOrEditCourtAppearance,
          appearanceReference,
          chargeUuid,
        )
      }
    }

    return res.redirect(
      `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseReference}/${addOrEditCourtAppearance}/${appearanceReference}/offences/${chargeUuid}/count-number`,
    )
  }

  public getSentenceType: RequestHandler = async (req, res): Promise<void> => {
    const {
      nomsId,
      courtCaseReference,
      chargeUuid,
      appearanceReference,
      addOrEditCourtCase,
      addOrEditCourtAppearance,
    } = req.params
    const { submitToEditOffence, invalidatedFrom } = req.query
    let offenceSentenceTypeForm = (req.flash('offenceSentenceTypeForm')[0] || {}) as OffenceSentenceTypeForm
    const offence = this.offenceService.getSessionOffence(req.session, nomsId, courtCaseReference, chargeUuid)
    if (Object.keys(offenceSentenceTypeForm).length === 0) {
      offenceSentenceTypeForm = {
        sentenceType: offence?.sentence?.sentenceTypeId,
      }
    }
    const convictionDate = dayjs(offence?.sentence?.convictionDate)
    const prisonerDateOfBirth = dayjs(res.locals.prisoner.dateOfBirth)
    const ageAtConviction = convictionDate.diff(prisonerDateOfBirth, 'years')
    const offenceDate = dayjs(offence?.offenceEndDate ?? offence?.offenceStartDate)
    const chargeOutcomeUuid = offence?.outcomeUuid

    const sentenceTypes = (
      await this.refDataService.getSentenceTypes(
        ageAtConviction,
        convictionDate,
        offenceDate,
        chargeOutcomeUuid,
        req.user.username,
      )
    ).sort((a, b) => a.displayOrder - b.displayOrder)
    let legacySentenceType
    if (
      offence.sentence?.sentenceTypeId &&
      !sentenceTypes.map(sentenceType => sentenceType.sentenceTypeUuid).includes(offence.sentence?.sentenceTypeId)
    ) {
      const sentenceType = await this.refDataService.getSentenceTypeById(
        offence.sentence.sentenceTypeId,
        req.user.username,
      )
      legacySentenceType = sentenceType.description
    } else if (!offence.sentence?.sentenceTypeId && !res.locals.isAddCourtCase) {
      legacySentenceType = sentenceTypeValueOrLegacy(undefined, offence.sentence?.legacyData)
    }

    const courtAppearance = this.courtAppearanceService.getSessionCourtAppearance(
      req.session,
      nomsId,
      appearanceReference,
    )
    let backLink = `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseReference}/${addOrEditCourtAppearance}/${appearanceReference}/offences/${chargeUuid}/conviction-date`
    if (courtAppearance.overallConvictionDateAppliedAll === 'true') {
      backLink = `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseReference}/${addOrEditCourtAppearance}/${appearanceReference}/offences/${chargeUuid}/count-number`
    }

    const submitQuery = this.queryParametersToString(submitToEditOffence, invalidatedFrom)
    if (invalidatedFrom) {
      const invalidatedFromType = InvalidatedFrom[invalidatedFrom as keyof typeof InvalidatedFrom]
      if (invalidatedFromType === InvalidatedFrom.OFFENCE_DATE) {
        backLink = `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseReference}/${addOrEditCourtAppearance}/${appearanceReference}/offences/${chargeUuid}/offence-date${submitQuery}`
      } else {
        backLink = `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseReference}/${addOrEditCourtAppearance}/${appearanceReference}/offences/${chargeUuid}/conviction-date${submitQuery}`
      }
    } else if (submitToEditOffence) {
      backLink = `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseReference}/${addOrEditCourtAppearance}/${appearanceReference}/offences/${chargeUuid}/edit-offence?submitToEditOffence=true`
    }
    const offenceHint = await this.getOffenceHint(offence, req.user.username)
    const errors = req.flash('errors') || []
    if (!sentenceTypes.length) {
      errors.push({
        href: '#sentenceType',
        text: 'There are no eligible sentence types based on the offence outcome selected. Check the details entered and try again.',
      })
    }
    return res.render('pages/offence/sentence-type', {
      nomsId,
      courtCaseReference,
      chargeUuid,
      appearanceReference,
      addOrEditCourtCase,
      addOrEditCourtAppearance,
      offenceSentenceTypeForm,
      sentenceTypes,
      legacySentenceType,
      submitToEditOffence,
      offenceHint,
      isAddOffences: this.isAddJourney(addOrEditCourtCase, addOrEditCourtAppearance),
      errors,
      backLink,
      submitQuery,
      displaySelect: res.locals.isAddCourtAppearance,
    })
  }

  public submitSentenceType: RequestHandler = async (req, res): Promise<void> => {
    const {
      nomsId,
      courtCaseReference,
      chargeUuid,
      appearanceReference,
      addOrEditCourtCase,
      addOrEditCourtAppearance,
    } = req.params
    const { submitToEditOffence, invalidatedFrom } = req.query
    const submitQuery = this.queryParametersToString(submitToEditOffence, invalidatedFrom)
    const offenceSentenceTypeForm = trimForm<OffenceSentenceTypeForm>(req.body)
    const errors = this.offenceService.setSentenceType(
      req.session,
      nomsId,
      courtCaseReference,
      chargeUuid,
      offenceSentenceTypeForm,
    )

    if (errors.length > 0) {
      req.flash('errors', errors)
      req.flash('offenceSentenceTypeForm', { ...offenceSentenceTypeForm })
      return res.redirect(
        `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseReference}/${addOrEditCourtAppearance}/${appearanceReference}/offences/${chargeUuid}/sentence-type${submitQuery.length > 0 ? `${submitQuery}&hasErrors=true` : '?hasErrors=true'}`,
      )
    }

    const offence = this.offenceService.getSessionOffence(req.session, nomsId, courtCaseReference, chargeUuid)
    this.offenceService.updatePeriodLengths(req.session, nomsId, courtCaseReference, chargeUuid, offence)

    const nextPeriodLengthType = getNextPeriodLengthType(
      this.offenceService.getSessionOffence(req.session, nomsId, courtCaseReference, chargeUuid).sentence ?? {
        sentenceUuid: crypto.randomUUID(),
      },
      null,
    )

    if (nextPeriodLengthType) {
      return res.redirect(
        `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseReference}/${addOrEditCourtAppearance}/${appearanceReference}/offences/${chargeUuid}/period-length${this.periodLengthQueryParameterToString(nextPeriodLengthType, submitToEditOffence, invalidatedFrom)}`,
      )
    }

    if (submitToEditOffence) {
      return res.redirect(
        `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseReference}/${addOrEditCourtAppearance}/${appearanceReference}/offences/${chargeUuid}/edit-offence?submitToEditOffence=true`,
      )
    }

    return this.determineSentenceServeType(
      req,
      res,
      nomsId,
      addOrEditCourtCase,
      courtCaseReference,
      addOrEditCourtAppearance,
      appearanceReference,
      chargeUuid,
    )
  }

  public getPeriodLength: RequestHandler = async (req, res): Promise<void> => {
    const {
      nomsId,
      courtCaseReference,
      chargeUuid,
      appearanceReference,
      addOrEditCourtCase,
      addOrEditCourtAppearance,
    } = req.params
    const { submitToEditOffence, periodLengthType, invalidatedFrom } = req.query
    const submitQuery = this.periodLengthQueryParameterToString(periodLengthType, submitToEditOffence, invalidatedFrom)
    const offence = this.offenceService.getSessionOffence(req.session, nomsId, courtCaseReference, chargeUuid)
    const { sentence } = offence
    const currentPeriodLength = sentence.periodLengths?.find(
      periodLength => periodLength.periodLengthType === periodLengthType,
    )
    let periodLengthForm = (req.flash('periodLengthForm')[0] || {}) as SentenceLengthForm
    if (Object.keys(periodLengthForm).length === 0) {
      periodLengthForm = sentenceLengthToSentenceLengthForm(currentPeriodLength)
    }
    const expectedPeriodLengthTypeIndex = sentenceTypePeriodLengths[sentence?.sentenceTypeClassification]?.periodLengths
      .map(periodLength => periodLength.type)
      .indexOf(periodLengthType as string)

    const periodLengthHeader =
      periodLengthTypeHeadings[periodLengthType as string]?.toLowerCase() ??
      currentPeriodLength?.legacyData?.sentenceTermDescription
    let backLink = `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseReference}/${addOrEditCourtAppearance}/${appearanceReference}/offences/${chargeUuid}/sentence-type${this.queryParametersToString(submitToEditOffence, invalidatedFrom)}`
    if (submitToEditOffence) {
      backLink = `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseReference}/${addOrEditCourtAppearance}/${appearanceReference}/offences/${chargeUuid}/edit-offence?submitToEditOffence=true`
    } else if (expectedPeriodLengthTypeIndex >= 1) {
      const backSubmitQuery = this.periodLengthQueryParameterToString(
        sentenceTypePeriodLengths[sentence?.sentenceTypeClassification].periodLengths[expectedPeriodLengthTypeIndex - 1]
          .type,
        submitToEditOffence,
        invalidatedFrom,
      )
      backLink = `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseReference}/${addOrEditCourtAppearance}/${appearanceReference}/offences/${chargeUuid}/period-length${backSubmitQuery}`
    }
    let sentenceTypeHint
    if (sentence?.sentenceTypeId) {
      sentenceTypeHint = (await this.refDataService.getSentenceTypeById(sentence.sentenceTypeId, req.user.username))
        .hintText
    }
    const alternativePeriodLengthHref = `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseReference}/${addOrEditCourtAppearance}/${appearanceReference}/offences/${chargeUuid}/alternative-period-length${submitQuery}`
    const offenceHint = await this.getOffenceHint(offence, req.user.username)
    return res.render('pages/offence/period-length', {
      nomsId,
      courtCaseReference,
      chargeUuid,
      appearanceReference,
      addOrEditCourtCase,
      addOrEditCourtAppearance,
      periodLengthType,
      submitToEditOffence,
      periodLengthForm,
      periodLengthHeader,
      sentenceTypeHint,
      isAddOffences: this.isAddJourney(addOrEditCourtCase, addOrEditCourtAppearance),
      offenceHint,
      errors: req.flash('errors') || [],
      backLink,
      submitQuery,
      alternativePeriodLengthHref,
    })
  }

  public submitPeriodLength: RequestHandler = async (req, res): Promise<void> => {
    const {
      nomsId,
      courtCaseReference,
      chargeUuid,
      appearanceReference,
      addOrEditCourtCase,
      addOrEditCourtAppearance,
    } = req.params
    const { submitToEditOffence, periodLengthType, invalidatedFrom } = req.query
    const submitQuery = this.periodLengthQueryParameterToString(periodLengthType, submitToEditOffence, invalidatedFrom)
    const offenceSentenceLengthForm = trimForm<SentenceLengthForm>(req.body)
    const { sentence, isGeneratedBreachOffence } = this.offenceService.getSessionOffence(
      req.session,
      nomsId,
      courtCaseReference,
      chargeUuid,
    )
    this.offenceService.setInitialPeriodLengths(
      req.session,
      nomsId,
      courtCaseReference,
      sentence?.periodLengths ?? [],
      chargeUuid,
    )
    const currentPeriodLength = sentence.periodLengths?.find(
      periodLength => periodLength.periodLengthType === periodLengthType,
    )
    const periodLengthHeader =
      periodLengthTypeHeadings[periodLengthType as string]?.toLowerCase() ??
      currentPeriodLength?.legacyData?.sentenceTermDescription
    const errors = this.offenceService.setPeriodLength(
      req.session,
      nomsId,
      courtCaseReference,
      chargeUuid,
      offenceSentenceLengthForm,
      periodLengthType as string,
      periodLengthHeader,
    )
    if (errors.length > 0) {
      req.flash('errors', errors)
      req.flash('offenceSentenceLengthForm', { ...offenceSentenceLengthForm })
      return res.redirect(
        `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseReference}/${addOrEditCourtAppearance}/${appearanceReference}/offences/${chargeUuid}/period-length${submitQuery.length > 0 ? `${submitQuery}&hasErrors=true` : '?hasErrors=true'}`,
      )
    }

    if (sentence.sentenceTypeClassification === 'FINE') {
      return res.redirect(
        `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseReference}/${addOrEditCourtAppearance}/${appearanceReference}/offences/${chargeUuid}/fine-amount${submitQuery}`,
      )
    }
    const allPeriodLengthsEntered = allPeriodLengthTypesEntered(sentence)
    const nextPeriodLengthType = getNextPeriodLengthType(sentence, periodLengthType as string)
    if (nextPeriodLengthType && !allPeriodLengthsEntered && !isGeneratedBreachOffence) {
      return res.redirect(
        `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseReference}/${addOrEditCourtAppearance}/${appearanceReference}/offences/${chargeUuid}/period-length${this.periodLengthQueryParameterToString(nextPeriodLengthType, submitToEditOffence, invalidatedFrom)}`,
      )
    }

    if (submitToEditOffence || invalidatedFrom) {
      return res.redirect(
        `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseReference}/${addOrEditCourtAppearance}/${appearanceReference}/offences/${chargeUuid}/edit-offence?submitToEditOffence=${submitToEditOffence}`,
      )
    }
    return this.determineSentenceServeType(
      req,
      res,
      nomsId,
      addOrEditCourtCase,
      courtCaseReference,
      addOrEditCourtAppearance,
      appearanceReference,
      chargeUuid,
    )
  }

  public getFineAmount: RequestHandler = async (req, res): Promise<void> => {
    const {
      nomsId,
      courtCaseReference,
      chargeUuid,
      appearanceReference,
      addOrEditCourtCase,
      addOrEditCourtAppearance,
    } = req.params
    const { submitToEditOffence, invalidatedFrom, periodLengthType } = req.query
    const submitQuery = this.periodLengthQueryParameterToString(periodLengthType, submitToEditOffence, invalidatedFrom)
    let offenceFineAmountForm = (req.flash('offenceFineAmountForm')[0] || {}) as OffenceFineAmountForm
    const offence = this.offenceService.getSessionOffence(req.session, nomsId, courtCaseReference, chargeUuid)
    const { sentence } = offence
    if (Object.keys(offenceFineAmountForm).length === 0) {
      offenceFineAmountForm = {
        fineAmount: sentence?.fineAmount,
      }
    }

    let backLink = `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseReference}/${addOrEditCourtAppearance}/${appearanceReference}/offences/${chargeUuid}/period-length${submitQuery}`
    if (submitToEditOffence && !invalidatedFrom) {
      backLink = `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseReference}/${addOrEditCourtAppearance}/${appearanceReference}/offences/${chargeUuid}/edit-offence?submitToEditOffence=${submitToEditOffence}`
    }
    const offenceHint = await this.getOffenceHint(offence, req.user.username)
    return res.render('pages/offence/fine-amount', {
      nomsId,
      courtCaseReference,
      appearanceReference,
      addOrEditCourtCase,
      addOrEditCourtAppearance,
      offenceFineAmountForm,
      chargeUuid,
      backLink,
      submitToEditOffence,
      isAddOffences: this.isAddJourney(addOrEditCourtCase, addOrEditCourtAppearance),
      offenceHint,
      errors: req.flash('errors') || [],
      submitQuery,
    })
  }

  public submitFineAmount: RequestHandler = async (req, res): Promise<void> => {
    const {
      nomsId,
      courtCaseReference,
      appearanceReference,
      addOrEditCourtCase,
      addOrEditCourtAppearance,
      chargeUuid,
    } = req.params
    const { submitToEditOffence } = req.query
    const offenceFineAmountForm = trimForm<OffenceFineAmountForm>(req.body)
    const errors = this.offenceService.setOffenceFineAmount(
      req.session,
      nomsId,
      courtCaseReference,
      chargeUuid,
      offenceFineAmountForm,
    )

    if (errors.length > 0) {
      req.flash('errors', errors)
      req.flash('offenceFineAmountForm', { ...offenceFineAmountForm })
      return res.redirect(
        `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseReference}/${addOrEditCourtAppearance}/${appearanceReference}/offences/${chargeUuid}/fine-amount?hasErrors=true${submitToEditOffence ? '&submitToEditOffence=true' : ''}`,
      )
    }

    if (submitToEditOffence) {
      return res.redirect(
        `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseReference}/${addOrEditCourtAppearance}/${appearanceReference}/offences/${chargeUuid}/edit-offence?submitToEditOffence=true`,
      )
    }
    return this.determineSentenceServeType(
      req,
      res,
      nomsId,
      addOrEditCourtCase,
      courtCaseReference,
      addOrEditCourtAppearance,
      appearanceReference,
      chargeUuid,
    )
  }

  public getAlternativePeriodLength: RequestHandler = async (req, res): Promise<void> => {
    const {
      nomsId,
      courtCaseReference,
      chargeUuid,
      appearanceReference,
      addOrEditCourtCase,
      addOrEditCourtAppearance,
    } = req.params
    const { submitToEditOffence, periodLengthType, invalidatedFrom } = req.query
    const submitQuery = this.periodLengthQueryParameterToString(periodLengthType, submitToEditOffence, invalidatedFrom)
    const offence = this.offenceService.getSessionOffence(req.session, nomsId, courtCaseReference, chargeUuid)
    const { sentence } = offence
    let offenceAlternativeSentenceLengthForm = (req.flash('offenceAlternativeSentenceLengthForm')[0] ||
      {}) as OffenceAlternativePeriodLengthForm
    if (Object.keys(offenceAlternativeSentenceLengthForm).length === 0) {
      offenceAlternativeSentenceLengthForm = sentenceLengthToAlternativeSentenceLengthForm(
        sentence?.periodLengths?.find(periodLength => periodLength.periodLengthType === periodLengthType),
      )
    }
    const currentPeriodLength = sentence.periodLengths?.find(
      periodLength => periodLength.periodLengthType === periodLengthType,
    )
    const periodLengthHeader =
      periodLengthTypeHeadings[periodLengthType as string]?.toLowerCase() ??
      currentPeriodLength?.legacyData?.sentenceTermDescription
    const offenceHint = await this.getOffenceHint(offence, req.user.username)
    return res.render('pages/offence/alternative-period-length', {
      nomsId,
      courtCaseReference,
      chargeUuid,
      appearanceReference,
      addOrEditCourtCase,
      addOrEditCourtAppearance,
      offenceAlternativeSentenceLengthForm,
      submitToEditOffence,
      isAddOffences: this.isAddJourney(addOrEditCourtCase, addOrEditCourtAppearance),
      offenceHint,
      errors: req.flash('errors') || [],
      backLink: `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseReference}/${addOrEditCourtAppearance}/${appearanceReference}/offences/${chargeUuid}/period-length${submitQuery}`,
      periodLengthType,
      periodLengthHeader,
      submitQuery,
    })
  }

  public submitAlternativePeriodLength: RequestHandler = async (req, res): Promise<void> => {
    const {
      nomsId,
      courtCaseReference,
      chargeUuid,
      appearanceReference,
      addOrEditCourtCase,
      addOrEditCourtAppearance,
    } = req.params
    const { periodLengthType, submitToEditOffence, invalidatedFrom } = req.query
    const submitQuery = this.periodLengthQueryParameterToString(periodLengthType, submitToEditOffence, invalidatedFrom)
    const offenceAlternativeSentenceLengthForm = trimForm<OffenceAlternativePeriodLengthForm>(req.body)
    const { sentence, isGeneratedBreachOffence } = this.offenceService.getSessionOffence(
      req.session,
      nomsId,
      courtCaseReference,
      chargeUuid,
    )
    this.offenceService.setInitialPeriodLengths(
      req.session,
      nomsId,
      courtCaseReference,
      sentence?.periodLengths ?? [],
      chargeUuid,
    )
    const errors = this.offenceService.setAlternativePeriodLength(
      req.session,
      nomsId,
      courtCaseReference,
      chargeUuid,
      offenceAlternativeSentenceLengthForm,
      periodLengthType as string,
    )
    if (errors.length > 0) {
      req.flash('errors', errors)
      req.flash('offenceAlternativeSentenceLengthForm', { ...offenceAlternativeSentenceLengthForm })
      return res.redirect(
        `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseReference}/${addOrEditCourtAppearance}/${appearanceReference}/offences/${chargeUuid}/alternative-period-length${submitQuery.length > 0 ? `${submitQuery}&hasErrors=true` : '?hasErrors=true'}`,
      )
    }
    if (sentence.sentenceTypeClassification === 'FINE') {
      return res.redirect(
        `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseReference}/${addOrEditCourtAppearance}/${appearanceReference}/offences/${chargeUuid}/fine-amount${submitQuery}`,
      )
    }
    const allPeriodLengthsEntered = allPeriodLengthTypesEntered(sentence)
    const nextPeriodLengthType = getNextPeriodLengthType(sentence, periodLengthType as string)
    if (nextPeriodLengthType && !allPeriodLengthsEntered && !isGeneratedBreachOffence) {
      return res.redirect(
        `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseReference}/${addOrEditCourtAppearance}/${appearanceReference}/offences/${chargeUuid}/period-length${this.periodLengthQueryParameterToString(nextPeriodLengthType, submitToEditOffence, invalidatedFrom)}`,
      )
    }

    if (submitToEditOffence) {
      return res.redirect(
        `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseReference}/${addOrEditCourtAppearance}/${appearanceReference}/offences/${chargeUuid}/edit-offence?submitToEditOffence=true`,
      )
    }
    return this.determineSentenceServeType(
      req,
      res,
      nomsId,
      addOrEditCourtCase,
      courtCaseReference,
      addOrEditCourtAppearance,
      appearanceReference,
      chargeUuid,
    )
  }

  public getCorrectManyPeriodLengthInterrupt: RequestHandler = async (req, res): Promise<void> => {
    const {
      nomsId,
      courtCaseReference,
      chargeUuid,
      appearanceReference,
      addOrEditCourtCase,
      addOrEditCourtAppearance,
    } = req.params
    const offence = this.offenceService.getSessionOffence(req.session, nomsId, courtCaseReference, chargeUuid)
    const offenceDetails = await this.manageOffencesService.getOffenceByCode(
      offence.offenceCode,
      req.user.username,
      offence.legacyData?.offenceDescription,
    )
    return res.render('pages/offence/correct-many-period-length-interrupt', {
      nomsId,
      courtCaseReference,
      chargeUuid,
      appearanceReference,
      addOrEditCourtCase,
      addOrEditCourtAppearance,
      countNumber: offence.sentence?.countNumber,
      lineNumber: offence.sentence?.legacyData?.nomisLineReference,
      offenceCode: offence.offenceCode,
      offenceDescription: offenceDetails.description,
      backLink: JourneyUrls.nonSentencingHearing(
        nomsId,
        addOrEditCourtCase,
        courtCaseReference,
        addOrEditCourtAppearance,
        appearanceReference,
      ),
    })
  }

  public getSelectConsecutiveConcurrent: RequestHandler = async (req, res): Promise<void> => {
    const {
      nomsId,
      courtCaseReference,
      chargeUuid,
      appearanceReference,
      addOrEditCourtCase,
      addOrEditCourtAppearance,
    } = req.params

    const offence = this.courtAppearanceService.getOffence(req.session, nomsId, chargeUuid, appearanceReference)
    const warrantType = this.courtAppearanceService.getWarrantType(req.session, nomsId, appearanceReference)
    if (warrantType === 'APPEAL') {
      offence.updatedOutcome = true
    }
    this.offenceService.setSessionOffence(req.session, nomsId, courtCaseReference, offence)
    return res.redirect(
      `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseReference}/${addOrEditCourtAppearance}/${appearanceReference}/offences/${chargeUuid}/sentence-serve-type?invalidatedFrom=${InvalidatedFrom.DELETE_CHAIN}`,
    )
  }

  public getSentenceServeType: RequestHandler = async (req, res): Promise<void> => {
    const {
      nomsId,
      courtCaseReference,
      chargeUuid,
      appearanceReference,
      addOrEditCourtCase,
      addOrEditCourtAppearance,
    } = req.params
    const urlParameters = req.params as unknown as UrlParameters
    const { submitToEditOffence, invalidatedFrom } = req.query
    const forthwithAlreadySelected = this.courtAppearanceService.isForthwithAlreadySelected(
      req.session,
      nomsId,
      chargeUuid,
      appearanceReference,
    )
    const sentenceConsecutiveToAnotherCase = this.courtAppearanceService.anySentenceConsecutiveToAnotherCase(
      req.session,
      nomsId,
      chargeUuid,
      appearanceReference,
    )
    const offence = this.offenceService.getSessionOffence(req.session, nomsId, courtCaseReference, chargeUuid)
    const { sentence } = offence
    const sentenceServeType = sentence?.sentenceServeType
    const expectedPeriodLengthsSize =
      sentenceTypePeriodLengths[sentence?.sentenceTypeClassification]?.periodLengths?.length
    const submitQuery = this.queryParametersToString(submitToEditOffence, invalidatedFrom)
    let backLink = `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseReference}/${addOrEditCourtAppearance}/${appearanceReference}/offences/${chargeUuid}/sentence-type`
    if (invalidatedFrom) {
      const warrantType = this.courtAppearanceService.getWarrantType(req.session, nomsId, appearanceReference)
      if (this.isEditJourney(addOrEditCourtCase, addOrEditCourtAppearance)) {
        if (warrantType === 'SENTENCING') {
          backLink = JourneyUrls.sentencingHearing(
            nomsId,
            addOrEditCourtCase,
            courtCaseReference,
            addOrEditCourtAppearance,
            appearanceReference,
          )
        } else {
          backLink = AppealsJourneyUrls.hearingDetails(urlParameters)
        }
      } else if (warrantType === 'APPEAL') {
        backLink = AppealsJourneyUrls.recordAppeal(urlParameters)
      } else {
        backLink = JourneyUrls.checkOffenceAnswers(
          nomsId,
          addOrEditCourtCase,
          courtCaseReference,
          addOrEditCourtAppearance,
          appearanceReference,
        )
      }
    } else if (submitToEditOffence) {
      backLink = `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseReference}/${addOrEditCourtAppearance}/${appearanceReference}/offences/${chargeUuid}/edit-offence?submitToEditOffence=true`
    } else if (sentence?.sentenceTypeClassification === 'FINE') {
      backLink = `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseReference}/${addOrEditCourtAppearance}/${appearanceReference}/offences/${chargeUuid}/fine-amount`
    } else if (expectedPeriodLengthsSize) {
      backLink = `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseReference}/${addOrEditCourtAppearance}/${appearanceReference}/offences/${chargeUuid}/period-length?periodLengthType=${
        sentenceTypePeriodLengths[sentence.sentenceTypeClassification].periodLengths[expectedPeriodLengthsSize - 1].type
      }`
    }
    const offenceHint = await this.getOffenceHint(offence, req.user.username)
    return res.render('pages/offence/sentence-serve-type', {
      nomsId,
      courtCaseReference,
      chargeUuid,
      appearanceReference,
      addOrEditCourtCase,
      addOrEditCourtAppearance,
      errors: req.flash('errors') || [],
      showForthwith:
        sentenceServeType === 'FORTHWITH' || (!forthwithAlreadySelected && !sentenceConsecutiveToAnotherCase),
      isAddOffences: this.isAddJourney(addOrEditCourtCase, addOrEditCourtAppearance),
      sentenceServeType,
      submitToEditOffence,
      submitQuery,
      backLink,
      offenceHint,
    })
  }

  public submitSentenceServeType: RequestHandler = async (req, res): Promise<void> => {
    const {
      nomsId,
      courtCaseReference,
      chargeUuid,
      appearanceReference,
      addOrEditCourtCase,
      addOrEditCourtAppearance,
    } = req.params
    const { submitToEditOffence, invalidatedFrom } = req.query
    const submitQuery = this.queryParametersToString(submitToEditOffence, invalidatedFrom)
    const offenceSentenceServeTypeForm = trimForm<OffenceSentenceServeTypeForm>(req.body)
    const existingSentenceServeType = this.offenceService.getSentenceServeType(
      req.session,
      nomsId,
      courtCaseReference,
      chargeUuid,
    )
    const sentenceIsInChain = this.courtAppearanceService.sentenceIsInChain(
      req.session,
      nomsId,
      chargeUuid,
      appearanceReference,
    )

    const errors = this.offenceService.setSentenceServeType(
      req.session,
      nomsId,
      courtCaseReference,
      chargeUuid,
      offenceSentenceServeTypeForm,
      existingSentenceServeType,
      sentenceIsInChain,
    )

    if (errors.length > 0) {
      req.flash('errors', errors)
      return res.redirect(
        `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseReference}/${addOrEditCourtAppearance}/${appearanceReference}/offences/${chargeUuid}/sentence-serve-type${submitQuery.length > 0 ? `${submitQuery}&hasErrors=true` : '?hasErrors=true'}`,
      )
    }

    const serveType = offenceSentenceServeTypeForm.sentenceServeType
    const isConsecutive = serveType === extractKeyValue(sentenceServeTypes, sentenceServeTypes.CONSECUTIVE)
    const redirectBase = `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseReference}/${addOrEditCourtAppearance}/${appearanceReference}/sentencing/offences/${chargeUuid}`

    if (submitToEditOffence) {
      const newType = serveType
      if (sentenceIsInChain && existingSentenceServeType !== newType) {
        if (newType === extractKeyValue(sentenceServeTypes, sentenceServeTypes.CONCURRENT)) {
          this.offenceService.setSentenceToConcurrent(req.session, nomsId, courtCaseReference, chargeUuid)
        }
        if (newType === extractKeyValue(sentenceServeTypes, sentenceServeTypes.FORTHWITH)) {
          this.offenceService.setSentenceToForthwith(req.session, nomsId, courtCaseReference, chargeUuid)
        }
        if (isConsecutive) {
          this.offenceService.setSentenceToConsecutive(req.session, nomsId, courtCaseReference, chargeUuid)
        }
      }
      if (isConsecutive) {
        return res.redirect(`${redirectBase}/sentence-consecutive-to${submitQuery}`)
      }

      // Go back to edit screen as fallback
      return res.redirect(
        `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseReference}/${addOrEditCourtAppearance}/${appearanceReference}/offences/${chargeUuid}/edit-offence?submitToEditOffence=true`,
      )
    }

    if (isConsecutive) {
      return res.redirect(`${redirectBase}/sentence-consecutive-to${submitQuery}`)
    }

    return this.saveSessionOffenceInAppearance(
      req,
      res,
      nomsId,
      addOrEditCourtCase,
      courtCaseReference,
      addOrEditCourtAppearance,
      appearanceReference,
      chargeUuid,
    )
  }

  public getConvictionDate: RequestHandler = async (req, res): Promise<void> => {
    const {
      nomsId,
      courtCaseReference,
      chargeUuid,
      appearanceReference,
      addOrEditCourtCase,
      addOrEditCourtAppearance,
    } = req.params
    const offenceConvictionDateForm = (req.flash('offenceConvictionDateForm')[0] || {}) as OffenceConvictionDateForm
    const { submitToEditOffence, invalidatedFrom } = req.query
    let convictionDateDay: number | string = offenceConvictionDateForm['convictionDate-day']
    let convictionDateMonth: number | string = offenceConvictionDateForm['convictionDate-month']
    let convictionDateYear: number | string = offenceConvictionDateForm['convictionDate-year']
    const offence = this.offenceService.getSessionOffence(req.session, nomsId, courtCaseReference, chargeUuid)
    const convictionDateValue = offence.sentence?.convictionDate
    if (convictionDateValue && Object.keys(offenceConvictionDateForm).length === 0) {
      const convictionDate = new Date(convictionDateValue)
      convictionDateDay = convictionDate.getDate()
      convictionDateMonth = convictionDate.getMonth() + 1
      convictionDateYear = convictionDate.getFullYear()
    }
    const submitQuery = this.queryParametersToString(submitToEditOffence, invalidatedFrom)
    let backLink = `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseReference}/${addOrEditCourtAppearance}/${appearanceReference}/offences/${chargeUuid}/count-number`
    if (invalidatedFrom) {
      backLink = `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseReference}/${addOrEditCourtAppearance}/${appearanceReference}/offences/${chargeUuid}/edit-offence`
    } else if (submitToEditOffence) {
      backLink = `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseReference}/${addOrEditCourtAppearance}/${appearanceReference}/offences/${chargeUuid}/edit-offence?submitToEditOffence=true`
    }
    const offenceHint = await this.getOffenceHint(offence, req.user.username)
    return res.render('pages/offence/offence-conviction-date', {
      nomsId,
      courtCaseReference,
      chargeUuid,
      appearanceReference,
      addOrEditCourtCase,
      addOrEditCourtAppearance,
      convictionDateDay,
      convictionDateMonth,
      convictionDateYear,
      submitToEditOffence,
      isAddOffences: this.isAddJourney(addOrEditCourtCase, addOrEditCourtAppearance),
      offenceHint,
      errors: req.flash('errors') || [],
      submitQuery,
      backLink,
    })
  }

  public submitConvictionDate: RequestHandler = async (req, res): Promise<void> => {
    const {
      nomsId,
      courtCaseReference,
      chargeUuid,
      appearanceReference,
      addOrEditCourtCase,
      addOrEditCourtAppearance,
    } = req.params
    const { submitToEditOffence, invalidatedFrom } = req.query
    const submitQuery = this.queryParametersToString(submitToEditOffence, invalidatedFrom)
    const offenceConvictionDateForm = trimForm<OffenceConvictionDateForm>(req.body)

    const errors = this.offenceService.setConvictionDateForm(
      req.session,
      nomsId,
      courtCaseReference,
      chargeUuid,
      offenceConvictionDateForm,
      this.courtAppearanceService.getWarrantDate(req.session, nomsId, appearanceReference),
    )
    if (errors.length > 0) {
      req.flash('errors', errors)
      req.flash('offenceConvictionDateForm', { ...offenceConvictionDateForm })
      return res.redirect(
        `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseReference}/${addOrEditCourtAppearance}/${appearanceReference}/offences/${chargeUuid}/conviction-date${submitQuery.length > 0 ? `${submitQuery}&hasErrors=true` : '?hasErrors=true'}`,
      )
    }

    if (invalidatedFrom) {
      return res.redirect(
        `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseReference}/${addOrEditCourtAppearance}/${appearanceReference}/offences/${chargeUuid}/sentence-type${submitQuery}`,
      )
    }
    if (submitToEditOffence) {
      const offence = this.offenceService.getSessionOffence(req.session, nomsId, courtCaseReference, chargeUuid)
      const hasInvalidatedOffence = await this.courtAppearanceService.checkConvictionDateHasInvalidatedOffence(
        req.session,
        nomsId,
        chargeUuid,
        offence,
        res.locals.prisoner.dateOfBirth,
        req.user.username,
        appearanceReference,
      )
      if (hasInvalidatedOffence) {
        this.offenceService.invalidateFromConvictionDate(req.session, nomsId, courtCaseReference, chargeUuid)
        return res.redirect(
          `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseReference}/${addOrEditCourtAppearance}/${appearanceReference}/offences/${chargeUuid}/sentence-type?invalidatedFrom=${InvalidatedFrom.CONVICTION_DATE}`,
        )
      }
      return res.redirect(
        `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseReference}/${addOrEditCourtAppearance}/${appearanceReference}/offences/${chargeUuid}/edit-offence?submitToEditOffence=true`,
      )
    }
    return res.redirect(
      `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseReference}/${addOrEditCourtAppearance}/${appearanceReference}/offences/${chargeUuid}/sentence-type`,
    )
  }

  private periodLengthQueryParameterToString(periodLengthType, submitToEditOffence, invalidatedFrom): string {
    const submitQueries: string[] = [`periodLengthType=${periodLengthType}`]
    if (submitToEditOffence) {
      submitQueries.push('submitToEditOffence=true')
    }
    if (invalidatedFrom) {
      submitQueries.push(`invalidatedFrom=${invalidatedFrom}`)
    }
    return `?${submitQueries.join('&')}`
  }

  public getCheckOffenceAnswers: RequestHandler = async (req, res): Promise<void> => {
    const { nomsId, courtCaseReference, appearanceReference, addOrEditCourtCase, addOrEditCourtAppearance } = req.params
    const courtAppearance = this.courtAppearanceService.getSessionCourtAppearance(
      req.session,
      nomsId,
      appearanceReference,
    )
    const consecutiveToSentenceDetails = await this.getConsecutiveToFromApi(req, nomsId, appearanceReference)
    const sentenceTypeIds = Array.from(
      new Set(
        courtAppearance.offences
          .filter(offence => offence.sentence?.sentenceTypeId)
          .map(offence => offence.sentence?.sentenceTypeId),
      ),
    )
    const offenceCodes = Array.from(
      new Set(
        courtAppearance.offences
          .map(offence => offence.offenceCode)
          .concat(consecutiveToSentenceDetails.sentences.map(consecutiveToDetails => consecutiveToDetails.offenceCode)),
      ),
    )
    const outcomeIds = Array.from(new Set(courtAppearance.offences.map(offence => offence.outcomeUuid)))
    const courtIds = Array.from(
      new Set(consecutiveToSentenceDetails.sentences.map(consecutiveToDetails => consecutiveToDetails.courtCode)),
    )
    const [offenceMap, sentenceTypeMap, outcomeMap, courtMap] = await Promise.all([
      this.manageOffencesService.getOffenceMap(
        offenceCodes,
        req.user.username,
        offencesToOffenceDescriptions(courtAppearance.offences, consecutiveToSentenceDetails.sentences),
      ),
      this.refDataService.getSentenceTypeMap(sentenceTypeIds, req.user.username),
      this.refDataService.getChargeOutcomeMap(outcomeIds, req.user.username),
      this.courtRegisterService.getCourtMap(courtIds, req.user.username),
    ])

    const offences = courtAppearance.offences.map((offence, index) => {
      return { ...offence, index }
    })

    let chargeIdsWithMissingData = []
    if (courtAppearance.isCommonPlatformJourney) {
      const errors = this.courtAppearanceService.validateAllOffences(req.session, nomsId, appearanceReference)
      chargeIdsWithMissingData = errors.map(it => it.chargeId)
    }

    const [custodialOffences, nonCustodialOffences, offencesToReview] = offences.reduce(
      ([custodialList, nonCustodialList, reviewList], offence, index) => {
        if (chargeIdsWithMissingData.includes(offence.chargeUuid)) {
          return [custodialList, nonCustodialList, [...reviewList, { ...offence, index }]]
        }
        const outcomeType = outcomeMap[offence.outcomeUuid]?.outcomeType
        if (outcomeType === 'SENTENCING') {
          return [[...custodialList, { ...offence, index }], nonCustodialList, reviewList]
        }
        return [custodialList, [...nonCustodialList, { ...offence, index }], reviewList]
      },
      [[], [], []],
    )

    const consecutiveToSentenceMap = this.getConsecutiveToSentenceDetailsMap(
      offences,
      consecutiveToSentenceDetails,
      offenceMap,
      courtMap,
    )
    const overallSentenceLength = this.courtAppearanceService.getOverallCustodialSentenceLength(
      req.session,
      nomsId,
      appearanceReference,
    )
    return res.render('pages/offence/check-offence-answers', {
      nomsId,
      courtCaseReference,
      courtAppearance: { ...courtAppearance, offences: orderOffences(courtAppearance.offences) },
      appearanceReference,
      addOrEditCourtCase,
      addOrEditCourtAppearance,
      offenceMap,
      sentenceTypeMap,
      outcomeMap,
      offences,
      custodialOffences,
      nonCustodialOffences,
      offencesToReview,
      consecutiveToSentenceMap,
      isAddOffences: this.isAddJourney(addOrEditCourtCase, addOrEditCourtAppearance),
      errors: req.flash('errors') || [],
      showAddMultipleCountsLink:
        courtAppearance.warrantType === 'NON_SENTENCING' && !courtAppearance.isCommonPlatformJourney,
      showDuplicateOffenceLink:
        config.featureToggles.multipleOffenceInstances &&
        courtAppearance.warrantType === 'SENTENCING' &&
        addOrEditCourtAppearance === 'add-court-appearance',
      overallSentenceLength,
    })
  }

  public submitCheckOffenceAnswers: RequestHandler = async (req, res): Promise<void> => {
    const { nomsId, courtCaseReference, appearanceReference, addOrEditCourtCase, addOrEditCourtAppearance } = req.params
    const offenceFinishedAddingForm = trimForm<OffenceFinishedAddingForm>(req.body)
    let errors = this.courtAppearanceService.checkFinishingOffences(offenceFinishedAddingForm)
    if (offenceFinishedAddingForm.finishedAddingOffences === 'true') {
      errors = this.courtAppearanceService.validateAllOffences(req.session, nomsId, appearanceReference)
    }
    if (errors.length > 0) {
      const courtAppearance = this.courtAppearanceService.getSessionCourtAppearance(
        req.session,
        nomsId,
        appearanceReference,
      )
      if (courtAppearance.isCommonPlatformJourney && courtAppearance.warrantType === 'SENTENCING') {
        req.flash('errors', [
          {
            text: 'You must update offences with missing information',
            href: errors[0].href,
          },
        ])
      } else {
        req.flash('errors', errors)
      }

      return res.redirect(
        `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseReference}/${addOrEditCourtAppearance}/${appearanceReference}/offences/check-offence-answers?hasErrors=true`,
      )
    }
    this.courtAppearanceService.setOffenceSentenceAccepted(
      req.session,
      nomsId,
      offenceFinishedAddingForm.finishedAddingOffences === 'true',
      appearanceReference,
    )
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

  public getSentenceLengthMismatch: RequestHandler = async (req, res): Promise<void> => {
    const { nomsId, courtCaseReference, appearanceReference, addOrEditCourtCase, addOrEditCourtAppearance } = req.params
    const courtAppearance = this.courtAppearanceService.getSessionCourtAppearance(
      req.session,
      nomsId,
      appearanceReference,
    )

    const overallSentenceLengthComparison = await this.calculateReleaseDatesService.compareOverallSentenceLength(
      courtAppearance,
      req.user.username,
    )
    const isAddJourney = this.isAddJourney(addOrEditCourtCase, addOrEditCourtAppearance)
    let backLink = JourneyUrls.updateOffenceOutcomes(
      nomsId,
      addOrEditCourtCase,
      courtCaseReference,
      addOrEditCourtAppearance,
      appearanceReference,
    )
    if (isAddJourney) {
      backLink = JourneyUrls.checkOffenceAnswers(
        nomsId,
        addOrEditCourtCase,
        courtCaseReference,
        addOrEditCourtAppearance,
        appearanceReference,
      )
    }
    const overallSentenceLength = this.courtAppearanceService.getOverallCustodialSentenceLength(
      req.session,
      nomsId,
      appearanceReference,
    )
    return res.render('pages/offence/sentence-length-mismatch', {
      nomsId,
      courtCaseReference,
      courtAppearance,
      appearanceReference,
      addOrEditCourtCase,
      addOrEditCourtAppearance,
      overallSentenceLengthComparison,
      backLink,
      isAddJourney,
      overallSentenceLength,
    })
  }

  public continueSentenceLengthMismatch: RequestHandler = async (req, res): Promise<void> => {
    const { nomsId, courtCaseReference, appearanceReference, addOrEditCourtCase, addOrEditCourtAppearance } = req.params
    this.courtAppearanceService.setOffenceSentenceAccepted(req.session, nomsId, true, appearanceReference)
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

  public addAnotherOffence: RequestHandler = async (req, res): Promise<void> => {
    const {
      nomsId,
      courtCaseReference,
      chargeUuid,
      appearanceReference,
      addOrEditCourtCase,
      addOrEditCourtAppearance,
    } = req.params
    this.offenceService.clearAllOffences(req.session, nomsId, courtCaseReference)
    return res.redirect(
      `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseReference}/${addOrEditCourtAppearance}/${appearanceReference}/offences/${chargeUuid}/offence-date`,
    )
  }

  public getDeleteOffence: RequestHandler = async (req, res): Promise<void> => {
    const {
      nomsId,
      courtCaseReference,
      chargeUuid,
      appearanceReference,
      addOrEditCourtCase,
      addOrEditCourtAppearance,
    } = req.params
    const urlParameters = req.params as unknown as UrlParameters
    const courtAppearance = this.courtAppearanceService.getSessionCourtAppearance(
      req.session,
      nomsId,
      appearanceReference,
    )
    const offence = courtAppearance.offences.find(o => o.chargeUuid === chargeUuid)
    const sentenceUuidsInSession = courtAppearance.offences.filter(o => o.sentence).map(o => o.sentence.sentenceUuid)
    let consecutiveToSentenceDetails = { sentences: [] }
    let sessionConsecutiveTo: Offence | undefined
    if (offence.sentence?.consecutiveToSentenceUuid) {
      if (!sentenceUuidsInSession.some(uuid => uuid === offence.sentence?.consecutiveToSentenceUuid)) {
        consecutiveToSentenceDetails = await this.remandAndSentencingService.getConsecutiveToDetails(
          [offence.sentence?.consecutiveToSentenceUuid],
          req.user.username,
        )
      } else {
        sessionConsecutiveTo = courtAppearance.offences.find(
          appearanceOffence => appearanceOffence.sentence?.sentenceUuid === offence.sentence?.consecutiveToSentenceUuid,
        )
      }
    }

    const [offenceMap, courtMap] = await Promise.all([
      this.manageOffencesService.getOffenceMap(
        Array.from(
          new Set(
            [offence.offenceCode, sessionConsecutiveTo?.offenceCode].concat(
              consecutiveToSentenceDetails.sentences.map(consecutiveToDetails => consecutiveToDetails.offenceCode),
            ),
          ),
        ),
        req.user.username,
        offencesToOffenceDescriptions(courtAppearance.offences, consecutiveToSentenceDetails.sentences),
      ),
      this.courtRegisterService.getCourtMap(
        consecutiveToSentenceDetails.sentences.map(consecutiveToDetails => consecutiveToDetails.courtCode),
        req.user.username,
      ),
    ])
    let sentenceTypeMap = {}
    if (offence.sentence?.sentenceTypeId) {
      sentenceTypeMap = {
        [offence.sentence?.sentenceTypeId]: (
          await this.refDataService.getSentenceTypeById(offence.sentence?.sentenceTypeId, req.user.username)
        ).description,
      }
    }
    let outcomeMap = {}
    if (offence.outcomeUuid) {
      outcomeMap = {
        [offence.outcomeUuid]: (await this.refDataService.getChargeOutcomeById(offence.outcomeUuid, req.user.username))
          .outcomeName,
      }
    }
    const consecutiveToSentenceDetailsMap = this.getConsecutiveToSentenceDetailsMap(
      [offence, sessionConsecutiveTo],
      consecutiveToSentenceDetails,
      offenceMap,
      courtMap,
    )
    let cancelLink = JourneyUrls.checkOffenceAnswers(
      nomsId,
      addOrEditCourtCase,
      courtCaseReference,
      addOrEditCourtAppearance,
      appearanceReference,
    )
    if (this.isEditJourney(addOrEditCourtCase, addOrEditCourtAppearance)) {
      if (courtAppearance.warrantType === 'SENTENCING') {
        cancelLink = JourneyUrls.sentencingHearing(
          nomsId,
          addOrEditCourtCase,
          courtCaseReference,
          addOrEditCourtAppearance,
          appearanceReference,
        )
      } else if (courtAppearance.warrantType === 'APPEAL') {
        cancelLink = AppealsJourneyUrls.hearingDetails(urlParameters)
      } else if (BREACH_WARRANT_TYPES.includes(courtAppearance.warrantType)) {
        cancelLink = BreachJourneyUrls.hearingDetails(urlParameters)
      } else {
        cancelLink = JourneyUrls.nonSentencingHearing(
          nomsId,
          addOrEditCourtCase,
          courtCaseReference,
          addOrEditCourtAppearance,
          appearanceReference,
        )
      }
    } else if (courtAppearance.warrantType === 'APPEAL') {
      cancelLink = AppealsJourneyUrls.recordAppeal(urlParameters)
    }

    return res.render('pages/offence/delete-offence', {
      nomsId,
      courtCaseReference,
      offence,
      chargeUuid,
      appearanceReference,
      addOrEditCourtCase,
      addOrEditCourtAppearance,
      errors: req.flash('errors') || [],
      offenceMap,
      sentenceTypeMap,
      consecutiveToSentenceDetailsMap,
      courtMap,
      isAddOffences: this.isAddJourney(addOrEditCourtCase, addOrEditCourtAppearance),
      isEditJourney: this.isEditJourney(addOrEditCourtCase, addOrEditCourtAppearance),
      outcomeMap,
      cancelLink,
    })
  }

  public submitDeleteOffence: RequestHandler = async (req, res): Promise<void> => {
    const {
      nomsId,
      courtCaseReference,
      chargeUuid,
      appearanceReference,
      addOrEditCourtCase,
      addOrEditCourtAppearance,
    } = req.params
    const urlParameters = req.params as unknown as UrlParameters
    const sentenceIsInChain = this.courtAppearanceService.sentenceIsInChain(
      req.session,
      nomsId,
      chargeUuid,
      appearanceReference,
    )

    if (sentenceIsInChain) {
      return res.redirect(
        `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseReference}/${addOrEditCourtAppearance}/${appearanceReference}/sentencing/offences/${chargeUuid}/delete-sentence-in-chain`,
      )
    }
    const deletedOffence = this.courtAppearanceService.deleteOffence(
      req.session,
      nomsId,
      chargeUuid,
      appearanceReference,
    )
    const warrantType = this.courtAppearanceService.getWarrantType(req.session, nomsId, appearanceReference)
    if (this.isEditJourney(addOrEditCourtCase, addOrEditCourtAppearance)) {
      const offenceDetails = await this.manageOffencesService.getOffenceByCode(
        deletedOffence.offenceCode,
        req.user.username,
        deletedOffence.legacyData?.offenceDescription,
      )
      req.flash('deleteOffenceDetails', `${offenceDetails.code} ${offenceDetails.description}`)
      if (warrantType === 'SENTENCING') {
        return res.redirect(
          JourneyUrls.sentencingHearing(
            nomsId,
            addOrEditCourtCase,
            courtCaseReference,
            addOrEditCourtAppearance,
            appearanceReference,
          ),
        )
      }
      if (warrantType === 'APPEAL') {
        if (deletedOffence.outcomeUuid === REPLACEMENT_OUTCOME_UUID) {
          req.flash('successNotificationBanner', {
            type: SuccessNotificationEnum.REPLACED_OUTCOME_DELETED,
            title: 'The outcome has been deleted',
            message: 'You must now delete the sentence that was associated with the deleted outcome.',
          })
        } else {
          req.flash('successNotificationBanner', {
            type: SuccessNotificationEnum.OFFENCE_DELETED,
            title: 'This offence has been deleted.',
            message: `${offenceDetails.code} ${offenceDetails.description}`,
          })
        }
        return res.redirect(AppealsJourneyUrls.hearingDetails(urlParameters))
      }

      if (BREACH_WARRANT_TYPES.includes(warrantType)) {
        return res.redirect(BreachJourneyUrls.hearingDetails(urlParameters))
      }

      return res.redirect(
        JourneyUrls.nonSentencingHearing(
          nomsId,
          addOrEditCourtCase,
          courtCaseReference,
          addOrEditCourtAppearance,
          appearanceReference,
        ),
      )
    }
    if (warrantType === 'APPEAL') {
      return res.redirect(AppealsJourneyUrls.recordAppeal(urlParameters))
    }
    return res.redirect(
      JourneyUrls.checkOffenceAnswers(
        nomsId,
        addOrEditCourtCase,
        courtCaseReference,
        addOrEditCourtAppearance,
        appearanceReference,
      ),
    )
  }

  public loadEditOffence: RequestHandler = async (req, res): Promise<void> => {
    const {
      nomsId,
      courtCaseReference,
      chargeUuid,
      appearanceReference,
      addOrEditCourtCase,
      addOrEditCourtAppearance,
    } = req.params
    this.offenceService.clearAllOffences(req.session, nomsId, courtCaseReference)
    const offence = this.courtAppearanceService.getOffence(req.session, nomsId, chargeUuid, appearanceReference)
    this.offenceService.setSessionOffence(req.session, nomsId, courtCaseReference, offence)
    if (this.isEditJourney(addOrEditCourtCase, addOrEditCourtAppearance)) {
      const warrantType = this.courtAppearanceService.getWarrantType(req.session, nomsId, appearanceReference)
      const cantEditErrors = this.courtAppearanceService.checkAppearanceCanEditOffences(
        req.session,
        nomsId,
        appearanceReference,
      )
      if (cantEditErrors.length) {
        req.flash('errors', cantEditErrors)
        if (warrantType === 'SENTENCING') {
          return res.redirect(
            JourneyUrls.sentencingHearing(
              nomsId,
              addOrEditCourtCase,
              courtCaseReference,
              addOrEditCourtAppearance,
              appearanceReference,
            ),
          )
        }
        return res.redirect(
          JourneyUrls.nonSentencingHearing(
            nomsId,
            addOrEditCourtCase,
            courtCaseReference,
            addOrEditCourtAppearance,
            appearanceReference,
          ),
        )
      }
      const hasManyPeriodLengthsSameType = this.groupPeriodLengthsByType(offence).find(
        periodLength => periodLength.lengths.length > 1,
      )
      if (hasManyPeriodLengthsSameType) {
        if (warrantType === 'SENTENCING') {
          return res.redirect(
            `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseReference}/${addOrEditCourtAppearance}/${appearanceReference}/sentencing/offences/${chargeUuid}/correct-many-period-length-interrupt`,
          )
        }
        return res.redirect(
          `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseReference}/${addOrEditCourtAppearance}/${appearanceReference}/offences/${chargeUuid}/correct-many-period-length-interrupt`,
        )
      }
    }
    return res.redirect(
      `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseReference}/${addOrEditCourtAppearance}/${appearanceReference}/offences/${chargeUuid}/edit-offence?submitToEditOffence=true`,
    )
  }

  public loadDuplicateOffence: RequestHandler = async (req, res): Promise<void> => {
    const {
      nomsId,
      courtCaseReference,
      chargeUuid,
      appearanceReference,
      addOrEditCourtCase,
      addOrEditCourtAppearance,
    } = req.params
    const checkOffenceAnswersUrl = JourneyUrls.checkOffenceAnswers(
      nomsId,
      addOrEditCourtCase,
      courtCaseReference,
      addOrEditCourtAppearance,
      appearanceReference,
    )
    const originalOffence = this.courtAppearanceService.getOffence(req.session, nomsId, chargeUuid, appearanceReference)
    if (!config.featureToggles.multipleOffenceInstances || !originalOffence) {
      return res.redirect(checkOffenceAnswersUrl)
    }
    this.offenceService.clearAllOffences(req.session, nomsId, courtCaseReference)
    this.offenceService.setSessionDuplicatedOffence(req.session, nomsId, courtCaseReference, originalOffence)
    return res.redirect(
      `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseReference}/${addOrEditCourtAppearance}/${appearanceReference}/offences/duplicate-offence`,
    )
  }

  public getDuplicateOffence: RequestHandler = async (req, res): Promise<void> => {
    const { nomsId, courtCaseReference, appearanceReference, addOrEditCourtCase, addOrEditCourtAppearance } = req.params
    const [duplicatedOffence] = this.offenceService.getAllOffences(req.session, nomsId, courtCaseReference)
    if (!config.featureToggles.multipleOffenceInstances || !duplicatedOffence) {
      return res.redirect(
        JourneyUrls.checkOffenceAnswers(
          nomsId,
          addOrEditCourtCase,
          courtCaseReference,
          addOrEditCourtAppearance,
          appearanceReference,
        ),
      )
    }
    return this.renderEditOffence(
      req,
      res,
      duplicatedOffence.chargeUuid,
      'pages/offence/add-duplicated-offence-details',
      {
        showHearingDetails: true,
        backLink: JourneyUrls.checkOffenceAnswers(
          nomsId,
          addOrEditCourtCase,
          courtCaseReference,
          addOrEditCourtAppearance,
          appearanceReference,
        ),
      },
    )
  }

  public submitDuplicateOffence: RequestHandler = async (req, res): Promise<void> => {
    const { nomsId, courtCaseReference, appearanceReference, addOrEditCourtCase, addOrEditCourtAppearance } = req.params
    const [duplicatedOffence] = this.offenceService.getAllOffences(req.session, nomsId, courtCaseReference)
    if (config.featureToggles.multipleOffenceInstances && duplicatedOffence) {
      const errors = this.offenceService.validateDuplicatedOffenceMandatoryFields(duplicatedOffence)
      if (errors.length > 0) {
        req.flash('errors', errors)
        return res.redirect(
          `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseReference}/${addOrEditCourtAppearance}/${appearanceReference}/offences/duplicate-offence?hasErrors=true`,
        )
      }
      delete duplicatedOffence.duplicatedFromUuid
      this.saveAllOffencesToAppearance(req.session, nomsId, appearanceReference, courtCaseReference)
    }
    return res.redirect(
      JourneyUrls.checkOffenceAnswers(
        nomsId,
        addOrEditCourtCase,
        courtCaseReference,
        addOrEditCourtAppearance,
        appearanceReference,
      ),
    )
  }

  public getEditOffence: RequestHandler = async (req, res): Promise<void> => {
    const {
      nomsId,
      courtCaseReference,
      chargeUuid,
      appearanceReference,
      addOrEditCourtCase,
      addOrEditCourtAppearance,
    } = req.params
    const offence = this.offenceService.getSessionOffence(req.session, nomsId, courtCaseReference, chargeUuid)
    if (offence.duplicatedFromUuid) {
      return res.redirect(
        `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseReference}/${addOrEditCourtAppearance}/${appearanceReference}/offences/duplicate-offence`,
      )
    }
    return this.renderEditOffence(req, res, req.params.chargeUuid)
  }

  private async renderEditOffence(
    req,
    res,
    chargeUuid: string,
    template: string = 'pages/offence/edit-offence',
    overrides: Record<string, unknown> = {},
  ): Promise<void> {
    const { nomsId, courtCaseReference, appearanceReference, addOrEditCourtCase, addOrEditCourtAppearance } = req.params
    const { submitToEditOffence } = req.query
    const offence = this.offenceService.getSessionOffence(req.session, nomsId, courtCaseReference, chargeUuid)

    const courtCodes = []
    const offenceCodes = [offence.offenceCode]
    let sentenceConsecutiveToDetails: SentenceConsecutiveToDetails | undefined
    let consecutiveToOffence
    const appearance = this.courtAppearanceService.getSessionCourtAppearance(req.session, nomsId, appearanceReference)
    const sentenceUuidsInSession = appearance.offences.filter(o => o.sentence).map(o => o.sentence.sentenceUuid)
    if (offence.sentence?.consecutiveToSentenceUuid) {
      if (!sentenceUuidsInSession.some(uuid => uuid === offence.sentence?.consecutiveToSentenceUuid)) {
        const consecutiveToDetails = await this.remandAndSentencingService.getConsecutiveToDetails(
          [offence.sentence.consecutiveToSentenceUuid],
          req.user.username,
        )
        // eslint-disable-next-line prefer-destructuring
        sentenceConsecutiveToDetails = consecutiveToDetails.sentences[0]
        courtCodes.push(sentenceConsecutiveToDetails.courtCode)
        offenceCodes.push(sentenceConsecutiveToDetails.offenceCode)
      } else {
        consecutiveToOffence = this.courtAppearanceService.getSessionOffenceBySentenceUuid(
          req.session,
          nomsId,
          offence.sentence.consecutiveToSentenceUuid,
          appearanceReference,
        )
        offenceCodes.push(consecutiveToOffence.offenceCode)
      }
    }
    const [offenceMap, courtMap] = await Promise.all([
      await this.manageOffencesService.getOffenceMap(
        offenceCodes,
        req.user.username,
        offencesToOffenceDescriptions([offence], sentenceConsecutiveToDetails ? [sentenceConsecutiveToDetails] : []),
      ),
      await this.courtRegisterService.getCourtMap(courtCodes, req.user.username),
    ])

    let sentenceType: SentenceType
    let periodLengths = []

    if (offence.sentence) {
      periodLengths = this.groupPeriodLengthsByType(offence)
      if (offence.sentence.sentenceTypeId) {
        sentenceType = await this.refDataService.getSentenceTypeById(
          offence.sentence?.sentenceTypeId,
          req.user.username,
        )

        const expectedPeriodLengthTypes = sentenceTypePeriodLengths[sentenceType.classification]?.periodLengths ?? []
        expectedPeriodLengthTypes
          .filter(
            expectedType =>
              !periodLengths.some(periodLength => periodLength.type === expectedType.type) &&
              !offence.isGeneratedBreachOffence,
          )
          .map(expectedType => {
            return {
              key: periodLengthTypeHeadings[expectedType.type].toLowerCase(),
              type: expectedType.type,
            }
          })
          .forEach(periodLength => periodLengths.push(periodLength))
      }
    }
    let outcome
    if (offence.outcomeUuid) {
      outcome = (await this.refDataService.getChargeOutcomeById(offence.outcomeUuid, req.user.username)).outcomeName
    }
    let consecutiveToDetails
    if (offence.sentence?.consecutiveToSentenceUuid) {
      if (!sentenceUuidsInSession.some(uuid => uuid === offence.sentence?.consecutiveToSentenceUuid)) {
        consecutiveToDetails = sentenceConsecutiveToDetailsToConsecutiveToDetails(
          sentenceConsecutiveToDetails,
          offenceMap,
          courtMap,
        )
      } else {
        consecutiveToDetails = offenceToConsecutiveToDetails(consecutiveToOffence, offenceMap)
      }
    }
    return res.render(template, {
      nomsId,
      courtCaseReference,
      offence,
      chargeUuid,
      appearanceReference,
      addOrEditCourtCase,
      addOrEditCourtAppearance,
      errors: req.flash('errors') || [],
      offenceMap,
      sentenceType: sentenceTypeValueOrLegacy(sentenceType?.description, offence.sentence?.legacyData),
      outcome,
      periodLengthTypeHeadings,
      isAddOffences: this.isAddJourney(addOrEditCourtCase, addOrEditCourtAppearance),
      consecutiveToDetails,
      submitToEditOffence,
      periodLengths: periodLengths.sort(
        (a, b) =>
          (PERIOD_TYPE_PRIORITY[a.type] ?? PERIOD_TYPE_PRIORITY.UNSUPPORTED) -
          (PERIOD_TYPE_PRIORITY[b.type] ?? PERIOD_TYPE_PRIORITY.UNSUPPORTED),
      ),
      sentenceTypeClassification: sentenceType?.classification,
      showHearingDetails: this.isEditJourney(addOrEditCourtCase, addOrEditCourtAppearance),
      showOutcomeCta: this.isRepeatJourney(addOrEditCourtCase, addOrEditCourtAppearance) && !offence.updatedOutcome,
      isBreachGeneratedOffence: offence.isGeneratedBreachOffence === 'true',
      showOffenceValuesRow: config.featureToggles.chargeValue && isMonetaryValueOffence(offence.offenceCode),
      ...overrides,
    })
  }

  public submitEditOffence: RequestHandler = async (req, res, next): Promise<void> => {
    const {
      nomsId,
      courtCaseReference,
      chargeUuid,
      appearanceReference,
      addOrEditCourtCase,
      addOrEditCourtAppearance,
    } = req.params
    const offence = this.offenceService.getSessionOffence(req.session, nomsId, courtCaseReference, chargeUuid)
    if (offence.duplicatedFromUuid) {
      await this.submitDuplicateOffence(req, res, next)
      return undefined
    }
    const errors = this.offenceService.validateOffenceMandatoryFields(offence)
    if (errors.length > 0) {
      req.flash('errors', errors)
      return res.redirect(
        `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseReference}/${addOrEditCourtAppearance}/${appearanceReference}/offences/${chargeUuid}/edit-offence?hasErrors=true`,
      )
    }

    this.saveAllOffencesToAppearance(req.session, nomsId, appearanceReference, courtCaseReference)
    const warrantType = this.courtAppearanceService.getWarrantType(req.session, nomsId, appearanceReference)

    return this.editOffenceCompletionRouting(
      addOrEditCourtCase,
      addOrEditCourtAppearance,
      warrantType,
      res,
      nomsId,
      courtCaseReference,
      appearanceReference,
    )
  }

  public cancelOffenceInputs = async (req, res): Promise<void> => {
    const { nomsId, courtCaseReference, appearanceReference, addOrEditCourtCase, addOrEditCourtAppearance } = req.params
    return this.editOffenceCompletionRouting(
      addOrEditCourtCase,
      addOrEditCourtAppearance,
      this.courtAppearanceService.getWarrantType(req.session, nomsId, appearanceReference),
      res,
      nomsId,
      courtCaseReference,
      appearanceReference,
    )
  }

  private editOffenceCompletionRouting(
    addOrEditCourtCase: string,
    addOrEditCourtAppearance: string,
    warrantType: string,
    res,
    nomsId: string,
    courtCaseReference: string,
    appearanceReference: string,
  ) {
    if (this.isEditJourney(addOrEditCourtCase, addOrEditCourtAppearance)) {
      if (warrantType === 'SENTENCING') {
        return res.redirect(
          JourneyUrls.sentencingHearing(
            nomsId,
            addOrEditCourtCase,
            courtCaseReference,
            addOrEditCourtAppearance,
            appearanceReference,
          ),
        )
      }
      if (warrantType === 'APPEAL') {
        return res.redirect(
          AppealsJourneyUrls.hearingDetails({
            nomsId,
            addOrEditCourtCase,
            courtCaseReference,
            addOrEditCourtAppearance,
            appearanceReference,
          }),
        )
      }
      if (BREACH_WARRANT_TYPES.includes(warrantType)) {
        return res.redirect(
          BreachJourneyUrls.hearingDetails({
            nomsId,
            addOrEditCourtCase,
            courtCaseReference,
            addOrEditCourtAppearance,
            appearanceReference,
          }),
        )
      }
      return res.redirect(
        JourneyUrls.nonSentencingHearing(
          nomsId,
          addOrEditCourtCase,
          courtCaseReference,
          addOrEditCourtAppearance,
          appearanceReference,
        ),
      )
    }
    if (this.isAddJourney(addOrEditCourtCase, addOrEditCourtAppearance)) {
      return res.redirect(
        JourneyUrls.checkOffenceAnswers(
          nomsId,
          addOrEditCourtCase,
          courtCaseReference,
          addOrEditCourtAppearance,
          appearanceReference,
        ),
      )
    }
    if (warrantType === 'SENTENCING') {
      return res.redirect(
        JourneyUrls.updateOffenceOutcomes(
          nomsId,
          addOrEditCourtCase,
          courtCaseReference,
          addOrEditCourtAppearance,
          appearanceReference,
        ),
      )
    }
    if (warrantType === 'APPEAL') {
      return res.redirect(
        AppealsJourneyUrls.recordAppeal({
          nomsId,
          addOrEditCourtCase,
          courtCaseReference,
          addOrEditCourtAppearance,
          appearanceReference,
        }),
      )
    }
    return res.redirect(
      JourneyUrls.reviewOffences(
        nomsId,
        addOrEditCourtCase,
        courtCaseReference,
        addOrEditCourtAppearance,
        appearanceReference,
      ),
    )
  }

  public getReviewOffences: RequestHandler = async (req, res): Promise<void> => {
    const { nomsId, courtCaseReference, appearanceReference, addOrEditCourtCase, addOrEditCourtAppearance } = req.params
    const { offences } = this.courtAppearanceService.getSessionCourtAppearance(req.session, nomsId, appearanceReference)
    const courtIds = Array.from(
      new Set(
        offences
          .map(offence => offence.mergedFromCase?.courtCode)
          .filter(courtId => courtId !== undefined && courtId !== null),
      ),
    )

    const sentenceTypeIds = Array.from(
      new Set(
        offences.filter(offence => offence.sentence?.sentenceTypeId).map(offence => offence.sentence?.sentenceTypeId),
      ),
    )
    const offenceCodes = Array.from(new Set(offences.map(offence => offence.offenceCode)))
    const outcomeIds = Array.from(new Set(offences.map(offence => offence.outcomeUuid)))

    const [offenceMap, sentenceTypeMap, outcomeMap, courtMap] = await Promise.all([
      this.manageOffencesService.getOffenceMap(
        offenceCodes,
        req.user.username,
        offencesToOffenceDescriptions(offences, []),
      ),
      this.refDataService.getSentenceTypeMap(sentenceTypeIds, req.user.username),
      this.refDataService.getChargeOutcomeMap(outcomeIds, req.user.username),
      this.courtRegisterService.getCourtMap(courtIds, req.user.username),
    ])
    const [changedOffences, unchangedOffences] = offences.reduce(
      ([changedList, unchangedList], offence, index) => {
        return offence.updatedOutcome
          ? [[...changedList, { ...offence, index }], unchangedList]
          : [changedList, [...unchangedList, { ...offence, index }]]
      },
      [[], []],
    )

    const mergedFromText = this.getMergedFromText(
      offences?.filter(offence => offence.mergedFromCase != null).map(offence => offence.mergedFromCase),
      courtMap,
    )

    const auditDetails = {
      courtCaseUuids: [courtCaseReference],
      courtAppearanceUuids: [appearanceReference],
      chargeUuid: offences?.map(offence => offence.chargeUuid),
      sentenceUuids: [],
      periodLengthUuids: [],
      documentUuids: [],
    }

    await this.auditService.logPageView(Page.REVIEW_OFFENCES, {
      who: res.locals.user.username,
      correlationId: req.id,
      subjectType: 'PRISONER_ID',
      subjectId: nomsId,
      details: auditDetails,
    })

    const bulkOffenceTobeUpdated = unchangedOffences.length > 1 && changedOffences.length === 0

    return res.render('pages/offence/review-offences', {
      nomsId,
      courtCaseReference,
      appearanceReference,
      addOrEditCourtCase,
      addOrEditCourtAppearance,
      offenceMap,
      sentenceTypeMap,
      changedOffences,
      unchangedOffences,
      outcomeMap,
      mergedFromText,
      courtMap,
      bulkOffenceTobeUpdated,
      errors: req.flash('errors') || [],
      isAddOffences: this.isAddJourney(addOrEditCourtCase, addOrEditCourtAppearance),
    })
  }

  public submitReviewOffences: RequestHandler = async (req, res): Promise<void> => {
    const { nomsId, courtCaseReference, appearanceReference, addOrEditCourtCase, addOrEditCourtAppearance } = req.params
    const reviewOffenceForm = trimForm<ReviewOffencesForm>(req.body)

    const { isMissedHearing } = this.courtAppearanceService.getSessionCourtAppearance(
      req.session,
      nomsId,
      appearanceReference,
    )
    let errors = this.offenceService.validateReviewOffencesForm(reviewOffenceForm, isMissedHearing)
    if (reviewOffenceForm.changeOffence === 'true') {
      errors = this.courtAppearanceService.validateAllOffences(req.session, nomsId, appearanceReference)
    }
    if (errors.length > 0) {
      req.flash('errors', errors)
      return res.redirect(
        `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseReference}/${addOrEditCourtAppearance}/${appearanceReference}/review-offences?hasErrors=true`,
      )
    }
    this.courtAppearanceService.setOffenceSentenceAccepted(
      req.session,
      nomsId,
      reviewOffenceForm.changeOffence === 'true',
      appearanceReference,
    )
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

  public getUpdateOffenceOutcomes: RequestHandler = async (req, res): Promise<void> => {
    const { nomsId, courtCaseReference, appearanceReference, addOrEditCourtCase, addOrEditCourtAppearance } = req.params
    const courtAppearance = this.courtAppearanceService.getSessionCourtAppearance(
      req.session,
      nomsId,
      appearanceReference,
    )
    const { offences, warrantType } = courtAppearance

    const { backTo, chargeUuid } = req.query // Query parameter to determine navigation context
    const backLink =
      backTo === 'OUTCOME'
        ? `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseReference}/${addOrEditCourtAppearance}/${appearanceReference}/offences/${chargeUuid}/update-offence-outcome`
        : JourneyUrls.taskList(
            nomsId,
            addOrEditCourtCase,
            courtCaseReference,
            addOrEditCourtAppearance,
            appearanceReference,
          )

    const consecutiveToSentenceDetails = await this.getConsecutiveToFromApi(req, nomsId, appearanceReference)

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
        offencesToOffenceDescriptions(courtAppearance.offences, consecutiveToSentenceDetails.sentences),
      ),
      this.refDataService.getSentenceTypeMap(sentenceTypeIds, req.user.username),
      this.refDataService.getChargeOutcomeMap(outcomeIds, req.user.username),
      this.courtRegisterService.getCourtMap(courtIds, req.user.username),
    ])

    const [unchangedOffences, custodialChangedOffences, nonCustodialChangedOffences] = offences.reduce(
      (acc, offence, index) => {
        const [unchangedList, custodialList, nonCustodialList] = acc

        if (offence.outcomeUuid && offence.updatedOutcome) {
          const outcome = outcomeMap[offence.outcomeUuid]

          if (outcome.outcomeType === 'SENTENCING') {
            return [unchangedList, [...custodialList, { ...offence, index }], nonCustodialList]
          }
          if (outcome.outcomeType === 'NON_CUSTODIAL') {
            return [unchangedList, custodialList, [...nonCustodialList, { ...offence, index }]]
          }
        }
        return [[...unchangedList, { ...offence, index }], custodialList, nonCustodialList]
      },
      [[], [], []] as [Offence[], Offence[], Offence[]],
    )
    const consecutiveToSentenceMap = this.getConsecutiveToSentenceDetailsMap(
      offences,
      consecutiveToSentenceDetails,
      offenceMap,
      courtMap,
    )

    const mergedFromText = this.getMergedFromText(
      offences?.filter(offence => offence.mergedFromCase != null).map(offence => offence.mergedFromCase),
      courtMap,
    )
    const overallSentenceLength = this.courtAppearanceService.getOverallCustodialSentenceLength(
      req.session,
      nomsId,
      appearanceReference,
    )
    return res.render('pages/offence/update-offence-outcomes', {
      nomsId,
      courtCaseReference,
      appearanceReference,
      addOrEditCourtCase,
      addOrEditCourtAppearance,
      offenceMap,
      sentenceTypeMap,
      unchangedOffences,
      custodialChangedOffences,
      nonCustodialChangedOffences,
      outcomeMap,
      courtAppearance,
      warrantType,
      backLink,
      consecutiveToSentenceMap,
      mergedFromText,
      courtMap,
      errors: req.flash('errors') || [],
      isAddOffences: this.isAddJourney(addOrEditCourtCase, addOrEditCourtAppearance),
      overallSentenceLength,
      applyOutcomeToMultipleOffences: config.featureToggles.applyOutcomeToMultipleOffences,
    })
  }

  public submitUpdateOffenceOutcomes: RequestHandler = async (req, res): Promise<void> => {
    const { nomsId, courtCaseReference, appearanceReference, addOrEditCourtCase, addOrEditCourtAppearance } = req.params
    const updateOffenceOutcomesForm = trimForm<UpdateOffenceOutcomesForm>(req.body)

    let errors = this.offenceService.validateUpdateOffenceOutcomesForm(updateOffenceOutcomesForm)
    if (updateOffenceOutcomesForm.finishedReviewOffenceOutcomes === 'true') {
      errors = this.courtAppearanceService.validateAllOffences(req.session, nomsId, appearanceReference)
    }
    if (errors.length > 0) {
      req.flash('errors', errors)
      return res.redirect(
        `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseReference}/${addOrEditCourtAppearance}/${appearanceReference}/update-offence-outcomes?hasErrors=true`,
      )
    }

    this.courtAppearanceService.setOffenceSentenceAccepted(
      req.session,
      nomsId,
      updateOffenceOutcomesForm.finishedReviewOffenceOutcomes === 'true',
      appearanceReference,
    )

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

  private async getOffenceDescription(req, res, nomsId: string, courtCaseReference: string, chargeUuid?: string) {
    if (!chargeUuid) {
      return null
    }

    const offence = this.offenceService.getSessionOffence(req.session, nomsId, courtCaseReference, chargeUuid)

    if (!offence.offenceCode) {
      return null
    }

    const offenceDesc = await this.manageOffencesService.getOffenceByCode(
      offence.offenceCode,
      res.locals.user.username,
      offence.legacyData?.offenceDescription,
    )

    return `This offence will replace ${offenceDesc.code} - ${offenceDesc.description}`
  }

  private async determineSentenceServeType(
    req,
    res,
    nomsId: string,
    addOrEditCourtCase: string,
    courtCaseReference: string,
    addOrEditCourtAppearance: string,
    appearanceReference: string,
    chargeUuid: string,
  ) {
    const isFirstSentence = this.courtAppearanceService.hasNoSentences(req.session, nomsId, appearanceReference)

    if (isFirstSentence) {
      const warrantDate = this.courtAppearanceService.getWarrantDate(req.session, nomsId, appearanceReference)
      const { sentence } = this.offenceService.getSessionOffence(req.session, nomsId, courtCaseReference, chargeUuid)
      const { hasSentenceToChainTo } = await this.remandAndSentencingService.hasSentenceToChainTo(
        nomsId,
        dayjs(warrantDate),
        sentence?.legacyData?.bookingId ?? res.locals.prisoner.bookingId,
        req.user.username,
      )
      if (hasSentenceToChainTo) {
        return res.redirect(
          `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseReference}/${addOrEditCourtAppearance}/${appearanceReference}/sentencing/offences/${chargeUuid}/is-sentence-consecutive-to`,
        )
      }
      this.offenceService.setSentenceServeType(
        req.session,
        nomsId,
        courtCaseReference,
        chargeUuid,
        {
          sentenceServeType: extractKeyValue(sentenceServeTypes, sentenceServeTypes.FORTHWITH),
        },
        null,
        false,
      )
      return this.saveSessionOffenceInAppearance(
        req,
        res,
        nomsId,
        addOrEditCourtCase,
        courtCaseReference,
        addOrEditCourtAppearance,
        appearanceReference,
        chargeUuid,
      )
    }
    return res.redirect(
      `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseReference}/${addOrEditCourtAppearance}/${appearanceReference}/offences/${chargeUuid}/sentence-serve-type`,
    )
  }
}
