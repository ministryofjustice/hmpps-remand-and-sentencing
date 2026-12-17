import type { AppealAnyChargesRetrialedForm } from 'forms'
import RemandAndSentencingApiClient from '../data/remandAndSentencingApiClient'
import logger from '../../logger'
import validate from '../validation/validation'

export default class AppealsService {
  constructor(private readonly remandAndSentencingApiClient: RemandAndSentencingApiClient) {}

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

  public checkAnyChargesRetrialed(anyChargesRetrialedForm: AppealAnyChargesRetrialedForm): {
    text?: string
    html?: string
    href: string
  }[] {
    const errors = validate(
      anyChargesRetrialedForm,
      { anyRetrialed: 'required' },
      { 'required.anyRetrialed': 'You must select whether any of the offences have been sent to retrial' },
    )
    return errors
  }
}
