import { Router } from 'express'
import CourtCaseRoutes from './courtCaseRoutes'
import ApiRoutes from './apiRoutes'
import OffenceRoutes from './offenceRoutes'
import type { Services } from '../services'
import { Page } from '../services/auditService'
import sentenceTypeRoutes from './sentenceTypesRoutes'
import OverallSentencingRoutes from './overallSentencingRoutes'
import SentencingRoutes from './sentencingRoutes'
import RemandRoutes from './remandRoutes'
import UnknownRecallSentenceRoutes from './unknownRecallSentenceRoutes'
import setCurrentPageUrl from '../middleware/currentPageUrl'
import referenceDataAdminRoutes from './referenceDataAdminRoutes'
import chargeOutcomeDataAdminRoutes from './chargeOutcomeDataAdminRoutes'
import appearanceOutcomeDataAdminRoutes from './appearanceOutcomeDataAdminRoutes'
import sentenceTypeDataAdminRoutes from './sentenceTypeDataAdminRoutes'
import ReplicateChargeRoutes from './replicateChargeRoutes'
import AggravatingFactorsRoutes from './aggravatingFactorsRoutes'
import CourtDataIngestionRoutes from './courtDataIngestionRoutes'
import BreachRoutes from './breachRoutes'
import datafixAdminRoutes from './datafixAdminRoutes'
import JudicialFindingsRoutes from './judicialFindingsRoutes'
import DocumentGeneratorRoutes from './documentGeneratorRoutes'
import AutomaticSentenceFixRoutes from './automaticSentenceFixRoutes'
import hmctsResultCodeDataAdminRoutes from './hmctsResultCodeDataAdminRoutes'
import MissedHearingRoutes from './missedHearingRoutes'
import AppealHearingInformationRoutesHandler from './handlers/appeals/AppealHearingInformationRoutesHandler'
import AppealRecordAppealRoutesHandler from './handlers/appeals/AppealRecordAppealRoutesHandler'
import AppealDocumentRoutesHandler from './handlers/appeals/AppealDocumentRoutesHandler'
import AppealEditRoutesHandler from './handlers/appeals/AppealEditRoutesHandler'
import AppealTaskRoutesHandler from './handlers/appeals/AppealTaskRoutesHandler'

