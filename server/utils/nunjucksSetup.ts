/* eslint-disable no-param-reassign */
import path from 'path'
import nunjucks from 'nunjucks'
import express from 'express'
import {
  personProfileName,
  personDateOfBirth,
  personStatus,
  firstNameSpaceLastName,
  formatLengths,
  consecutiveToDetailsToDescription,
  formatMergedFromCase,
  formatCountNumber,
  groupAndSortPeriodLengths,
  sentenceStatusTagText,
  isMonetaryValueOffence,
} from '@ministryofjustice/hmpps-court-cases-release-dates-design/hmpps/utils/utils'
import type { Offence, SentenceLength } from 'models'
import dayjs from 'dayjs'
import fs from 'fs'
import { ConsecutiveToDetails } from '@ministryofjustice/hmpps-court-cases-release-dates-design/hmpps/@types'
import {
  blankPeriodLengths,
  findErrorsBeginningWith,
  formatDate,
  formatDateLong,
  formatDateTime,
  formatDecimal,
  formatLengthsWithoutPeriodOrder,
  getAggravatingFactors,
  initialiseName,
  notEnteredIfSentenced,
  outcomeValueOrLegacy,
  periodLengthValueOrLegacy,
  pluraliseName,
  sentenceTypeValueOrLegacy,
  sortByDateDesc,
} from './utils'
import { ApplicationInfo } from '../applicationInfo'
import config from '../config'
import logger from '../../logger'
import { periodLengthsToSentenceLengths } from './mappingUtils'
import type {
  CourtAppearanceOutcome,
  AppearanceToChainTo,
  NextCourtAppearance,
  ChargeOutcome,
  PagedMergedFromCase,
  PagedMergedToCase,
  SentenceToChainTo,
} from '../@types/remandAndSentencingApi'
import { BREACH_WARRANT_TYPES } from './constants'

type Error = {
  href: string
  text: string
  html: string
}

