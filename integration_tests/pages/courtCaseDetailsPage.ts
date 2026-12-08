import Page, { PageElement } from './page'

export default class CourtCaseDetailsPage extends Page {
  constructor(title: string) {
    super(title)
  }

  hearingsSection = (): PageElement => cy.get('[data-qa=hearings-section]')

  draftsTab = (): PageElement => cy.get('[data-qa=drafts-tab]')

  hearingActionList = (appearanceUuid: string): PageElement => cy.get(`[data-qa=hearingActionList-${appearanceUuid}]`)

  editHearingLink = (courtCaseReference: string, appearanceReference: string): PageElement =>
    cy.get(
      `a[href*="/person/A1234AB/edit-court-case/${courtCaseReference}/edit-court-appearance/${appearanceReference}/non-sentencing/load-hearing-details"]`,
    )

  editSentencingHearingLink = (courtCaseReference: string, appearanceReference: string): PageElement =>
    cy.get(
      `a[href*="/person/A1234AB/edit-court-case/${courtCaseReference}/edit-court-appearance/${appearanceReference}/sentencing/load-hearing-details"]`,
    )

  deleteAppearanceLink = (courtCaseReference: string, appearanceReference: string): PageElement =>
    cy.get(`a[href*="/person/A1234AB/edit-court-case/${courtCaseReference}/${appearanceReference}/confirm-delete"]`)

  deleteRestrictionText = (): PageElement => cy.get('[data-qa=deleteRestrictionText]')

  mergedCaseInset = (): PageElement => cy.get(`[data-qa=mergedFromText]`)

  notificationBannerHeading = (): PageElement => cy.get('[data-qa=notification-banner-heading]')

  notificationBannerContent = (): PageElement => cy.get('[data-qa=notification-banner-content]')

  addMissedHearingButton = (): PageElement => cy.get('[data-qa=add-missed-hearing-button]')

  markCourtCaseAsInactiveButton = (): PageElement => cy.get('[data-qa=mark-court-case-as-inactive-button]')

  markCourtCaseAsActiveButton = (): PageElement => cy.get('[data-qa=mark-court-case-as-active-button]')

  courtCaseStatusChangeSuccessBanner = (): PageElement => cy.get('[data-qa=court-case-status-change-success-banner]')
}
