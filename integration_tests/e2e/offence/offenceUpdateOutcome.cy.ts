import ReceivedCustodialSentencePage from '../../pages/receivedCustodialSentencePage'
import OffenceUpdateOutcomePage from '../../pages/offenceUpdateOutcomePage'
import Page from '../../pages/page'
import StartPage from '../../pages/startPage'
import OffenceOffenceDatePage from '../../pages/offenceOffenceDatePage'
import CourtCaseOverallCaseOutcomePage from '../../pages/courtCaseOverallCaseOutcomePage'

context('Update Offence Outcome Page', () => {
  let offenceUpdateOutcomePage: OffenceUpdateOutcomePage
  let startPage: StartPage

  beforeEach(() => {
    cy.task('happyPathStubs')
    cy.task('stubGetAllChargeOutcomes')
    cy.task('stubSearchCourtCases', {})
    cy.task('stubGetOffencesByCodes', {})
    cy.task('stubGetCourtsByIds')
    cy.task('stubGetLatestCourtAppearance', {})
    cy.task('stubGetOffenceByCode', {})
    cy.signIn()
    cy.visit('/person/A1234AB')
    startPage = Page.verifyOnPage(StartPage)
  })

  context('Repeat Remand', () => {
    beforeEach(() => {
      startPage.addAppearanceLink('3fa85f64-5717-4562-b3fc-2c963f66afa6').click()
      const receivedCustodialSentencePage = Page.verifyOnPage(ReceivedCustodialSentencePage)
      receivedCustodialSentencePage.radioLabelSelector('false').click()
      receivedCustodialSentencePage.continueButton().click()
      cy.visit(
        '/person/A1234AB/add-court-case/3fa85f64-5717-4562-b3fc-2c963f66afa6/add-court-appearance/5286de02-77ed-4ff6-b597-a05c3e2c4e0f/overall-case-outcome',
      )
      const courtCaseOverallCaseOutcomePage = Page.verifyOnPageTitle(
        CourtCaseOverallCaseOutcomePage,
        'Select the overall case outcome',
      )
      courtCaseOverallCaseOutcomePage.radioLabelContains('Remanded in custody').click()
      courtCaseOverallCaseOutcomePage.continueButton().click()
      cy.visit(
        '/person/A1234AB/edit-court-case/3fa85f64-5717-4562-b3fc-2c963f66afa6/add-court-appearance/5286de02-77ed-4ff6-b597-a05c3e2c4e0f/offences/71bb9f7e-971c-4c34-9a33-43478baee74f/update-offence-outcome',
      )
      offenceUpdateOutcomePage = Page.verifyOnPage(OffenceUpdateOutcomePage)
    })

    it('submitting without selecting anything results in an error', () => {
      offenceUpdateOutcomePage.continueButton().click()
      offenceUpdateOutcomePage
        .errorSummary()
        .trimTextContent()
        .should('equal', 'There is a problem You must select the new outcome for this offence')
    })

    it('displays remand and non custodial outcomes', () => {
      offenceUpdateOutcomePage
        .radios()
        .getRadioOptions()
        .should('deep.equal', [
          {
            label: 'Remanded in custody',
            checked: false,
          },
          { isDivider: true, label: 'or' },
          {
            label: 'Lie on file',
            checked: false,
          },
          {
            label: 'Replaced with Another Offence',
            checked: false,
          },
        ])
    })

    it('should redirect to enter offence date if replaced by another offence is chosen', () => {
      offenceUpdateOutcomePage.radioLabelContains('Replaced with Another Offence').click()
      offenceUpdateOutcomePage.continueButton().click()
      const offenceOffenceDatePage = Page.verifyOnPageTitle(OffenceOffenceDatePage, 'Enter the offence date')
      offenceOffenceDatePage.hintText().should('contain', 'This offence will replace PS90037 - An offence description')
    })
  })
  context('Remand to Sentencing', () => {
    beforeEach(() => {
      startPage.addAppearanceLink('3fa85f64-5717-4562-b3fc-2c963f66afa6').click()
      const receivedCustodialSentencePage = Page.verifyOnPage(ReceivedCustodialSentencePage)
      receivedCustodialSentencePage.radioLabelSelector('true').click()
      receivedCustodialSentencePage.continueButton().click()
      cy.visit(
        '/person/A1234AB/edit-court-case/3fa85f64-5717-4562-b3fc-2c963f66afa6/add-court-appearance/5286de02-77ed-4ff6-b597-a05c3e2c4e0f/sentencing/overall-case-outcome',
      )
      const courtCaseOverallCaseOutcomePage = Page.verifyOnPageTitle(
        CourtCaseOverallCaseOutcomePage,
        'Select the overall case outcome',
      )
      courtCaseOverallCaseOutcomePage.radioLabelContains('Imprisonment').click()
      courtCaseOverallCaseOutcomePage.continueButton().click()
      cy.visit(
        '/person/A1234AB/edit-court-case/3fa85f64-5717-4562-b3fc-2c963f66afa6/add-court-appearance/5286de02-77ed-4ff6-b597-a05c3e2c4e0f/offences/71bb9f7e-971c-4c34-9a33-43478baee74f/update-offence-outcome',
      )
      offenceUpdateOutcomePage = Page.verifyOnPage(OffenceUpdateOutcomePage)
    })
    it('should redirect to enter offence date if replaced by another offence is chosen', () => {
      offenceUpdateOutcomePage.radioLabelContains('Replaced with Another Offence').click()
      offenceUpdateOutcomePage.continueButton().click()
      const offenceOffenceDatePage = Page.verifyOnPageTitle(OffenceOffenceDatePage, 'Enter the offence date')
      offenceOffenceDatePage.hintText().should('contain', 'This offence will replace PS90037 - An offence description')
    })
  })
})