export default function routes(services: Services): Router {
  const router = Router()
  router.use(setCurrentPageUrl)
  router.use('/sentence-types', sentenceTypeRoutes(services))
  router.use('/admin/reference-data', referenceDataAdminRoutes())
  router.use('/admin/charge-outcomes', chargeOutcomeDataAdminRoutes(services))
  router.use('/admin/appearance-outcomes', appearanceOutcomeDataAdminRoutes(services))
  router.use('/admin/sentence-type', sentenceTypeDataAdminRoutes(services))
  router.use('/admin/data-fix', datafixAdminRoutes(services))
  router.use('/admin/hmcts-result-codes', hmctsResultCodeDataAdminRoutes(services))

  const courtCaseRoutes = new CourtCaseRoutes(
    services.offenceService,
    services.courtAppearanceService,
    services.remandAndSentencingService,
    services.manageOffencesService,
    services.auditService,
    services.documentManagementService,
    services.courtRegisterService,
    services.courtCasesReleaseDatesService,
    services.refDataService,
    services.prisonerService,
    services.courtDataIngestionService,
  )
  const apiRoutes = new ApiRoutes(
    services.prisonerService,
    services.manageOffencesService,
    services.courtRegisterService,
    services.documentManagementService,
    services.documentGeneratorService,
  )
  const offenceRoutes = new OffenceRoutes(
    services.offenceService,
    services.manageOffencesService,
    services.courtAppearanceService,
    services.remandAndSentencingService,
    services.auditService,
    services.documentManagementService,
    services.courtRegisterService,
    services.calculateReleaseDatesService,
    services.refDataService,
    services.appealsService,
  )

  const overallSentencingRoutes = new OverallSentencingRoutes(
    services.courtAppearanceService,
    services.offenceService,
    services.remandAndSentencingService,
    services.manageOffencesService,
    services.auditService,
    services.documentManagementService,
    services.courtRegisterService,
    services.refDataService,
  )

  const sentencingRoutes = new SentencingRoutes(
    services.courtAppearanceService,
    services.offenceService,
    services.remandAndSentencingService,
    services.manageOffencesService,
    services.auditService,
    services.documentManagementService,
    services.courtRegisterService,
    services.calculateReleaseDatesService,
    services.refDataService,
  )

  const remandRoutes = new RemandRoutes(
    services.courtAppearanceService,
    services.offenceService,
    services.remandAndSentencingService,
    services.manageOffencesService,
    services.auditService,
    services.documentManagementService,
    services.courtRegisterService,
    services.refDataService,
  )

  const unknownRecallSentenceRoutes = new UnknownRecallSentenceRoutes(
    services.courtAppearanceService,
    services.offenceService,
    services.remandAndSentencingService,
    services.manageOffencesService,
    services.auditService,
    services.documentManagementService,
    services.courtRegisterService,
    services.refDataService,
    services.unknownRecallSentenceService,
  )

  const replicateChargeRoutes = new ReplicateChargeRoutes(
    services.offenceService,
    services.manageOffencesService,
    services.courtAppearanceService,
    services.remandAndSentencingService,
    services.auditService,
    services.documentManagementService,
    services.courtRegisterService,
    services.refDataService,
  )

  const aggravatingFactorsRoutes = new AggravatingFactorsRoutes(
    services.courtAppearanceService,
    services.offenceService,
    services.remandAndSentencingService,
    services.manageOffencesService,
    services.auditService,
    services.documentManagementService,
    services.courtRegisterService,
    services.aggravatingFactorsService,
    services.refDataService,
  )

  const appealsHearingInformationRoutesHandler = new AppealHearingInformationRoutesHandler(
    services.courtAppearanceService,
    services.offenceService,
    services.remandAndSentencingService,
    services.manageOffencesService,
    services.auditService,
    services.documentManagementService,
    services.courtRegisterService,
    services.refDataService,
    services.appealsService,
  )

  const appealRecordAppealRoutesHandler = new AppealRecordAppealRoutesHandler(
    services.courtAppearanceService,
    services.offenceService,
    services.remandAndSentencingService,
    services.manageOffencesService,
    services.auditService,
    services.documentManagementService,
    services.courtRegisterService,
    services.refDataService,
  )

  const appealDocumentRoutesHandler = new AppealDocumentRoutesHandler(
    services.courtAppearanceService,
    services.offenceService,
    services.remandAndSentencingService,
    services.manageOffencesService,
    services.auditService,
    services.documentManagementService,
    services.courtRegisterService,
  )

  const appealEditRoutesHandler = new AppealEditRoutesHandler(
    services.courtAppearanceService,
    services.offenceService,
    services.remandAndSentencingService,
    services.manageOffencesService,
    services.auditService,
    services.documentManagementService,
    services.courtRegisterService,
    services.refDataService,
  )

  const appealTaskRoutesHandler = new AppealTaskRoutesHandler(
    services.courtAppearanceService,
    services.offenceService,
    services.remandAndSentencingService,
    services.manageOffencesService,
    services.auditService,
    services.documentManagementService,
    services.courtRegisterService,
  )

  const courtDataIngestionRoutes = new CourtDataIngestionRoutes(
    services.courtAppearanceService,
    services.offenceService,
    services.remandAndSentencingService,
    services.manageOffencesService,
    services.auditService,
    services.documentManagementService,
    services.courtRegisterService,
    services.courtDataIngestionService,
  )

  const breachRoutes = new BreachRoutes(
    services.courtAppearanceService,
    services.offenceService,
    services.remandAndSentencingService,
    services.manageOffencesService,
    services.auditService,
    services.documentManagementService,
    services.courtRegisterService,
    services.refDataService,
  )

  const judicialFindingsRoutes = new JudicialFindingsRoutes(
    services.courtAppearanceService,
    services.offenceService,
    services.remandAndSentencingService,
    services.manageOffencesService,
    services.auditService,
    services.documentManagementService,
    services.courtRegisterService,
  )

  const documentGeneratorRoutes = new DocumentGeneratorRoutes(
    services.courtAppearanceService,
    services.offenceService,
    services.remandAndSentencingService,
    services.manageOffencesService,
    services.auditService,
    services.documentManagementService,
    services.courtRegisterService,
  )

  const automaticSentenceFixRoutes = new AutomaticSentenceFixRoutes(
    services.courtAppearanceService,
    services.offenceService,
    services.remandAndSentencingService,
    services.manageOffencesService,
    services.auditService,
    services.documentManagementService,
    services.courtRegisterService,
  )

  const missedHearingRoutes = new MissedHearingRoutes(
    services.courtAppearanceService,
    services.offenceService,
    services.remandAndSentencingService,
    services.manageOffencesService,
    services.auditService,
    services.documentManagementService,
    services.courtRegisterService,
  )

  router.get('/', async (req, res, next) => {
    await services.auditService.logPageView(Page.EXAMPLE_PAGE, { who: res.locals.user.username, correlationId: req.id })

    res.render('pages/index')
  })
  router.get('/api/person/:nomsId/image', apiRoutes.personImage)

  router.get('/api/search-offence', apiRoutes.searchOffence)
  router.get('/api/search-court', apiRoutes.searchCourts)

  router.get('/api/document/:documentId/download', apiRoutes.downloadDocument)
  router.get('/api/document/:documentId/view-document/:documentName', apiRoutes.viewDocument)

  // Generated Documents URIs
  router.get(
    '/person/:nomsId/view-generated-documents/type/:documentType',
    documentGeneratorRoutes.viewGeneratedDocuments,
  )
  router.post(
    '/person/:nomsId/view-generated-documents/type/:documentType',
    documentGeneratorRoutes.submitViewGeneratedDocuments,
  )
  router.get(
    '/api/persons/:nomsId/court-appearances/:appearanceUuid/documents/:documentType',
    apiRoutes.viewGeneratedDocument,
  )

  router.get('/person/:nomsId/documents', courtCaseRoutes.documents)

  router.get('/person/:nomsId/view-sentences', sentencingRoutes.getSentences)
  router.get('/person/:nomsId/view-sentence/:sentenceUuid', sentencingRoutes.getSentenceDetails)

  router.get('/person/:nomsId', courtCaseRoutes.start)

  router.post(
    '/person/:nomsId/confirm-consecutive-to-sentence-fix',
    automaticSentenceFixRoutes.confirmConsecutiveSentenceFix,
  )

  router.get('/person/:nomsId/check-automatic-sentence-fix', automaticSentenceFixRoutes.checkUpdatesInterrupt)

  router.get('/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/details', courtCaseRoutes.getCourtCaseDetails)

  router.get(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/confirm-mark-court-case-as-active',
    courtCaseRoutes.getConfirmMarkCourtCaseAsActive,
  )

  router.post(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/confirm-mark-court-case-as-active',
    courtCaseRoutes.submitConfirmMarkCourtCaseAsActive,
  )

  router.get(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/confirm-mark-court-case-as-inactive',
    courtCaseRoutes.getConfirmMarkCourtCaseAsInactive,
  )

  router.post(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/confirm-mark-court-case-as-inactive',
    courtCaseRoutes.submitConfirmMarkCourtCaseAsInactive,
  )

  router.get(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/cannot-mark-court-case-as-inactive-active-sentences',
    courtCaseRoutes.getCannotMarkCourtCaseAsInactiveActiveSentences,
  )

  router.get(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/provide-reason-for-marking-court-case-as-inactive',
    courtCaseRoutes.getProvideReasonForMarkingCourtCaseAsInactive,
  )

  router.post(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/provide-reason-for-marking-court-case-as-inactive',
    courtCaseRoutes.submitProvideReasonForMarkingCourtCaseAsInactive,
  )

  router.get(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:appearanceReference/confirm-delete',
    courtCaseRoutes.getDeleteAppearanceConfirmation,
  )

  router.post(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:appearanceReference/confirm-delete',
    courtCaseRoutes.submitDeleteAppearanceConfirmation,
  )

  router.get(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/confirm-cancel-court-case',
    courtCaseRoutes.getCancelCourtCase,
  )

  router.post(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/confirm-cancel-court-case',
    courtCaseRoutes.submitCancelCourtCase,
  )

  router.get(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/appearance-updated-confirmation',
    courtCaseRoutes.getAppearanceUpdatedConfirmation,
  )

  router.get(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/sentencing/load-hearing-details',
    sentencingRoutes.loadHearingDetails,
  )

  router.get(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/sentencing/hearing-details',
    sentencingRoutes.getHearingDetails,
  )

  router.post(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/sentencing/hearing-details',
    sentencingRoutes.submitHearingDetailsEdit,
  )

  router.get(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/sentencing/offences/:chargeUuid/check-delete-offence',
    sentencingRoutes.checkDeleteOffence,
  )

  router.get(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/sentencing/select-sentences-to-mark-as-inactive',
    sentencingRoutes.getSelectSentencesToMarkAsInactive,
  )

  router.post(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/sentencing/select-sentences-to-mark-as-inactive',
    sentencingRoutes.submitSelectSentencesToMarkAsInactive,
  )

  router.get(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/sentencing/provide-reason-for-marking-sentences-as-inactive',
    sentencingRoutes.getProvideReasonForMarkingSentencesAsInactive,
  )

  router.post(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/sentencing/provide-reason-for-marking-sentences-as-inactive',
    sentencingRoutes.submitProvideReasonForMarkingSentencesAsInactive,
  )

  router.get(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/sentencing/cannot-mark-sentences-as-inactive',
    sentencingRoutes.getCannotMarkSentencesAsInactive,
  )

  router.get(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/sentencing/offences/:chargeUuid/check-mark-sentence-as-active',
    sentencingRoutes.checkMarkSentenceAsActive,
  )

  router.get(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/sentencing/offences/:chargeUuid/confirm-mark-sentence-as-active',
    sentencingRoutes.getConfirmMarkSentenceAsActive,
  )

  router.post(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/sentencing/offences/:chargeUuid/confirm-mark-sentence-as-active',
    sentencingRoutes.submitConfirmMarkSentenceAsActive,
  )

  router.get(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/sentencing/offences/:chargeUuid/cannot-mark-sentence-as-active-inactive-case',
    sentencingRoutes.getCannotMarkSentenceAsActiveInactiveCase,
  )

  router.get(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/sentencing/offences/:chargeUuid/cannot-mark-sentence-as-active-consecutive-chain',
    sentencingRoutes.getCannotMarkSentenceAsActiveConsecutiveChain,
  )

  router.get(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/sentencing/offences/:chargeUuid/cannot-delete-consecutive-offence',
    sentencingRoutes.getCannotDeleteConsecutiveOffence,
  )

  router.get(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/sentencing/offences/:chargeUuid/cannot-remove-sentence-outcome',
    sentencingRoutes.getCannotRemoveSentenceOutcome,
  )

  router.get(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/sentencing/sentence-length-mismatch',
    sentencingRoutes.getSentenceLengthMismatch,
  )

  router.get(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/sentencing/continue-sentence-length-mismatch',
    sentencingRoutes.continueSentenceLengthMismatch,
  )

  router.get(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/non-sentencing/load-hearing-details',
    remandRoutes.loadHearingDetails,
  )

  router.get(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/non-sentencing/hearing-details',
    remandRoutes.getHearingDetails,
  )

  router.post(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/non-sentencing/hearing-details',
    remandRoutes.submitHearingDetailsEdit,
  )

  router.get(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/non-sentencing/offences/:chargeUuid/check-delete-offence',
    remandRoutes.checkDeleteOffence,
  )

  router.get(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/non-sentencing/offences/:chargeUuid/cannot-delete-consecutive-offence',
    remandRoutes.getCannotDeleteConsecutiveOffence,
  )

  router.get(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/new-journey',
    courtCaseRoutes.newJourney,
  )

  router.get(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/received-custodial-sentence',
    courtCaseRoutes.getReceivedCustodialSentence,
  )

  router.post(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/received-custodial-sentence',
    courtCaseRoutes.submitReceivedCustodialSentence,
  )

  router.get(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/task-list',
    courtCaseRoutes.getTaskList,
  )

  router.post(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/task-list',
    courtCaseRoutes.submitTaskList,
  )

  router.get(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/reference',
    courtCaseRoutes.getReference,
  )

  router.post(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/reference',
    courtCaseRoutes.submitReference,
  )

  router.get(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/select-reference',
    courtCaseRoutes.getSelectReference,
  )

  router.post(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/select-reference',
    courtCaseRoutes.submitSelectReference,
  )

  router.get(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/warrant-date',
    courtCaseRoutes.getWarrantDate,
  )

  router.post(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/warrant-date',
    courtCaseRoutes.submitWarrantDate,
  )

  router.get(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/select-court-name',
    courtCaseRoutes.getSelectCourtName,
  )

  router.post(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/select-court-name',
    courtCaseRoutes.submitSelectCourtName,
  )

  router.get(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/court-name',
    courtCaseRoutes.getCourtName,
  )

  router.post(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/court-name',
    courtCaseRoutes.submitCourtName,
  )

  router.get(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/overall-case-outcome',
    courtCaseRoutes.getOverallCaseOutcome,
  )

  router.post(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/overall-case-outcome',
    courtCaseRoutes.submitOverallCaseOutcome,
  )

  router.get(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/case-outcome-applied-all',
    courtCaseRoutes.getCaseOutcomeAppliedAll,
  )

  router.post(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/case-outcome-applied-all',
    courtCaseRoutes.submitCaseOutcomeAppliedAll,
  )

  router.get(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/check-answers',
    courtCaseRoutes.getCheckAnswers,
  )

  router.post(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/check-answers',
    courtCaseRoutes.submitCheckAnswers,
  )

  router.get(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/review-offences',
    offenceRoutes.getReviewOffences,
  )

  router.post(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/review-offences',
    offenceRoutes.submitReviewOffences,
  )

  router.get(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/update-offence-outcomes',
    offenceRoutes.getUpdateOffenceOutcomes,
  )

  router.post(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/update-offence-outcomes',
    offenceRoutes.submitUpdateOffenceOutcomes,
  )

  router.get(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/offences/:chargeUuid/conviction-date',
    offenceRoutes.getConvictionDate,
  )

  router.post(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/offences/:chargeUuid/conviction-date',
    offenceRoutes.submitConvictionDate,
  )

  router.get(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/offences/:chargeUuid/validate-sentence-type-access',
    offenceRoutes.validateSentenceTypeAccess,
  )

  router.get(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/offences/:chargeUuid/offence-date',
    offenceRoutes.getOffenceDate,
  )

  router.post(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/offences/:chargeUuid/offence-date',
    offenceRoutes.submitOffenceDate,
  )

  router.get(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/offences/:chargeUuid/load-update-outcome',
    offenceRoutes.loadUpdateOffenceOutcome,
  )

  router.get(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/offences/:chargeUuid/load-update-sentence',
    offenceRoutes.loadUpdateOffenceSentence,
  )

  router.get(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/offences/:chargeUuid/more-than-one-offence-to-be-updated',
    offenceRoutes.getMoreThanOneOffenceToBeUpdated,
  )

  router.post(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/offences/:chargeUuid/more-than-one-offence-to-be-updated',
    offenceRoutes.submitMoreThanOneOffenceToBeUpdated,
  )

  router.get(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/offences/:chargeUuid/outcome-to-multiple-offences',
    offenceRoutes.getMoreThanOneOffenceToBeUpdated,
  )

  router.post(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/offences/:chargeUuid/outcome-to-multiple-offences',
    offenceRoutes.submitMoreThanOneOffenceToBeUpdated,
  )

  router.get(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/offences/:chargeUuid/which-offences-outcome-applies-to',
    offenceRoutes.getWhichOffencesOutcomeAppliesTo,
  )

  router.post(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/offences/:chargeUuid/which-offences-outcome-applies-to',
    offenceRoutes.submitWhichOffencesOutcomeAppliesTo,
  )

  router.get(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/offences/:chargeUuid/update-offence-outcome',
    offenceRoutes.getUpdateOffenceOutcome,
  )

  router.post(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/offences/:chargeUuid/update-offence-outcome',
    offenceRoutes.submitUpdateOffenceOutcome,
  )

  router.get(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/offences/:chargeUuid/offence-outcome',
    offenceRoutes.getOffenceOutcome,
  )

  router.post(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/offences/:chargeUuid/offence-outcome',
    offenceRoutes.submitOffenceOutcome,
  )

  router.get(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/offences/:chargeUuid/count-number',
    offenceRoutes.getCountNumber,
  )

  router.post(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/offences/:chargeUuid/count-number',
    offenceRoutes.submitCountNumber,
  )

  router.get(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/offences/:chargeUuid/offence-code',
    offenceRoutes.getOffenceCode,
  )

  router.post(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/offences/:chargeUuid/offence-code',
    offenceRoutes.submitOffenceCode,
  )

  router.get(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/offences/:chargeUuid/offence-name',
    offenceRoutes.getOffenceName,
  )

  router.post(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/offences/:chargeUuid/offence-name',
    offenceRoutes.submitOffenceName,
  )

  router.get(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/offences/:chargeUuid/inactive-offence',
    offenceRoutes.getInactiveOffenceCode,
  )

  router.get(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/offences/:chargeUuid/confirm-offence-code',
    offenceRoutes.getConfirmOffenceCode,
  )

  router.post(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/offences/:chargeUuid/confirm-offence-code',
    offenceRoutes.submitConfirmOffenceCode,
  )

  router.get(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/offences/:chargeUuid/offence-value',
    offenceRoutes.getOffenceValue,
  )

  router.post(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/offences/:chargeUuid/offence-value',
    offenceRoutes.submitOffenceValue,
  )

  router.get(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/offences/:chargeUuid/sentence-type',
    offenceRoutes.getSentenceType,
  )

  router.post(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/offences/:chargeUuid/sentence-type',
    offenceRoutes.submitSentenceType,
  )

  router.get(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/offences/:chargeUuid/period-length',
    offenceRoutes.getPeriodLength,
  )

  router.post(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/offences/:chargeUuid/period-length',
    offenceRoutes.submitPeriodLength,
  )

  router.get(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/offences/:chargeUuid/alternative-period-length',
    offenceRoutes.getAlternativePeriodLength,
  )

  router.post(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/offences/:chargeUuid/alternative-period-length',
    offenceRoutes.submitAlternativePeriodLength,
  )

  router.get(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/offences/:chargeUuid/correct-many-period-length-interrupt',
    offenceRoutes.getCorrectManyPeriodLengthInterrupt,
  )

  router.get(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/sentencing/offences/:chargeUuid/correct-many-period-length-interrupt',
    sentencingRoutes.getCorrectManyPeriodLengthInterrupt,
  )

  router.get(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/offences/:chargeUuid/correct-many-period-length',
    sentencingRoutes.getCorrectManyPeriodLength,
  )

  router.post(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/offences/:chargeUuid/correct-many-period-length',
    sentencingRoutes.submitCorrectManyPeriodLength,
  )

  router.get(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/offences/:chargeUuid/correct-many-alternative-period-length',
    sentencingRoutes.getAlternativeCorrectManyPeriodLength,
  )

  router.post(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/offences/:chargeUuid/correct-many-alternative-period-length',
    sentencingRoutes.submitAlternativeCorrectManyPeriodLength,
  )

  router.get(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/offences/:chargeUuid/fine-amount',
    offenceRoutes.getFineAmount,
  )

  router.post(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/offences/:chargeUuid/fine-amount',
    offenceRoutes.submitFineAmount,
  )

  router.get(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/offences/:chargeUuid/select-consecutive-concurrent',
    offenceRoutes.getSelectConsecutiveConcurrent,
  )

  router.get(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/offences/:chargeUuid/sentence-serve-type',
    offenceRoutes.getSentenceServeType,
  )

  router.post(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/offences/:chargeUuid/sentence-serve-type',
    offenceRoutes.submitSentenceServeType,
  )

  router.get(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/sentencing/offences/:chargeUuid/is-sentence-consecutive-to',
    sentencingRoutes.getIsSentenceConsecutiveTo,
  )

  router.post(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/sentencing/offences/:chargeUuid/is-sentence-consecutive-to',
    sentencingRoutes.submitIsSentenceConsecutiveTo,
  )

  router.get(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/sentencing/offences/:chargeUuid/first-sentence-consecutive-to',
    sentencingRoutes.getFirstSentenceConsecutiveTo,
  )

  router.post(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/sentencing/offences/:chargeUuid/first-sentence-consecutive-to',
    sentencingRoutes.submitFirstSentenceConsecutiveTo,
  )

  router.get(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/sentencing/offences/:chargeUuid/sentence-consecutive-to',
    sentencingRoutes.getSentenceConsecutiveTo,
  )

  router.post(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/sentencing/offences/:chargeUuid/sentence-consecutive-to',
    sentencingRoutes.submitSentenceConsecutiveTo,
  )

  router.get(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/offences/check-offence-answers',
    offenceRoutes.getCheckOffenceAnswers,
  )

  router.post(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/offences/check-offence-answers',
    offenceRoutes.submitCheckOffenceAnswers,
  )

  router.get(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/offences/sentence-length-mismatch',
    offenceRoutes.getSentenceLengthMismatch,
  )

  router.get(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/offences/continue-sentence-length-mismatch',
    offenceRoutes.continueSentenceLengthMismatch,
  )

  router.get(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/offences/:chargeUuid/add-another-offence',
    offenceRoutes.addAnotherOffence,
  )

  router.get(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/offences/:chargeUuid/delete-offence',
    offenceRoutes.getDeleteOffence,
  )

  router.post(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/offences/:chargeUuid/delete-offence',
    offenceRoutes.submitDeleteOffence,
  )

  router.get(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/sentencing/offences/:chargeUuid/delete-sentence-in-chain',
    sentencingRoutes.getDeleteSentenceInChain,
  )

  router.get(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/sentencing/offences/:chargeUuid/continue-delete-sentence-in-chain',
    sentencingRoutes.continueDeleteSentenceInChain,
  )

  router.get(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/offences/:chargeUuid/load-edit-offence',
    offenceRoutes.loadEditOffence,
  )

  router.get(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/offences/:chargeUuid/duplicate-offence',
    offenceRoutes.loadDuplicateOffence,
  )

  router.get(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/offences/duplicate-offence',
    offenceRoutes.getDuplicateOffence,
  )

  router.post(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/offences/duplicate-offence',
    offenceRoutes.submitDuplicateOffence,
  )

  router.get(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/offences/:chargeUuid/edit-offence',
    offenceRoutes.getEditOffence,
  )

  router.post(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/offences/:chargeUuid/edit-offence',
    offenceRoutes.submitEditOffence,
  )

  router.get(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/offences/:chargeUuid/cancel-offence',
    offenceRoutes.cancelOffenceInputs,
  )

  router.get(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/offences/:chargeUuid/load-replicate-offence',
    replicateChargeRoutes.loadReplicateOffence,
  )

  router.get(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/offences/:chargeUuid/is-offence-date-same',
    replicateChargeRoutes.getIsOffenceDateSame,
  )

  router.post(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/offences/:chargeUuid/is-offence-date-same',
    replicateChargeRoutes.submitIsOffenceDateSame,
  )

  router.get(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/offences/:chargeUuid/replicate-offence-outcome',
    replicateChargeRoutes.getReplicateOffenceOutcome,
  )

  router.post(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/offences/:chargeUuid/replicate-offence-outcome',
    replicateChargeRoutes.submitReplicateOffenceOutcome,
  )

  router.get(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/next-appearance-select',
    courtCaseRoutes.getNextAppearanceSelect,
  )

  router.post(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/next-appearance-select',
    courtCaseRoutes.submitNextAppearanceSelect,
  )

  router.get(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/next-appearance-type',
    courtCaseRoutes.getNextAppearanceType,
  )

  router.post(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/next-appearance-type',
    courtCaseRoutes.submitNextAppearanceType,
  )

  router.get(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/next-appearance-subtype',
    courtCaseRoutes.getNextAppearanceSubtype,
  )

  router.post(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/next-appearance-subtype',
    courtCaseRoutes.submitNextAppearanceSubtype,
  )

  router.get(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/next-appearance-date',
    courtCaseRoutes.getNextAppearanceDate,
  )

  router.post(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/next-appearance-date',
    courtCaseRoutes.submitNextAppearanceDate,
  )

  router.get(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/next-appearance-court-select',
    courtCaseRoutes.getNextAppearanceCourtSelect,
  )

  router.post(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/next-appearance-court-select',
    courtCaseRoutes.submitNextAppearanceCourtSelect,
  )

  router.get(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/next-appearance-court-name',
    courtCaseRoutes.getNextAppearanceCourtName,
  )

  router.post(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/next-appearance-court-name',
    courtCaseRoutes.submitNextAppearanceCourtName,
  )

  router.get(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/check-next-appearance-answers',
    courtCaseRoutes.getChecknextAppearanceAnswers,
  )

  router.post(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/check-next-appearance-answers',
    courtCaseRoutes.submitChecknextAppearanceAnswers,
  )

  router.get(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/confirmation',
    courtCaseRoutes.getConfirmationPage,
  )

  router.get(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/sentencing/confirmation',
    sentencingRoutes.getConfirmationPage,
  )

  router.get(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/sentencing/overall-sentence-length',
    overallSentencingRoutes.getOverallSentenceLength,
  )

  router.post(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/sentencing/overall-sentence-length',
    overallSentencingRoutes.submitOverallSentenceLength,
  )

  router.get(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/sentencing/overall-conviction-date',
    overallSentencingRoutes.getOverallConvictionDate,
  )

  router.post(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/sentencing/overall-conviction-date',
    overallSentencingRoutes.submitOverallConvictionDate,
  )

  router.get(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/sentencing/overall-case-outcome',
    overallSentencingRoutes.getOverallCaseOutcome,
  )

  router.post(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/sentencing/overall-case-outcome',
    overallSentencingRoutes.submitOverallCaseOutcome,
  )

  router.get(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/sentencing/case-outcome-applied-all',
    overallSentencingRoutes.getCaseOutcomeAppliedAll,
  )

  router.post(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/sentencing/case-outcome-applied-all',
    overallSentencingRoutes.submitCaseOutcomeAppliedAll,
  )

  router.get(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/sentencing/check-overall-answers',
    overallSentencingRoutes.getCheckOverallAnswers,
  )

  router.post(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/sentencing/check-overall-answers',
    overallSentencingRoutes.submitCheckOverallAnswers,
  )

  router.get(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/sentencing/alternative-overall-sentence-length',
    overallSentencingRoutes.getAlternativeSentenceLength,
  )

  router.post(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/sentencing/alternative-overall-sentence-length',
    overallSentencingRoutes.submitAlternativeSentenceLength,
  )

  router.get(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/upload-court-documents',
    courtCaseRoutes.getCourtDocumentsPage,
  )

  router.get(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/sentencing/upload-court-documents',
    sentencingRoutes.getCourtDocumentsPage,
  )

  router.get(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/:documentType/upload-documents',
    courtCaseRoutes.getUploadCourtDocuments,
  )

  router.get(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/:documentUuid/delete-document',
    courtCaseRoutes.confirmDeleteUploadedDocument,
  )

  router.get(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/:documentUuid/download-document',
    courtCaseRoutes.downloadUploadedDocument,
  )

  router.post(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/:documentUuid/delete-document',
    courtCaseRoutes.submitConfirmDeleteUploadedDocument,
  )

  router.post(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/sentencing/upload-court-documents',
    sentencingRoutes.submitCourtDocuments,
  )

  router.post(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/upload-court-documents',
    courtCaseRoutes.submitCourtDocuments,
  )

  router.post(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/:documentType/upload-documents',
    courtCaseRoutes.submitUploadDocuments,
  )

  router.get(
    '/person/:nomsId/unknown-recall-sentence/court-appearance/:appearanceReference/charge/:chargeUuid/load-charge',
    unknownRecallSentenceRoutes.loadCharge,
  )

  router.get(
    '/person/:nomsId/unknown-recall-sentence/court-appearance/:appearanceReference/charge/:chargeUuid/offence-date',
    unknownRecallSentenceRoutes.getOffenceDate,
  )

  router.post(
    '/person/:nomsId/unknown-recall-sentence/court-appearance/:appearanceReference/charge/:chargeUuid/offence-date',
    unknownRecallSentenceRoutes.submitOffenceDate,
  )

  router.get(
    '/person/:nomsId/unknown-recall-sentence/court-appearance/:appearanceReference/charge/:chargeUuid/conviction-date',
    unknownRecallSentenceRoutes.getConvictionDate,
  )

  router.post(
    '/person/:nomsId/unknown-recall-sentence/court-appearance/:appearanceReference/charge/:chargeUuid/conviction-date',
    unknownRecallSentenceRoutes.submitConvictionDate,
  )

  router.get(
    '/person/:nomsId/unknown-recall-sentence/court-appearance/:appearanceReference/charge/:chargeUuid/sentence-type',
    unknownRecallSentenceRoutes.getSentenceType,
  )

  router.post(
    '/person/:nomsId/unknown-recall-sentence/court-appearance/:appearanceReference/charge/:chargeUuid/sentence-type',
    unknownRecallSentenceRoutes.submitSentenceType,
  )

  router.get(
    '/person/:nomsId/unknown-recall-sentence/court-appearance/:appearanceReference/charge/:chargeUuid/period-length',
    unknownRecallSentenceRoutes.getPeriodLength,
  )

  router.post(
    '/person/:nomsId/unknown-recall-sentence/court-appearance/:appearanceReference/charge/:chargeUuid/period-length',
    unknownRecallSentenceRoutes.submitPeriodLength,
  )

  router.get(
    '/person/:nomsId/unknown-recall-sentence/court-appearance/:appearanceReference/charge/:chargeUuid/alternative-period-length',
    unknownRecallSentenceRoutes.getAlternativePeriodLength,
  )

  router.post(
    '/person/:nomsId/unknown-recall-sentence/court-appearance/:appearanceReference/charge/:chargeUuid/alternative-period-length',
    unknownRecallSentenceRoutes.submitAlternativePeriodLength,
  )

  router.get('/person/:nomsId/unknown-recall-sentence', unknownRecallSentenceRoutes.getUnknownRecallSentence)

  router.get(
    '/person/:nomsId/unknown-recall-sentence/court-appearance/:appearanceReference/charge/:chargeUuid/fine-amount',
    unknownRecallSentenceRoutes.getFineAmount,
  )

  router.post(
    '/person/:nomsId/unknown-recall-sentence/court-appearance/:appearanceReference/charge/:chargeUuid/fine-amount',
    unknownRecallSentenceRoutes.submitFineAmount,
  )

  router.get(
    '/person/:nomsId/unknown-recall-sentence/court-appearance/:appearanceReference/charge/:chargeUuid/check-answers',
    unknownRecallSentenceRoutes.getCheckAnswers,
  )

  router.post(
    '/person/:nomsId/unknown-recall-sentence/court-appearance/:appearanceReference/charge/:chargeUuid/check-answers',
    unknownRecallSentenceRoutes.submitCheckAnswers,
  )

  router.get(
    '/person/:nomsId/unknown-recall-sentence/court-appearance/:appearanceReference/charge/:chargeUuid/cancel-charge',
    unknownRecallSentenceRoutes.cancelCharge,
  )

  router.get(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/aggravating-factors/select-offence-with-aggravated-factors',
    aggravatingFactorsRoutes.getSelectOffenceWithAggravatedFactors,
  )

  router.post(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/aggravating-factors/select-offence-with-aggravated-factors',
    aggravatingFactorsRoutes.submitSelectOffenceWithAggravatedFactors,
  )

  router.get(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/aggravating-factors/:chargeUuid/select-which-aggravating-factors-apply',
    aggravatingFactorsRoutes.getSelectWhichAggravatingFactorsApply,
  )

  router.post(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/aggravating-factors/:chargeUuid/select-which-aggravating-factors-apply',
    aggravatingFactorsRoutes.submitSelectWhichAggravatingFactorsApply,
  )

  router.get(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/aggravating-factors/:chargeUuid/delete-aggravating-factor',
    aggravatingFactorsRoutes.getDeleteAggravatingFactor,
  )

  router.post(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/aggravating-factors/:chargeUuid/delete-aggravating-factor',
    aggravatingFactorsRoutes.submitDeleteAggravatingFactor,
  )

  router.get(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/aggravating-factors/check-aggravating-factors-answers',
    aggravatingFactorsRoutes.getCheckAggravatingFactorsAnswers,
  )

  router.post(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/aggravating-factors/check-aggravating-factors-answers',
    aggravatingFactorsRoutes.submitCheckAggravatingFactorsAnswers,
  )

  router.get(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/missed-hearing/new-journey',
    missedHearingRoutes.newJourney,
  )

  router.get(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/select-missed-hearing-offences',
    missedHearingRoutes.getSelectOffences,
  )

  router.post(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/select-missed-hearing-offences',
    missedHearingRoutes.submitSelectOffences,
  )

  router.get(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/appeals/new-journey',
    appealTaskRoutesHandler.newJourney,
  )

  router.get(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/appeals/task-list',
    appealTaskRoutesHandler.taskList,
  )

  router.post(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/appeals/task-list',
    appealTaskRoutesHandler.submitTaskList,
  )

  router.get(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/appeals/criminal-office-reference',
    appealsHearingInformationRoutesHandler.getCriminalOfficeReference,
  )

  router.post(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/appeals/criminal-office-reference',
    appealsHearingInformationRoutesHandler.submitCriminalOfficeReference,
  )

  router.get(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/appeals/appeal-date',
    appealsHearingInformationRoutesHandler.getAppealDate,
  )

  router.post(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/appeals/appeal-date',
    appealsHearingInformationRoutesHandler.submitAppealDate,
  )

  router.get(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/appeals/appeal-court',
    appealsHearingInformationRoutesHandler.getAppealCourt,
  )

  router.post(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/appeals/appeal-court',
    appealsHearingInformationRoutesHandler.submitAppealCourt,
  )

  router.get(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/appeals/overall-case-outcome',
    appealsHearingInformationRoutesHandler.getOverallCaseOutcome,
  )

  router.post(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/appeals/overall-case-outcome',
    appealsHearingInformationRoutesHandler.submitOverallCaseOutcome,
  )

  router.get(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/appeals/any-charges-retrialed',
    appealsHearingInformationRoutesHandler.getAnyChargesRetrialed,
  )

  router.post(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/appeals/any-charges-retrialed',
    appealsHearingInformationRoutesHandler.submitAnyChargesRetrialed,
  )

  router.get(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/appeals/overall-retrial-outcome',
    appealsHearingInformationRoutesHandler.getOverallRetrialOutcome,
  )

  router.post(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/appeals/overall-retrial-outcome',
    appealsHearingInformationRoutesHandler.submitOverallRetrialOutcome,
  )

  router.get(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/appeals/retrial-outcome-applied-all',
    appealsHearingInformationRoutesHandler.getRetrialOutcomeAppliedAll,
  )

  router.post(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/appeals/retrial-outcome-applied-all',
    appealsHearingInformationRoutesHandler.submitRetrialOutcomeAppliedAll,
  )

  router.get(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/appeals/check-hearing-answers',
    appealsHearingInformationRoutesHandler.getCheckHearingAnswers,
  )

  router.post(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/appeals/check-hearing-answers',
    appealsHearingInformationRoutesHandler.submitCheckHearingAnswers,
  )

  router.get(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/appeals/record-appeal',
    appealRecordAppealRoutesHandler.getRecordAppeals,
  )

  router.post(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/appeals/record-appeal',
    appealRecordAppealRoutesHandler.submitRecordAppeals,
  )

  router.get(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/appeals/offences/:chargeUuid/select-appeal-outcome',
    appealRecordAppealRoutesHandler.getSelectOffenceAppealOutcome,
  )

  router.post(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/appeals/offences/:chargeUuid/select-appeal-outcome',
    appealRecordAppealRoutesHandler.submitSelectOffenceAppealOutcome,
  )

  router.get(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/appeals/offences/:chargeUuid/cannot-replace-offence',
    appealRecordAppealRoutesHandler.getCannotReplaceOffence,
  )

  router.get(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/appeals/upload-appeal-order',
    appealDocumentRoutesHandler.getUploadAppealOrder,
  )

  router.post(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/appeals/upload-appeal-order',
    appealDocumentRoutesHandler.submitUploadAppealOrder,
  )

  router.get(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/appeals/view-appeal-order',
    appealDocumentRoutesHandler.getViewAppealOrder,
  )

  router.get(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/appeals/confirm-view-appeal-order',
    appealDocumentRoutesHandler.confirmViewAppealOrder,
  )

  router.get(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/appeals/:documentUuid/delete-document',
    appealDocumentRoutesHandler.getDeleteDocument,
  )

  router.post(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/appeals/:documentUuid/delete-document',
    appealDocumentRoutesHandler.submitDeleteDocument,
  )

  router.get(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/appeals/confirmation',
    appealTaskRoutesHandler.getConfirmation,
  )

  router.get(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/appeals/load-hearing-details',
    appealEditRoutesHandler.loadHearingDetails,
  )

  router.get(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/appeals/hearing-details',
    appealEditRoutesHandler.getHearingDetails,
  )

  router.post(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/appeals/hearing-details',
    appealEditRoutesHandler.submitHearingDetails,
  )

  router.get(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/appeals/offences/:chargeUuid/check-delete-offence',
    appealEditRoutesHandler.checkDeleteOffence,
  )

  router.get(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/appeals/offences/:chargeUuid/cannot-delete-consecutive-offence',
    appealEditRoutesHandler.getCannotDeleteConsecutiveOffence,
  )

  const landingUrl = '/person/:nomsId/review-new-documents/:hmctsHearingId/landing'
  router.get([landingUrl, `${landingUrl}/:existingCase`], courtDataIngestionRoutes.landing)
  router.post([landingUrl, `${landingUrl}/:existingCase`], courtDataIngestionRoutes.submitLanding)
  router.get(
    '/person/:nomsId/review-new-documents/:hmctsHearingId/select-court-case',
    courtDataIngestionRoutes.selectCourtCase,
  )
  router.post(
    '/person/:nomsId/review-new-documents/:hmctsHearingId/select-court-case',
    courtDataIngestionRoutes.submitSelectCourtCase,
  )
  const startUrl = '/person/:nomsId/review-new-documents/:hmctsHearingId/start'
  router.get([startUrl, `${startUrl}/:caseId`], courtDataIngestionRoutes.start)

  router.get(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/breach/new-journey',
    breachRoutes.newJourney,
  )

  router.get(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/breach/breach-type',
    breachRoutes.getBreachType,
  )

  router.post(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/breach/breach-type',
    breachRoutes.submitBreachType,
  )

  router.get(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/breach/task-list',
    breachRoutes.getTaskList,
  )

  router.post(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/breach/task-list',
    breachRoutes.submitTaskList,
  )

  router.get(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/breach/hearing-date',
    breachRoutes.getHearingDate,
  )

  router.post(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/breach/hearing-date',
    breachRoutes.submitHearingDate,
  )

  router.get(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/breach/breach-court',
    breachRoutes.getBreachCourt,
  )

  router.post(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/breach/breach-court',
    breachRoutes.submitBreachCourt,
  )

  router.get(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/breach/breach-term-length',
    breachRoutes.getBreachTermLength,
  )

  router.post(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/breach/breach-term-length',
    breachRoutes.submitBreachTermLength,
  )

  router.get(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/breach/alternative-breach-term-length',
    breachRoutes.getAlternativeBreachTermLength,
  )

  router.post(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/breach/alternative-breach-term-length',
    breachRoutes.submitAlternativeBreachTermLength,
  )

  router.get(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/breach/breach-offence-date',
    breachRoutes.getBreachOffenceDate,
  )

  router.post(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/breach/breach-offence-date',
    breachRoutes.submitBreachOffenceDate,
  )

  router.get(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/breach/check-hearing-answers',
    breachRoutes.getCheckHearingAnswers,
  )

  router.post(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/breach/check-hearing-answers',
    breachRoutes.submitCheckHearingAnswers,
  )

  router.get(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/breach/upload-breach-order',
    breachRoutes.getUploadBreachOrder,
  )

  router.post(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/breach/upload-breach-order',
    breachRoutes.submitUploadBreachOrder,
  )

  router.get(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/breach/view-breach-order',
    breachRoutes.getViewBreachOrder,
  )

  router.get(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/breach/confirm-view-breach-order',
    breachRoutes.confirmViewBreachOrder,
  )

  router.get(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/breach/:documentUuid/delete-document',
    breachRoutes.getDeleteDocument,
  )

  router.post(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/breach/:documentUuid/delete-document',
    breachRoutes.submitDeleteDocument,
  )

  router.get(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/breach/confirmation',
    breachRoutes.getConfirmation,
  )

  router.get(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/breach/load-hearing-details',
    breachRoutes.loadHearingDetails,
  )

  router.get(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/breach/hearing-details',
    breachRoutes.getHearingDetails,
  )

  router.post(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/breach/hearing-details',
    breachRoutes.submitHearingDetails,
  )

  router.get(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/sentencing/offences/:chargeUuid/cannot-delete-period-length-offence',
    sentencingRoutes.getCannotDeletePeriodLengthOffence,
  )

  router.get(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/non-sentencing/offences/:chargeUuid/cannot-delete-period-length-offence',
    remandRoutes.getCannotDeletePeriodLengthOffence,
  )

  router.get(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/appeals/offences/:chargeUuid/cannot-delete-period-length-offence',
    appealEditRoutesHandler.getCannotDeletePeriodLengthOffence,
  )

  router.get(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/breach/offences/:chargeUuid/check-delete-offence',
    breachRoutes.checkDeleteOffence,
  )

  router.get(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/breach/offences/:chargeUuid/cannot-delete-consecutive-offence',
    breachRoutes.getCannotDeleteConsecutiveOffence,
  )

  router.get(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/breach/offences/:chargeUuid/cannot-delete-period-length-offence',
    breachRoutes.getCannotDeletePeriodLengthOffence,
  )

  router.get(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/judicial-findings/select-offence-with-judicial-findings',
    judicialFindingsRoutes.selectOffenceWithJudicialFindings,
  )

  router.post(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/judicial-findings/select-offence-with-judicial-findings',
    judicialFindingsRoutes.submitOffenceWithJudicialFindings,
  )

  router.get(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/judicial-findings/check-answers',
    judicialFindingsRoutes.getCheckAnswers,
  )

  router.post(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/judicial-findings/check-answers',
    judicialFindingsRoutes.submitCheckAnswers,
  )

  router.get(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/judicial-findings/offences/:chargeUuid/delete-judicial-findings',
    judicialFindingsRoutes.getOffenceDeleteJudicialFindings,
  )

  router.post(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/judicial-findings/offences/:chargeUuid/delete-judicial-findings',
    judicialFindingsRoutes.submitOffenceDeleteJudicialFindings,
  )

  router.get(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/offences/:chargeUuid/select-judicial-findings',
    judicialFindingsRoutes.getOffenceSelectJudicialFindings,
  )

  router.post(
    '/person/:nomsId/:addOrEditCourtCase/:courtCaseReference/:addOrEditCourtAppearance/:appearanceReference/offences/:chargeUuid/select-judicial-findings',
    judicialFindingsRoutes.submitOffenceSelectJudicialFindings,
  )

  return router
}
