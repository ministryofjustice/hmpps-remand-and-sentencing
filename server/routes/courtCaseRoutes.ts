import { RequestHandler } from 'express'
import type {
  CancelCourtCaseForm,
  ConfirmMarkCourtCaseStatusForm,
  CourtCaseCaseOutcomeAppliedAllForm,
  CourtCaseCourtNameForm,
  CourtCaseNextAppearanceCourtNameForm,
  CourtCaseNextAppearanceCourtSelectForm,
  CourtCaseNextAppearanceDateForm,
  CourtCaseNextAppearanceSelectForm,
  CourtCaseNextAppearanceSubtypeForm,
  CourtCaseNextAppearanceTypeForm,
  CourtCaseOverallCaseOutcomeForm,
  CourtCaseReferenceForm,
  CourtCaseSelectCourtNameForm,
  CourtCaseSelectReferenceForm,
  CourtCaseWarrantDateForm,
  DeleteDocumentForm,
  DeleteHearingForm,
  MarkCourtCaseAsInactiveReasonForm,
  ReceivedCustodialSentenceForm,
} from 'forms'
import type { CourtCase, UrlParameters } from 'models'
import dayjs from 'dayjs'
import { ConsecutiveToDetails } from '@ministryofjustice/hmpps-court-cases-release-dates-design/hmpps/@types'
import { Readable } from 'stream'
import { firstNameSpaceLastName } from '@ministryofjustice/hmpps-court-cases-release-dates-design/hmpps/utils/utils'
import trimForm from '../utils/trim'
import CourtAppearanceService from '../services/courtAppearanceService'
import RemandAndSentencingService from '../services/remandAndSentencingService'
import CourtCasesDetailsModel from './data/CourtCasesDetailsModel'
import CourtCaseDetailsModel from './data/CourtCaseDetailsModel'
import ManageOffencesService from '../services/manageOffencesService'
import {
  getAsStringOrDefault,
  outcomeValueOrLegacy,
  sortByDateDesc,
  orderOffences,
  consecutiveToSentenceDetailsToOffenceDescriptions,
} from '../utils/utils'
import DocumentManagementService from '../services/documentManagementService'
import { PrisonUser } from '../interfaces/hmppsUser'
import logger from '../../logger'
import CourtCasesReleaseDatesService from '../services/courtCasesReleaseDatesService'
import { govukPaginationFromPagePagedCourtCase, getPaginationResults } from './data/pagination'
import config from '../config'
import BaseRoutes from './baseRoutes'
import OffenceService from '../services/offenceService'
import CourtRegisterService from '../services/courtRegisterService'
import {
  CourtCase as PageCourtCaseContent,
  SearchCourtCasesPage,
  SearchDocuments,
  SentenceConsecutiveToDetailsResponse,
  UnconfirmedCourtCases,
} from '../@types/remandAndSentencingApi'
import documentTypes from '../resources/documentTypes'
import RefDataService from '../services/refDataService'
import SentencingTaskListModel from './data/SentencingTaskListModel'
import JourneyUrls, { buildReturnUrlFromKey } from './data/JourneyUrls'
import NonSentencingTaskListModel from './data/NonSentencingTaskListModel'
import AuditService, { Page } from '../services/auditService'
import { COURT_APPEARANCE_TYPE_UUID } from '../resources/courtAppearanceTypes'
import PrisonerService from '../services/prisonerService'
import NextCourtAppearanceJourneyUrls from './data/NextCourtAppearanceJourneyUrls'
import AddJourneyCancelDetailsModel from './data/AddJourneyCancelDetailsModel'
import RepeatJourneyCancelDetailsModel from './data/RepeatJourneyCancelDetailsModel'
import EditJourneyCancelDetailsModel from './data/EditJourneyCancelDetailsModel'
import AppealsJourneyUrls from './data/AppealsJourneyUrls'
import BreachJourneyUrls from './data/BreachJourneyUrls'
import { BREACH_WARRANT_TYPES, NIL_UUID } from '../utils/constants'
import CourtDataIngestionService from '../services/courtDataIngestionService'
import CourtCaseSummariserService from '../services/courtCaseSummariserService'

export default class CourtCaseRoutes extends BaseRoutes {
  constructor(
    offenceService: OffenceService,
    courtAppearanceService: CourtAppearanceService,
    remandAndSentencingService: RemandAndSentencingService,
    manageOffencesService: ManageOffencesService,
    auditService: AuditService,
    documentManagementService: DocumentManagementService,
    courtRegisterService: CourtRegisterService,
    private readonly courtCasesReleaseDatesService: CourtCasesReleaseDatesService,
    private readonly refDataService: RefDataService,
    private readonly prisonerService: PrisonerService,
    private readonly courtDataIngestionService: CourtDataIngestionService,
    private readonly courtCaseSummariserService?: CourtCaseSummariserService,
  ) {
    super(
      courtAppearanceService,
      offenceService,
      remandAndSentencingService,
      manageOffencesService,
      auditService,
      documentManagementService,
      courtRegisterService,
    )
  }

  public start: RequestHandler = async (req, res): Promise<void> => {
    const { nomsId } = req.params
    const { token, username } = res.locals.user
    const { sortBy, appearanceDateFrom, appearanceDateTo, includeCasesFromPreviousPeriodsOfCustody } = req.query as {
      sortBy: string
      appearanceDateFrom: string
      appearanceDateTo: string
      includeCasesFromPreviousPeriodsOfCustody: string
    }
    let includeCasesFromPreviousPeriodsOfCustodyValue = includeCasesFromPreviousPeriodsOfCustody
    const sortByQuery = getAsStringOrDefault(sortBy, 'STATUS_APPEARANCE_DATE_DESC')
    let bookingId = ''
    let bookingCourtCaseCount
    let bookingDetails
    let bookingCourtCasePreviousPeriodsCount = 0
    let disableIncludeCasesFromPreviousPeriodsOfCustody = false
    const filterErrors = []
    const validatedSearchParameters = this.validateAndGetCourtCaseSearchParameters(appearanceDateFrom, appearanceDateTo)
    const { searchAppearanceDateFrom, searchAppearanceDateTo } = validatedSearchParameters
    filterErrors.push(...validatedSearchParameters.filterErrors)
    const currentPrisonerBookingId = res.locals.prisoner.bookingId
    if (currentPrisonerBookingId) {
      if (!includeCasesFromPreviousPeriodsOfCustodyValue) {
        const [bookingCourtCaseCountResponse, bookingDetailsResponse] = await Promise.all([
          this.remandAndSentencingService.getBookingCourtCaseCount(nomsId, currentPrisonerBookingId, username),
          this.prisonerService.getBookingDetails(currentPrisonerBookingId, username),
        ])
        bookingCourtCaseCount = bookingCourtCaseCountResponse
        bookingDetails = bookingDetailsResponse
        if (!bookingDetails.activeFlag) {
          includeCasesFromPreviousPeriodsOfCustodyValue = 'true'
          disableIncludeCasesFromPreviousPeriodsOfCustody = true
        } else {
          bookingId = currentPrisonerBookingId
        }
      } else {
        bookingCourtCaseCount = await this.remandAndSentencingService.getBookingCourtCaseCount(
          nomsId,
          currentPrisonerBookingId,
          username,
        )
      }
      bookingCourtCasePreviousPeriodsCount = bookingCourtCaseCount?.otherBookingCount ?? 0
    }
    const pageNumber = parseInt(getAsStringOrDefault(req.query.pageNumber, '1'), 10) - 1

    const [courtCases, serviceDefinitions] = await Promise.all([
      this.remandAndSentencingService.searchCourtCases(
        nomsId,
        username,
        sortByQuery,
        searchAppearanceDateFrom,
        searchAppearanceDateTo,
        bookingId,
        pageNumber,
      ),
      this.courtCasesReleaseDatesService.getServiceDefinitions(nomsId, token),
    ])
    if (config.featureToggles.checkAutomaticSentenceFix && courtCases.anyConsecutiveToFixes) {
      return res.redirect(
        JourneyUrls.checkAutomaticSentenceFix(
          nomsId,
          sortBy,
          appearanceDateFrom,
          appearanceDateTo,
          includeCasesFromPreviousPeriodsOfCustody,
          pageNumber,
        ),
      )
    }
    const consecutiveToSentenceUuids = courtCases.content
      .flatMap(courtCase => courtCase.latestCourtAppearance.charges)
      .map(charge => charge.sentence?.consecutiveToSentenceUuid)
      .filter(sentenceUuid => sentenceUuid)

    const unconfirmedCourtCaseUuids = courtCases.content
      .filter(courtCase => courtCase.hasUnconfirmedConsecutiveToFixSentences)
      .map(courtCase => courtCase.courtCaseUuid)
    let unconfirmedCourtCasePromise = Promise.resolve({ courtCases: [] } as UnconfirmedCourtCases)
    if (config.featureToggles.checkAutomaticSentenceFix && unconfirmedCourtCaseUuids.length > 0) {
      unconfirmedCourtCasePromise = this.remandAndSentencingService.getUnconfirmedSentenceFixCourtCasesByUuids(
        unconfirmedCourtCaseUuids,
        req.user.username,
      )
    }

    const [consecutiveToSentenceDetails, unconfirmedCourtCases] = await Promise.all([
      this.remandAndSentencingService.getConsecutiveToDetails(consecutiveToSentenceUuids, req.user.username),
      unconfirmedCourtCasePromise,
    ])
    const charges = courtCases.content.flatMap(courtCase => courtCase.latestCourtAppearance.charges)
    const chargeCodes = charges
      .map(charge => charge.offenceCode)
      .concat(
        consecutiveToSentenceDetails.sentences
          .map(consecutiveToDetails => consecutiveToDetails.offenceCode)
          .concat(
            unconfirmedCourtCases.courtCases.flatMap(courtCase =>
              courtCase.sentences.map(sentence => sentence.offenceCode),
            ),
          ),
      )
    const chargeDescriptions: [string, string][] = Array.from(
      new Set(
        charges
          .filter(charge => charge.legacyData?.offenceDescription)
          .map(charge => [charge.offenceCode, charge.legacyData.offenceDescription])
          .concat(consecutiveToSentenceDetailsToOffenceDescriptions(consecutiveToSentenceDetails.sentences))
          .concat(
            unconfirmedCourtCases.courtCases.flatMap(courtCase =>
              courtCase.sentences
                .filter(sentence => sentence.chargeLegacyOffenceDescription)
                .map(sentence => [sentence.offenceCode, sentence.chargeLegacyOffenceDescription]),
            ),
          ) as [string, string][],
      ),
    )
    const courtIds = courtCases.content
      .flatMap(courtCase =>
        [
          courtCase.latestCourtAppearance.courtCode,
          courtCase.latestCourtAppearance.nextCourtAppearance?.courtCode,
          courtCase.mergedToCase?.courtCode,
        ]
          .concat(courtCase.latestCourtAppearance.charges.map(charge => charge.mergedFromCase?.courtCode))
          .filter(courtCode => courtCode !== undefined && courtCode !== null),
      )
      .flat()
      .concat(consecutiveToSentenceDetails.sentences.map(consecutiveToDetails => consecutiveToDetails.courtCode))
      .concat(unconfirmedCourtCases.courtCases.map(courtCase => courtCase.courtCode))

    const [offenceMap, courtMap] = await Promise.all([
      this.manageOffencesService.getOffenceMap(Array.from(new Set(chargeCodes)), req.user.username, chargeDescriptions),
      this.courtRegisterService.getCourtMap(Array.from(new Set(courtIds)), req.user.username),
    ])
    const consecutiveToSentenceDetailsMap = Object.fromEntries(
      consecutiveToSentenceDetails.sentences.map(consecutiveToDetails => {
        return [
          consecutiveToDetails.sentenceUuid,
          {
            countNumber: consecutiveToDetails.countNumber,
            offenceCode: consecutiveToDetails.offenceCode,
            offenceDescription: offenceMap[consecutiveToDetails.offenceCode],
            courtCaseReference: consecutiveToDetails.courtCaseReference,
            courtName: courtMap[consecutiveToDetails.courtCode],
            warrantDate: dayjs(consecutiveToDetails.appearanceDate).format(config.dateFormat),
            offenceStartDate: dayjs(consecutiveToDetails.offenceStartDate).format(config.dateFormat),
            offenceEndDate:
              consecutiveToDetails.offenceEndDate &&
              dayjs(consecutiveToDetails.offenceEndDate).format(config.dateFormat),
          } as ConsecutiveToDetails,
        ]
      }),
    )
    const courtCaseDetailModels = courtCases.content.map(
      pageCourtCaseContent => new CourtCasesDetailsModel(pageCourtCaseContent, courtMap),
    )
    const offenceOutcomeMap = Object.fromEntries(
      courtCases.content
        .flatMap(courtCase =>
          courtCase.latestCourtAppearance.charges.filter(charge => charge.outcome).map(charge => charge.outcome),
        )
        .map(outcome => [outcome.outcomeUuid, outcome]),
    )
    const newCourtCaseId = crypto.randomUUID()
    const paginationUrl = new URL(JourneyUrls.courtCases(nomsId), config.domain)
    paginationUrl.searchParams.set('sortBy', sortByQuery)
    if (appearanceDateFrom) {
      paginationUrl.searchParams.set('appearanceDateFrom', appearanceDateFrom)
    }
    if (appearanceDateTo) {
      paginationUrl.searchParams.set('appearanceDateTo', appearanceDateTo)
    }
    if (includeCasesFromPreviousPeriodsOfCustodyValue) {
      paginationUrl.searchParams.set(
        'includeCasesFromPreviousPeriodsOfCustody',
        includeCasesFromPreviousPeriodsOfCustodyValue,
      )
    }
    const pagination = govukPaginationFromPagePagedCourtCase(courtCases, paginationUrl)
    const paginationResults = getPaginationResults(courtCases)
    const caseReferencesByCourtCaseUuid = Object.fromEntries(
      courtCases.content
        .filter(courtCase => courtCase.caseReferences?.length)
        .map(courtCase => [courtCase.courtCaseUuid, courtCase.caseReferences]),
    )
    const prisonerSummaryPromise =
      courtCases.prisonerCourtCaseTotal > 0 && this.courtCaseSummariserService
        ? Promise.resolve(
            this.courtCaseSummariserService.getPrisonerCourtCasesSummary(
              nomsId,
              req.user.username,
              courtCases.prisonerCourtCaseTotal,
              caseReferencesByCourtCaseUuid,
            ),
          ).catch(() => undefined)
        : Promise.resolve(undefined)

    const [isF986Eligible, prisonerCourtCasesSummary] = await Promise.all([
      this.remandAndSentencingService.hasF986EligibleAppearances(nomsId, req.user.username),
      prisonerSummaryPromise,
    ])

    if (!courtCases.empty) {
      const auditDetails = this.getCourtCasesAuditUuids(courtCases, consecutiveToSentenceDetails)
      await this.auditService.logPageView(Page.COURT_CASES, {
        who: res.locals.user.username,
        correlationId: req.id,
        subjectType: 'PRISONER_ID',
        subjectId: nomsId,
        details: auditDetails,
      })
    }
    const successMessage = req.flash('success')[0]
    const confirmConsecutiveToSentenceFixesUrl = JourneyUrls.confirmConsecutiveToSentenceFixes(
      nomsId,
      sortBy,
      appearanceDateFrom,
      appearanceDateTo,
      includeCasesFromPreviousPeriodsOfCustody,
      pageNumber,
    )
    return res.render('pages/start', {
      nomsId,
      newCourtCaseId,
      courtCaseDetailModels,
      offenceMap,
      courtMap,
      sortBy,
      includeCasesFromPreviousPeriodsOfCustody: includeCasesFromPreviousPeriodsOfCustodyValue,
      appearanceDateFrom,
      appearanceDateTo,
      offenceOutcomeMap,
      serviceDefinitions,
      pagination,
      consecutiveToSentenceDetailsMap,
      appearanceUuid: crypto.randomUUID(),
      paginationResults,
      successMessage,
      filterErrors,
      prisonerCourtCaseTotal: courtCases.prisonerCourtCaseTotal,
      bookingCourtCaseCount,
      bookingDetails,
      disableIncludeCasesFromPreviousPeriodsOfCustody,
      bookingCourtCasePreviousPeriodsCount,
      displayMaintenanceAlert: true,
      isF986Eligible,
      unconfirmedCourtCases: unconfirmedCourtCases.courtCases,
      unconfirmedCourtCaseSentences: unconfirmedCourtCases.courtCases.flatMap(courtCase => courtCase.sentences),
      confirmConsecutiveToSentenceFixesUrl,
      prisonerCourtCasesSummary,
    })
  }

