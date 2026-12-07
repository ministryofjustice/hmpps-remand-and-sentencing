import RemandAndSentencingApiClient from '../data/remandAndSentencingApiClient'
import logger from '../../logger'

export default class AppealsService {
  constructor(private readonly remandAndSentencingApiClient: RemandAndSentencingApiClient) {}

  public async hasSentenceVariedAppeal(courtCaseUuid: string, chargeUuid: string, username: string): Promise<boolean> {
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
}
