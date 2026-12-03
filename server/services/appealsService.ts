import { SENTENCE_VARIED_OUTCOME_UUID } from '../utils/constants'
import RemandAndSentencingApiClient from '../data/remandAndSentencingApiClient'
import logger from '../../logger'

export default class AppealsService {
  constructor(private readonly remandAndSentencingApiClient: RemandAndSentencingApiClient) {}

  public async hasSentenceVariedAppeal(courtCaseUuid: string, username: string): Promise<boolean> {
    try {
      const courtCase = await this.remandAndSentencingApiClient.getCourtCaseByUuid(courtCaseUuid, username)
      const appearances = courtCase?.appearances ?? []
      return appearances.some(
        appearance =>
          appearance.warrantType === 'APPEAL' &&
          appearance.outcome?.relatedChargeOutcomeUuid === SENTENCE_VARIED_OUTCOME_UUID,
      )
    } catch (e) {
      logger.warn(`Unable to determine sentence varied appeal for court case ${courtCaseUuid}`, e)
      return false
    }
  }
}
