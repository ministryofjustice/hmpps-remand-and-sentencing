import ReceivedCustodialSentencePage from '../../pages/receivedCustodialSentencePage'
import OffenceReviewOffencesPage from '../../pages/offenceReviewOffencesPage'
import OffenceUpdateOutcomePage from '../../pages/offenceUpdateOutcomePage'
import OffenceBulkOffenceToBeUpdatedPage from '../../pages/offenceBulkOffenceToBeUpdatedPage'
import Page from '../../pages/page'
import StartPage from '../../pages/startPage'
import CourtCaseOverallCaseOutcomePage from '../../pages/courtCaseOverallCaseOutcomePage'
import IsOffenceDateSamePage from '../../pages/IsOffenceDateSamePage'
import ReplicateOffenceOutcomePage from '../../pages/replicateOffenceOutcomePage'

context('Review Offences Page', () => {
  let offenceReviewOffencesPage: OffenceReviewOffencesPage
  beforeEach(() => {
    cy.task('happyPathStubs')
    cy.task('stubSearchCourtCases', {})
    cy.task('stubGetCourtsByIds')
    cy.signIn()
  })

  context('repeat remand', () => {
    const visitReviewOffencesPage = (latestCourtAppearanceStub = 'stubGetLatestCourtAppearance') => {
      cy.task(latestCourtAppearanceStub, {})
      cy.task('stubGetOffencesByCodes', {})
      cy.task('stubGetAllChargeOutcomes', [
        {
          outcomeUuid: '85ffc6bf-6a2c-4f2b-8db8-5b466b602537',
          outcomeName: 'Remanded in custody',
          outcomeType: 'REMAND',
        },
        {
          outcomeUuid: '66032e17-977a-40f9-b634-1bc2b45e874d',
          outcomeName: 'Lie on file',
          outcomeType: 'NON_CUSTODIAL',
        },
      ])
      cy.task('stubGetChargeOutcomesByIds', [
        {
          outcomeUuid: '85ffc6bf-6a2c-4f2b-8db8-5b466b602537',
          outcomeName: 'Remanded in custody',
          outcomeType: 'REMAND',
        },
      ])
      cy.visit('/person/A1234AB')
      const startPage = Page.verifyOnPage(StartPage)
      startPage.addAppearanceLink('3fa85f64-5717-4562-b3fc-2c963f66afa6').click()

      const receivedCustodialSentencePage = Page.verifyOnPage(ReceivedCustodialSentencePage)
      receivedCustodialSentencePage.radioLabelSelector('false').click()
      receivedCustodialSentencePage.continueButton().click()
      cy.visit(
        '/person/A1234AB/edit-court-case/3fa85f64-5717-4562-b3fc-2c963f66afa6/add-court-appearance/5286de02-77ed-4ff6-b597-a05c3e2c4e0f/overall-case-outcome',
      )
      const courtCaseOverallCaseOutcomePage = Page.verifyOnPageTitle(
        CourtCaseOverallCaseOutcomePage,
        'Select the overall case outcome',
      )
      courtCaseOverallCaseOutcomePage.radioLabelContains('Remanded in custody').click()
      courtCaseOverallCaseOutcomePage.continueButton().click()
      cy.visit(
        '/person/A1234AB/edit-court-case/3fa85f64-5717-4562-b3fc-2c963f66afa6/add-court-appearance/5286de02-77ed-4ff6-b597-a05c3e2c4e0f/review-offences',
      )
      offenceReviewOffencesPage = Page.verifyOnPage(OffenceReviewOffencesPage)
    }

    it('shows error if Continue button pressed without selecting an outcome', () => {
      visitReviewOffencesPage()
      offenceReviewOffencesPage.continueButton().click()
      offenceReviewOffencesPage = Page.verifyOnPage(OffenceReviewOffencesPage)
      offenceReviewOffencesPage
        .errorSummary()
        .trimTextContent()
        .should('equal', 'There is a problem Select whether you have finished reviewing offences.')
    })

    it('update outcome and return to review offences page when there is only one offence needing an outcome', () => {
      visitReviewOffencesPage()
      cy.task('stubGetOffenceByCode', {})
      offenceReviewOffencesPage.updateOutcomeLink('71bb9f7e-971c-4c34-9a33-43478baee74f').click()

      const offenceUpdateOutcomePage = Page.verifyOnPage(OffenceUpdateOutcomePage)
      offenceUpdateOutcomePage.radioLabelContains('Lie on file').click()
      offenceUpdateOutcomePage.continueButton().click()
      offenceReviewOffencesPage = Page.verifyOnPage(OffenceReviewOffencesPage)
    })

    it('goes to the bulk offence to be updated page when there are multiple offences needing an outcome', () => {
      visitReviewOffencesPage('stubGetLatestCourtAppearanceWithMultipleOffences')
      cy.task('stubGetOffenceByCode', {})
      offenceReviewOffencesPage.updateOutcomeLink('71bb9f7e-971c-4c34-9a33-43478baee74f').click()
      Page.verifyOnPage(OffenceBulkOffenceToBeUpdatedPage)
    })

    it('shows error when there are offences which need outcome updating', () => {
      visitReviewOffencesPage()
      offenceReviewOffencesPage.radioLabelSelector('true').click()
      offenceReviewOffencesPage.continueButton().click()
      offenceReviewOffencesPage = Page.verifyOnPage(OffenceReviewOffencesPage)
      offenceReviewOffencesPage
        .errorSummary()
        .trimTextContent()
        .should('equal', 'There is a problem Update the offence outcome')
    })

    it('can add multiple counts', () => {
      visitReviewOffencesPage()
      cy.task('stubGetOffenceByCode', {})
      offenceReviewOffencesPage.updateOutcomeLink('71bb9f7e-971c-4c34-9a33-43478baee74f').click()

      const offenceUpdateOutcomePage = Page.verifyOnPage(OffenceUpdateOutcomePage)
      offenceUpdateOutcomePage.radioLabelContains('Remanded in custody').click()
      offenceUpdateOutcomePage.continueButton().click()
      offenceReviewOffencesPage = Page.verifyOnPage(OffenceReviewOffencesPage)
      offenceReviewOffencesPage.addMultipleCountsLink('71bb9f7e-971c-4c34-9a33-43478baee74f').click()
      const isOffenceDateSamePage = Page.verifyOnPageTitle(IsOffenceDateSamePage, '12/05/2023')
      isOffenceDateSamePage.radioLabelSelector('true').click()
      isOffenceDateSamePage.continueButton().click()
      const replicateOffenceOutcomePage = Page.verifyOnPage(ReplicateOffenceOutcomePage)
      replicateOffenceOutcomePage.radioLabelContains('Remanded in custody').click()
      replicateOffenceOutcomePage.continueButton().click()
      offenceReviewOffencesPage = Page.verifyOnPage(OffenceReviewOffencesPage)
    })
  })
})