  private validateAndGetCourtCaseSearchParameters(
    appearanceDateFrom: string,
    appearanceDateTo: string,
  ): {
    searchAppearanceDateFrom: string | undefined
    searchAppearanceDateTo: string | undefined
    filterErrors: Array<{
      text: string
      href: string
    }>
  } {
    let searchAppearanceDateFrom
    let searchAppearanceDateTo
    let appearanceDateFromDate
    const filterErrors: Array<{
      text: string
      href: string
    }> = []
    if (appearanceDateFrom) {
      appearanceDateFromDate = dayjs(appearanceDateFrom, 'D/M/YYYY')
      if (appearanceDateFromDate.isValid()) {
        searchAppearanceDateFrom = appearanceDateFromDate.format('YYYY-MM-DD')
      } else {
        appearanceDateFromDate = undefined
        filterErrors.push({
          text: `This date does not exist.`,
          href: '#appearanceDateFrom',
        })
      }
    }
    if (appearanceDateTo) {
      const appearanceDateToDate = dayjs(appearanceDateTo, 'D/M/YYYY')
      if (appearanceDateToDate.isValid()) {
        if (appearanceDateFromDate && appearanceDateFromDate.isAfter(appearanceDateToDate)) {
          searchAppearanceDateFrom = undefined
          filterErrors.push({
            text: `The latest hearing to date must be after the latest hearding from date`,
            href: '#appearanceDateTo',
          })
        }
        searchAppearanceDateTo = appearanceDateToDate.format('YYYY-MM-DD')
      } else {
        filterErrors.push({
          text: `This date does not exist.`,
          href: '#appearanceDateTo',
        })
      }
    }
    return {
      searchAppearanceDateFrom,
      searchAppearanceDateTo,
      filterErrors,
    }
  }

  private getCourtCasesAuditUuids(
    courtCases: SearchCourtCasesPage,
    consecutiveToSentenceDetails: SentenceConsecutiveToDetailsResponse,
  ): {
    courtCaseUuids: string[]
    courtAppearanceUuids: string[]
    chargeUuids: string[]
    sentenceUuids: string[]
    periodLengthUuids: string[]
    documentUuids: string[]
  } {
    const courtCaseUuids = Array.from(new Set(courtCases.content.map(courtCase => courtCase.courtCaseUuid)))
    const courtAppearanceUuids = Array.from(
      new Set(
        courtCases.content
          .flatMap(courtCase =>
            [courtCase.latestCourtAppearance.appearanceUuid, courtCase.mergedToCase?.appearanceUuid].concat(
              courtCase.mergedFromCases.map(mergedFromCase => mergedFromCase.appearanceUuid),
            ),
          )
          .filter(courtAppearanceUuid => courtAppearanceUuid),
      ),
    )
    const chargeUuids = Array.from(
      new Set(
        courtCases.content.flatMap(courtCase =>
          courtCase.latestCourtAppearance.charges.map(charge => charge.chargeUuid),
        ),
      ),
    )
    const sentenceUuids = Array.from(
      new Set(
        courtCases.content
          .flatMap(courtCase => courtCase.latestCourtAppearance.charges.map(charge => charge.sentence?.sentenceUuid))
          .concat(consecutiveToSentenceDetails.sentences.map(sentence => sentence.sentenceUuid))
          .filter(sentenceUuid => sentenceUuid),
      ),
    )
    const periodLengthUuids = Array.from(
      new Set(
        courtCases.content
          .flatMap(courtCase =>
            courtCase.latestCourtAppearance.charges
              .flatMap(charge => charge.sentence?.periodLengths?.map(periodLength => periodLength.periodLengthUuid))
              .concat(courtCase.latestCourtAppearance.periodLengths.map(periodLength => periodLength.periodLengthUuid)),
          )
          .filter(periodLengthUuid => periodLengthUuid),
      ),
    )
    return { courtCaseUuids, courtAppearanceUuids, chargeUuids, sentenceUuids, periodLengthUuids, documentUuids: [] }
  }

  public documents: RequestHandler = async (req, res): Promise<void> => {
    const { nomsId } = req.params
    const { username, token } = res.locals.user
    const { searchQuery } = req.query
    const courts = searchQuery ? await this.courtRegisterService.searchCourts(searchQuery.toString(), username) : []
    const searchDocuments: SearchDocuments = {
      warrantTypeDocumentTypes: Object.entries(documentTypes).flatMap(([warrantType, expectedDocumentTypes]) =>
        expectedDocumentTypes
          .filter(documentType =>
            documentType.name.toLocaleLowerCase().includes(searchQuery?.toLocaleString().toLocaleLowerCase()),
          )
          .map(documentType => `${warrantType}|${documentType.type}`),
      ),
      keyword: searchQuery as string,
      courtCodes: courts.map(court => court.courtId),
    }
    const [prisonerCourtCasesDocuments, serviceDefinitions] = await Promise.all([
      this.remandAndSentencingService.getPrisonerDocuments(nomsId, searchDocuments, username),
      this.courtCasesReleaseDatesService.getServiceDefinitions(nomsId, token),
    ])
    const courtCodes = prisonerCourtCasesDocuments.courtCaseDocuments.flatMap(courtCaseDocuments =>
      Object.values(courtCaseDocuments.appearanceDocumentsByType)
        .flatMap(documents => documents.flatMap(document => document.courtCode))
        .concat(courtCaseDocuments.latestAppearance.courtCode),
    )

    const courtMap = await this.courtRegisterService.getCourtMap(courtCodes, username)
    const courtCases = prisonerCourtCasesDocuments.courtCaseDocuments
      .sort((a, b) => sortByDateDesc(a.latestAppearance.appearanceDate, b.latestAppearance.appearanceDate))
      .map(courtCase => {
        return {
          ...courtCase,
          appearanceDocumentsByType: Object.entries(courtCase.appearanceDocumentsByType)
            .flatMap(([type, documents]) => {
              return documents.map(document => {
                return {
                  key:
                    documentTypes[document.warrantType].find(documentType => documentType.type === type).name ??
                    'Unknown document type',
                  val: document,
                }
              })
            })
            .reduce((current, value) => {
              const docs = current[value.key] ?? []
              // eslint-disable-next-line no-param-reassign
              current[value.key] = docs.concat(value.val).sort((a, b) => sortByDateDesc(a.warrantDate, b.warrantDate))
              return current
            }, {}),
        }
      })
    return res.render('pages/documents', {
      nomsId,
      courtCases,
      courtMap,
      serviceDefinitions,
      searchQuery,
    })
  }

  public getCourtCaseDetails: RequestHandler = async (req, res): Promise<void> => {
    const { nomsId, courtCaseReference, addOrEditCourtCase } = req.params
    const { username } = res.locals.user
    const courtCaseDetails = await this.remandAndSentencingService.getCourtCaseDetails(courtCaseReference, username)

    const consecutiveToUuids = courtCaseDetails.appearances
      .flatMap(appearance => appearance.charges.map(charge => charge.sentence?.consecutiveToSentenceUuid))
      .filter(sentenceUuid => sentenceUuid)

    const consecutiveToSentenceDetails = await this.remandAndSentencingService.getConsecutiveToDetails(
      consecutiveToUuids,
      req.user.username,
    )

    const chargeCodes = courtCaseDetails.appearances
      .map(appearance => appearance.charges.map(charge => charge.offenceCode))
      .flat()
      .concat(consecutiveToSentenceDetails.sentences.map(consecutiveToDetails => consecutiveToDetails.offenceCode))

    const courtIds = [courtCaseDetails.latestAppearance?.courtCode]
      .concat(
        courtCaseDetails.appearances.flatMap(appearance => [
          appearance.courtCode,
          appearance.nextCourtAppearance?.courtCode,
          ...appearance.charges.map(charge => charge.mergedFromCase?.courtCode),
        ]),
        consecutiveToSentenceDetails.sentences.map(consecutiveToDetails => consecutiveToDetails.courtCode),
        courtCaseDetails.mergedToCaseDetails?.courtCode ? [courtCaseDetails.mergedToCaseDetails.courtCode] : [],
      )
      .filter(courtId => courtId !== undefined && courtId !== null)
    const chargeDescriptions: [string, string][] = Array.from(
      new Set(
        courtCaseDetails.appearances
          .flatMap(appearance => appearance.charges)
          .filter(charge => charge.legacyData?.offenceDescription)
          .map(charge => [charge.offenceCode, charge.legacyData.offenceDescription])
          .concat(consecutiveToSentenceDetailsToOffenceDescriptions(consecutiveToSentenceDetails.sentences)) as [
          string,
          string,
        ][],
      ),
    )
    const [offenceMap, courtMap] = await Promise.all([
      this.manageOffencesService.getOffenceMap(Array.from(new Set(chargeCodes)), req.user.username, chargeDescriptions),
      this.courtRegisterService.getCourtMap(Array.from(new Set(courtIds)), req.user.username),
    ])
    const allSentenceUuids = courtCaseDetails.appearances
      .flatMap(appearance => appearance.charges.map(charge => charge.sentence?.sentenceUuid))
      .filter(sentenceUuid => sentenceUuid)
    const consecutiveToSentenceDetailsMap = Object.fromEntries(
      consecutiveToSentenceDetails.sentences.map(consecutiveToDetails => {
        let consecutiveToDetailsEntry = {
          countNumber: consecutiveToDetails.countNumber,
          offenceCode: consecutiveToDetails.offenceCode,
          offenceDescription: offenceMap[consecutiveToDetails.offenceCode],
          courtCaseReference: consecutiveToDetails.courtCaseReference,
          courtName: courtMap[consecutiveToDetails.courtCode],
          warrantDate: dayjs(consecutiveToDetails.appearanceDate).format(config.dateFormat),
          offenceStartDate: dayjs(consecutiveToDetails.offenceStartDate).format(config.dateFormat),
          offenceEndDate:
            consecutiveToDetails.offenceEndDate && dayjs(consecutiveToDetails.offenceEndDate).format(config.dateFormat),
        } as ConsecutiveToDetails
        if (allSentenceUuids.includes(consecutiveToDetails.sentenceUuid)) {
          consecutiveToDetailsEntry = {
            countNumber: consecutiveToDetails.countNumber,
            offenceCode: consecutiveToDetails.offenceCode,
            offenceDescription: offenceMap[consecutiveToDetails.offenceCode],
            offenceStartDate: dayjs(consecutiveToDetails.offenceStartDate).format(config.dateFormat),
            offenceEndDate:
              consecutiveToDetails.offenceEndDate &&
              dayjs(consecutiveToDetails.offenceEndDate).format(config.dateFormat),
          }
        }
        return [consecutiveToDetails.sentenceUuid, consecutiveToDetailsEntry]
      }),
    )
    const successMessage = req.flash('success')[0]
    const courtCaseStatusChangeSuccessMessage = req.flash('courtCaseStatusChangeSuccess')[0]
    const auditDetails = this.getCourtCaseAuditUuids(courtCaseDetails, consecutiveToSentenceDetails)
    const [courtCaseSummary] = await Promise.all([
      this.courtCaseSummariserService
        ? Promise.resolve()
            .then(() =>
              this.courtCaseSummariserService.getCourtCaseSummary(courtCaseDetails, username, courtMap, offenceMap),
            )
            .catch(() => undefined)
        : Promise.resolve(undefined),
      this.auditService.logPageView(Page.COURT_CASE, {
        who: res.locals.user.username,
        correlationId: req.id,
        subjectType: 'PRISONER_ID',
        subjectId: nomsId,
        details: auditDetails,
      }),
    ])
    return res.render('pages/courtCaseDetails', {
      nomsId,
      courtCaseReference,
      addOrEditCourtCase,
      courtCaseDetails: new CourtCaseDetailsModel(courtCaseDetails, courtMap),
      courtCaseSummary,
      offenceMap,
      courtMap,
      consecutiveToSentenceDetailsMap,
      backLink: JourneyUrls.courtCases(nomsId),
      successMessage,
      courtCaseStatusChangeSuccessMessage,
      showOffenceValuesRow: config.featureToggles.chargeValue,
      showAddMissedHearing: config.featureToggles.missedHearing,
    })
  }

  public getConfirmMarkCourtCaseAsActive: RequestHandler = async (req, res): Promise<void> => {
    return this.renderConfirmMarkCourtCaseStatus(req, res, 'pages/courtCase/confirm-mark-court-case-as-active')
  }

  public getConfirmMarkCourtCaseAsInactive: RequestHandler = async (req, res): Promise<void> => {
    return this.renderConfirmMarkCourtCaseStatus(req, res, 'pages/courtCase/confirm-mark-court-case-as-inactive')
  }

  private getCaseAndCourtDetails = async (
    courtCaseReference: string,
    username: string,
  ): Promise<{ caseReference: string; courtName: string }> => {
    const courtCaseDetails = await this.remandAndSentencingService.getCourtCaseDetails(courtCaseReference, username)
    const courtDetails = courtCaseDetails.latestAppearance?.courtCode
      ? await this.courtRegisterService.findCourtById(courtCaseDetails.latestAppearance.courtCode, username)
      : undefined
    return {
      caseReference: courtCaseDetails.latestAppearance?.courtCaseReference,
      courtName: courtDetails?.courtName,
    }
  }

  private renderConfirmMarkCourtCaseStatus = async (req, res, view: string): Promise<void> => {
    const { nomsId, courtCaseReference, addOrEditCourtCase } = req.params
    const { username } = res.locals.user
    const backLink = `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseReference}/details`
    const { caseReference, courtName } = await this.getCaseAndCourtDetails(courtCaseReference, username)
    return res.render(view, {
      nomsId,
      courtCaseReference,
      addOrEditCourtCase,
      backLink,
      caseReference,
      courtName,
      errors: req.flash('errors') || [],
    })
  }

  public submitConfirmMarkCourtCaseAsActive: RequestHandler = async (req, res): Promise<void> => {
    const { nomsId, courtCaseReference, addOrEditCourtCase } = req.params
    const { username } = res.locals.user
    const confirmMarkCourtCaseStatusForm = trimForm<ConfirmMarkCourtCaseStatusForm>(req.body)
    const errors = await this.remandAndSentencingService.confirmMarkCourtCaseAsActive(
      courtCaseReference,
      username,
      confirmMarkCourtCaseStatusForm,
    )
    if (errors.length > 0) {
      req.flash('errors', errors)
      return res.redirect(
        `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseReference}/confirm-mark-court-case-as-active`,
      )
    }
    if (confirmMarkCourtCaseStatusForm.confirmMarkCourtCaseStatus === 'true') {
      req.flash('courtCaseStatusChangeSuccess', 'Court case successfully marked active')
    }
    return res.redirect(`/person/${nomsId}/${addOrEditCourtCase}/${courtCaseReference}/details`)
  }

  public submitConfirmMarkCourtCaseAsInactive: RequestHandler = async (req, res): Promise<void> => {
    const { nomsId, courtCaseReference, addOrEditCourtCase } = req.params
    const confirmMarkCourtCaseStatusForm = trimForm<ConfirmMarkCourtCaseStatusForm>(req.body)
    const errors = await this.remandAndSentencingService.confirmMarkCourtCaseAsInactive(confirmMarkCourtCaseStatusForm)
    if (errors.length > 0) {
      req.flash('errors', errors)
      return res.redirect(
        `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseReference}/confirm-mark-court-case-as-inactive`,
      )
    }
    if (confirmMarkCourtCaseStatusForm.confirmMarkCourtCaseStatus !== 'true') {
      return res.redirect(`/person/${nomsId}/${addOrEditCourtCase}/${courtCaseReference}/details`)
    }
    return res.redirect(
      `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseReference}/provide-reason-for-marking-court-case-as-inactive`,
    )
  }

  public getCannotMarkCourtCaseAsInactiveActiveSentences: RequestHandler = async (req, res): Promise<void> => {
    const { nomsId, courtCaseReference, addOrEditCourtCase } = req.params
    const backLink = `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseReference}/details`
    return res.render('pages/courtCase/cannot-mark-court-case-as-inactive-active-sentences', {
      nomsId,
      courtCaseReference,
      addOrEditCourtCase,
      backLink,
    })
  }

  public getProvideReasonForMarkingCourtCaseAsInactive: RequestHandler = async (req, res): Promise<void> => {
    const { nomsId, courtCaseReference, addOrEditCourtCase } = req.params
    const { username } = res.locals.user
    const backLink = `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseReference}/confirm-mark-court-case-as-inactive`
    const cancelLink = `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseReference}/details`
    const { caseReference, courtName } = await this.getCaseAndCourtDetails(courtCaseReference, username)
    const markCourtCaseAsInactiveReasonForm = (req.flash('markCourtCaseAsInactiveReasonForm')[0] ||
      {}) as MarkCourtCaseAsInactiveReasonForm
    return res.render('pages/courtCase/provide-reason-for-marking-court-case-as-inactive', {
      nomsId,
      courtCaseReference,
      addOrEditCourtCase,
      backLink,
      cancelLink,
      caseReference,
      courtName,
      reason: markCourtCaseAsInactiveReasonForm.reason,
      errors: req.flash('errors') || [],
    })
  }

