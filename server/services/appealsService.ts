import { SENTENCE_VARIED_OUTCOME_UUID } from '../utils/constants'
import RemandAndSentencingApiClient from '../data/remandAndSentencingApiClient'

export default class AppealsService {
  constructor(private readonly remandAndSentencingApiClient: RemandAndSentencingApiClient) {}

  public async hasSentenceVariedAppeal(courtCaseUuid: string, username: string): Promise<boolean> {
    const courtCase = await this.remandAndSentencingApiClient.getCourtCaseByUuid(courtCaseUuid, username)
    const appearances = courtCase?.appearances ?? []
    return appearances.some(
      appearance =>
        appearance.warrantType === 'APPEAL' &&
        appearance.outcome?.relatedChargeOutcomeUuid === SENTENCE_VARIED_OUTCOME_UUID,
    )
  }
}
