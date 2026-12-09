import CourtCaseDetailsPage from '../../pages/courtCaseDetailsPage'
import CourtCaseHearingDetailsPage from '../../pages/courtCaseHearingDetailsPage'
import OffenceEditOffencePage from '../../pages/offenceEditOffencePage'
import OffencePeriodLengthPage from '../../pages/offencePeriodLengthPage'
import Page from '../../pages/page'
import StartPage from '../../pages/startPage'
import { SentenceType } from '../../mockApis/remandAndSentencingApi'

context('Edit period length - sentence varied banner', () => {
  const courtCaseUuid = '3fa85f64-5717-4562-b3fc-2c963f66afa6'
  const sentencingAppearanceUuid = '3fa85f64-5717-4562-b3fc-2c963f66afa6'
  const chargeUuid = '71bb9f7e-971c-4c34-9a33-43478baee74f'
  const standardSentenceType: SentenceType = {
    sentenceTypeUuid: '467e2fa8-fce1-41a4-8110-b378c727eed3',
    description: 'SDS (Standard Determinate Sentence)',
    classification: 'STANDARD',
  }
  const extendedSentenceType: SentenceType = {
    sentenceTypeUuid: 'bc929dc9-019c-4acc-8fd9-9f9682ebbd72',
    description: 'EDS (Extended Determinate Sentence)',
    classification: 'EXTENDED',
  }

  const indeterminateSentenceType: SentenceType = {
    sentenceTypeUuid: '5d1a4f3e-7c2b-4e8a-9b6d-1f3a2c4e6b80',
    description: 'Life imprisonment',
    classification: 'INDETERMINATE',
  }
  const fineSentenceType: SentenceType = {
    sentenceTypeUuid: '8e2b7c1d-3a4f-4d6e-8c9b-2a5d7f1e3c64',
    description: 'Fine',
    classification: 'FINE',
  }

  const bannerText = (periodLength: string) =>
    `If you are updating the ${periodLength} because an appeal outcome is varied, you may need to manually update the calculated release dates.`

  const navigateToEditPeriodLength = (periodLengthType: string, pageTitle: string) => {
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
    offenceEditOffencePage.editFieldLink(chargeUuid, `period-length-${periodLengthType}`).click()
    return Page.verifyOnPageTitle(OffencePeriodLengthPage, pageTitle)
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
    cy.task('stubOverallSentenceLengthPass')
    cy.task('stubHasSentencesAfterOnOtherCourtAppearance', {
      sentenceUuids: '([a-z0-9-]*,)*[a-z0-9-]*',
      hasSentenceAfterOnOtherCourtAppearance: false,
    })
  })

  const stubSentenceWithPeriodLength = (periodLengthType: string, sentenceType: SentenceType) => {
    cy.task('stubGetSentenceTypeById', sentenceType)
    cy.task('stubGetSentenceTypesByIds', [sentenceType])
    cy.task('stubGetCourtCaseWithSentencingAppearance', { periodLengthType, sentenceType })
    cy.task('stubGetCourtAppearanceWithPeriodLength', { periodLengthType, sentenceType })
  }

  const periodLengthCases: [string, string, SentenceType][] = [
    ['SENTENCE_LENGTH', 'sentence length', standardSentenceType],
    ['CUSTODIAL_TERM', 'custodial term', extendedSentenceType],
    ['LICENCE_PERIOD', 'licence period', extendedSentenceType],
    ['TARIFF_LENGTH', 'tariff length', indeterminateSentenceType],
    ['TERM_LENGTH', 'term length', fineSentenceType],
  ]

  periodLengthCases.forEach(([periodLengthType, title, sentenceType]) => {
    describe(periodLengthType, () => {
      it(`should display the important banner on ${title} when the charge has a sentence varied outcome`, () => {
        stubSentenceWithPeriodLength(periodLengthType, sentenceType)
        cy.task('stubHasSentenceVariedChargeOutcome', { hasSentenceVariedChargeOutcome: true })
        const offencePeriodLengthPage = navigateToEditPeriodLength(periodLengthType, title)
        offencePeriodLengthPage.sentenceVariedBanner().within(() => {
          cy.contains('Important')
          cy.contains(bannerText(title))
        })
      })

      it(`should not display the banner on ${title} when the charge has no sentence varied outcome`, () => {
        stubSentenceWithPeriodLength(periodLengthType, sentenceType)
        cy.task('stubHasSentenceVariedChargeOutcome', { hasSentenceVariedChargeOutcome: false })
        const offencePeriodLengthPage = navigateToEditPeriodLength(periodLengthType, title)
        offencePeriodLengthPage.sentenceVariedBanner().should('not.exist')
      })
    })
  })
})