  public submitProvideReasonForMarkingCourtCaseAsInactive: RequestHandler = async (req, res): Promise<void> => {
    const { nomsId, courtCaseReference, addOrEditCourtCase } = req.params
    const { username } = res.locals.user
    const markCourtCaseAsInactiveReasonForm = trimForm<MarkCourtCaseAsInactiveReasonForm>(req.body)
    const errors = await this.remandAndSentencingService.markCourtCaseAsInactive(
      courtCaseReference,
      username,
      markCourtCaseAsInactiveReasonForm,
    )
    if (errors.length > 0) {
      req.flash('errors', errors)
      req.flash('markCourtCaseAsInactiveReasonForm', { ...markCourtCaseAsInactiveReasonForm })
      return res.redirect(
        `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseReference}/provide-reason-for-marking-court-case-as-inactive`,
      )
    }
    req.flash('courtCaseStatusChangeSuccess', 'Court case successfully marked inactive')
    return res.redirect(`/person/${nomsId}/${addOrEditCourtCase}/${courtCaseReference}/details`)
  }

  private getCourtCaseAuditUuids(
    courtCase: PageCourtCaseContent,
    consecutiveToSentenceDetails: SentenceConsecutiveToDetailsResponse,
  ): {
    courtCaseUuids: string[]
    courtAppearanceUuids: string[]
    chargeUuids: string[]
    sentenceUuids: string[]
    periodLengthUuids: string[]
    documentUuids: string[]
  } {
    const courtCaseUuids = [courtCase.courtCaseUuid]
    const courtAppearanceUuids = courtCase.appearances.map(appearance => appearance.appearanceUuid)
    const chargeUuids = Array.from(
      new Set(courtCase.appearances.flatMap(appearance => appearance.charges).map(charge => charge.chargeUuid)),
    )
    const sentenceUuids = Array.from(
      new Set(
        courtCase.appearances
          .flatMap(appearance => appearance.charges)
          .map(charge => charge.sentence?.sentenceUuid)
          .concat(
            consecutiveToSentenceDetails.sentences
              .map(sentence => sentence.sentenceUuid)
              .filter(sentenceUuid => sentenceUuid),
          ),
      ),
    )
    const periodLengthUuids = Array.from(
      new Set(
        courtCase.appearances
          .flatMap(appearance =>
            appearance.charges
              .flatMap(charge => charge.sentence?.periodLengths)
              .map(periodLength => periodLength?.periodLengthUuid)
              .concat(appearance.periodLengths.map(periodLength => periodLength.periodLengthUuid)),
          )
          .filter(periodLengthUuid => periodLengthUuid),
      ),
    )
    return { courtCaseUuids, courtAppearanceUuids, chargeUuids, sentenceUuids, periodLengthUuids, documentUuids: [] }
  }

  public getDeleteAppearanceConfirmation: RequestHandler = async (req, res): Promise<void> => {
    const { nomsId, courtCaseReference, appearanceReference, addOrEditCourtCase, addOrEditCourtAppearance } = req.params
    const { username } = res.locals.user
    const appearance = await this.remandAndSentencingService.getCourtAppearanceByAppearanceUuid(
      appearanceReference,
      username,
    )
    const courtDetails = await this.courtRegisterService.findCourtById(appearance.courtCode, req.user.username)
    const description = `${appearance.courtCaseReference ? appearance.courtCaseReference : 'Hearing'} at ${courtDetails.courtName} on ${dayjs(appearance.appearanceDate).format(config.dateFormat)}. All the information for this hearing will be lost.`
    const courtCaseDetails = await this.remandAndSentencingService.getCourtCaseDetails(courtCaseReference, username)
    const lastAppearance = courtCaseDetails.appearances.length === 1
    const backLink = `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseReference}/details`
    return res.render('pages/courtAppearance/delete-appearance', {
      nomsId,
      courtCaseReference,
      appearanceReference,
      addOrEditCourtCase,
      addOrEditCourtAppearance,
      appearance,
      description,
      courtDetails,
      lastAppearance,
      backLink,
      errors: req.flash('errors') || [],
    })
  }

  public submitDeleteAppearanceConfirmation: RequestHandler = async (req, res): Promise<void> => {
    const { nomsId, courtCaseReference, appearanceReference, addOrEditCourtCase } = req.params
    const { username } = res.locals.user as PrisonUser
    const deleteHearingForm = trimForm<DeleteHearingForm>(req.body)
    const courtCaseDetails = await this.remandAndSentencingService.getCourtCaseDetails(courtCaseReference, username)
    const appearance = await this.remandAndSentencingService.getCourtAppearanceByAppearanceUuid(
      appearanceReference,
      username,
    )
    const courtDetails = await this.courtRegisterService.findCourtById(appearance.courtCode, username)
    const deletedCourtCaseCourtName = courtDetails?.courtName ?? 'Unknown court'
    const formattedDate = dayjs(appearance.appearanceDate).format(config.dateFormat)

    const errors = await this.remandAndSentencingService.deleteCourtAppearance(
      appearanceReference,
      username,
      deleteHearingForm,
    )

    if (errors.length > 0) {
      req.flash('errors', errors)
      return res.redirect(
        `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseReference}/${appearanceReference}/confirm-delete?hasErrors=true`,
      )
    }

    const lastAppearance = courtCaseDetails.appearances.length === 1

    const auditDetails = {
      courtCaseUuids: [courtCaseReference],
      courtAppearanceUuids: [appearance.appearanceUuid],
      chargesUuids: appearance.charges?.map(charge => charge.chargeUuid),
      sentenceUuids: (appearance.charges ?? []).flatMap(charge =>
        charge.sentence?.sentenceUuid ? [charge.sentence.sentenceUuid] : [],
      ),
      periodLengthUuids: (appearance.charges ?? [])
        .flatMap(charge => charge.sentence?.periodLengths?.map(periodLength => periodLength.periodLengthUuid) ?? [])
        .concat((appearance.periodLengths ?? []).map(periodLength => periodLength.periodLengthType))
        .filter(uuid => uuid),
    }

    await this.auditService.logDeleteHearing(
      {
        who: username,
        correlationId: req.id,
        subjectType: 'PRISONER_ID',
        subjectId: nomsId,
        details: auditDetails,
      },
      lastAppearance,
    )
    const caseReference = courtCaseDetails.latestAppearance?.courtCaseReference ?? ''

    if (deleteHearingForm.deleteHearing === 'false') {
      return res.redirect(`/person/${nomsId}/${addOrEditCourtCase}/${courtCaseReference}/details`)
    }
    const successMessage = lastAppearance
      ? `Court case ${caseReference ? `${caseReference} ` : ''}at ${deletedCourtCaseCourtName} on ${formattedDate}`
      : `Hearing at ${deletedCourtCaseCourtName} on ${formattedDate}`

    req.flash('success', successMessage)
    if (lastAppearance) {
      return res.redirect(JourneyUrls.courtCases(nomsId))
    }
    return res.redirect(`/person/${nomsId}/${addOrEditCourtCase}/${courtCaseReference}/details`)
  }

  public getCancelCourtCase: RequestHandler = async (req, res): Promise<void> => {
    const { nomsId, courtCaseReference, appearanceReference, addOrEditCourtCase, addOrEditCourtAppearance } = req.params
    const { returnUrl } = req.query
    const courtCode = this.courtAppearanceService.getCourtCode(req.session, nomsId, appearanceReference)
    const warrantDate = this.courtAppearanceService.getWarrantDate(req.session, nomsId, appearanceReference)
    const courtDetails =
      courtCode !== undefined ? await this.courtRegisterService.findCourtById(courtCode, req.user.username) : null

    let model = new AddJourneyCancelDetailsModel(courtDetails, warrantDate)
    if (this.isRepeatJourney(addOrEditCourtCase, addOrEditCourtAppearance)) {
      model = new RepeatJourneyCancelDetailsModel(courtDetails, warrantDate)
    } else if (this.isEditJourney(addOrEditCourtCase, addOrEditCourtAppearance)) {
      model = new EditJourneyCancelDetailsModel(courtDetails, warrantDate)
    }
    const backLink = (returnUrl as string) || `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseReference}/details`
    return res.render('pages/courtAppearance/cancel-court-case', {
      nomsId,
      courtCaseReference,
      appearanceReference,
      addOrEditCourtCase,
      addOrEditCourtAppearance,
      courtDetails,
      backLink,
      model,
      errors: req.flash('errors') || [],
    })
  }

  public submitCancelCourtCase: RequestHandler = async (req, res): Promise<void> => {
    const { nomsId, courtCaseReference, appearanceReference, addOrEditCourtCase, addOrEditCourtAppearance } = req.params
    const { returnUrl } = req.query as { returnUrl: string }
    const cancelCourtCaseForm = trimForm<CancelCourtCaseForm>(req.body)

    const errors = this.remandAndSentencingService.cancelCourtCase(
      cancelCourtCaseForm,
      this.isRepeatJourney(addOrEditCourtCase, addOrEditCourtAppearance),
      this.isEditJourney(addOrEditCourtCase, addOrEditCourtAppearance),
    )

    if (errors.length > 0) {
      req.flash('errors', errors)
      return res.redirect(
        JourneyUrls.cancelCourtCase(
          nomsId,
          addOrEditCourtCase,
          courtCaseReference,
          addOrEditCourtAppearance,
          appearanceReference,
          returnUrl,
          true,
        ),
      )
    }

    if (cancelCourtCaseForm.cancelCourtCase === 'false') {
      return res.redirect(<string>returnUrl || `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseReference}/details`)
    }

    return res.redirect(JourneyUrls.courtCases(nomsId))
  }

  public getAppearanceUpdatedConfirmation: RequestHandler = async (req, res): Promise<void> => {
    const { nomsId, courtCaseReference, addOrEditCourtCase } = req.params
    const { username } = res.locals.user
    const latestAppearance = await this.remandAndSentencingService.getLatestCourtAppearanceByCourtCaseUuid(
      username,
      courtCaseReference,
    )
    const courtDetails = await this.courtRegisterService.findCourtById(latestAppearance.courtCode, username)
    return res.render('pages/appearanceUpdatedConfirmation', {
      nomsId,
      courtCaseReference,
      addOrEditCourtCase,
      latestAppearance,
      courtDetails,
    })
  }

  public getReference: RequestHandler = async (req, res): Promise<void> => {
    const { nomsId, courtCaseReference, appearanceReference, addOrEditCourtCase, addOrEditCourtAppearance } = req.params
    const urlParameters = req.params as unknown as UrlParameters
    const { submitToCheckAnswers } = req.query
    const warrantType = this.courtAppearanceService.getWarrantType(req.session, nomsId, appearanceReference)
    let courtCaseReferenceForm = (req.flash('courtCaseReferenceForm')[0] || {}) as CourtCaseReferenceForm
    const { caseReferenceNumber, referenceNumberSelect, noCaseReference, isMissedHearing } =
      this.courtAppearanceService.getSessionCourtAppearance(req.session, nomsId, appearanceReference)
    if (Object.keys(courtCaseReferenceForm).length === 0) {
      courtCaseReferenceForm = {
        referenceNumber: caseReferenceNumber,
        noCaseReference,
      }
    }
    let backLink = isMissedHearing
      ? JourneyUrls.overallCaseOutcome(
          nomsId,
          addOrEditCourtCase,
          courtCaseReference,
          addOrEditCourtAppearance,
          appearanceReference,
          'taskList',
        )
      : JourneyUrls.taskList(
          nomsId,
          addOrEditCourtCase,
          courtCaseReference,
          addOrEditCourtAppearance,
          appearanceReference,
        )
    if (this.isEditJourney(addOrEditCourtCase, addOrEditCourtAppearance)) {
      if (warrantType === 'SENTENCING') {
        backLink = JourneyUrls.sentencingHearing(
          nomsId,
          addOrEditCourtCase,
          courtCaseReference,
          addOrEditCourtAppearance,
          appearanceReference,
        )
      } else if (warrantType === 'APPEAL') {
        backLink = AppealsJourneyUrls.hearingDetails(urlParameters)
      } else if (BREACH_WARRANT_TYPES.includes(warrantType)) {
        backLink = BreachJourneyUrls.hearingDetails(urlParameters)
      } else {
        backLink = JourneyUrls.nonSentencingHearing(
          nomsId,
          addOrEditCourtCase,
          courtCaseReference,
          addOrEditCourtAppearance,
          appearanceReference,
        )
      }
    } else if (submitToCheckAnswers) {
      if (warrantType === 'APPEAL') {
        backLink = AppealsJourneyUrls.checkHearingAnswers(urlParameters)
      } else if (BREACH_WARRANT_TYPES.includes(warrantType)) {
        backLink = BreachJourneyUrls.checkHearingAnswers(urlParameters)
      } else {
        backLink = JourneyUrls.checkAppearanceAnswers(
          nomsId,
          addOrEditCourtCase,
          courtCaseReference,
          addOrEditCourtAppearance,
          appearanceReference,
        )
      }
    } else if (
      this.isRepeatJourney(addOrEditCourtCase, addOrEditCourtAppearance) &&
      referenceNumberSelect !== undefined
    ) {
      backLink = JourneyUrls.selectReference(
        nomsId,
        addOrEditCourtCase,
        courtCaseReference,
        addOrEditCourtAppearance,
        appearanceReference,
      )
    } else if (warrantType === 'APPEAL') {
      backLink = AppealsJourneyUrls.taskList(urlParameters)
    } else if (BREACH_WARRANT_TYPES.includes(warrantType)) {
      backLink = BreachJourneyUrls.taskList(urlParameters)
    }

    return res.render('pages/courtAppearance/reference', {
      nomsId,
      submitToCheckAnswers,
      courtCaseReferenceForm,
      courtCaseReference,
      appearanceReference,
      errors: req.flash('errors') || [],
      addOrEditCourtCase,
      addOrEditCourtAppearance,
      backLink,
      showHearingDetails: this.isEditJourney(addOrEditCourtCase, addOrEditCourtAppearance),
    })
  }

  public submitReference: RequestHandler = async (req, res): Promise<void> => {
    const { nomsId, courtCaseReference, appearanceReference, addOrEditCourtCase, addOrEditCourtAppearance } = req.params
    const urlParameters = req.params as unknown as UrlParameters
    const courtCaseReferenceForm = trimForm<CourtCaseReferenceForm>(req.body)
    const errors = this.courtAppearanceService.setCaseReferenceNumber(
      req.session,
      nomsId,
      courtCaseReferenceForm,
      appearanceReference,
    )
    const warrantType = this.courtAppearanceService.getWarrantType(req.session, nomsId, appearanceReference)
    if (errors.length > 0) {
      req.flash('errors', errors)
      req.flash('courtCaseReferenceForm', { ...courtCaseReferenceForm })
      return res.redirect(
        `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseReference}/${addOrEditCourtAppearance}/${appearanceReference}/reference?hasErrors=true`,
      )
    }
    if (addOrEditCourtAppearance === 'edit-court-appearance') {
      if (warrantType === 'SENTENCING') {
        return res.redirect(
          JourneyUrls.sentencingHearing(
            nomsId,
            addOrEditCourtCase,
            courtCaseReference,
            addOrEditCourtAppearance,
            appearanceReference,
          ),
        )
      }
      if (warrantType === 'APPEAL') {
        return res.redirect(AppealsJourneyUrls.hearingDetails(urlParameters))
      }
      if (BREACH_WARRANT_TYPES.includes(warrantType)) {
        return res.redirect(BreachJourneyUrls.hearingDetails(urlParameters))
      }
      return res.redirect(
        JourneyUrls.nonSentencingHearing(
          nomsId,
          addOrEditCourtCase,
          courtCaseReference,
          addOrEditCourtAppearance,
          appearanceReference,
        ),
      )
    }
    const { submitToCheckAnswers } = req.query
    if (submitToCheckAnswers) {
      if (warrantType === 'APPEAL') {
        return res.redirect(AppealsJourneyUrls.checkHearingAnswers(urlParameters))
      }
      if (BREACH_WARRANT_TYPES.includes(warrantType)) {
        return res.redirect(BreachJourneyUrls.checkHearingAnswers(urlParameters))
      }
      return res.redirect(
        JourneyUrls.checkAppearanceAnswers(
          nomsId,
          addOrEditCourtCase,
          courtCaseReference,
          addOrEditCourtAppearance,
          appearanceReference,
        ),
      )
    }
    if (warrantType === 'APPEAL') {
      return res.redirect(AppealsJourneyUrls.criminalOfficeReference(urlParameters))
    }
    if (BREACH_WARRANT_TYPES.includes(warrantType)) {
      return res.redirect(BreachJourneyUrls.hearingDate(urlParameters))
    }
    return res.redirect(
      `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseReference}/${addOrEditCourtAppearance}/${appearanceReference}/warrant-date`,
    )
  }

