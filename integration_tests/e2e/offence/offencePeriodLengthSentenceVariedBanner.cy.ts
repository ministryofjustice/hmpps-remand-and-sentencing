import CourtCaseDetailsPage from '../../pages/courtCaseDetailsPage'
import CourtCaseHearingDetailsPage from '../../pages/courtCaseHearingDetailsPage'
import OffenceEditOffencePage from '../../pages/offenceEditOffencePage'
import OffencePeriodLengthPage from '../../pages/offencePeriodLengthPage'
import Page from '../../pages/page'
import StartPage from '../../pages/startPage'

context('Edit sentence length - sentence varied banner', () => {
  const courtCaseUuid = '3fa85f64-5717-4562-b3fc-2c963f66afa6'
  const sentencingAppearanceUuid = '3fa85f64-5717-4562-b3fc-2c963f66afa6'
  const chargeUuid = '71bb9f7e-971c-4c34-9a33-43478baee74f'
  const bannerText =
    'If you are updating the sentence length because an appeal outcome is varied, you may need to manually update the calculated release dates.'

  const navigateToEditSentenceLength = () => {
    cy.signIn()
    cy.visit('/person/A1234AB')
    const startPage = Page.verifyOnPage(StartPage)
    startPage.editAppearanceLink(courtCaseUuid).click()
    const courtCaseDetailsPage = Page.verifyOnPageTitle(
      CourtCaseDetailsPage,
      'Hearings for C894623 at Accrington Youth Court',
    )
    courtCaseDetailsPage.editSentencingHearingLink(courtCaseUuid, sentencingAppearanceUuid).click()
    const courtCaseHearingDetailsPage = Page.verifyOnPageTitle(CourtCaseHearingDetailsPage, 'Edit hearing')
    courtCaseHearingDetailsPage.editOffenceLink('A1234AB', courtCaseUuid, sentencingAppearanceUuid, chargeUuid).click()
    const offenceEditOffencePage = Page.verifyOnPageTitle(OffenceEditOffencePage, 'offence')
    offenceEditOffencePage.editFieldLink(chargeUuid, 'period-length-SENTENCE_LENGTH').click()
    return Page.verifyOnPageTitle(OffencePeriodLengthPage, 'sentence length')
  }

  beforeEach(() => {
    cy.task('happyPathStubs')
    cy.task('stubSearchCourtCases', {})
    cy.task('stubGetCourtsByIds')
    cy.task('stubGetCourtById', { courtId: 'STHHPM', courtName: 'Southampton Magistrate Court' })
    cy.task('stubGetLatestCourtAppearance', {})
    cy.task('stubGetOffencesByCodes', {})
    cy.task('stubGetOffenceByCode', {})
    cy.task('stubGetCountNumbersForCourtCase', {})
    cy.task('stubGetCourtCaseValidationDates', {})
    cy.task('stubGetAllChargeOutcomes')
    cy.task('stubGetAllAppearanceOutcomes')
    cy.task('stubGetChargeOutcomesByIds', [
      {
        outcomeUuid: '62412083-9892-48c9-bf01-7864af4a8b3c',
        outcomeName: 'Imprisonment',
        outcomeType: 'SENTENCING',
      },
    ])
    cy.task('stubGetSentenceTypesByIds', [
      {
        sentenceTypeUuid: '467e2fa8-fce1-41a4-8110-b378c727eed3',
        description: 'SDS (Standard Determinate Sentence)',
        classification: 'STANDARD',
      },
    ])
    cy.task('stubGetSentenceAppearanceDetails')
    cy.task('stubOverallSentenceLengthPass')
    cy.task('stubHasSentencesAfterOnOtherCourtAppearance', {
      sentenceUuids: '([a-z0-9-]*,)*[a-z0-9-]*',
      hasSentenceAfterOnOtherCourtAppearance: false,
    })
  })

  it('should display the important banner when the charge has a sentence varied outcome', () => {
    cy.task('stubGetCourtCaseWithSentencingAppearance')
    cy.task('stubHasSentenceVariedChargeOutcome', { hasSentenceVariedChargeOutcome: true })
    navigateToEditSentenceLength()
    cy.get('[data-qa=sentence-varied-banner]').within(() => {
      cy.contains('Important')
      cy.contains(bannerText)
    })
  })

  it('should not display the banner when the charge has no sentence varied outcome', () => {
    cy.task('stubGetCourtCaseWithSentencingAppearance')
    cy.task('stubHasSentenceVariedChargeOutcome', { hasSentenceVariedChargeOutcome: false })
    navigateToEditSentenceLength()
    cy.get('[data-qa=sentence-varied-banner]').should('not.exist')
  })
})
