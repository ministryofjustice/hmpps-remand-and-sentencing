import AppealAnyChargesRetrialedPage from '../../pages/AppealAnyChargesRetrialedPage'
import AppealOverallCaseOutcomePage from '../../pages/AppealOverallCaseOutcomePage'
import AppealOverallRetrialOutcomePage from '../../pages/AppealOverallRetrialOutcomePage'
import Page from '../../pages/page'

context('Appeal Overall Retrial Outcome Page', () => {
  let appealOverallRetrialOutcomePage: AppealOverallRetrialOutcomePage
  beforeEach(() => {
    cy.task('happyPathStubs')
    cy.signIn()
    cy.visit('/person/A1234AB/edit-court-case/0/add-court-appearance/0/appeals/overall-case-outcome')
    const appealOverallCaseOutcomePage = Page.verifyOnPage(AppealOverallCaseOutcomePage)
    appealOverallCaseOutcomePage.radioLabelContains('Sentence varied').click()
    appealOverallCaseOutcomePage.continueButton().click()
    const appealAnyChargesRetrialedPage = Page.verifyOnPage(AppealAnyChargesRetrialedPage)
    appealAnyChargesRetrialedPage.radioLabelContains('Yes').click()
    appealAnyChargesRetrialedPage.continueButton().click()
    appealOverallRetrialOutcomePage = Page.verifyOnPage(AppealOverallRetrialOutcomePage)
  })

  it('submitting without selecting anything results in an error', () => {
    appealOverallRetrialOutcomePage.continueButton().click()
    appealOverallRetrialOutcomePage
      .errorSummary()
      .trimTextContent()
      .should('equal', 'There is a problem You must select the overall outcome for the retrial')
  })
})