  public getSelectReference: RequestHandler = async (req, res): Promise<void> => {
    const { nomsId, courtCaseReference, appearanceReference, addOrEditCourtCase, addOrEditCourtAppearance } = req.params
    const urlParameters = req.params as unknown as UrlParameters
    const { submitToCheckAnswers } = req.query
    const latestCourtAppearance = await this.remandAndSentencingService.getLatestCourtAppearanceByCourtCaseUuid(
      req.user.username,
      courtCaseReference,
    )
    let referenceForm = (req.flash('referenceForm')[0] || {}) as CourtCaseSelectReferenceForm
    if (Object.keys(referenceForm).length === 0) {
      referenceForm = {
        referenceNumberSelect: this.courtAppearanceService.getSessionCourtAppearance(
          req.session,
          nomsId,
          appearanceReference,
        ).referenceNumberSelect,
      }
    }
    const warrantType = this.courtAppearanceService.getWarrantType(req.session, nomsId, appearanceReference)
    const { isMissedHearing } = this.courtAppearanceService.getSessionCourtAppearance(
      req.session,
      nomsId,
      appearanceReference,
    )
    let backLink = isMissedHearing
      ? JourneyUrls.overallCaseOutcome(
          nomsId,
          addOrEditCourtCase,
          courtCaseReference,
          addOrEditCourtAppearance,
          appearanceReference,
          'taskList',
        )
      : JourneyUrls.taskList(
          nomsId,
          addOrEditCourtCase,
          courtCaseReference,
          addOrEditCourtAppearance,
          appearanceReference,
        )
    if (submitToCheckAnswers) {
      backLink = JourneyUrls.checkAppearanceAnswers(
        nomsId,
        addOrEditCourtCase,
        courtCaseReference,
        addOrEditCourtAppearance,
        appearanceReference,
      )
    } else if (warrantType === 'APPEAL') {
      backLink = AppealsJourneyUrls.taskList(urlParameters)
    } else if (BREACH_WARRANT_TYPES.includes(warrantType)) {
      backLink = BreachJourneyUrls.taskList(urlParameters)
    }
    return res.render('pages/courtAppearance/select-reference', {
      nomsId,
      submitToCheckAnswers,
      lastCaseReferenceNumber: latestCourtAppearance.courtCaseReference,
      courtCaseReference,
      appearanceReference,
      addOrEditCourtCase,
      addOrEditCourtAppearance,
      referenceForm,
      errors: req.flash('errors') || [],
      backLink,
      showHearingDetails: this.isEditJourney(urlParameters.addOrEditCourtCase, urlParameters.addOrEditCourtAppearance),
    })
  }

  public submitSelectReference: RequestHandler = async (req, res): Promise<void> => {
    const { nomsId, courtCaseReference, appearanceReference, addOrEditCourtCase, addOrEditCourtAppearance } = req.params
    const urlParameters = req.params as unknown as UrlParameters
    const { submitToCheckAnswers } = req.query
    const submitToCheckAnswersQuery = submitToCheckAnswers ? `?submitToCheckAnswers=${submitToCheckAnswers}` : ''
    const referenceForm = trimForm<CourtCaseSelectReferenceForm>(req.body)
    const errors = await this.courtAppearanceService.setCaseReferenceFromSelectCaseReference(
      req.session,
      nomsId,
      courtCaseReference,
      req.user.username,
      referenceForm,
      appearanceReference,
    )

    if (errors.length > 0) {
      req.flash('errors', errors)
      req.flash('referenceForm', { ...referenceForm })
      return res.redirect(
        `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseReference}/${addOrEditCourtAppearance}/${appearanceReference}/select-reference${submitToCheckAnswersQuery.length > 0 ? `${submitToCheckAnswersQuery}&hasErrors=true` : '?hasErrors=true'}`,
      )
    }
    if (referenceForm.referenceNumberSelect === 'true') {
      if (submitToCheckAnswers) {
        return res.redirect(
          JourneyUrls.checkAppearanceAnswers(
            nomsId,
            addOrEditCourtCase,
            courtCaseReference,
            addOrEditCourtAppearance,
            appearanceReference,
          ),
        )
      }
      const warrantType = this.courtAppearanceService.getWarrantType(req.session, nomsId, appearanceReference)
      if (warrantType === 'APPEAL') {
        return res.redirect(AppealsJourneyUrls.criminalOfficeReference(urlParameters))
      }
      if (BREACH_WARRANT_TYPES.includes(warrantType)) {
        return res.redirect(BreachJourneyUrls.hearingDate(urlParameters))
      }
      return res.redirect(
        `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseReference}/${addOrEditCourtAppearance}/${appearanceReference}/warrant-date`,
      )
    }

    return res.redirect(
      `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseReference}/${addOrEditCourtAppearance}/${appearanceReference}/reference${submitToCheckAnswersQuery}`,
    )
  }

  public getWarrantDate: RequestHandler = async (req, res): Promise<void> => {
    const { nomsId, courtCaseReference, appearanceReference, addOrEditCourtCase, addOrEditCourtAppearance } = req.params
    const { submitToCheckAnswers } = req.query
    const warrantDateForm = (req.flash('warrantDateForm')[0] || {}) as CourtCaseWarrantDateForm
    const warrantType = this.courtAppearanceService.getWarrantType(req.session, nomsId, appearanceReference)
    let warrantDateDay: number | string = warrantDateForm['warrantDate-day']
    let warrantDateMonth: number | string = warrantDateForm['warrantDate-month']
    let warrantDateYear: number | string = warrantDateForm['warrantDate-year']
    const warrantDateValue = this.courtAppearanceService.getWarrantDate(req.session, nomsId, appearanceReference)
    if (warrantDateValue && Object.keys(warrantDateForm).length === 0) {
      const warrantDate = new Date(warrantDateValue)
      warrantDateDay = warrantDate.getDate()
      warrantDateMonth = warrantDate.getMonth() + 1
      warrantDateYear = warrantDate.getFullYear()
    }

    let backLink = JourneyUrls.reference(
      nomsId,
      addOrEditCourtCase,
      courtCaseReference,
      addOrEditCourtAppearance,
      appearanceReference,
    )
    if (addOrEditCourtAppearance === 'edit-court-appearance') {
      if (warrantType === 'SENTENCING') {
        backLink = JourneyUrls.sentencingHearing(
          nomsId,
          addOrEditCourtCase,
          courtCaseReference,
          addOrEditCourtAppearance,
          appearanceReference,
        )
      } else {
        backLink = JourneyUrls.nonSentencingHearing(
          nomsId,
          addOrEditCourtCase,
          courtCaseReference,
          addOrEditCourtAppearance,
          appearanceReference,
        )
      }
    } else if (submitToCheckAnswers) {
      backLink = JourneyUrls.checkAppearanceAnswers(
        nomsId,
        addOrEditCourtCase,
        courtCaseReference,
        addOrEditCourtAppearance,
        appearanceReference,
      )
    }

    const appearanceOutcomeUuid = this.courtAppearanceService.getAppearanceOutcomeUuid(
      req.session,
      nomsId,
      appearanceReference,
    )

    const warrantOrHearing = await this.courtAppearanceService.getWarrantOrHearing(
      res,
      req.user.username,
      appearanceOutcomeUuid,
      warrantType,
    )

    return res.render('pages/courtAppearance/warrant-date', {
      nomsId,
      submitToCheckAnswers,
      warrantDateDay,
      warrantDateMonth,
      warrantDateYear,
      courtCaseReference,
      appearanceReference,
      addOrEditCourtCase,
      addOrEditCourtAppearance,
      errors: req.flash('errors') || [],
      backLink,
      showHearingDetails: this.isEditJourney(addOrEditCourtCase, addOrEditCourtAppearance),
      warrantOrHearing,
    })
  }

  public submitWarrantDate: RequestHandler = async (req, res): Promise<void> => {
    const { nomsId, courtCaseReference, appearanceReference, addOrEditCourtCase, addOrEditCourtAppearance } = req.params
    const warrantDateForm = trimForm<CourtCaseWarrantDateForm>(req.body)
    const warrantType = this.courtAppearanceService.getWarrantType(req.session, nomsId, appearanceReference)
    const { username } = res.locals.user
    const { warrantOrHearing } = res.locals
    const { submitToCheckAnswers } = req.query
    const submitToCheckAnswersQuery = submitToCheckAnswers ? `&submitToCheckAnswers=${submitToCheckAnswers}` : ''
    const errors = await this.courtAppearanceService.setWarrantDate(
      req.session,
      nomsId,
      warrantDateForm,
      courtCaseReference,
      appearanceReference,
      addOrEditCourtCase,
      username,
      warrantOrHearing,
    )
    if (errors.length > 0) {
      req.flash('errors', errors)
      req.flash('warrantDateForm', { ...warrantDateForm })
      return res.redirect(
        `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseReference}/${addOrEditCourtAppearance}/${appearanceReference}/warrant-date?hasErrors=true${submitToCheckAnswersQuery}`,
      )
    }
    if (addOrEditCourtAppearance === 'edit-court-appearance') {
      if (warrantType === 'SENTENCING') {
        return res.redirect(
          JourneyUrls.sentencingHearing(
            nomsId,
            addOrEditCourtCase,
            courtCaseReference,
            addOrEditCourtAppearance,
            appearanceReference,
          ),
        )
      }
      return res.redirect(
        JourneyUrls.nonSentencingHearing(
          nomsId,
          addOrEditCourtCase,
          courtCaseReference,
          addOrEditCourtAppearance,
          appearanceReference,
        ),
      )
    }
    if (submitToCheckAnswers) {
      return res.redirect(
        JourneyUrls.checkAppearanceAnswers(
          nomsId,
          addOrEditCourtCase,
          courtCaseReference,
          addOrEditCourtAppearance,
          appearanceReference,
        ),
      )
    }
    const sessionAppearance = this.courtAppearanceService.getSessionCourtAppearance(
      req.session,
      nomsId,
      appearanceReference,
    )
    if (addOrEditCourtCase === 'edit-court-case' && !sessionAppearance.isCommonPlatformJourney) {
      try {
        const latestCourtAppearance = await this.remandAndSentencingService.getLatestCourtAppearanceByCourtCaseUuid(
          req.user.username,
          courtCaseReference,
        )
        if (latestCourtAppearance) {
          return res.redirect(
            JourneyUrls.selectCourtName(
              nomsId,
              addOrEditCourtCase,
              courtCaseReference,
              addOrEditCourtAppearance,
              appearanceReference,
            ),
          )
        }
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
      } catch (e) {
        logger.info(`no latest appearance for ${courtCaseReference}`)
      }
    }
    return res.redirect(
      JourneyUrls.courtName(
        nomsId,
        addOrEditCourtCase,
        courtCaseReference,
        addOrEditCourtAppearance,
        appearanceReference,
      ),
    )
  }

  public getSelectCourtName: RequestHandler = async (req, res): Promise<void> => {
    const { nomsId, courtCaseReference, appearanceReference, addOrEditCourtCase, addOrEditCourtAppearance } = req.params
    const { submitToCheckAnswers } = req.query
    const latestCourtAppearance = await this.remandAndSentencingService.getLatestCourtAppearanceByCourtCaseUuid(
      req.user.username,
      courtCaseReference,
    )
    const sessionAppearance = this.courtAppearanceService.getSessionCourtAppearance(
      req.session,
      nomsId,
      appearanceReference,
    )
    let { courtCode } = latestCourtAppearance
    let nextCourtAppearanceUsed = false
    if (latestCourtAppearance.nextCourtAppearance?.appearanceDate) {
      const nextAppearanceDate = dayjs(latestCourtAppearance.nextCourtAppearance.appearanceDate)
      const currentWarrantDate = dayjs(sessionAppearance.warrantDate)
      if (nextAppearanceDate.isSame(currentWarrantDate)) {
        courtCode = latestCourtAppearance.nextCourtAppearance.courtCode
        nextCourtAppearanceUsed = true
      }
    }
    let selectCourtNameForm = (req.flash('selectCourtNameForm')[0] || {}) as CourtCaseSelectCourtNameForm
    if (Object.keys(selectCourtNameForm).length === 0) {
      const court = this.courtAppearanceService.getCourtCode(req.session, nomsId, appearanceReference)
      if (court) {
        selectCourtNameForm = {
          courtNameSelect: court === courtCode ? 'true' : 'false',
          previousCourtCode: courtCode,
        }
      }
    }

    const lastCourtName = (await this.courtRegisterService.findCourtById(courtCode, req.user.username)).courtName
    return res.render('pages/courtAppearance/select-court-name', {
      nomsId,
      submitToCheckAnswers,
      lastCourtName,
      courtCaseReference,
      appearanceReference,
      addOrEditCourtCase,
      addOrEditCourtAppearance,
      errors: req.flash('errors') || [],
      selectCourtNameForm,
      previousCourtCode: courtCode,
      nextCourtAppearanceUsed,
      backLink: submitToCheckAnswers
        ? JourneyUrls.checkAppearanceAnswers(
            nomsId,
            addOrEditCourtCase,
            courtCaseReference,
            addOrEditCourtAppearance,
            appearanceReference,
          )
        : `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseReference}/${addOrEditCourtAppearance}/${appearanceReference}/warrant-date`,
    })
  }

  public submitSelectCourtName: RequestHandler = async (req, res): Promise<void> => {
    const { nomsId, courtCaseReference, appearanceReference, addOrEditCourtCase, addOrEditCourtAppearance } = req.params
    const selectCourtNameForm = trimForm<CourtCaseSelectCourtNameForm>(req.body)
    const errors = this.courtAppearanceService.setCourtNameFromSelect(
      req.session,
      nomsId,
      selectCourtNameForm,
      appearanceReference,
    )

    if (errors.length > 0) {
      req.flash('errors', errors)
      req.flash('selectCourtNameForm', { ...selectCourtNameForm })
      return res.redirect(
        `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseReference}/${addOrEditCourtAppearance}/${appearanceReference}/select-court-name?hasErrors=true`,
      )
    }
    if (selectCourtNameForm.courtNameSelect === 'true') {
      return res.redirect(
        JourneyUrls.checkAppearanceAnswers(
          nomsId,
          addOrEditCourtCase,
          courtCaseReference,
          addOrEditCourtAppearance,
          appearanceReference,
        ),
      )
    }
    const { submitToCheckAnswers } = req.query
    const submitToCheckAnswersQuery = submitToCheckAnswers ? `?submitToCheckAnswers=${submitToCheckAnswers}` : ''
    return res.redirect(
      `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseReference}/${addOrEditCourtAppearance}/${appearanceReference}/court-name${submitToCheckAnswersQuery}`,
    )
  }

  public getCourtName: RequestHandler = async (req, res): Promise<void> => {
    const { nomsId, courtCaseReference, appearanceReference, addOrEditCourtCase, addOrEditCourtAppearance } = req.params
    const { submitToCheckAnswers } = req.query
    const warrantType = this.courtAppearanceService.getWarrantType(req.session, nomsId, appearanceReference)
    let courtNameForm = (req.flash('courtNameForm')[0] || {}) as CourtCaseCourtNameForm
    if (Object.keys(courtNameForm).length === 0) {
      courtNameForm = {
        courtCode: this.courtAppearanceService.getCourtCode(req.session, nomsId, appearanceReference),
      }
    }
    if (courtNameForm.courtCode && courtNameForm.courtName === undefined) {
      try {
        const court = await this.courtRegisterService.findCourtById(courtNameForm.courtCode, req.user.username)
        courtNameForm.courtName = court.courtName
      } catch (e) {
        logger.error(e)
      }
    }
    let backLink = `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseReference}/${addOrEditCourtAppearance}/${appearanceReference}/warrant-date`

    if (addOrEditCourtAppearance === 'edit-court-appearance') {
      if (warrantType === 'SENTENCING') {
        backLink = JourneyUrls.sentencingHearing(
          nomsId,
          addOrEditCourtCase,
          courtCaseReference,
          addOrEditCourtAppearance,
          appearanceReference,
        )
      } else {
        backLink = JourneyUrls.nonSentencingHearing(
          nomsId,
          addOrEditCourtCase,
          courtCaseReference,
          addOrEditCourtAppearance,
          appearanceReference,
        )
      }
    } else if (submitToCheckAnswers) {
      backLink = JourneyUrls.checkAppearanceAnswers(
        nomsId,
        addOrEditCourtCase,
        courtCaseReference,
        addOrEditCourtAppearance,
        appearanceReference,
      )
    } else if (addOrEditCourtCase === 'edit-court-case') {
      const latestCourtAppearance = await this.remandAndSentencingService.getLatestCourtAppearanceByCourtCaseUuid(
        req.user.username,
        courtCaseReference,
      )
      if (latestCourtAppearance.nextCourtAppearance?.courtCode) {
        backLink = JourneyUrls.selectCourtName(
          nomsId,
          addOrEditCourtCase,
          courtCaseReference,
          addOrEditCourtAppearance,
          appearanceReference,
        )
      }
    }

    return res.render('pages/courtAppearance/court-name', {
      nomsId,
      submitToCheckAnswers,
      courtNameForm,
      courtCaseReference,
      appearanceReference,
      errors: req.flash('errors') || [],
      addOrEditCourtCase,
      addOrEditCourtAppearance,
      backLink,
      showHearingDetails: this.isEditJourney(addOrEditCourtCase, addOrEditCourtAppearance),
    })
  }

