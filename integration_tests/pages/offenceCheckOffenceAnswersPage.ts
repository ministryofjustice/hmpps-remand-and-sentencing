import Page, { PageElement } from './page'

export default class OffenceCheckOffenceAnswersPage extends Page {
  constructor(title: string) {
    super(title)
  }

  deleteOffenceLink = (
    personId: string,
    courtCaseId: string,
    appearanceReference: string,
    chargeUuid: string,
  ): PageElement =>
    cy.get(
      `a[href="/person/${personId}/add-court-case/${courtCaseId}/add-court-appearance/${appearanceReference}/offences/${chargeUuid}/delete-offence"]`,
    )

  selectConsecutiveConcurrentLink = (
    personId: string,
    courtCaseId: string,
    appearanceReference: string,
    chargeUuid: string,
  ): PageElement =>
    cy.get(
      `a[href="/person/${personId}/add-court-case/${courtCaseId}/add-court-appearance/${appearanceReference}/offences/${chargeUuid}/select-consecutive-concurrent"]`,
    )

  addMultipleCountsLink = (offenceIndex: string): PageElement =>
    cy.get(`[data-qa="add-multiple-count-link-${offenceIndex}"]`)

  missingInformationLink = (offenceIndex: string): PageElement =>
    cy.get(`[data-qa="missing-information-link-${offenceIndex}"]`)

  editOffenceLink = (chargeUuid: string): PageElement => cy.get(`[data-qa="edit-offence-link-${chargeUuid}"]`)

  finishAddingButton = (): PageElement => cy.get('[data-qa="finishAddingButton"]')

  finishedAddingRadio = (): PageElement => cy.get('[data-qa="finishAddingRadio"]')

  notFinishedRadio = (): PageElement => cy.get('[data-qa="notFinishedRadio"]')

  overallSentenceLength = (): PageElement => cy.get('[data-qa="overallSentenceLengthComparison"] > :nth-child(1)')

  sentencesAdded = (): PageElement => cy.get('[data-qa="overallSentenceLengthComparison"] > :nth-child(2)')

  offencesSummaryCard = (): PageElement => cy.get('[data-qa="offences-summary-card"]')

  nonCustodialOffences = (): PageElement => cy.get('[data-qa="nonCustodialOffences"]')

  nonCustodialOffencesHeading = (): PageElement => cy.get('[data-qa="nonCustodialOffencesHeading"]')

  custodialOffences = (): PageElement => cy.get('[data-qa="custodialOffences"]')

  custodialOffencesHeading = (): PageElement => cy.get('[data-qa="custodialOffencesHeading"]')

  offencesToReview = (): PageElement => cy.get('[data-qa="offencesToReview"]')

  offencesToReviewHeading = (): PageElement => cy.get('[data-qa="offencesToReviewHeading"]')

  noNonCustodialOutcomeInset = (): PageElement => cy.get('[data-qa="noNonCustodialOutcomeInset"]')

  noCustodialOutcomeInset = (): PageElement => cy.get('[data-qa="noCustodialOutcomeInset"]')

  checkConsecutiveOrConcurrentForCount(countNumber: number, expectedText: string): void {
    cy.get('[data-qa="custodialOffences"]')
      .contains('.offence-card', `Count ${countNumber}`)
      .within(() => {
        cy.get('.govuk-summary-list__row')
          .contains('Consecutive or concurrent')
          .siblings('.govuk-summary-list__value')
          .invoke('text')
          .then(text => {
            expect(text.trim()).to.eq(expectedText)
          })
      })
  }
}
