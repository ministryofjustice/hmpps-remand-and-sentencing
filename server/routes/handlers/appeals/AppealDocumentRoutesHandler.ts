import type { DeleteDocumentForm } from 'forms'
import type { UrlParameters } from 'models'
import { RequestHandler } from 'express'
import AuditService from '../../../services/auditService'
import CourtAppearanceService from '../../../services/courtAppearanceService'
import CourtRegisterService from '../../../services/courtRegisterService'
import DocumentManagementService from '../../../services/documentManagementService'
import ManageOffencesService from '../../../services/manageOffencesService'
import OffenceService from '../../../services/offenceService'
import RemandAndSentencingService from '../../../services/remandAndSentencingService'
import BaseRoutes from '../../baseRoutes'
import AppealsJourneyUrls from '../../data/AppealsJourneyUrls'
import trimForm from '../../../utils/trim'
import documentTypes from '../../../resources/documentTypes'

export default class AppealDocumentRoutesHandler extends BaseRoutes {
  constructor(
    courtAppearanceService: CourtAppearanceService,
    offenceService: OffenceService,
    remandAndSentencingService: RemandAndSentencingService,
    manageOffencesService: ManageOffencesService,
    auditService: AuditService,
    documentManagementService: DocumentManagementService,
    courtRegisterService: CourtRegisterService,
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

  public getUploadAppealOrder: RequestHandler = async (req, res) => {
    const urlParameters = req.params as unknown as UrlParameters
    return res.render('pages/appeals/upload-appeal-order', {
      ...urlParameters,
      backLink: AppealsJourneyUrls.taskList(urlParameters),
      errors: req.flash('errors') || [],
    })
  }

  public submitUploadAppealOrder: RequestHandler = async (req, res) => {
    const urlParameters = req.params as unknown as UrlParameters
    return this.uploadTemporaryDocument(
      req,
      res,
      urlParameters,
      'APPEAL_ORDER',
      AppealsJourneyUrls.uploadAppealsOrder(urlParameters, 'true'),
      AppealsJourneyUrls.viewAppealsOrder(urlParameters, 'true'),
    )
  }

  public getViewAppealOrder: RequestHandler = async (req, res) => {
    const urlParameters = req.params as unknown as UrlParameters
    const { backToUpload } = req.query
    const documentRowMetadata = this.getDocumentRowMetadata(req, urlParameters, documentTypes.APPEAL)
    const isEditJourney = this.isEditJourney(urlParameters)
    let backLink = AppealsJourneyUrls.taskList(urlParameters)
    if (backToUpload) {
      backLink = AppealsJourneyUrls.uploadAppealsOrder(urlParameters)
    } else if (isEditJourney) {
      backLink = AppealsJourneyUrls.hearingDetails(urlParameters)
    }
    return res.render('pages/appeals/view-appeal-order', {
      ...urlParameters,
      ...documentRowMetadata,
      backLink,
      isEditJourney,
    })
  }

  public confirmViewAppealOrder: RequestHandler = async (req, res) => {
    const urlParameters = req.params as unknown as UrlParameters
    this.courtAppearanceService.setDocumentUploadedTrue(req.session, urlParameters)
    return res.redirect(
      this.isEditJourney(urlParameters)
        ? AppealsJourneyUrls.hearingDetails(urlParameters)
        : AppealsJourneyUrls.taskList(urlParameters),
    )
  }

  public getDeleteDocument: RequestHandler = async (req, res) => {
    const urlParameters = req.params as unknown as UrlParameters
    const document = this.courtAppearanceService.getUploadedDocument(req.session, urlParameters)
    const deleteDocumentForm = (req.flash('deleteDocumentForm')[0] || {}) as DeleteDocumentForm
    return res.render('pages/appeals/delete-document', {
      ...urlParameters,
      document,
      deleteDocumentForm,
      errors: req.flash('errors') || [],
      backLink: AppealsJourneyUrls.viewAppealsOrder(urlParameters),
    })
  }

  public submitDeleteDocument: RequestHandler = async (req, res) => {
    const urlParameters = req.params as unknown as UrlParameters
    const deleteDocumentForm = trimForm<DeleteDocumentForm>(req.body)
    const errors = this.courtAppearanceService.removeUploadedDocument(req.session, urlParameters, deleteDocumentForm)
    if (errors.length > 0) {
      req.flash('errors', errors)
      req.flash('deleteDocumentForm', { ...deleteDocumentForm })
      return res.redirect(AppealsJourneyUrls.deleteDocument(urlParameters, 'true'))
    }
    if (deleteDocumentForm.deleteDocument === 'true') {
      return res.redirect(AppealsJourneyUrls.uploadAppealsOrder(urlParameters))
    }
    return res.redirect(AppealsJourneyUrls.viewAppealsOrder(urlParameters))
  }
}
