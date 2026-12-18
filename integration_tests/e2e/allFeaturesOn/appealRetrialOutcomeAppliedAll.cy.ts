import AppealAnyChargesRetrialedPage from '../../pages/AppealAnyChargesRetrialedPage'
import AppealOverallCaseOutcomePage from '../../pages/AppealOverallCaseOutcomePage'
import AppealOverallRetrialOutcomePage from '../../pages/AppealOverallRetrialOutcomePage'
import AppealRetrialOutcomeAppliedAllPage from '../../pages/AppealRetrialOutcomeAppliedAllPage'
import Page from '../../pages/page'

context('Appeal Overall Retrial Outcome Page', () => {
  let appealRetrialOutcomeAppliedAllPage: AppealRetrialOutcomeAppliedAllPage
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
    const appealOverallRetrialOutcomePage = Page.verifyOnPage(AppealOverallRetrialOutcomePage)
    appealOverallRetrialOutcomePage.radioLabelContains('Remanded in custody').click()
    appealOverallCaseOutcomePage.continueButton().click()
    appealRetrialOutcomeAppliedAllPage = Page.verifyOnPage(AppealRetrialOutcomeAppliedAllPage)
  })

  it('submitting without selecting anything results in an error', () => {
    appealRetrialOutcomeAppliedAllPage.continueButton().click()
    appealRetrialOutcomeAppliedAllPage
      .errorSummary()
      .trimTextContent()
      .should('equal', 'There is a problem You must select the overall remand or bail outcome')
  })
})
