import { asSystem, RestClient } from '@ministryofjustice/hmpps-rest-client'
import type { AuthenticationClient } from '@ministryofjustice/hmpps-auth-clients'
import type { Response as SuperAgentResponse } from 'superagent'
import type { CourtCase as PageCourtCaseContent } from '../@types/remandAndSentencingApi'
import config from '../config'
import logger from '../../logger'

export type CourtCaseSummaryApiResponse =
  | {
      status: 'READY'
      courtCaseUuid: string
      summary: string
      generatedAt: string
      generationMode: 'LLM' | 'TEMPLATE'
      fromCache: boolean
    }
  | {
      status: 'GENERATING'
    }

export type PrisonerCourtCasesSummaryApiResponse =
  | {
      status: 'READY'
      prisonerId: string
      summary: string
      summarisedCourtCaseCount: number
      totalCourtCaseCount: number
      generatedAt: string
      generationMode: 'LLM' | 'TEMPLATE'
      fromCache: boolean
    }
  | {
      status: 'GENERATING'
    }
  | {
      status: 'NONE'
    }

export default class RemandAndSentencingSummariserApiClient extends RestClient {
  constructor(authenticationClient: AuthenticationClient) {
    super(
      'Remand and Sentencing Summariser API',
      config.apis.remandAndSentencingSummariser,
      logger,
      authenticationClient,
    )
  }

  async summariseCourtCase(
    courtCase: PageCourtCaseContent,
    username: string,
    courtNames?: Record<string, string>,
    offenceDescriptions?: Record<string, string>,
  ): Promise<CourtCaseSummaryApiResponse> {
    const payload = {
      ...courtCase,
      ...(courtNames ? { courtNames } : {}),
      ...(offenceDescriptions ? { offenceDescriptions } : {}),
    }

    const response = await this.post<SuperAgentResponse>(
      {
        path: `/court-case/${courtCase.courtCaseUuid}/summary`,
        data: payload,
        raw: true,
        retries: 0,
      },
      asSystem(username),
    )

    if (response.status === 202 || response.body?.status === 'GENERATING') {
      return { status: 'GENERATING' }
    }

    return {
      status: 'READY',
      courtCaseUuid: response.body.courtCaseUuid,
      summary: response.body.summary,
      generatedAt: response.body.generatedAt,
      generationMode: response.body.generationMode,
      fromCache: response.body.fromCache,
    }
  }

  async summarisePrisonerCourtCases(
    prisonerId: string,
    username: string,
    totalCourtCaseCount?: number,
    caseReferencesByCourtCaseUuid?: Record<string, string[]>,
  ): Promise<PrisonerCourtCasesSummaryApiResponse> {
    const payload = {
      ...(totalCourtCaseCount !== undefined ? { totalCourtCaseCount } : {}),
      ...(caseReferencesByCourtCaseUuid ? { caseReferencesByCourtCaseUuid } : {}),
    }

    const response = await this.post<SuperAgentResponse>(
      {
        path: `/person/${prisonerId}/court-cases/summary`,
        data: payload,
        raw: true,
        retries: 0,
      },
      asSystem(username),
    )

    if (response.status === 204) {
      return { status: 'NONE' }
    }

    if (response.status === 202 || response.body?.status === 'GENERATING') {
      return { status: 'GENERATING' }
    }

    return {
      status: 'READY',
      prisonerId: response.body.prisonerId,
      summary: response.body.summary,
      summarisedCourtCaseCount: response.body.summarisedCourtCaseCount,
      totalCourtCaseCount: response.body.totalCourtCaseCount,
      generatedAt: response.body.generatedAt,
      generationMode: response.body.generationMode,
      fromCache: response.body.fromCache,
    }
  }
}