export default function nunjucksSetup(app: express.Express, applicationInfo: ApplicationInfo): void {
  app.set('view engine', 'njk')

  app.locals.asset_path = '/assets/'
  app.locals.applicationName = 'Hmpps Remand And Sentencing'
  app.locals.environmentName = config.environmentName
  app.locals.environmentNameColour = config.environmentName === 'PRE-PRODUCTION' ? 'govuk-tag--green' : ''
  let assetManifest: Record<string, string> = {}
  app.locals.digitalPrisonServicesUrl = config.digitalPrisonServices.ui_url
  app.locals.appInsightsConnectionString = config.appInsightsConnectionString
  app.locals.appInsightsApplicationName = applicationInfo.applicationName
  app.locals.buildNumber = config.buildNumber
  app.locals.adjustmentServiceUrl = config.adjustmentService.ui_url
  app.locals.bookSecureMoveServiceUrl = config.bookASecureMoveService.ui_url
  app.locals.breachWarrantTypes = BREACH_WARRANT_TYPES

  if (config.environmentName === 'LOCAL') {
    app.locals.environment = 'local'
  } else if (config.environmentName === 'DEV') {
    app.locals.environment = 'dev'
  } else if (config.environmentName === 'PRE-PRODUCTION') {
    app.locals.environment = 'pre'
  } else {
    app.locals.environment = 'prod'
  }

  try {
    const assetMetadataPath = path.resolve(__dirname, '../../assets/manifest.json')
    assetManifest = JSON.parse(fs.readFileSync(assetMetadataPath, 'utf8'))
  } catch (e) {
    if (process.env.NODE_ENV !== 'test') {
      logger.error(e, 'Could not read asset manifest file')
    }
  }

  const njkEnv = nunjucks.configure(
    [
      path.join(__dirname, '../../server/views'),
      'node_modules/govuk-frontend/dist/',
      'node_modules/@ministryofjustice/frontend/',
      'node_modules/@ministryofjustice/hmpps-court-cases-release-dates-design/',
    ],
    {
      autoescape: true,
      express: app,
      noCache: process.env.NODE_ENV !== 'production',
    },
  )

  njkEnv.addFilter('initialiseName', initialiseName)
  njkEnv.addFilter('formatDate', formatDate)
  njkEnv.addFilter('formatDateLong', formatDateLong)
  njkEnv.addFilter('formatDecimal', formatDecimal)

  njkEnv.addFilter('formatDateTime', formatDateTime)

  njkEnv.addFilter('findError', (array: Error[], formFieldId: string) => {
    const item = array.find(error => error.href === `#${formFieldId}`)
    if (item) {
      return {
        text: item.text,
        html: item.html,
      }
    }
    return null
  })

  njkEnv.addFilter('findErrorsBeginningWith', (array: Error[], beginsWith: string) => {
    const allMessages = array
      .filter(error => error.href.startsWith(`#${beginsWith}`))
      .map(error => error.text)
      .join(', ')
    if (allMessages) {
      return {
        text: allMessages,
      }
    }
    return null
  })

  njkEnv.addFilter('findPeriodLengthByType', (periodLengths: SentenceLength[], type: string) => {
    if (periodLengths) {
      return periodLengths.find(periodLength => periodLength.periodLengthType === type)
    }
    return null
  })

  njkEnv.addFilter(
    'appearanceOutcomeOrLegacy',
    (appearanceOutcome: CourtAppearanceOutcome, legacyData: Record<string, never>) => {
      if (appearanceOutcome) {
        return appearanceOutcome.outcomeName
      }
      if (legacyData?.outcomeDescription) {
        return legacyData.outcomeDescription
      }
      return 'Not entered'
    },
  )

  njkEnv.addFilter('chargeOutcomeOrLegacy', (offenceOutcome: ChargeOutcome, legacyData: Record<string, never>) => {
    if (offenceOutcome) {
      return offenceOutcome.outcomeName
    }
    if (legacyData?.outcomeDescription) {
      return legacyData.outcomeDescription
    }
    return 'Not entered'
  })

  njkEnv.addFilter(
    'formatNextHearing',
    (nextCourtAppearance: NextCourtAppearance, courtNameMap: Map<string, string>) => {
      if (nextCourtAppearance) {
        const hearingDate = dayjs(
          `${nextCourtAppearance.appearanceDate}${nextCourtAppearance.appearanceTime ? `T${nextCourtAppearance.appearanceTime}` : ''}`,
        )
        return `${hearingDate.format(nextCourtAppearance.appearanceTime ? config.dateTimeFormat : config.dateFormat)} at ${courtNameMap[nextCourtAppearance.courtCode]}`
      }
      return 'Not entered'
    },
  )

  njkEnv.addFilter('sortByAppearanceDate', (appearances: AppearanceToChainTo[]) => {
    return appearances.sort((a, b) => {
      const aAppearanceDate = dayjs(a.appearanceDate)
      const bAppearanceDate = dayjs(b.appearanceDate)
      if (aAppearanceDate.isSame(bAppearanceDate)) {
        return 0
      }

      return aAppearanceDate.isBefore(bAppearanceDate) ? 1 : -1
    })
  })

  njkEnv.addFilter('sortByCountNumber', (sentences: SentenceToChainTo[]) => {
    return sentences.sort((a, b) => {
      const aCountNumber = a.countNumber
      const bCountNumber = b.countNumber
      if (aCountNumber === bCountNumber) {
        return sortByDateDesc(a.offenceStartDate, b.offenceStartDate)
      }
      if (!aCountNumber || aCountNumber === '-1') {
        return 1
      }
      if (!bCountNumber || bCountNumber === '-1') {
        return -1
      }
      return aCountNumber < bCountNumber ? -1 : 1
    })
  })

  njkEnv.addFilter('periodLengthValueOrLegacy', periodLengthValueOrLegacy)

  njkEnv.addFilter('outcomeValueOrLegacy', outcomeValueOrLegacy)
  njkEnv.addFilter('sentenceTypeValueOrLegacy', sentenceTypeValueOrLegacy)

  njkEnv.addFilter('personProfileName', personProfileName)
  njkEnv.addFilter('personDateOfBirth', personDateOfBirth)
  njkEnv.addFilter('personStatus', personStatus)
  njkEnv.addFilter('firstNameSpaceLastName', firstNameSpaceLastName)
  njkEnv.addFilter('pluraliseName', pluraliseName)

  njkEnv.addFilter('formatLengths', formatLengths)
  njkEnv.addFilter('formatLengthsWithoutPeriodOrder', formatLengthsWithoutPeriodOrder)

  njkEnv.addFilter('periodLengthsToSentenceLengths', periodLengthsToSentenceLengths)
  njkEnv.addFilter('consecutiveToDetailsToDescription', consecutiveToDetailsToDescription)
  njkEnv.addFilter('formatMergedFromCase', formatMergedFromCase)
  njkEnv.addFilter('formatCountNumber', formatCountNumber)
  njkEnv.addFilter('sentenceStatusTagText', sentenceStatusTagText)
  njkEnv.addFilter('groupAndSortPeriodLengths', groupAndSortPeriodLengths)
  njkEnv.addFilter('isMonetaryValueOffence', isMonetaryValueOffence)
  njkEnv.addFilter(
    'formatOverallMergedFromCase',
    (mergedFromCase: PagedMergedFromCase, courtDetails: { [key: string]: string }) => {
      let description = `The case at ${courtDetails[mergedFromCase.courtCode]} on ${formatDate(mergedFromCase.warrantDate)} was merged with this case on ${formatDate(mergedFromCase.mergedFromDate)}.`
      if (mergedFromCase.caseReference) {
        description = `${mergedFromCase.caseReference} was merged with this case on ${formatDate(mergedFromCase.mergedFromDate)}.`
      }
      return description
    },
  )
  njkEnv.addFilter('formatMergedToCase', (mergedToCase: PagedMergedToCase, courtDetails: { [key: string]: string }) => {
    let description = `This court case was merged on ${formatDate(mergedToCase.mergedToDate)} with the case at ${courtDetails[mergedToCase.courtCode]} on ${formatDate(mergedToCase.warrantDate)}`
    if (mergedToCase.caseReference) {
      description = `This court case was merged on ${formatDate(mergedToCase.mergedToDate)} with ${mergedToCase.caseReference} at ${courtDetails[mergedToCase.courtCode]}`
    }
    return description
  })
  njkEnv.addFilter(
    'checkConsecutiveToSameCase',
    (consecutiveToDetails: ConsecutiveToDetails, offences: Offence[], consecutiveToSentenceUuid: string) => {
      let consecutiveToDetailsResponse = consecutiveToDetails
      if (
        consecutiveToSentenceUuid &&
        offences.find(offence => offence.sentence?.sentenceUuid === consecutiveToSentenceUuid) &&
        consecutiveToDetails
      ) {
        consecutiveToDetailsResponse = {
          countNumber: consecutiveToDetails.countNumber,
          offenceCode: consecutiveToDetails.offenceCode,
          offenceDescription: consecutiveToDetails.offenceDescription,
          offenceStartDate: consecutiveToDetails.offenceStartDate,
          offenceEndDate: consecutiveToDetails.offenceEndDate,
        }
      }
      return consecutiveToDetailsResponse
    },
  )
  njkEnv.addFilter('assetMap', (url: string) => assetManifest[url] || url)

  // Remove leading "to " if present, then uppercase the first character
  njkEnv.addFilter('removeTo', (str: string) => {
    if (!str) return str
    const cleaned = str.trim().replace(/^to\s+/i, '')
    return cleaned.charAt(0).toUpperCase() + cleaned.slice(1)
  })

  njkEnv.addFilter('getAggravatingFactors', getAggravatingFactors)

  njkEnv.addFilter(
    'offenceToOffenceCard',
    (
      offence: Offence,
      offenceId: string,
      offenceMap: { [offenceCode: string]: string },
      outcomeMap: { [key: string]: ChargeOutcome },
      consecutiveToSentenceMap: { [key: string]: ConsecutiveToDetails },
      sentenceTypeMap: { [sentenceTypeUuid: string]: string },
      courtMap: { [courtId: string]: string },
      errors: {
        href: string
        text: string
        html: string
      }[],
      extraFields?: Record<string, never>,
    ) => {
      return {
        offenceCode: offence.offenceCode,
        offenceName: offenceMap[offence.offenceCode],
        offenceStartDate: formatDate(offence.offenceStartDate) ?? 'Not entered',
        offenceEndDate: formatDate(offence.offenceEndDate),
        outcome: outcomeValueOrLegacy(outcomeMap[offence.outcomeUuid]?.outcomeName, offence.legacyData),
        countNumber: offence.sentence?.countNumber ?? notEnteredIfSentenced(offence),
        lineNumber: offence.sentence?.legacyData?.nomisLineReference,
        convictionDate: formatDate(offence.sentence?.convictionDate) ?? notEnteredIfSentenced(offence),
        aggravatingFactors: getAggravatingFactors(offence),
        findingOfDomesticAbuse: offence.findingOfDomesticAbuse,
        isSentenced: offence.sentence,
        periodLengths: offence.sentence?.periodLengths?.length
          ? offence.sentence.periodLengths
          : blankPeriodLengths(offence),
        sentenceServeType: offence.sentence?.sentenceServeType,
        sentenceStatus: offence.sentence?.status,
        consecutiveTo: consecutiveToSentenceMap[offence.sentence?.consecutiveToSentenceUuid],
        sentenceType:
          sentenceTypeValueOrLegacy(sentenceTypeMap[offence.sentence?.sentenceTypeId], offence.sentence?.legacyData) ??
          notEnteredIfSentenced(offence),
        fineAmount: formatDecimal(offence.sentence?.fineAmount),
        value: config.featureToggles.chargeValue ? formatDecimal(offence.offenceValue) : undefined,
        mergedFromCase: offence.mergedFromCase,
        courtDetails: courtMap,
        id: offenceId,
        errorMessage: findErrorsBeginningWith(errors, offenceId),
        ...extraFields,
      }
    },
  )
  njkEnv.addFilter('offenceDatesText', (offence: Offence, prependCommittedOn: boolean = true) => {
    if (offence.offenceStartDate) {
      return `${prependCommittedOn ? 'Committed on ' : ''}${formatDate(offence.offenceStartDate)}${offence.offenceEndDate ? ` to ${formatDate(offence.offenceEndDate)}` : ''}`
    }
    return undefined
  })
}
