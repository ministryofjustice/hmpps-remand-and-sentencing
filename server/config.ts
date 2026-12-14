import { AgentConfig } from '@ministryofjustice/hmpps-rest-client'

const production = process.env.NODE_ENV === 'production'

function get<T>(name: string, fallback: T, options = { requireInProduction: false }): T | string {
  if (process.env[name]) {
    return process.env[name]
  }
  if (fallback !== undefined && (!production || !options.requireInProduction)) {
    return fallback
  }
  throw new Error(`Missing env var ${name}`)
}

const requiredInProduction = { requireInProduction: true }

const auditConfig = () => {
  const auditEnabled = get('AUDIT_ENABLED', 'false') === 'true'
  return {
    enabled: auditEnabled,
    queueUrl: get(
      'AUDIT_SQS_QUEUE_URL',
      'http://localhost:4566/000000000000/mainQueue',
      auditEnabled ? requiredInProduction : undefined,
    ),
    serviceName: get('AUDIT_SERVICE_NAME', 'UNASSIGNED', auditEnabled ? requiredInProduction : undefined),
    region: get('AUDIT_SQS_REGION', 'eu-west-2'),
  }
}

export default {
  buildNumber: get('BUILD_NUMBER', '1_0_0', requiredInProduction),
  productId: get('PRODUCT_ID', 'UNASSIGNED', requiredInProduction),
  gitRef: get('GIT_REF', 'xxxxxxxxxxxxxxxxxxx', requiredInProduction),
  branchName: get('GIT_BRANCH', 'xxxxxxxxxxxxxxxxxxx', requiredInProduction),
  production,
  https: process.env.NO_HTTPS === 'true' ? false : production,
  staticResourceCacheDuration: '1h',
  dateFormat: 'DD/MM/YYYY',
  dateTimeFormat: 'DD/MM/YYYY HH:mm',
  redis: {
    enabled: get('REDIS_ENABLED', 'false', requiredInProduction) === 'true',
    host: get('REDIS_HOST', '127.0.0.1', requiredInProduction),
    port: parseInt(process.env.REDIS_PORT, 10) || 6379,
    password: process.env.REDIS_AUTH_TOKEN,
    tls_enabled: get('REDIS_TLS_ENABLED', 'false'),
  },
  session: {
    secret: get('SESSION_SECRET', 'app-insecure-default-session', requiredInProduction),
    expiryMinutes: Number(get('WEB_SESSION_TIMEOUT_IN_MINUTES', 120)),
    recoveryTtlMinutes: Number(get('SESSION_RECOVERY_TTL_MINUTES', 30)),
  },
  apis: {
    hmppsAuth: {
      url: get('HMPPS_AUTH_URL', 'http://localhost:9090/auth', requiredInProduction),
      healthPath: '/health/ping',
      externalUrl: get('HMPPS_AUTH_EXTERNAL_URL', get('HMPPS_AUTH_URL', 'http://localhost:9090/auth')),
      timeout: {
        response: Number(get('HMPPS_AUTH_TIMEOUT_RESPONSE', 10000)),
        deadline: Number(get('HMPPS_AUTH_TIMEOUT_DEADLINE', 10000)),
      },
      agent: new AgentConfig(Number(get('HMPPS_AUTH_TIMEOUT_RESPONSE', 10000))),
      authClientId: get('AUTH_CODE_CLIENT_ID', 'clientid', requiredInProduction),
      authClientSecret: get('AUTH_CODE_CLIENT_SECRET', 'clientsecret', requiredInProduction),
      systemClientId: get('CLIENT_CREDS_CLIENT_ID', 'clientid', requiredInProduction),
      systemClientSecret: get('CLIENT_CREDS_CLIENT_SECRET', 'clientsecret', requiredInProduction),
    },
    tokenVerification: {
      url: get('TOKEN_VERIFICATION_API_URL', 'http://localhost:8100', requiredInProduction),
      healthPath: '/health/ping',
      timeout: {
        response: Number(get('TOKEN_VERIFICATION_API_TIMEOUT_RESPONSE', 5000)),
        deadline: Number(get('TOKEN_VERIFICATION_API_TIMEOUT_DEADLINE', 5000)),
      },
      agent: new AgentConfig(Number(get('TOKEN_VERIFICATION_API_TIMEOUT_RESPONSE', 5000))),
      enabled: get('TOKEN_VERIFICATION_ENABLED', 'false') === 'true',
    },
    prisonApi: {
      url: get('PRISON_API_URL', 'http://127.0.0.1:8080', requiredInProduction),
      healthPath: '/health/ping',
      timeout: {
        response: Number(get('PRISON_API_TIMEOUT_RESPONSE', 10000)),
        deadline: Number(get('PRISON_API_TIMEOUT_DEADLINE', 10000)),
      },
      agent: new AgentConfig(Number(get('PRISON_API_TIMEOUT_RESPONSE', 10000))),
    },
    courtRegisterApi: {
      url: get('COURT_REGISTER_API_URL', 'http://127.0.0.1:8080', requiredInProduction),
      healthPath: '/health/ping',
      timeout: {
        response: Number(get('COURT_REGISTER_API_TIMEOUT_RESPONSE', 10000)),
        deadline: Number(get('COURT_REGISTER_API_TIMEOUT_DEADLINE', 10000)),
      },
      agent: new AgentConfig(Number(get('COURT_REGISTER_API_TIMEOUT_RESPONSE', 10000))),
    },
    courtDataIngestionApi: {
      url: get('COURT_DATA_INGESTION_API_URL', 'http://127.0.0.1:8080', requiredInProduction),
      healthPath: '/health/ping',
      timeout: {
        response: Number(get('COURT_DATA_INGESTION_API_TIMEOUT_RESPONSE', 10000)),
        deadline: Number(get('COURT_DATA_INGESTION_API_TIMEOUT_DEADLINE', 10000)),
      },
      agent: new AgentConfig(Number(get('COURT_DATA_INGESTION_API_TIMEOUT_RESPONSE', 10000))),
    },
    manageOffencesApi: {
      url: get('MANAGE_OFFENCES_API_URL', 'http://127.0.0.1:8080', requiredInProduction),
      healthPath: '/health/ping',
      timeout: {
        response: Number(get('MANAGE_OFFENCES_API_TIMEOUT_RESPONSE', 10000)),
        deadline: Number(get('MANAGE_OFFENCES_API_TIMEOUT_DEADLINE', 10000)),
      },
      agent: new AgentConfig(Number(get('MANAGE_OFFENCES_API_TIMEOUT_RESPONSE', 10000))),
    },
    frontendComponents: {
      url: get('COMPONENT_API_URL', 'http://127.0.0.1:8082', requiredInProduction),
      healthPath: '/ping',
      timeout: {
        response: Number(get('COMPONENT_API_TIMEOUT_SECONDS', 10000)),
        deadline: Number(get('COMPONENT_API_TIMEOUT_SECONDS', 10000)),
      },
      agent: new AgentConfig(Number(get('COMPONENT_API_TIMEOUT_SECONDS', 10000))),
    },
    remandAndSentencingApi: {
      url: get('REMAND_AND_SENTENCING_API_URL', 'http://127.0.0.1:8080', requiredInProduction),
      healthPath: '/health/ping',
      timeout: {
        response: Number(get('REMAND_AND_SENTENCING_API_TIMEOUT_RESPONSE', 10000)),
        deadline: Number(get('REMAND_AND_SENTENCING_API_TIMEOUT_DEADLINE', 10000)),
      },
      agent: new AgentConfig(Number(get('REMAND_AND_SENTENCING_API_TIMEOUT_RESPONSE', 10000))),
    },
    remandAndSentencingSummariser: {
      url: get('REMAND_AND_SENTENCING_SUMMARISER_URL', 'http://127.0.0.1:8085', requiredInProduction),
      healthPath: '/health/ping',
      timeout: {
        response: Number(get('REMAND_AND_SENTENCING_SUMMARISER_TIMEOUT_RESPONSE', 35000)),
        deadline: Number(get('REMAND_AND_SENTENCING_SUMMARISER_TIMEOUT_DEADLINE', 35000)),
      },
      agent: new AgentConfig(Number(get('REMAND_AND_SENTENCING_SUMMARISER_TIMEOUT_RESPONSE', 35000))),
    },
    documentManagementApi: {
      url: get('DOCUMENT_MANAGEMENT_API_URL', 'http://127.0.0.1:8080', requiredInProduction),
      healthPath: '/health/ping',
      timeout: {
        response: Number(get('DOCUMENT_MANAGEMENT_API_TIMEOUT_RESPONSE', 10000)),
        deadline: Number(get('DOCUMENT_MANAGEMENT_API_TIMEOUT_DEADLINE', 10000)),
      },
      agent: new AgentConfig(Number(get('DOCUMENT_MANAGEMENT_API_TIMEOUT_RESPONSE', 10000))),
    },
    prisonerSearchApi: {
      url: get('PRISONER_SEARCH_API_URL', 'http://localhost:8110', requiredInProduction),
      healthPath: '/health/ping',
      timeout: {
        response: Number(get('PRISONER_SEARCH_API_TIMEOUT_RESPONSE', 10000)),
        deadline: Number(get('PRISONER_SEARCH_API_TIMEOUT_DEADLINE', 10000)),
      },
      agent: new AgentConfig(Number(get('PRISONER_SEARCH_API_TIMEOUT_RESPONSE', 10000))),
    },
    calculateReleaseDatesApi: {
      url: get('CALCULATE_RELEASE_DATES_API_URL', 'http://localhost:8110', requiredInProduction),
      healthPath: '/health/ping',
      timeout: {
        response: Number(get('CALCULATE_RELEASE_DATES_API_TIMEOUT_RESPONSE', 10000)),
        deadline: Number(get('CALCULATE_RELEASE_DATES_API_TIMEOUT_DEADLINE', 10000)),
      },
      agent: new AgentConfig(Number(get('CALCULATE_RELEASE_DATES_API_TIMEOUT_RESPONSE', 10000))),
    },
    courtCasesReleaseDatesApi: {
      url: get('COURT_CASES_RELEASE_DATES_API_URL', 'http://localhost:8083', requiredInProduction),
      healthPath: '/health/ping',
      timeout: {
        response: Number(get('COURT_CASES_RELEASE_DATES_API_TIMEOUT_RESPONSE', 10000)),
        deadline: Number(get('COURT_CASES_RELEASE_DATES_API_TIMEOUT_DEADLINE', 10000)),
      },
      agent: new AgentConfig(Number(get('COURT_CASES_RELEASE_DATES_API_TIMEOUT_RESPONSE', 10000))),
    },
  },
  digitalPrisonServices: {
    ui_url: get('DIGITAL_PRISON_SERVICES_URL', 'http://127.0.0.1:3000/dps', requiredInProduction),
  },
  adjustmentService: {
    ui_url: get('ADJUSTMENTS_UI_URL', 'http://127.0.0.1:3000/adjustments', requiredInProduction),
  },
  recordRecallsService: {
    ui_url: get('RECORD_RECALLS_UI_URL', 'http://127.0.0.1:3000/recalls', requiredInProduction),
  },
  bookASecureMoveService: {
    ui_url: get('BOOK_SECURE_MOVE_UI_URL', 'http://127.0.0.1:3000/bsm', requiredInProduction),
  },
  domain: get('INGRESS_URL', 'http://localhost:3000', requiredInProduction),
  sqs: {
    audit: auditConfig(),
  },
  ingressUrl: get('INGRESS_URL', 'http://localhost:3000', requiredInProduction),
  environmentName: get('ENVIRONMENT_NAME', ''),
  appInsightsConnectionString: get('APPLICATIONINSIGHTS_CONNECTION_STRING', '', requiredInProduction),
  featureToggles: {
    checkAutomaticSentenceFix: get('FEATURES_CHECK_AUTOMATIC_SENTENCE_FIX', false, requiredInProduction) === 'true',
    replacedWithAnotherAppeals: get('FEATURES_REPLACED_WITH_ANOTHER_APPEALS', false, requiredInProduction) === 'true',
    multipleOffenceInstances: get('FEATURES_MULTIPLE_OFFENCE_INSTANCES', false, requiredInProduction) === 'true',
    applyOutcomeToMultipleOffences:
      get('FEATURES_APPLY_OUTCOME_TO_MULTIPLE_OFFENCES', false, requiredInProduction) === 'true',
    chargeValue: get('FEATURES_CHARGE_VALUE', false, requiredInProduction) === 'true',
    missedHearing: get('FEATURES_MISSED_HEARING', false, requiredInProduction) === 'true',
  },
}