  public submitCourtName: RequestHandler = async (req, res): Promise<void> => {
    const { nomsId, courtCaseReference, appearanceReference, addOrEditCourtCase, addOrEditCourtAppearance } = req.params
    const warrantType = this.courtAppearanceService.getWarrantType(req.session, nomsId, appearanceReference)
    const courtNameForm = trimForm<CourtCaseCourtNameForm>(req.body)

    const errors = this.courtAppearanceService.setCourtName(req.session, nomsId, courtNameForm, appearanceReference)
    if (errors.length > 0) {
      req.flash('errors', errors)
      req.flash('courtNameForm', { ...courtNameForm })
      return res.redirect(
        `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseReference}/${addOrEditCourtAppearance}/${appearanceReference}/court-name?hasErrors=true`,
      )
    }
    if (addOrEditCourtAppearance === 'edit-court-appearance') {
      if (warrantType === 'SENTENCING') {
        return res.redirect(
          JourneyUrls.sentencingHearing(
            nomsId,
            addOrEditCourtCase,
            courtCaseReference,
            addOrEditCourtAppearance,
            appearanceReference,
          ),
        )
      }
      return res.redirect(
        JourneyUrls.nonSentencingHearing(
          nomsId,
          addOrEditCourtCase,
          courtCaseReference,
          addOrEditCourtAppearance,
          appearanceReference,
        ),
      )
    }
    return res.redirect(
      JourneyUrls.checkAppearanceAnswers(
        nomsId,
        addOrEditCourtCase,
        courtCaseReference,
        addOrEditCourtAppearance,
        appearanceReference,
      ),
    )
  }

  public newJourney: RequestHandler = async (req, res): Promise<void> => {
    const { nomsId, courtCaseReference, appearanceReference, addOrEditCourtCase, addOrEditCourtAppearance } = req.params
    this.courtAppearanceService.clearSessionCourtAppearance(req.session, nomsId)
    this.offenceService.clearAllOffences(req.session, nomsId, courtCaseReference)
    let courtAppearanceUuid = appearanceReference
    if (!res.locals.isAddCourtCase) {
      const latestCourtAppearance = await this.remandAndSentencingService.getLatestCourtAppearanceByCourtCaseUuid(
        req.user.username,
        courtCaseReference,
      )
      if (latestCourtAppearance.nextCourtAppearance?.futureSkeletonAppearanceUuid) {
        courtAppearanceUuid = latestCourtAppearance.nextCourtAppearance?.futureSkeletonAppearanceUuid
      }
      this.courtAppearanceService.addChargesFromPreviousAppearance(
        req.session,
        nomsId,
        courtAppearanceUuid,
        latestCourtAppearance,
      )
    }
    return res.redirect(
      JourneyUrls.receivedCustodialSentence(
        nomsId,
        addOrEditCourtCase,
        courtCaseReference,
        addOrEditCourtAppearance,
        courtAppearanceUuid,
      ),
    )
  }

  public getReceivedCustodialSentence: RequestHandler = async (req, res): Promise<void> => {
    const { nomsId, courtCaseReference, appearanceReference, addOrEditCourtCase, addOrEditCourtAppearance } = req.params

    let receivedCustodialSentenceForm = (req.flash('receivedCustodialSentenceForm')[0] ||
      {}) as ReceivedCustodialSentenceForm
    const warrantType = this.courtAppearanceService.getWarrantType(req.session, nomsId, appearanceReference)
    if (Object.keys(receivedCustodialSentenceForm).length === 0 && warrantType) {
      let receivedCustodialSentence = 'false'
      if (warrantType === 'SENTENCING') {
        receivedCustodialSentence = 'true'
      }
      receivedCustodialSentenceForm = {
        receivedCustodialSentence,
      }
    }
    const { prisoner } = res.locals
    const prisonerName = firstNameSpaceLastName({ firstName: prisoner.firstName, lastName: prisoner.lastName })
    return res.render('pages/courtAppearance/received-custodial-sentence', {
      nomsId,
      receivedCustodialSentenceForm,
      courtCaseReference,
      appearanceReference,
      errors: req.flash('errors') || [],
      addOrEditCourtCase,
      addOrEditCourtAppearance,
      prisonerName,
      backLink: JourneyUrls.courtCases(nomsId),
    })
  }

  public submitReceivedCustodialSentence: RequestHandler = async (req, res): Promise<void> => {
    const { nomsId, courtCaseReference, appearanceReference, addOrEditCourtCase, addOrEditCourtAppearance } = req.params
    const { prisoner } = res.locals
    const receivedCustodialSentenceForm = trimForm<ReceivedCustodialSentenceForm>(req.body)
    const prisonerName = firstNameSpaceLastName({ firstName: prisoner.firstName, lastName: prisoner.lastName })
    const errors = this.courtAppearanceService.setReceivedCustodialSentence(
      req.session,
      nomsId,
      appearanceReference,
      receivedCustodialSentenceForm,
      prisonerName,
    )
    if (errors.length > 0) {
      req.flash('errors', errors)
      req.flash('receivedCustodialSentenceForm', { ...receivedCustodialSentenceForm })
      return res.redirect(
        `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseReference}/${addOrEditCourtAppearance}/${appearanceReference}/received-custodial-sentence?hasErrors=true`,
      )
    }
    if (receivedCustodialSentenceForm.receivedCustodialSentence === 'false') {
      return res.redirect(
        `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseReference}/${addOrEditCourtAppearance}/${appearanceReference}/overall-case-outcome?backTo=receivedCustodialSentence`,
      )
    }
    return res.redirect(
      JourneyUrls.taskList(
        nomsId,
        addOrEditCourtCase,
        courtCaseReference,
        addOrEditCourtAppearance,
        appearanceReference,
      ),
    )
  }

  public getTaskList: RequestHandler = async (req, res): Promise<void> => {
    const { nomsId, courtCaseReference, appearanceReference, addOrEditCourtCase, addOrEditCourtAppearance } = req.params
    const urlParameters = req.params as unknown as UrlParameters
    const warrantType = this.courtAppearanceService.getWarrantType(req.session, nomsId, appearanceReference)
    const courtAppearance = this.courtAppearanceService.getSessionCourtAppearance(
      req.session,
      nomsId,
      appearanceReference,
    )
    const caseReferenceSet = await this.getCaseReferenceSet(courtAppearance, req.user.username, urlParameters)

    let appearanceOutcome
    if (warrantType !== 'SENTENCING' && courtAppearance.appearanceOutcomeUuid) {
      appearanceOutcome = await this.refDataService.getAppearanceOutcomeByUuid(
        courtAppearance.appearanceOutcomeUuid,
        req.user.username,
      )
    }
    let model
    switch (courtAppearance.warrantType) {
      case 'SENTENCING':
        model = new SentencingTaskListModel(urlParameters, courtAppearance, caseReferenceSet)
        break
      default:
        model = new NonSentencingTaskListModel(
          nomsId,
          addOrEditCourtCase,
          addOrEditCourtAppearance,
          courtCaseReference,
          appearanceReference,
          courtAppearance,
          caseReferenceSet,
          appearanceOutcome,
        )
    }
    return res.render('pages/courtAppearance/task-list', {
      nomsId,
      warrantType,
      courtCaseReference,
      appearanceReference,
      addOrEditCourtCase,
      addOrEditCourtAppearance,
      model,
    })
  }

  public submitTaskList: RequestHandler = async (req, res): Promise<void> => {
    const { nomsId, courtCaseReference, appearanceReference, addOrEditCourtCase, addOrEditCourtAppearance } = req.params
    const { username } = res.locals.user
    const { prisonId } = res.locals.prisoner
    const courtAppearance = this.courtAppearanceService.getSessionCourtAppearance(
      req.session,
      nomsId,
      appearanceReference,
    )
    if (courtAppearance.isCommonPlatformJourney) {
      await this.remandAndSentencingService.createUploadDocuments(
        courtAppearance.uploadedDocuments.filter(it => it.courtDataIngested),
        username,
      )
    }
    if (addOrEditCourtCase === 'add-court-case') {
      const courtCase = { appearances: [courtAppearance] } as CourtCase
      const courtCaseResponse = await this.remandAndSentencingService.createCourtCase(
        nomsId,
        username,
        courtCase,
        prisonId,
        courtCaseReference,
      )
      const auditDetails = {
        courtCaseUuids: [courtCaseResponse.courtCaseUuid],
        courtAppearanceUuids: (courtCaseResponse.appearances || []).map(appearance => appearance.appearanceUuid),
        chargeUuids: (courtCaseResponse.charges || []).map(charge => charge.chargeUuid),
        sentenceUuids: (courtAppearance.offences ?? []).flatMap(offence =>
          offence.sentence?.sentenceUuid ? [offence.sentence.sentenceUuid] : [],
        ),
        periodLengthUuids: (courtAppearance.offences ?? [])
          .flatMap(offence => offence.sentence?.periodLengths?.map(periodLength => periodLength.uuid) ?? [])
          .concat(courtAppearance.periodLengths?.map(periodLength => periodLength.uuid) ?? [])
          .filter(uuid => uuid),
        documentUuids: [],
      }
      await this.auditService.logCreateCourtCase({
        who: username,
        subjectId: nomsId,
        subjectType: 'PRISONER_ID',
        correlationId: req.id,
        details: auditDetails,
      })
    } else {
      const courtAppearanceResponse = await this.remandAndSentencingService.createCourtAppearance(
        username,
        courtCaseReference,
        appearanceReference,
        courtAppearance,
        prisonId,
      )
      const auditDetails = {
        courtCaseUuids: [courtCaseReference],
        courtAppearanceUuids: [courtAppearanceResponse.appearanceUuid],
        chargesUuids: courtAppearance.offences?.map(offence => offence.chargeUuid),
        sentenceUuids: (courtAppearance.offences ?? []).flatMap(offence =>
          offence.sentence?.sentenceUuid ? [offence.sentence.sentenceUuid] : [],
        ),
        periodLengthUuids: (courtAppearance.offences ?? [])
          .flatMap(offence => offence.sentence?.periodLengths?.map(periodLength => periodLength.uuid) ?? [])
          .concat(courtAppearance.periodLengths?.map(periodLength => periodLength.uuid) ?? [])
          .filter(uuid => uuid),
        documentUuids: [],
      }
      await this.auditService.logCreateHearing({
        who: username,
        subjectId: nomsId,
        subjectType: 'PRISONER_ID',
        correlationId: req.id,
        details: auditDetails,
      })
    }
    if (courtAppearance.isCommonPlatformJourney) {
      try {
        await Promise.all(
          courtAppearance.uploadedDocuments
            .filter(it => it.courtDataIngested)
            .map(it =>
              this.courtDataIngestionService.documentViewed(
                it.documentUUID,
                { username, type: 'DOCUMENT_PROCESSED' },
                username,
              ),
            ),
        )
      } catch (err) {
        logger.error(`Failed to mark cdia documents as viewed`, err)
      }
    }
    this.courtAppearanceService.clearSessionCourtAppearance(req.session, nomsId)
    if (courtAppearance.warrantType === 'SENTENCING') {
      return res.redirect(
        `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseReference}/${addOrEditCourtAppearance}/${appearanceReference}/sentencing/confirmation`,
      )
    }
    return res.redirect(
      `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseReference}/${addOrEditCourtAppearance}/${appearanceReference}/confirmation`,
    )
  }

  public getOverallCaseOutcome: RequestHandler = async (req, res): Promise<void> => {
    const { nomsId, courtCaseReference, appearanceReference, addOrEditCourtCase, addOrEditCourtAppearance } = req.params
    const { backTo, submitToCheckAnswers } = req.query as { backTo: string; submitToCheckAnswers: string }
    const backLink = buildReturnUrlFromKey(
      backTo,
      nomsId,
      addOrEditCourtCase,
      courtCaseReference,
      addOrEditCourtAppearance,
      appearanceReference,
      '',
    )

    let overallCaseOutcomeForm = (req.flash('overallCaseOutcomeForm')[0] || {}) as CourtCaseOverallCaseOutcomeForm
    const courtAppearance = this.courtAppearanceService.getSessionCourtAppearance(
      req.session,
      nomsId,
      appearanceReference,
    )
    if (Object.keys(overallCaseOutcomeForm).length === 0) {
      overallCaseOutcomeForm = {
        overallCaseOutcome: `${courtAppearance.appearanceOutcomeUuid}|${courtAppearance.relatedOffenceOutcomeUuid}`,
      }
    }
    const { appearanceOutcomeUuid } = courtAppearance
    const caseOutcomes = await this.refDataService.getAllAppearanceOutcomes(req.user.username)
    const [subListOutcomes, mainOutcomes] = caseOutcomes
      .filter(caseOutcome =>
        ['REMAND', 'NON_CUSTODIAL'].some(expectedOutcomeType => expectedOutcomeType === caseOutcome.outcomeType),
      )
      .sort((a, b) => a.displayOrder - b.displayOrder)
      .reduce(
        ([subList, mainList], caseOutcome) => {
          return caseOutcome.isSubList ? [[...subList, caseOutcome], mainList] : [subList, [...mainList, caseOutcome]]
        },
        [[], []],
      )
    let legacyCaseOutcome
    if (
      appearanceOutcomeUuid &&
      !mainOutcomes
        .concat(subListOutcomes)
        .map(outcome => outcome.outcomeUuid)
        .includes(appearanceOutcomeUuid)
    ) {
      const outcome = await this.refDataService.getAppearanceOutcomeByUuid(appearanceOutcomeUuid, req.user.username)
      legacyCaseOutcome = outcome.outcomeName
    } else if (!appearanceOutcomeUuid && !res.locals.isAddCourtAppearance) {
      legacyCaseOutcome = outcomeValueOrLegacy(undefined, courtAppearance.legacyData)
    }

    return res.render('pages/courtAppearance/overall-case-outcome', {
      nomsId,
      overallCaseOutcomeForm,
      courtCaseReference,
      appearanceReference,
      addOrEditCourtCase,
      addOrEditCourtAppearance,
      errors: req.flash('errors') || [],
      backLink,
      mainOutcomes,
      subListOutcomes,
      legacyCaseOutcome,
      backTo,
      submitToCheckAnswers,
      showHearingDetails: this.isEditJourney(addOrEditCourtCase, addOrEditCourtAppearance),
    })
  }

  public submitOverallCaseOutcome: RequestHandler = async (req, res): Promise<void> => {
    const { nomsId, courtCaseReference, appearanceReference, addOrEditCourtCase, addOrEditCourtAppearance } = req.params
    const { backTo, submitToCheckAnswers } = req.query
    const overallCaseOutcomeForm = trimForm<CourtCaseOverallCaseOutcomeForm>(req.body)
    const errors = await this.courtAppearanceService.setAppearanceOutcomeUuid(
      req.session,
      nomsId,
      overallCaseOutcomeForm,
      appearanceReference,
      req.user.username,
    )
    if (errors.length > 0) {
      req.flash('errors', errors)
      req.flash('overallCaseOutcomeForm', { ...overallCaseOutcomeForm })
      return res.redirect(
        `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseReference}/${addOrEditCourtAppearance}/${appearanceReference}/overall-case-outcome?hasErrors=true&backTo=${backTo}`,
      )
    }
    if (addOrEditCourtAppearance === 'edit-court-appearance') {
      return res.redirect(
        JourneyUrls.nonSentencingHearing(
          nomsId,
          addOrEditCourtCase,
          courtCaseReference,
          addOrEditCourtAppearance,
          appearanceReference,
        ),
      )
    }
    if (submitToCheckAnswers) {
      return res.redirect(
        JourneyUrls.checkAppearanceAnswers(
          nomsId,
          addOrEditCourtCase,
          courtCaseReference,
          addOrEditCourtAppearance,
          appearanceReference,
        ),
      )
    }

    const courtAppearance = this.courtAppearanceService.getSessionCourtAppearance(
      req.session,
      nomsId,
      appearanceReference,
    )
    if (courtAppearance.isMissedHearing) {
      const caseReferenceSet = await this.getCaseReferenceSet(
        courtAppearance,
        req.user.username,
        req.params as unknown as UrlParameters,
      )
      const nextUrl = caseReferenceSet ? JourneyUrls.selectReference : JourneyUrls.reference
      return res.redirect(
        nextUrl(nomsId, addOrEditCourtCase, courtCaseReference, addOrEditCourtAppearance, appearanceReference),
      )
    }
    const isHmctsJourneyWithChargeOutcomesData =
      courtAppearance.isCommonPlatformJourney && courtAppearance.offences?.some(it => it.outcomeUuid)
    if (this.isAddJourney(addOrEditCourtCase, addOrEditCourtAppearance) && !isHmctsJourneyWithChargeOutcomesData) {
      return res.redirect(
        JourneyUrls.overallCaseOutcomeAppliedAll(
          nomsId,
          addOrEditCourtCase,
          courtCaseReference,
          addOrEditCourtAppearance,
          appearanceReference,
        ),
      )
    }
    return res.redirect(
      JourneyUrls.taskList(
        nomsId,
        addOrEditCourtCase,
        courtCaseReference,
        addOrEditCourtAppearance,
        appearanceReference,
      ),
    )
  }

