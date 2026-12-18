import type {
  AppealAnyChargesRetrialedForm,
  AppealOverallRetrialOutcomeForm,
  AppealRetrialOutcomeAppliedAllForm,
} from 'forms'
import type { SessionData } from 'express-session'
import type { UrlParameters } from 'models'
import RemandAndSentencingApiClient from '../data/remandAndSentencingApiClient'
import logger from '../../logger'
import validate from '../validation/validation'
import CourtAppearanceService from './courtAppearanceService'

export default class AppealsService {
  constructor(
    private readonly remandAndSentencingApiClient: RemandAndSentencingApiClient,
    private readonly courtAppearanceService: CourtAppearanceService,
  ) {}

  public async showImportantInformation(
    isEditJourney: boolean,
    courtCaseReference: string,
    chargeUuid: string,
    periodLengthType: string,
    username: string,
  ): Promise<boolean> {
    const supportedPeriodLengthTypes = [
      'SENTENCE_LENGTH',
      'CUSTODIAL_TERM',
      'LICENCE_PERIOD',
      'TARIFF_LENGTH',
      'TERM_LENGTH',
    ]

    const hasSentenceVariedAppeal = isEditJourney
      ? await this.hasSentenceVariedAppeal(courtCaseReference, chargeUuid, username)
      : false
    const supportedPeriodLengthType = supportedPeriodLengthTypes.includes(periodLengthType)
    const showSentenceVariedBanner = supportedPeriodLengthType && hasSentenceVariedAppeal
    return showSentenceVariedBanner
  }

  private async hasSentenceVariedAppeal(courtCaseUuid: string, chargeUuid: string, username: string): Promise<boolean> {
    try {
      return await this.remandAndSentencingApiClient.hasSentenceVariedChargeOutcomeData(
        courtCaseUuid,
        chargeUuid,
        username,
      )
    } catch (e) {
      logger.warn(
        `Unable to determine sentence varied appeal for charge ${chargeUuid} on court case ${courtCaseUuid}`,
        e,
      )
      return false
    }
  }

  public checkAnyChargesRetrialed(
    session: Partial<SessionData>,
    urlParameters: UrlParameters,
    anyChargesRetrialedForm: AppealAnyChargesRetrialedForm,
  ): {
    text?: string
    html?: string
    href: string
  }[] {
    const errors = validate(
      anyChargesRetrialedForm,
      { anyRetrialed: 'required' },
      { 'required.anyRetrialed': 'You must select whether any of the offences have been sent to retrial' },
    )
    if (errors.length === 0) {
      const courtAppearance = this.courtAppearanceService.getSessionCourtAppearance(session, urlParameters)
      if (anyChargesRetrialedForm.anyRetrialed === 'false' && courtAppearance.retrialAppearance) {
        const { urlParameters: retrialUrlParameters } = this.courtAppearanceService.getSessionRetrialCourtAppearance(
          session,
          urlParameters,
        )
        this.courtAppearanceService.deleteCourtAppearance(session, retrialUrlParameters)
        delete courtAppearance.retrialAppearance
        this.courtAppearanceService.setSessionCourtAppearance(session, urlParameters, courtAppearance)
      }
    }
    return errors
  }

  setAppealRetrialOutcome(
    session: Partial<SessionData>,
    urlParameters: UrlParameters,
    appealOverallRetrialOutcomeForm: AppealOverallRetrialOutcomeForm,
  ): {
    text?: string
    html?: string
    href: string
  }[] {
    const errors = validate(
      appealOverallRetrialOutcomeForm,
      {
        overallRetrialOutcome: 'required',
      },
      {
        'required.overallRetrialOutcome': 'You must select the overall outcome for the retrial',
      },
    )
    if (errors.length === 0) {
      const courtAppearance = this.courtAppearanceService.getSessionCourtAppearance(session, urlParameters)
      const { retrialAppearance: retrialCourtAppearance, urlParameters: retrialUrlParameters } =
        this.courtAppearanceService.getSessionRetrialCourtAppearance(session, urlParameters)
      retrialCourtAppearance.appearanceOutcomeUuid = appealOverallRetrialOutcomeForm.overallRetrialOutcome
      this.courtAppearanceService.setSessionCourtAppearance(session, retrialUrlParameters, retrialCourtAppearance)
      courtAppearance.retrialAppearance = {
        courtCaseUuid: retrialUrlParameters.courtCaseReference,
        appearanceUuid: retrialUrlParameters.appearanceReference,
      }
      this.courtAppearanceService.setSessionCourtAppearance(session, urlParameters, courtAppearance)
    }
    return errors
  }

  setRetrialOutcomeAppliedAll(
    session: Partial<SessionData>,
    urlParameters: UrlParameters,
    retrialOutcomeAppliedAllForm: AppealRetrialOutcomeAppliedAllForm,
  ): {
    text?: string
    html?: string
    href: string
  }[] {
    const errors = validate(
      retrialOutcomeAppliedAllForm,
      {
        outcomeAppliedAll: 'required',
      },
      {
        'required.outcomeAppliedAll': 'You must select the overall remand or bail outcome ',
      },
    )
    if (errors.length === 0) {
      const { retrialAppearance, urlParameters: retrialUrlParameters } =
        this.courtAppearanceService.getSessionRetrialCourtAppearance(session, urlParameters)
      retrialAppearance.caseOutcomeAppliedAll = retrialOutcomeAppliedAllForm.outcomeAppliedAll
      this.courtAppearanceService.setSessionCourtAppearance(session, retrialUrlParameters, retrialAppearance)
    }

    return errors
  }
}
