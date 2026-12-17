import { RequestHandler } from 'express'
import dayjs from 'dayjs'
import createError from 'http-errors'
import type { UrlParameters } from 'models'
import config from '../config'
import BaseRoutes from './baseRoutes'
import JourneyUrls from './data/JourneyUrls'
import { chargeToOffence } from '../utils/mappingUtils'
import type { Charge, CourtAppearance } from '../@types/remandAndSentencingApi'

export type SelectableHearing = {
  appearanceUuid: string
  courtCode: string
  appearanceDate: string
  charges: Charge[]
}

export type SelectableHearings = {
  previousHearing: SelectableHearing | null
  nextHearing: SelectableHearing | null
}

export default class MissedHearingRoutes extends BaseRoutes {
  public newJourney: RequestHandler = async (req, res, next): Promise<void> => {
    const urlParameters = req.params as unknown as UrlParameters
    if (!config.featureToggles.missedHearing || this.isAddJourney(urlParameters)) {
      return next(createError(404, 'Not found'))
    }
    this.courtAppearanceService.clearSessionCourtAppearance(req.session, urlParameters.nomsId)
    this.offenceService.clearAllOffences(req.session, urlParameters.nomsId, urlParameters.courtCaseReference)
    this.courtAppearanceService.startMissedHearing(req.session, urlParameters)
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

  public getSelectOffences: RequestHandler = async (req, res, next): Promise<void> => {
    const urlParameters = req.params as unknown as UrlParameters
    const { username } = res.locals.user
    const courtAppearance = this.courtAppearanceService.getSessionCourtAppearance(req.session, urlParameters)
    if (!this.isMissedHearingJourney(courtAppearance)) {
      return next(createError(404, 'Not found'))
    }
    const taskListUrl = JourneyUrls.taskList(
      urlParameters.nomsId,
      urlParameters.addOrEditCourtCase,
      urlParameters.courtCaseReference,
      urlParameters.addOrEditCourtAppearance,
      urlParameters.appearanceReference,
    )
    if (!courtAppearance.warrantDate) {
      return res.redirect(taskListUrl)
    }

    const { previousHearing, nextHearing } = await this.getSelectableHearingsForCase(
      urlParameters.courtCaseReference,
      courtAppearance.warrantDate,
      username,
    )
    const hearings = [previousHearing, nextHearing]
    const charges = this.getEligibleCharges(courtAppearance.warrantDate, previousHearing, nextHearing)
    const offenceDescriptions = charges
      .filter(charge => charge.legacyData?.offenceDescription)
      .map(charge => [charge.offenceCode, charge.legacyData.offenceDescription]) as [string, string][]
    const [offenceMap, courtMap] = await Promise.all([
      this.manageOffencesService.getOffenceMap(
        charges.map(charge => charge.offenceCode),
        username,
        offenceDescriptions,
      ),
      this.courtRegisterService.getCourtMap(
        hearings.filter(hearing => hearing).map(hearing => hearing.courtCode),
        username,
      ),
    ])
    const selectedChargeUuids = courtAppearance.offences.map(offence => offence.chargeUuid)

    return res.render('pages/courtAppearance/select-missed-hearing-offences', {
      ...urlParameters,
      previousHearing,
      nextHearing,
      offenceMap,
      courtMap,
      selectedChargeUuids,
      backLink: taskListUrl,
    })
  }

  public submitSelectOffences: RequestHandler = async (req, res, next): Promise<void> => {
    const urlParameters = req.params as unknown as UrlParameters
    const { username } = res.locals.user
    const courtAppearance = this.courtAppearanceService.getSessionCourtAppearance(req.session, urlParameters)
    if (!this.isMissedHearingJourney(courtAppearance) || !courtAppearance.warrantDate) {
      return next(createError(404, 'Not found'))
    }

    const submitted = [req.body.chargeUuids ?? []].flat() as string[]
    const { previousHearing, nextHearing } = await this.getSelectableHearingsForCase(
      urlParameters.courtCaseReference,
      courtAppearance.warrantDate,
      username,
    )
    const selectedOffences = this.getEligibleCharges(courtAppearance.warrantDate, previousHearing, nextHearing)
      .filter(charge => submitted.includes(charge.chargeUuid))
      .map((charge, index) => ({ ...chargeToOffence(charge, index), sentence: undefined, outcomeUuid: undefined }))

    // Persist to session
    this.courtAppearanceService.setMissedHearingOffences(req.session, urlParameters, selectedOffences)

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

  public getSelectableHearings(allAppearances: CourtAppearance[], missedHearingDate: Date): SelectableHearings {
    const dateSortedAppearancesWithFilteredCharges = [...allAppearances]
      .map((appearance: CourtAppearance) => ({
        ...appearance,
        charges: this.filterByOffenceStartDateAfterMissedHearing(missedHearingDate, appearance.charges),
      }))
      .sort((a, b) => dayjs(a.appearanceDate).diff(dayjs(b.appearanceDate)))

    // Get first hearing on or before the missedHearingDate
    const previousAppearance = dateSortedAppearancesWithFilteredCharges
      .filter(appearance => !dayjs(appearance.appearanceDate).isAfter(missedHearingDate, 'day'))
      .at(-1)
    // Get first hearing after the missedHearingDate
    const nextAppearance = dateSortedAppearancesWithFilteredCharges.find(appearance =>
      dayjs(appearance.appearanceDate).isAfter(missedHearingDate, 'day'),
    )

    const previousHearing: SelectableHearing = this.filterByInterimChargeHearing(previousAppearance)

    const chargesToExcludeInNextHearing = new Set(previousHearing?.charges.map(charge => charge.chargeUuid))
    const nextHearing: SelectableHearing = this.filterByInterimChargeHearing(
      nextAppearance,
      chargesToExcludeInNextHearing,
    )

    return { previousHearing, nextHearing } as SelectableHearings
  }

  private isMissedHearingJourney = (courtAppearance: { isMissedHearing?: boolean }): boolean =>
    config.featureToggles.missedHearing && Boolean(courtAppearance.isMissedHearing)

  private getSelectableHearingsForCase = async (
    courtCaseReference: string,
    warrantDate: Date,
    username: string,
  ): Promise<SelectableHearings> => {
    const courtCase = await this.remandAndSentencingService.getCourtCaseDetails(courtCaseReference, username)
    return this.getSelectableHearings(courtCase.appearances, dayjs(warrantDate).toDate())
  }

  public getEligibleCharges = (missedHearingDate: Date, ...hearings: (SelectableHearing | null)[]): Charge[] => {
    return hearings.flatMap(hearing =>
      this.filterByOffenceStartDateAfterMissedHearing(missedHearingDate, hearing?.charges),
    )
  }

  private filterByOffenceStartDateAfterMissedHearing(missedHearingDate: Date, charges: Charge[]): Charge[] {
    return (
      charges?.filter(
        charge => !charge.offenceStartDate || !dayjs(charge.offenceStartDate).isAfter(missedHearingDate, 'day'),
      ) ?? []
    )
  }

  private filterByInterimChargeHearing = (
    appearance: CourtAppearance,
    excludedChargeUuids: Set<string> = new Set(),
  ): SelectableHearing => {
    if (!appearance) {
      return null
    }
    const charges = appearance.charges.filter(
      charge => this.isInterimCharge(charge) && !excludedChargeUuids.has(charge.chargeUuid),
    )
    return {
      appearanceUuid: appearance.appearanceUuid,
      courtCode: appearance.courtCode,
      appearanceDate: appearance.appearanceDate,
      charges,
    }
  }

  private isInterimCharge = (charge: Charge): boolean => {
    const dispositionCode = charge.outcome?.dispositionCode ?? charge.legacyData?.outcomeDispositionCode
    return dispositionCode === 'INTERIM' || dispositionCode === 'I'
  }
}