  public getCaseOutcomeAppliedAll: RequestHandler = async (req, res): Promise<void> => {
    const { nomsId, courtCaseReference, appearanceReference, addOrEditCourtCase, addOrEditCourtAppearance } = req.params
    const appearanceOutcomeUuid = this.courtAppearanceService.getAppearanceOutcomeUuid(
      req.session,
      nomsId,
      appearanceReference,
    )
    const overallCaseOutcome = (
      await this.refDataService.getAppearanceOutcomeByUuid(appearanceOutcomeUuid, req.user.username)
    ).outcomeName

    let caseOutcomeAppliedAllForm = (req.flash('caseOutcomeAppliedAllForm')[0] ||
      {}) as CourtCaseCaseOutcomeAppliedAllForm
    if (Object.keys(caseOutcomeAppliedAllForm).length === 0) {
      caseOutcomeAppliedAllForm = {
        caseOutcomeAppliedAll: this.courtAppearanceService.getCaseOutcomeAppliedAll(
          req.session,
          nomsId,
          appearanceReference,
        ),
      }
    }

    return res.render('pages/courtAppearance/case-outcome-applied-all', {
      nomsId,
      overallCaseOutcome,
      caseOutcomeAppliedAllForm,
      courtCaseReference,
      appearanceReference,
      addOrEditCourtCase,
      addOrEditCourtAppearance,
      errors: req.flash('errors') || [],
      backLink: JourneyUrls.overallCaseOutcome(
        nomsId,
        addOrEditCourtCase,
        courtCaseReference,
        addOrEditCourtAppearance,
        appearanceReference,
      ),
    })
  }

  public submitCaseOutcomeAppliedAll: RequestHandler = async (req, res): Promise<void> => {
    const { nomsId, courtCaseReference, appearanceReference, addOrEditCourtCase, addOrEditCourtAppearance } = req.params
    const caseOutcomeAppliedAllForm = trimForm<CourtCaseCaseOutcomeAppliedAllForm>(req.body)
    const errors = this.courtAppearanceService.setCaseOutcomeAppliedAll(
      req.session,
      nomsId,
      caseOutcomeAppliedAllForm,
      appearanceReference,
    )
    if (errors.length > 0) {
      req.flash('errors', errors)
      req.flash('caseOutcomeAppliedAllForm', { ...caseOutcomeAppliedAllForm })
      return res.redirect(
        JourneyUrls.overallCaseOutcomeAppliedAll(
          nomsId,
          addOrEditCourtCase,
          courtCaseReference,
          addOrEditCourtAppearance,
          appearanceReference,
          true,
        ),
      )
    }
    return res.redirect(
      JourneyUrls.taskList(
        nomsId,
        addOrEditCourtCase,
        courtCaseReference,
        addOrEditCourtAppearance,
        appearanceReference,
      ),
    )
  }

  public getCheckAnswers: RequestHandler = async (req, res): Promise<void> => {
    const { nomsId, courtCaseReference, appearanceReference, addOrEditCourtCase, addOrEditCourtAppearance } = req.params
    const warrantType = this.courtAppearanceService.getWarrantType(req.session, nomsId, appearanceReference)
    const courtAppearance = this.courtAppearanceService.getSessionCourtAppearance(
      req.session,
      nomsId,
      appearanceReference,
    )

    let overallCaseOutcome = ''
    if (courtAppearance.warrantType !== 'SENTENCING') {
      overallCaseOutcome = (
        await this.refDataService.getAppearanceOutcomeByUuid(courtAppearance.appearanceOutcomeUuid, req.user.username)
      ).outcomeName
    }

    let courtName
    if (courtAppearance.courtCode) {
      try {
        const court = await this.courtRegisterService.findCourtById(courtAppearance.courtCode, req.user.username)
        courtName = court.courtName
      } catch (e) {
        logger.error(e)
        courtName = courtAppearance.courtCode
      }
    }

    const warrantOrHearing = await this.courtAppearanceService.getWarrantOrHearing(
      res,
      req.user.username,
      courtAppearance.appearanceOutcomeUuid,
      warrantType,
      true,
    )

    return res.render('pages/courtAppearance/check-answers', {
      nomsId,
      courtAppearance: { ...courtAppearance, offences: orderOffences(courtAppearance.offences) },
      courtName,
      overallCaseOutcome,
      courtCaseReference,
      appearanceReference,
      addOrEditCourtCase,
      addOrEditCourtAppearance,
      warrantOrHearing,
    })
  }

  public submitCheckAnswers: RequestHandler = async (req, res): Promise<void> => {
    const { nomsId, courtCaseReference, appearanceReference, addOrEditCourtCase, addOrEditCourtAppearance } = req.params
    this.courtAppearanceService.setAppearanceInformationAcceptedTrue(req.session, nomsId, appearanceReference)
    return res.redirect(
      JourneyUrls.taskList(
        nomsId,
        addOrEditCourtCase,
        courtCaseReference,
        addOrEditCourtAppearance,
        appearanceReference,
      ),
    )
  }

  public getNextAppearanceSelect: RequestHandler = async (req, res): Promise<void> => {
    const { nomsId, courtCaseReference, appearanceReference, addOrEditCourtCase, addOrEditCourtAppearance } = req.params
    const { submitToCheckAnswers } = req.query
    const warrantType = this.courtAppearanceService.getWarrantType(req.session, nomsId, appearanceReference)
    let nextAppearanceSelectForm = (req.flash('nextAppearanceSelectForm')[0] || {}) as CourtCaseNextAppearanceSelectForm
    if (Object.keys(nextAppearanceSelectForm).length === 0) {
      nextAppearanceSelectForm = {
        nextAppearanceSelect: this.courtAppearanceService
          .getNextAppearanceSelect(req.session, nomsId, appearanceReference)
          ?.toString(),
      }
    }
    let backLink = JourneyUrls.taskList(
      nomsId,
      addOrEditCourtCase,
      courtCaseReference,
      addOrEditCourtAppearance,
      appearanceReference,
    )
    if (addOrEditCourtAppearance === 'edit-court-appearance') {
      if (warrantType === 'SENTENCING') {
        backLink = JourneyUrls.sentencingHearing(
          nomsId,
          addOrEditCourtCase,
          courtCaseReference,
          addOrEditCourtAppearance,
          appearanceReference,
        )
      } else {
        backLink = JourneyUrls.nonSentencingHearing(
          nomsId,
          addOrEditCourtCase,
          courtCaseReference,
          addOrEditCourtAppearance,
          appearanceReference,
        )
      }
    } else if (submitToCheckAnswers) {
      backLink = JourneyUrls.checkNextAppearanceAnswers(
        nomsId,
        addOrEditCourtCase,
        courtCaseReference,
        addOrEditCourtAppearance,
        appearanceReference,
      )
    }

    return res.render('pages/courtAppearance/next-appearance-select', {
      nomsId,
      nextAppearanceSelectForm,
      courtCaseReference,
      appearanceReference,
      addOrEditCourtCase,
      addOrEditCourtAppearance,
      errors: req.flash('errors') || [],
      backLink,
    })
  }

  public submitNextAppearanceSelect: RequestHandler = async (req, res): Promise<void> => {
    const { nomsId, courtCaseReference, appearanceReference, addOrEditCourtCase, addOrEditCourtAppearance } = req.params
    const { submitToCheckAnswers } = req.query
    const warrantType = this.courtAppearanceService.getWarrantType(req.session, nomsId, appearanceReference)
    const nextAppearanceSelectForm = trimForm<CourtCaseNextAppearanceSelectForm>(req.body)
    const errors = this.courtAppearanceService.setNextAppearanceSelect(
      req.session,
      nomsId,
      nextAppearanceSelectForm,
      appearanceReference,
    )
    if (errors.length > 0) {
      req.flash('errors', errors)
      req.flash('nextAppearanceSelectForm', { ...nextAppearanceSelectForm })
      return res.redirect(
        `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseReference}/${addOrEditCourtAppearance}/${appearanceReference}/next-appearance-select?hasErrors=true${submitToCheckAnswers ? '&submitToCheckAnswers=true' : ''}`,
      )
    }
    if (this.courtAppearanceService.isNextCourtAppearanceAccepted(req.session, nomsId, appearanceReference)) {
      if (addOrEditCourtAppearance === 'edit-court-appearance') {
        if (warrantType === 'SENTENCING') {
          return res.redirect(
            JourneyUrls.sentencingHearing(
              nomsId,
              addOrEditCourtCase,
              courtCaseReference,
              addOrEditCourtAppearance,
              appearanceReference,
            ),
          )
        }
        return res.redirect(
          JourneyUrls.nonSentencingHearing(
            nomsId,
            addOrEditCourtCase,
            courtCaseReference,
            addOrEditCourtAppearance,
            appearanceReference,
          ),
        )
      }
      return res.redirect(
        JourneyUrls.checkNextAppearanceAnswers(
          nomsId,
          addOrEditCourtCase,
          courtCaseReference,
          addOrEditCourtAppearance,
          appearanceReference,
        ),
      )
    }
    return res.redirect(
      `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseReference}/${addOrEditCourtAppearance}/${appearanceReference}/next-appearance-type`,
    )
  }

  public getNextAppearanceType: RequestHandler = async (req, res): Promise<void> => {
    const { nomsId, courtCaseReference, appearanceReference, addOrEditCourtCase, addOrEditCourtAppearance } = req.params
    const { submitToCheckAnswers } = req.query
    const warrantType = this.courtAppearanceService.getWarrantType(req.session, nomsId, appearanceReference)
    let nextAppearanceTypeForm = (req.flash('nextAppearanceTypeForm')[0] || {}) as CourtCaseNextAppearanceTypeForm
    const nextAppearanceTypeUuid = this.courtAppearanceService.getNextAppearanceTypeUuid(
      req.session,
      nomsId,
      appearanceReference,
    )
    if (Object.keys(nextAppearanceTypeForm).length === 0) {
      nextAppearanceTypeForm = {
        nextAppearanceType: nextAppearanceTypeUuid,
      }
    }
    let backLink = JourneyUrls.nextAppearanceSelect(
      nomsId,
      addOrEditCourtCase,
      courtCaseReference,
      addOrEditCourtAppearance,
      appearanceReference,
    )
    if (addOrEditCourtAppearance === 'edit-court-appearance') {
      if (warrantType === 'SENTENCING') {
        backLink = JourneyUrls.sentencingHearing(
          nomsId,
          addOrEditCourtCase,
          courtCaseReference,
          addOrEditCourtAppearance,
          appearanceReference,
        )
      } else {
        backLink = JourneyUrls.nonSentencingHearing(
          nomsId,
          addOrEditCourtCase,
          courtCaseReference,
          addOrEditCourtAppearance,
          appearanceReference,
        )
      }
    } else if (submitToCheckAnswers) {
      backLink = JourneyUrls.checkNextAppearanceAnswers(
        nomsId,
        addOrEditCourtCase,
        courtCaseReference,
        addOrEditCourtAppearance,
        appearanceReference,
      )
    }
    const appearanceTypes = (await this.refDataService.getAllAppearanceTypes(req.user.username)).sort(
      (first, second) => first.displayOrder - second.displayOrder,
    )
    let currentlySetTypeDescription
    if (
      nextAppearanceTypeUuid &&
      nextAppearanceTypeUuid !== NIL_UUID &&
      !appearanceTypes.map(type => type.appearanceTypeUuid).includes(nextAppearanceTypeUuid)
    ) {
      const currentlySetType = await this.refDataService.getAppearanceTypeByUuid(
        nextAppearanceTypeUuid,
        req.user.username,
      )
      currentlySetTypeDescription = currentlySetType.description
    }
    return res.render('pages/courtAppearance/next-appearance-type', {
      nomsId,
      nextAppearanceTypeForm,
      courtCaseReference,
      appearanceReference,
      appearanceTypes,
      submitToCheckAnswers,
      addOrEditCourtCase,
      addOrEditCourtAppearance,
      currentlySetTypeDescription,
      errors: req.flash('errors') || [],
      backLink,
    })
  }

  public submitNextAppearanceType: RequestHandler = async (req, res): Promise<void> => {
    const { nomsId, courtCaseReference, appearanceReference, addOrEditCourtCase, addOrEditCourtAppearance } = req.params
    const { submitToCheckAnswers } = req.query as { submitToCheckAnswers: string }
    const warrantType = this.courtAppearanceService.getWarrantType(req.session, nomsId, appearanceReference)
    const nextAppearanceTypeForm = trimForm<CourtCaseNextAppearanceTypeForm>(req.body)
    const errors = this.courtAppearanceService.setNextAppearanceType(
      req.session,
      nomsId,
      nextAppearanceTypeForm,
      appearanceReference,
    )
    if (errors.length > 0) {
      req.flash('errors', errors)
      req.flash('nextAppearanceTypeForm', { ...nextAppearanceTypeForm })
      return res.redirect(
        `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseReference}/${addOrEditCourtAppearance}/${appearanceReference}/next-appearance-type?hasErrors=true${submitToCheckAnswers ? '&submitToCheckAnswers=true' : ''}`,
      )
    }
    if (
      addOrEditCourtAppearance === 'edit-court-appearance' &&
      this.courtAppearanceService.isNextCourtAppearanceAccepted(req.session, nomsId, appearanceReference)
    ) {
      if (warrantType === 'SENTENCING') {
        return res.redirect(
          JourneyUrls.sentencingHearing(
            nomsId,
            addOrEditCourtCase,
            courtCaseReference,
            addOrEditCourtAppearance,
            appearanceReference,
          ),
        )
      }
      return res.redirect(
        JourneyUrls.nonSentencingHearing(
          nomsId,
          addOrEditCourtCase,
          courtCaseReference,
          addOrEditCourtAppearance,
          appearanceReference,
        ),
      )
    }
    const { nextAppearanceSubTypeUuid } = this.courtAppearanceService.getSessionCourtAppearance(
      req.session,
      nomsId,
      appearanceReference,
    )
    const allSubtypes = await this.refDataService.getAllAppearanceSubtypes(req.user.username)
    if (
      !nextAppearanceSubTypeUuid &&
      allSubtypes.some(subtype => subtype.appearanceTypeUuid === nextAppearanceTypeForm.nextAppearanceType)
    ) {
      return res.redirect(
        NextCourtAppearanceJourneyUrls.nextAppearanceSubtype(
          nomsId,
          addOrEditCourtCase,
          courtCaseReference,
          addOrEditCourtAppearance,
          appearanceReference,
          null,
          submitToCheckAnswers,
        ),
      )
    }
    if (submitToCheckAnswers) {
      return res.redirect(
        JourneyUrls.checkNextAppearanceAnswers(
          nomsId,
          addOrEditCourtCase,
          courtCaseReference,
          addOrEditCourtAppearance,
          appearanceReference,
        ),
      )
    }
    return res.redirect(
      `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseReference}/${addOrEditCourtAppearance}/${appearanceReference}/next-appearance-date`,
    )
  }

  public getNextAppearanceSubtype: RequestHandler = async (req, res): Promise<void> => {
    const { nomsId, courtCaseReference, appearanceReference, addOrEditCourtCase, addOrEditCourtAppearance } = req.params
    const { submitToCheckAnswers } = req.query
    const { warrantType, nextAppearanceSubTypeUuid, nextAppearanceTypeUuid } =
      this.courtAppearanceService.getSessionCourtAppearance(req.session, nomsId, appearanceReference)
    let nextAppearanceSubtypeForm = (req.flash('nextAppearanceSubtypeForm')[0] ||
      {}) as CourtCaseNextAppearanceSubtypeForm
    if (Object.keys(nextAppearanceSubtypeForm).length === 0) {
      nextAppearanceSubtypeForm = {
        nextAppearanceSubtype: nextAppearanceSubTypeUuid,
      }
    }
    let backLink = NextCourtAppearanceJourneyUrls.nextAppearanceType(
      nomsId,
      addOrEditCourtCase,
      courtCaseReference,
      addOrEditCourtAppearance,
      appearanceReference,
    )
    if (this.isEditJourney(addOrEditCourtCase, addOrEditCourtAppearance)) {
      if (warrantType === 'SENTENCING') {
        backLink = JourneyUrls.sentencingHearing(
          nomsId,
          addOrEditCourtCase,
          courtCaseReference,
          addOrEditCourtAppearance,
          appearanceReference,
        )
      } else {
        backLink = JourneyUrls.nonSentencingHearing(
          nomsId,
          addOrEditCourtCase,
          courtCaseReference,
          addOrEditCourtAppearance,
          appearanceReference,
        )
      }
    } else if (submitToCheckAnswers) {
      backLink = JourneyUrls.checkNextAppearanceAnswers(
        nomsId,
        addOrEditCourtCase,
        courtCaseReference,
        addOrEditCourtAppearance,
        appearanceReference,
      )
    }
    const [apiSubtypes, appearanceType] = await Promise.all([
      this.refDataService.getAllAppearanceSubtypes(req.user.username),
      this.refDataService.getAppearanceTypeByUuid(nextAppearanceTypeUuid, req.user.username),
    ])
    const subtypes = apiSubtypes
      .filter(subtype => subtype.appearanceTypeUuid === nextAppearanceTypeUuid)
      .sort((first, second) => first.displayOrder - second.displayOrder)
    return res.render('pages/courtAppearance/next-appearance-subtype', {
      nomsId,
      nextAppearanceSubtypeForm,
      courtCaseReference,
      appearanceReference,
      subtypes,
      appearanceType,
      submitToCheckAnswers,
      addOrEditCourtCase,
      addOrEditCourtAppearance,
      errors: req.flash('errors') || [],
      backLink,
    })
  }

