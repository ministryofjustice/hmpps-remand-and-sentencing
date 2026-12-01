import Page from '../../pages/page'
import StartPage from '../../pages/startPage'
import ReceivedCustodialSentencePage from '../../pages/receivedCustodialSentencePage'
import OffenceUpdateOffenceOutcomesPage from '../../pages/offenceUpdateOffenceOutcomesPage'
import OffenceBulkOffenceToBeUpdatedPage from '../../pages/offenceBulkOffenceToBeUpdatedPage'

context('Apply outcome to multiple offences feature flag', () => {
  const courtCaseUuid = '3fa85f64-5717-4562-b3fc-2c963f66afa6'
  const chargeUuid = '71bb9f7e-971c-4c34-9a33-43478baee74f'
  const appearanceUrl = `/person/A1234AB/edit-court-case/${courtCaseUuid}/add-court-appearance/2`

  beforeEach(() => {
    cy.task('happyPathStubs')
    cy.task('stubSearchCourtCases', {})
    cy.task('stubGetCourtsByIds')
    cy.task('stubGetLatestCourtAppearanceWithMultipleOffences', {})
    cy.task('stubGetOffencesByCodes', {})
    cy.task('stubGetChargeOutcomesByIds', [
      {
        outcomeUuid: '85ffc6bf-6a2c-4f2b-8db8-5b466b602537',
        outcomeName: 'Remanded in custody',
        outcomeType: 'REMAND',
      },
    ])
    cy.signIn()

    cy.visit('/person/A1234AB')
    Page.verifyOnPage(StartPage).addAppearanceLink(courtCaseUuid).click()
    const receivedCustodialSentencePage = Page.verifyOnPage(ReceivedCustodialSentencePage)
    receivedCustodialSentencePage.radioLabelSelector('true').click()
    receivedCustodialSentencePage.continueButton().click()

    cy.visit(`${appearanceUrl}/update-offence-outcomes`)
    Page.verifyOnPage(OffenceUpdateOffenceOutcomesPage).updateOutcomeLink(chargeUuid).click()
  })

  it('opens the multiple-offence question instead of the usual outcome page when the flag is on', () => {
    cy.location('pathname').should('eq', `${appearanceUrl}/offences/${chargeUuid}/outcome-to-multiple-offences`)
    Page.verifyOnPage(OffenceBulkOffenceToBeUpdatedPage)
  })

  it('redirects to the existing question URL when the form is submitted without a selection', () => {
    cy.location('pathname').should('eq', `${appearanceUrl}/offences/${chargeUuid}/outcome-to-multiple-offences`)
    Page.verifyOnPage(OffenceBulkOffenceToBeUpdatedPage).continueButton().click()

    cy.location('pathname').should('eq', `${appearanceUrl}/offences/${chargeUuid}/more-than-one-offence-to-be-updated`)
    cy.location('search').should('eq', '?backTo=updateOffenceOutcomes')
    Page.verifyOnPage(OffenceBulkOffenceToBeUpdatedPage)
      .errorSummary()
      .should('contain', 'Select whether or not the outcome applies to more than one offence')
  })
})
