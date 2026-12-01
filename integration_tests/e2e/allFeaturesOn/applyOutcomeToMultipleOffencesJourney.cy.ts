import Page from '../../pages/page'
import StartPage from '../../pages/startPage'
import ReceivedCustodialSentencePage from '../../pages/receivedCustodialSentencePage'
import OffenceUpdateOffenceOutcomesPage from '../../pages/offenceUpdateOffenceOutcomesPage'
import OffenceBulkOffenceToBeUpdatedPage from '../../pages/offenceBulkOffenceToBeUpdatedPage'
import OffenceWhichOffencesOutcomeAppliesToPage from '../../pages/offenceWhichOffencesOutcomeAppliesToPage'
import OffenceUpdateOutcomePage from '../../pages/offenceUpdateOutcomePage'
import OffenceCountNumberPage from '../../pages/offenceCountNumberPage'

context('Apply an outcome to multiple offences', () => {
  const courtCaseUuid = '3fa85f64-5717-4562-b3fc-2c963f66afa6'
  const firstChargeUuid = '71bb9f7e-971c-4c34-9a33-43478baee74f'
  const secondChargeUuid = '82cc9f7e-971c-4c34-9a33-43478baee750'
  const appearanceUrl = `/person/A1234AB/edit-court-case/${courtCaseUuid}/add-court-appearance/2`

  beforeEach(() => {
    cy.task('happyPathStubs')
    cy.task('stubSearchCourtCases', {})
    cy.task('stubGetCourtsByIds')
    cy.task('stubGetLatestCourtAppearanceWithMultipleOffences', {})
    cy.task('stubGetOffencesByCodes', {})
    cy.task('stubGetOffenceByCode', {})
    cy.task('stubGetAllChargeOutcomes')
    cy.task('stubGetChargeOutcomesByIds', [
      {
        outcomeUuid: '85ffc6bf-6a2c-4f2b-8db8-5b466b602537',
        outcomeName: 'Remanded in custody',
        outcomeType: 'REMAND',
      },
      {
        outcomeUuid: '63920fee-e43a-45ff-a92d-4679f1af2527',
        outcomeName: 'Imprisonment',
        outcomeType: 'SENTENCING',
      },
    ])
    cy.task('stubGetChargeOutcomeById', {
      outcomeUuid: '63920fee-e43a-45ff-a92d-4679f1af2527',
      outcomeName: 'Imprisonment',
      outcomeType: 'SENTENCING',
    })
    cy.signIn()

    cy.visit('/person/A1234AB')
    Page.verifyOnPage(StartPage).addAppearanceLink(courtCaseUuid).click()
    const receivedCustodialSentencePage = Page.verifyOnPage(ReceivedCustodialSentencePage)
    receivedCustodialSentencePage.radioLabelSelector('true').click()
    receivedCustodialSentencePage.continueButton().click()
    cy.visit(`${appearanceUrl}/update-offence-outcomes`)
    Page.verifyOnPage(OffenceUpdateOffenceOutcomesPage).updateOutcomeLink(firstChargeUuid).click()
  })

  it('continues to the individual outcome page when No is selected', () => {
    const questionPage = Page.verifyOnPage(OffenceBulkOffenceToBeUpdatedPage)
    questionPage.radioLabelSelector('false').click()
    questionPage.continueButton().click()

    Page.verifyOnPage(OffenceUpdateOutcomePage)
    cy.location('pathname').should('eq', `${appearanceUrl}/offences/${firstChargeUuid}/update-offence-outcome`)
  })

  it('updates both outcomes and links each offence to its own sentence journey', () => {
    const questionPage = Page.verifyOnPage(OffenceBulkOffenceToBeUpdatedPage)
    questionPage.radioLabelSelector('true').click()
    questionPage.continueButton().click()

    const offencesPage = Page.verifyOnPage(OffenceWhichOffencesOutcomeAppliesToPage)
    offencesPage.checkboxLabelSelector(secondChargeUuid).click()
    offencesPage.continueButton().click()

    const outcomePage = Page.verifyOnPageTitle(OffenceUpdateOutcomePage, 'What is the new outcome for these offences?')
    outcomePage.radioLabelContains('Imprisonment').click()
    outcomePage.continueButton().click()

    Page.verifyOnPage(OffenceUpdateOffenceOutcomesPage)
    ;[firstChargeUuid, secondChargeUuid].forEach(chargeUuid => {
      cy.get(`[data-qa="update-sentence-link-${chargeUuid}"]`)
        .should('be.visible')
        .and('have.attr', 'href', `${appearanceUrl}/offences/${chargeUuid}/load-update-sentence`)
        .closest('.offence-card')
        .should('contain', 'Imprisonment')
    })
    cy.get(`[data-qa="update-sentence-link-${secondChargeUuid}"]`).click()
    Page.verifyOnPage(OffenceCountNumberPage)
    cy.location('pathname').should('eq', `${appearanceUrl}/offences/${secondChargeUuid}/count-number`)
  })
})
