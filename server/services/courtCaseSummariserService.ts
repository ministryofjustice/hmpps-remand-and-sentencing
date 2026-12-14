import type { CourtCase as PageCourtCaseContent } from '../@types/remandAndSentencingApi'
import RemandAndSentencingSummariserApiClient from '../data/remandAndSentencingSummariserApiClient'
import config from '../config'
import logger from '../../logger'
import formatCourtCaseSummaryHtml, { formatSummaryParagraphsHtml } from '../utils/formatCourtCaseSummary'

export type CourtCaseSummaryViewModel = {
  status: 'READY' | 'GENERATING'
  text: string
  html?: string
  paragraphsHtml?: string[]
}

export const SUMMARY_BEING_PREPARED_TEXT = 'Summary being prepared - refresh to see it'

export default class CourtCaseSummariserService {
  constructor(private readonly summariserApiClient: RemandAndSentencingSummariserApiClient) {}

  async getCourtCaseSummary(
    courtCase: PageCourtCaseContent,
    username: string,
    courtNames?: Record<string, string>,
    offenceDescriptions?: Record<string, string>,
    timeoutMs: number = config.apis.remandAndSentencingSummariser.timeout.deadline,
  ): Promise<CourtCaseSummaryViewModel | undefined> {
    let timer: NodeJS.Timeout | undefined

    const timeoutPromise = new Promise<never>((_, reject) => {
      timer = setTimeout(() => reject(new Error('Summariser timeout exceeded')), timeoutMs)
    })

    try {
      const result = await Promise.race([
        this.summariserApiClient.summariseCourtCase(courtCase, username, courtNames, offenceDescriptions),
        timeoutPromise,
      ])

      if (result.status === 'GENERATING') {
        return {
          status: 'GENERATING',
          text: SUMMARY_BEING_PREPARED_TEXT,
        }
      }

      if (!result.summary) {
        return undefined
      }

      return {
        status: 'READY',
        text: result.summary,
        html: formatCourtCaseSummaryHtml(result.summary),
        paragraphsHtml: formatSummaryParagraphsHtml(result.summary),
      }
    } catch (error) {
      const errorName = error instanceof Error ? error.name : 'UnknownError'
      logger.warn(
        { courtCaseUuid: courtCase.courtCaseUuid, errorName },
        'Unable to retrieve court case summary; rendering page without summary',
      )
      return undefined
    } finally {
      if (timer) {
        clearTimeout(timer)
      }
    }
  }

  async getPrisonerCourtCasesSummary(
    prisonerId: string,
    username: string,
    totalCourtCaseCount?: number,
    caseReferencesByCourtCaseUuid?: Record<string, string[]>,
    timeoutMs: number = config.apis.remandAndSentencingSummariser.timeout.deadline,
  ): Promise<CourtCaseSummaryViewModel | undefined> {
    let timer: NodeJS.Timeout | undefined

    const timeoutPromise = new Promise<never>((_, reject) => {
      timer = setTimeout(() => reject(new Error('Summariser timeout exceeded')), timeoutMs)
    })

    try {
      const result = await Promise.race([
        this.summariserApiClient.summarisePrisonerCourtCases(
          prisonerId,
          username,
          totalCourtCaseCount,
          caseReferencesByCourtCaseUuid,
        ),
        timeoutPromise,
      ])

      if (result.status === 'NONE' || result.status === 'GENERATING') {
        return undefined
      }

      if (!result.summary) {
        return undefined
      }

      return {
        status: 'READY',
        text: result.summary,
        html: formatCourtCaseSummaryHtml(result.summary),
        paragraphsHtml: formatSummaryParagraphsHtml(result.summary),
      }
    } catch (error) {
      const errorName = error instanceof Error ? error.name : 'UnknownError'
      logger.warn(
        { errorName },
        'Unable to retrieve prisoner court cases summary; rendering start page without summary',
      )
      return undefined
    } finally {
      if (timer) {
        clearTimeout(timer)
      }
    }
  }
}