  public submitNextAppearanceSubtype: RequestHandler = async (req, res): Promise<void> => {
    const { nomsId, courtCaseReference, appearanceReference, addOrEditCourtCase, addOrEditCourtAppearance } = req.params
    const { submitToCheckAnswers } = req.query as { submitToCheckAnswers: string }
    const warrantType = this.courtAppearanceService.getWarrantType(req.session, nomsId, appearanceReference)
    const nextAppearanceSubtypeForm = trimForm<CourtCaseNextAppearanceSubtypeForm>(req.body)
    const errors = this.courtAppearanceService.setNextAppearanceSubtype(
      req.session,
      nomsId,
      appearanceReference,
      nextAppearanceSubtypeForm,
    )
    if (errors.length > 0) {
      req.flash('errors', errors)
      req.flash('nextAppearanceSubtypeForm', { ...nextAppearanceSubtypeForm })
      return res.redirect(
        NextCourtAppearanceJourneyUrls.nextAppearanceSubtype(
          nomsId,
          addOrEditCourtCase,
          courtCaseReference,
          addOrEditCourtAppearance,
          appearanceReference,
          'true',
          submitToCheckAnswers,
        ),
      )
    }
    if (
      this.isEditJourney(addOrEditCourtCase, addOrEditCourtAppearance) &&
      this.courtAppearanceService.isNextCourtAppearanceAccepted(req.session, nomsId, appearanceReference)
    ) {
      if (warrantType === 'SENTENCING') {
        return res.redirect(
          JourneyUrls.sentencingHearing(
            nomsId,
            addOrEditCourtCase,
            courtCaseReference,
            addOrEditCourtAppearance,
            appearanceReference,
          ),
        )
      }
      return res.redirect(
        JourneyUrls.nonSentencingHearing(
          nomsId,
          addOrEditCourtCase,
          courtCaseReference,
          addOrEditCourtAppearance,
          appearanceReference,
        ),
      )
    }

    if (submitToCheckAnswers) {
      return res.redirect(
        JourneyUrls.checkNextAppearanceAnswers(
          nomsId,
          addOrEditCourtCase,
          courtCaseReference,
          addOrEditCourtAppearance,
          appearanceReference,
        ),
      )
    }
    return res.redirect(
      `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseReference}/${addOrEditCourtAppearance}/${appearanceReference}/next-appearance-date`,
    )
  }

  public getNextAppearanceDate: RequestHandler = async (req, res): Promise<void> => {
    const { nomsId, courtCaseReference, appearanceReference, addOrEditCourtCase, addOrEditCourtAppearance } = req.params
    const { submitToCheckAnswers } = req.query
    const { warrantType, nextAppearanceSubTypeUuid } = this.courtAppearanceService.getSessionCourtAppearance(
      req.session,
      nomsId,
      appearanceReference,
    )
    const nextAppearanceDateForm = (req.flash('nextAppearanceDateForm')[0] || {}) as CourtCaseNextAppearanceDateForm
    const nextAppearanceDateValue = this.courtAppearanceService.getNextAppearanceDate(
      req.session,
      nomsId,
      appearanceReference,
    )
    let nextAppearanceDateDay: number | string = nextAppearanceDateForm['nextAppearanceDate-day']
    let nextAppearanceDateMonth: number | string = nextAppearanceDateForm['nextAppearanceDate-month']
    let nextAppearanceDateYear: number | string = nextAppearanceDateForm['nextAppearanceDate-year']
    let { nextAppearanceTime } = nextAppearanceDateForm
    if (nextAppearanceDateValue && Object.keys(nextAppearanceDateForm).length === 0) {
      const nextAppearanceDate = new Date(nextAppearanceDateValue)
      nextAppearanceDateDay = nextAppearanceDate.getDate()
      nextAppearanceDateMonth = nextAppearanceDate.getMonth() + 1
      nextAppearanceDateYear = nextAppearanceDate.getFullYear()
      nextAppearanceTime = this.courtAppearanceService.hasNextHearingTimeSet(req.session, nomsId, appearanceReference)
        ? dayjs(nextAppearanceDate).format('HH:mm')
        : ''
    }
    let backLink = NextCourtAppearanceJourneyUrls.nextAppearanceType(
      nomsId,
      addOrEditCourtCase,
      courtCaseReference,
      addOrEditCourtAppearance,
      appearanceReference,
    )
    const nextAppearanceTypeUuid = this.courtAppearanceService.getNextAppearanceTypeUuid(
      req.session,
      nomsId,
      appearanceReference,
    )
    const appearanceAttendingMediumInsetText =
      nextAppearanceTypeUuid === COURT_APPEARANCE_TYPE_UUID
        ? 'You will still need to book transport for this person, using the Book a secure move service.'
        : undefined

    if (this.isEditJourney(addOrEditCourtCase, addOrEditCourtAppearance)) {
      if (warrantType === 'SENTENCING') {
        backLink = JourneyUrls.sentencingHearing(
          nomsId,
          addOrEditCourtCase,
          courtCaseReference,
          addOrEditCourtAppearance,
          appearanceReference,
        )
      } else {
        backLink = JourneyUrls.nonSentencingHearing(
          nomsId,
          addOrEditCourtCase,
          courtCaseReference,
          addOrEditCourtAppearance,
          appearanceReference,
        )
      }
    } else if (submitToCheckAnswers) {
      backLink = JourneyUrls.checkNextAppearanceAnswers(
        nomsId,
        addOrEditCourtCase,
        courtCaseReference,
        addOrEditCourtAppearance,
        appearanceReference,
      )
    } else if (nextAppearanceSubTypeUuid) {
      backLink = NextCourtAppearanceJourneyUrls.nextAppearanceSubtype(
        nomsId,
        addOrEditCourtCase,
        courtCaseReference,
        addOrEditCourtAppearance,
        appearanceReference,
      )
    }

    return res.render('pages/courtAppearance/next-appearance-date', {
      nomsId,
      nextAppearanceDateDay,
      nextAppearanceDateMonth,
      nextAppearanceDateYear,
      nextAppearanceTime,
      courtCaseReference,
      appearanceReference,
      submitToCheckAnswers,
      addOrEditCourtCase,
      addOrEditCourtAppearance,
      appearanceAttendingMediumInsetText,
      errors: req.flash('errors') || [],
      backLink,
    })
  }

  public submitNextAppearanceDate: RequestHandler = async (req, res): Promise<void> => {
    const { nomsId, courtCaseReference, appearanceReference, addOrEditCourtCase, addOrEditCourtAppearance } = req.params
    const appearance = this.courtAppearanceService.getSessionCourtAppearance(req.session, nomsId, appearanceReference)
    const { warrantType } = appearance
    const nextAppearanceDateForm = trimForm<CourtCaseNextAppearanceDateForm>(req.body)
    const errors = this.courtAppearanceService.setNextAppearanceDate(
      req.session,
      nomsId,
      nextAppearanceDateForm,
      appearanceReference,
    )

    if (errors.length > 0) {
      req.flash('errors', errors)
      req.flash('nextAppearanceDateForm', { ...nextAppearanceDateForm })
      return res.redirect(
        `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseReference}/${addOrEditCourtAppearance}/${appearanceReference}/next-appearance-date?hasErrors=true`,
      )
    }
    if (
      addOrEditCourtAppearance === 'edit-court-appearance' &&
      this.courtAppearanceService.isNextCourtAppearanceAccepted(req.session, nomsId, appearanceReference)
    ) {
      if (warrantType === 'SENTENCING') {
        return res.redirect(
          JourneyUrls.sentencingHearing(
            nomsId,
            addOrEditCourtCase,
            courtCaseReference,
            addOrEditCourtAppearance,
            appearanceReference,
          ),
        )
      }
      return res.redirect(
        JourneyUrls.nonSentencingHearing(
          nomsId,
          addOrEditCourtCase,
          courtCaseReference,
          addOrEditCourtAppearance,
          appearanceReference,
        ),
      )
    }
    const { submitToCheckAnswers } = req.query
    if (submitToCheckAnswers) {
      return res.redirect(
        JourneyUrls.checkNextAppearanceAnswers(
          nomsId,
          addOrEditCourtCase,
          courtCaseReference,
          addOrEditCourtAppearance,
          appearanceReference,
        ),
      )
    }

    if (appearance.nextAppearanceCourtCode) {
      return res.redirect(
        JourneyUrls.nextAppearanceCourtName(
          nomsId,
          addOrEditCourtCase,
          courtCaseReference,
          addOrEditCourtAppearance,
          appearanceReference,
        ),
      )
    }
    return res.redirect(
      JourneyUrls.nextAppearanceCourtSelect(
        nomsId,
        addOrEditCourtCase,
        courtCaseReference,
        addOrEditCourtAppearance,
        appearanceReference,
      ),
    )
  }

  public getNextAppearanceCourtSelect: RequestHandler = async (req, res): Promise<void> => {
    const { nomsId, courtCaseReference, appearanceReference, addOrEditCourtCase, addOrEditCourtAppearance } = req.params
    const warrantType = this.courtAppearanceService.getWarrantType(req.session, nomsId, appearanceReference)
    const { submitToCheckAnswers } = req.query
    let nextAppearanceCourtSelectForm = (req.flash('nextAppearanceCourtSelectForm')[0] ||
      {}) as CourtCaseNextAppearanceCourtSelectForm
    if (Object.keys(nextAppearanceCourtSelectForm).length === 0) {
      nextAppearanceCourtSelectForm = {
        nextAppearanceCourtSelect: this.courtAppearanceService.getNextAppearanceCourtSelect(
          req.session,
          nomsId,
          appearanceReference,
        ),
      }
    }
    const courtCode = this.courtAppearanceService.getCourtCode(req.session, nomsId, appearanceReference)
    const court = await this.courtRegisterService.findCourtById(courtCode, res.locals.user.username)
    let backLink
    if (submitToCheckAnswers) {
      backLink = JourneyUrls.checkNextAppearanceAnswers(
        nomsId,
        addOrEditCourtCase,
        courtCaseReference,
        addOrEditCourtAppearance,
        appearanceReference,
      )
    } else if (res.locals.isAddCourtAppearance) {
      backLink = `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseReference}/${addOrEditCourtAppearance}/${appearanceReference}/next-appearance-date`
    } else if (addOrEditCourtAppearance === 'edit-court-appearance') {
      if (warrantType === 'SENTENCING') {
        backLink = JourneyUrls.sentencingHearing(
          nomsId,
          addOrEditCourtCase,
          courtCaseReference,
          addOrEditCourtAppearance,
          appearanceReference,
        )
      } else {
        backLink = JourneyUrls.nonSentencingHearing(
          nomsId,
          addOrEditCourtCase,
          courtCaseReference,
          addOrEditCourtAppearance,
          appearanceReference,
        )
      }
    }
    return res.render('pages/courtAppearance/next-appearance-court-select', {
      nomsId,
      nextAppearanceCourtSelectForm,
      courtName: court.courtName,
      courtCaseReference,
      appearanceReference,
      addOrEditCourtCase,
      addOrEditCourtAppearance,
      errors: req.flash('errors') || [],
      backLink,
    })
  }

  public submitNextAppearanceCourtSelect: RequestHandler = async (req, res): Promise<void> => {
    const { nomsId, courtCaseReference, appearanceReference, addOrEditCourtCase, addOrEditCourtAppearance } = req.params
    const { warrantType } = this.courtAppearanceService.getSessionCourtAppearance(
      req.session,
      nomsId,
      appearanceReference,
    )
    const nextAppearanceCourtSelectForm = trimForm<CourtCaseNextAppearanceCourtSelectForm>(req.body)
    const errors = this.courtAppearanceService.setNextAppearanceCourtSelect(
      req.session,
      nomsId,
      nextAppearanceCourtSelectForm,
      appearanceReference,
    )
    if (errors.length > 0) {
      req.flash('errors', errors)
      req.flash('nextAppearanceCourtSelectForm', { ...nextAppearanceCourtSelectForm })
      return res.redirect(
        `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseReference}/${addOrEditCourtAppearance}/${appearanceReference}/next-appearance-court-select?hasErrors=true`,
      )
    }
    if (nextAppearanceCourtSelectForm.nextAppearanceCourtSelect === 'true') {
      if (
        addOrEditCourtAppearance === 'edit-court-appearance' &&
        this.courtAppearanceService.isNextCourtAppearanceAccepted(req.session, nomsId, appearanceReference)
      ) {
        if (warrantType === 'SENTENCING') {
          return res.redirect(
            JourneyUrls.sentencingHearing(
              nomsId,
              addOrEditCourtCase,
              courtCaseReference,
              addOrEditCourtAppearance,
              appearanceReference,
            ),
          )
        }
        return res.redirect(
          JourneyUrls.nonSentencingHearing(
            nomsId,
            addOrEditCourtCase,
            courtCaseReference,
            addOrEditCourtAppearance,
            appearanceReference,
          ),
        )
      }
      return res.redirect(
        JourneyUrls.checkNextAppearanceAnswers(
          nomsId,
          addOrEditCourtCase,
          courtCaseReference,
          addOrEditCourtAppearance,
          appearanceReference,
        ),
      )
    }
    return res.redirect(
      `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseReference}/${addOrEditCourtAppearance}/${appearanceReference}/next-appearance-court-name`,
    )
  }

  public getNextAppearanceCourtName: RequestHandler = async (req, res): Promise<void> => {
    const { nomsId, courtCaseReference, appearanceReference, addOrEditCourtCase, addOrEditCourtAppearance } = req.params
    const warrantType = this.courtAppearanceService.getWarrantType(req.session, nomsId, appearanceReference)
    const { submitToCheckAnswers } = req.query
    let nextAppearanceCourtNameForm = (req.flash('nextAppearanceCourtNameForm')[0] ||
      {}) as CourtCaseNextAppearanceCourtNameForm
    if (Object.keys(nextAppearanceCourtNameForm).length === 0) {
      nextAppearanceCourtNameForm = {
        courtCode: this.courtAppearanceService.getNextAppearanceCourtCode(req.session, nomsId, appearanceReference),
      }
    }
    if (nextAppearanceCourtNameForm.courtCode && nextAppearanceCourtNameForm.nextAppearanceCourtName === undefined) {
      try {
        const court = await this.courtRegisterService.findCourtById(
          nextAppearanceCourtNameForm.courtCode,
          req.user.username,
        )
        nextAppearanceCourtNameForm.nextAppearanceCourtName = court.courtName
      } catch (e) {
        logger.error(e)
      }
    }

    let backLink = `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseReference}/${addOrEditCourtAppearance}/${appearanceReference}/next-appearance-court-select`

    if (addOrEditCourtAppearance === 'edit-court-appearance') {
      if (warrantType === 'SENTENCING') {
        backLink = JourneyUrls.sentencingHearing(
          nomsId,
          addOrEditCourtCase,
          courtCaseReference,
          addOrEditCourtAppearance,
          appearanceReference,
        )
      } else {
        backLink = JourneyUrls.nonSentencingHearing(
          nomsId,
          addOrEditCourtCase,
          courtCaseReference,
          addOrEditCourtAppearance,
          appearanceReference,
        )
      }
    } else if (submitToCheckAnswers) {
      backLink = JourneyUrls.checkNextAppearanceAnswers(
        nomsId,
        addOrEditCourtCase,
        courtCaseReference,
        addOrEditCourtAppearance,
        appearanceReference,
      )
    }

    return res.render('pages/courtAppearance/next-appearance-court-name', {
      nomsId,
      submitToCheckAnswers,
      nextAppearanceCourtNameForm,
      courtCaseReference,
      appearanceReference,
      errors: req.flash('errors') || [],
      addOrEditCourtCase,
      addOrEditCourtAppearance,
      backLink,
    })
  }

