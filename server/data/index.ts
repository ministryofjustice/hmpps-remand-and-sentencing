/*
 * Do appinsights first as it does some magic instrumentation work, i.e. it affects other 'require's
 * In particular, applicationinsights automatically collects bunyan logs
 */
import { AuthenticationClient, InMemoryTokenStore, RedisTokenStore } from '@ministryofjustice/hmpps-auth-clients'
import applicationInfoSupplier from '../applicationInfo'

import { createRedisClient } from './redisClient'
import config from '../config'
import FeComponentsClient from './feComponentsClient'
import HmppsAuditClient from './hmppsAuditClient'
import logger from '../../logger'
import CalculateReleaseDatesApiClient from './calculateReleaseDatesApiClient'
import CourtCasesReleaseDatesApiClient from './courtCasesReleaseDatesApiClient'
import CourtRegisterApiClient from './courtRegisterApiClient'
import DocumentManagementApiClient from './documentManagementApiClient'
import ManageOffencesApiClient from './manageOffencesApiClient'
import PrisonApiClient from './prisonApiClient'
import PrisonerSearchApiClient from './prisonerSearchApiClient'
import RemandAndSentencingApiClient from './remandAndSentencingApiClient'
import RemandAndSentencingSummariserApiClient from './remandAndSentencingSummariserApiClient'
import CourtDataIngestionApiClient from './courtDataIngestionApiClient'

const applicationInfo = applicationInfoSupplier()

export const dataAccess = () => {
  const hmppsAuthClient = new AuthenticationClient(
    config.apis.hmppsAuth,
    logger,
    config.redis.enabled ? new RedisTokenStore(createRedisClient()) : new InMemoryTokenStore(),
  )

  return {
    applicationInfo,
    hmppsAuthClient,
    hmppsAuditClient: new HmppsAuditClient(config.sqs.audit),
    feComponentsClient: new FeComponentsClient(hmppsAuthClient),
    calculateReleaseDatesApiClient: new CalculateReleaseDatesApiClient(hmppsAuthClient),
    courtCasesReleaseDatesApiClient: new CourtCasesReleaseDatesApiClient(hmppsAuthClient),
    courtRegisterApiClient: new CourtRegisterApiClient(hmppsAuthClient),
    documentManagementApiClient: new DocumentManagementApiClient(hmppsAuthClient),
    manageOffencesApiClient: new ManageOffencesApiClient(hmppsAuthClient),
    prisonApiClient: new PrisonApiClient(hmppsAuthClient),
    prisonerSearchApiClient: new PrisonerSearchApiClient(hmppsAuthClient),
    remandAndSentencingApiClient: new RemandAndSentencingApiClient(hmppsAuthClient),
    remandAndSentencingSummariserApiClient: new RemandAndSentencingSummariserApiClient(hmppsAuthClient),
    courtDataIngestionApiClient: new CourtDataIngestionApiClient(hmppsAuthClient),
  }
}

export type DataAccess = ReturnType<typeof dataAccess>

export { AuthenticationClient, HmppsAuditClient }
