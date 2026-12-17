import AppealAnyChargesRetrialedPage from '../../pages/AppealAnyChargesRetrialedPage'
import AppealOverallCaseOutcomePage from '../../pages/AppealOverallCaseOutcomePage'
import Page from '../../pages/page'

context('Appeal any charges retrialed page', () => {
  let appealAnyChargesRetrialedPage: AppealAnyChargesRetrialedPage
  beforeEach(() => {
    cy.task('happyPathStubs')
    cy.signIn()
    cy.visit('/person/A1234AB/edit-court-case/0/add-court-appearance/0/appeals/overall-case-outcome')
    const appealOverallCaseOutcomePage = Page.verifyOnPage(AppealOverallCaseOutcomePage)
    appealOverallCaseOutcomePage.radioLabelContains('Sentence varied').click()
    appealOverallCaseOutcomePage.continueButton().click()
    appealAnyChargesRetrialedPage = Page.verifyOnPage(AppealAnyChargesRetrialedPage)
  })

  it('submitting without entering anything in the input results in an error', () => {
    appealAnyChargesRetrialedPage.continueButton().click()
    appealAnyChargesRetrialedPage
      .errorSummary()
      .trimTextContent()
      .should('equal', 'There is a problem You must select whether any of the offences have been sent to retrial')
  })
})