  public submitNextAppearanceCourtName: RequestHandler = async (req, res): Promise<void> => {
    const { nomsId, courtCaseReference, appearanceReference, addOrEditCourtCase, addOrEditCourtAppearance } = req.params
    const warrantType = this.courtAppearanceService.getWarrantType(req.session, nomsId, appearanceReference)
    const nextAppearanceCourtNameForm = trimForm<CourtCaseNextAppearanceCourtNameForm>(req.body)
    const errors = this.courtAppearanceService.setNextAppearanceCourtName(
      req.session,
      nomsId,
      nextAppearanceCourtNameForm,
      appearanceReference,
    )
    if (errors.length > 0) {
      req.flash('errors', errors)
      req.flash('nextAppearanceCourtNameForm', { ...nextAppearanceCourtNameForm })
      return res.redirect(
        `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseReference}/${addOrEditCourtAppearance}/${appearanceReference}/next-appearance-court-name?hasErrors=true`,
      )
    }
    if (
      addOrEditCourtAppearance === 'edit-court-appearance' &&
      this.courtAppearanceService.isNextCourtAppearanceAccepted(req.session, nomsId, appearanceReference)
    ) {
      if (warrantType === 'SENTENCING') {
        return res.redirect(
          JourneyUrls.sentencingHearing(
            nomsId,
            addOrEditCourtCase,
            courtCaseReference,
            addOrEditCourtAppearance,
            appearanceReference,
          ),
        )
      }
      return res.redirect(
        JourneyUrls.nonSentencingHearing(
          nomsId,
          addOrEditCourtCase,
          courtCaseReference,
          addOrEditCourtAppearance,
          appearanceReference,
        ),
      )
    }
    return res.redirect(
      JourneyUrls.checkNextAppearanceAnswers(
        nomsId,
        addOrEditCourtCase,
        courtCaseReference,
        addOrEditCourtAppearance,
        appearanceReference,
      ),
    )
  }

  public getChecknextAppearanceAnswers: RequestHandler = async (req, res): Promise<void> => {
    const { nomsId, courtCaseReference, appearanceReference, addOrEditCourtCase, addOrEditCourtAppearance } = req.params
    const courtAppearance = this.courtAppearanceService.getSessionCourtAppearance(
      req.session,
      nomsId,
      appearanceReference,
    )
    let nextAppearanceCourtName
    let nextAppearanceType
    let nextAppearanceSubtype
    if (courtAppearance.nextAppearanceSelect) {
      const subtypesPromise = this.refDataService.getAllAppearanceSubtypes(req.user.username)

      const [court, appearanceType, subtypes] = await Promise.all([
        this.courtRegisterService.findCourtById(courtAppearance.nextAppearanceCourtCode, req.user.username),
        this.refDataService.getAppearanceTypeByUuid(courtAppearance.nextAppearanceTypeUuid, req.user.username),
        subtypesPromise,
      ])
      nextAppearanceCourtName = court.courtName
      nextAppearanceType = appearanceType.description
      if (courtAppearance.nextAppearanceSubTypeUuid) {
        const subtype = subtypes.find(
          apiSubtype => apiSubtype.appearanceSubtypeUuid === courtAppearance.nextAppearanceSubTypeUuid,
        ) ?? {
          description: 'Not included',
        }
        nextAppearanceSubtype = subtype.description
      }
    }
    return res.render('pages/courtAppearance/check-next-appearance-answers', {
      nomsId,
      courtAppearance,
      nextAppearanceCourtName,
      nextAppearanceType,
      nextAppearanceSubtype,
      courtCaseReference,
      appearanceReference,
      addOrEditCourtCase,
      addOrEditCourtAppearance,
    })
  }

  public submitChecknextAppearanceAnswers: RequestHandler = async (req, res): Promise<void> => {
    const { nomsId, courtCaseReference, appearanceReference, addOrEditCourtCase, addOrEditCourtAppearance } = req.params
    const warrantType = this.courtAppearanceService.getWarrantType(req.session, nomsId, appearanceReference)
    this.courtAppearanceService.setNextCourtAppearanceAcceptedTrue(req.session, nomsId, appearanceReference)
    if (addOrEditCourtAppearance === 'edit-court-appearance') {
      if (warrantType === 'SENTENCING') {
        return res.redirect(
          JourneyUrls.sentencingHearing(
            nomsId,
            addOrEditCourtCase,
            courtCaseReference,
            addOrEditCourtAppearance,
            appearanceReference,
          ),
        )
      }
      return res.redirect(
        JourneyUrls.nonSentencingHearing(
          nomsId,
          addOrEditCourtCase,
          courtCaseReference,
          addOrEditCourtAppearance,
          appearanceReference,
        ),
      )
    }
    return res.redirect(
      JourneyUrls.taskList(
        nomsId,
        addOrEditCourtCase,
        courtCaseReference,
        addOrEditCourtAppearance,
        appearanceReference,
      ),
    )
  }

  public getConfirmationPage: RequestHandler = async (req, res): Promise<void> => {
    const { nomsId, appearanceReference } = req.params as { nomsId: string; appearanceReference: string }

    const prisonerUser = res.locals.user as PrisonUser
    let showBookASecureMoveLink = false
    if (prisonerUser.hasBookASecureMoveAccess) {
      const courtAppearance = await this.remandAndSentencingService.getCourtAppearanceByAppearanceUuid(
        appearanceReference,
        req.user.username,
      )
      showBookASecureMoveLink =
        courtAppearance.nextCourtAppearance?.appearanceType?.appearanceTypeUuid === COURT_APPEARANCE_TYPE_UUID // court appearance type
    }

    return res.render('pages/courtAppearance/confirmation', {
      nomsId,
      showBookASecureMoveLink,
    })
  }

  public getCourtDocumentsPage: RequestHandler = async (req, res): Promise<void> => {
    const urlParameters = req.params as unknown as UrlParameters
    const documentRowMetadata = this.getDocumentRowMetadata(req, urlParameters, documentTypes.NON_SENTENCING)
    return res.render('pages/courtAppearance/upload-court-documents', {
      ...urlParameters,
      ...documentRowMetadata,
      isEditJourney: this.isEditJourney(urlParameters.addOrEditCourtCase, urlParameters.addOrEditCourtAppearance),
      backLink: this.isEditJourney(urlParameters.addOrEditCourtCase, urlParameters.addOrEditCourtAppearance)
        ? JourneyUrls.nonSentencingHearing(
            urlParameters.nomsId,
            urlParameters.addOrEditCourtCase,
            urlParameters.courtCaseReference,
            urlParameters.addOrEditCourtAppearance,
            urlParameters.appearanceReference,
          )
        : JourneyUrls.taskList(
            urlParameters.nomsId,
            urlParameters.addOrEditCourtCase,
            urlParameters.courtCaseReference,
            urlParameters.addOrEditCourtAppearance,
            urlParameters.appearanceReference,
          ),
    })
  }

  public submitCourtDocuments: RequestHandler = async (req, res): Promise<void> => {
    const { nomsId, courtCaseReference, appearanceReference, addOrEditCourtCase, addOrEditCourtAppearance } = req.params
    this.courtAppearanceService.setDocumentUploadedTrue(req.session, nomsId, appearanceReference)
    return res.redirect(
      this.isEditJourney(addOrEditCourtCase, addOrEditCourtAppearance)
        ? JourneyUrls.nonSentencingHearing(
            nomsId,
            addOrEditCourtCase,
            courtCaseReference,
            addOrEditCourtAppearance,
            appearanceReference,
          )
        : JourneyUrls.taskList(
            nomsId,
            addOrEditCourtCase,
            courtCaseReference,
            addOrEditCourtAppearance,
            appearanceReference,
          ),
    )
  }

  public getUploadCourtDocuments: RequestHandler = async (req, res): Promise<void> => {
    const {
      nomsId,
      courtCaseReference,
      appearanceReference,
      addOrEditCourtCase,
      addOrEditCourtAppearance,
      documentType,
    } = req.params
    const courtAppearance = this.courtAppearanceService.getSessionCourtAppearance(
      req.session,
      nomsId,
      appearanceReference,
    )
    const warrantType = this.courtAppearanceService.getWarrantType(req.session, nomsId, appearanceReference)
    const documentName = this.getDocumentName(documentType, warrantType)

    const errors = req.flash('errors')

    return res.render('pages/courtAppearance/document-upload', {
      nomsId,
      courtCaseReference,
      appearanceReference,
      addOrEditCourtCase,
      addOrEditCourtAppearance,
      documentType,
      documentName,
      courtAppearance,
      errors: errors.length > 0 ? errors : undefined,
      backLink:
        warrantType === 'SENTENCING'
          ? JourneyUrls.sentencingUploadCourtDocuments(
              nomsId,
              addOrEditCourtCase,
              courtCaseReference,
              addOrEditCourtAppearance,
              appearanceReference,
            )
          : JourneyUrls.uploadCourtDocuments(
              nomsId,
              addOrEditCourtCase,
              courtCaseReference,
              addOrEditCourtAppearance,
              appearanceReference,
            ),
    })
  }

  public submitUploadDocuments: RequestHandler = async (req, res): Promise<void> => {
    const {
      nomsId,
      courtCaseReference,
      appearanceReference,
      addOrEditCourtCase,
      addOrEditCourtAppearance,
      documentType,
    } = req.params
    const urlParameters = req.params as unknown as UrlParameters
    const documentTypeName = this.getDocumentType(documentType)
    const warrantType = this.courtAppearanceService.getWarrantType(req.session, nomsId, appearanceReference)
    const redirectSuccessToPath =
      warrantType === 'SENTENCING'
        ? JourneyUrls.sentencingUploadCourtDocuments(
            nomsId,
            addOrEditCourtCase,
            courtCaseReference,
            addOrEditCourtAppearance,
            appearanceReference,
          )
        : JourneyUrls.uploadCourtDocuments(
            nomsId,
            addOrEditCourtCase,
            courtCaseReference,
            addOrEditCourtAppearance,
            appearanceReference,
          )
    return this.uploadTemporaryDocument(
      req,
      res,
      urlParameters,
      documentTypeName,
      `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseReference}/${addOrEditCourtAppearance}/${appearanceReference}/${documentType}/upload-documents?hasErrors=true`,
      redirectSuccessToPath,
    )
  }

  public downloadUploadedDocument: RequestHandler = async (req, res): Promise<void> => {
    const {
      nomsId,
      documentId,
      courtCaseReference,
      appearanceReference,
      addOrEditCourtCase,
      addOrEditCourtAppearance,
    } = req.params
    const { username } = res.locals.user as PrisonUser

    const warrantType = this.courtAppearanceService.getWarrantType(req.session, nomsId, appearanceReference)

    try {
      const result = await this.documentManagementService.downloadDocument(documentId, username)

      let fileStream: Readable
      if (result.body instanceof Readable) {
        fileStream = result.body
      } else if (Buffer.isBuffer(result.body)) {
        fileStream = new Readable()
        fileStream.push(result.body)
        fileStream.push(null)
      } else {
        throw new Error(`Unexpected body type for documentId=${documentId}`)
      }

      // Copy headers from API response
      if (result.header['content-disposition']) {
        res.set('content-disposition', result.header['content-disposition'])
      }
      if (result.header['content-length']) {
        res.set('content-length', result.header['content-length'])
      }
      if (result.header['content-type']) {
        res.set('content-type', result.header['content-type'])
      }

      // Stream to client
      fileStream.pipe(res)

      fileStream.on('end', async () => {
        logger.info(`Successfully streamed document ${documentId} to client.`)
        await this.auditService.logViewDocument({
          who: username,
          subjectId: nomsId,
          subjectType: 'PRISONER_ID',
          correlationId: req.id,
          details: {
            courtCaseUuids: [courtCaseReference],
            courtAppearanceUuids: [appearanceReference],
            documentId,
          },
        })
      })

      fileStream.on('error', err => {
        logger.error(`Stream error during document download ${documentId}: ${err.message}`)
        if (!res.headersSent) {
          this.redirectWithError(res, {
            nomsId,
            courtCaseReference,
            appearanceReference,
            addOrEditCourtCase,
            addOrEditCourtAppearance,
            warrantType,
            message: 'Error transferring document.',
          })
        } else {
          res.end()
        }
      })
    } catch (err) {
      logger.error(`Error downloading document ${documentId}: ${err.message}`)
      if (!res.headersSent) {
        this.redirectWithError(res, {
          nomsId,
          courtCaseReference,
          appearanceReference,
          addOrEditCourtCase,
          addOrEditCourtAppearance,
          warrantType,
          message: 'Error downloading document.',
        })
      } else {
        res.end()
      }
    }
  }

  private redirectWithError(
    res,
    opts: {
      nomsId: string
      courtCaseReference: string
      appearanceReference: string
      addOrEditCourtCase: string
      addOrEditCourtAppearance: string
      warrantType: string
      message: string
    },
  ): void {
    const {
      nomsId,
      courtCaseReference,
      appearanceReference,
      addOrEditCourtCase,
      addOrEditCourtAppearance,
      warrantType,
    } = opts

    let redirectPath: string
    if (addOrEditCourtCase === 'edit-court-case') {
      redirectPath = `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseReference}/details`
    } else if (warrantType === 'SENTENCING') {
      redirectPath = JourneyUrls.sentencingUploadCourtDocuments(
        nomsId,
        addOrEditCourtCase,
        courtCaseReference,
        addOrEditCourtAppearance,
        appearanceReference,
      )
    } else {
      redirectPath = JourneyUrls.uploadCourtDocuments(
        nomsId,
        addOrEditCourtCase,
        courtCaseReference,
        addOrEditCourtAppearance,
        appearanceReference,
      )
    }

    res.redirect(redirectPath)
  }

  public confirmDeleteUploadedDocument: RequestHandler = async (req, res): Promise<void> => {
    const {
      nomsId,
      courtCaseReference,
      appearanceReference,
      addOrEditCourtCase,
      addOrEditCourtAppearance,
      documentId,
    } = req.params
    const document = this.courtAppearanceService.getUploadedDocument(
      req.session,
      nomsId,
      documentId,
      appearanceReference,
    )
    const warrantType = this.courtAppearanceService.getWarrantType(req.session, nomsId, appearanceReference)
    return res.render('pages/courtAppearance/delete-document', {
      nomsId,
      courtCaseReference,
      appearanceReference,
      addOrEditCourtCase,
      addOrEditCourtAppearance,
      document,
      errors: req.flash('errors') || [],
      backLink:
        warrantType === 'SENTENCING'
          ? JourneyUrls.sentencingUploadCourtDocuments(
              nomsId,
              addOrEditCourtCase,
              courtCaseReference,
              addOrEditCourtAppearance,
              appearanceReference,
            )
          : JourneyUrls.uploadCourtDocuments(
              nomsId,
              addOrEditCourtCase,
              courtCaseReference,
              addOrEditCourtAppearance,
              appearanceReference,
            ),
    })
  }

  public submitConfirmDeleteUploadedDocument: RequestHandler = async (req, res): Promise<void> => {
    const {
      nomsId,
      courtCaseReference,
      appearanceReference,
      addOrEditCourtCase,
      addOrEditCourtAppearance,
      documentId,
    } = req.params
    const warrantType = this.courtAppearanceService.getWarrantType(req.session, nomsId, appearanceReference)
    const { username } = res.locals.user as PrisonUser
    const deleteDocumentForm = trimForm<DeleteDocumentForm>(req.body)
    const errors = await this.courtAppearanceService.removeUploadedDocument(
      req.session,
      nomsId,
      documentId,
      deleteDocumentForm,
      username,
      appearanceReference,
    )

    if (errors.length > 0) {
      req.flash('errors', errors)
      return res.redirect(
        `/person/${nomsId}/${addOrEditCourtCase}/${courtCaseReference}/${addOrEditCourtAppearance}/${appearanceReference}/${documentId}/delete-document?hasErrors=true`,
      )
    }

    return res.redirect(
      warrantType === 'SENTENCING'
        ? JourneyUrls.sentencingUploadCourtDocuments(
            nomsId,
            addOrEditCourtCase,
            courtCaseReference,
            addOrEditCourtAppearance,
            appearanceReference,
          )
        : JourneyUrls.uploadCourtDocuments(
            nomsId,
            addOrEditCourtCase,
            courtCaseReference,
            addOrEditCourtAppearance,
            appearanceReference,
          ),
    )
  }

  private getDocumentName(documentType: string, warrantType: string): string {
    switch (documentType) {
      case 'warrant':
        return warrantType === 'SENTENCING' ? 'sentencing warrant' : 'remand warrant'
      case 'trial-record-sheet':
        return 'trial record sheet'
      case 'indictment':
        return 'indictment document'
      case 'prison-court-register':
        return 'prison court register'
      case 'bail-order':
        return 'bail order'
      case 'suspended-imprisonment-order':
        return 'suspended imprisonment order'
      case 'notice-of-discontinuance':
        return 'notice of discontinuance'
      case 'community-order':
        return 'community order'
      default:
        return 'court document'
    }
  }

  private getDocumentType(documentName: string): string {
    switch (documentName) {
      case 'sentencing warrant':
        return 'HMCTS_WARRANT'
      case 'trial-record-sheet':
        return 'TRIAL_RECORD_SHEET'
      case 'indictment':
        return 'INDICTMENT'
      case 'prison-court-register':
        return 'PRISON_COURT_REGISTER'
      case 'bail-order':
        return 'BAIL_ORDER'
      case 'suspended-imprisonment-order':
        return 'SUSPENDED_IMPRISONMENT_ORDER'
      case 'notice-of-discontinuance':
        return 'NOTICE_OF_DISCONTINUANCE'
      case 'community-order':
        return 'COMMUNITY_ORDER'
      default:
        return 'HMCTS_WARRANT'
    }
  }
}
