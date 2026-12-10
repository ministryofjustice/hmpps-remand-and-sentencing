import AppealCheckHearingAnswersPage from '../../pages/AppealCheckHearingAnswersPage'
import AppealCourtNamePage from '../../pages/AppealCourtNamePage'
import AppealDatePage from '../../pages/AppealDatePage'
import AppealOverallCaseOutcomePage from '../../pages/AppealOverallCaseOutcomePage'
import CourtCaseSelectReferencePage from '../../pages/courtCaseSelectReferencePage'
import CourtCaseTaskListPage from '../../pages/courtCaseTaskListPage'
import CriminalOfficeReferencePage from '../../pages/CriminalOfficeReferencePage'
import OffenceOffenceDatePage from '../../pages/offenceOffenceDatePage'
import OffenceOffenceCodeConfirmPage from '../../pages/offenceOffenceCodeConfirmPage'
import OffenceOffenceCodePage from '../../pages/offenceOffenceCodePage'
import OffenceOffenceOutcomePage from '../../pages/offenceOffenceOutcomePage'
import OffenceCountNumberPage from '../../pages/offenceCountNumberPage'
import OffencePeriodLengthPage from '../../pages/offencePeriodLengthPage'
import OffenceSentenceTypePage from '../../pages/offenceSentenceTypePage'
import OffenceConvictionDatePage from '../../pages/offenceConvictionDatePage'
import OffenceSentenceServeTypePage from '../../pages/offenceSentenceServeTypePage'
import Page from '../../pages/page'
import RecordAppealPage from '../../pages/RecordAppealPage'
import SelectOffenceAppealOutcomePage from '../../pages/SelectOffenceAppealOutcomePage'
import SentenceConsecutiveToPage from '../../pages/sentenceSentenceConsecutiveToPage'
import StartPage from '../../pages/startPage'

const courtCaseUuid = '261911e2-6346-42e0-b025-a806048f4d04'
const parentChargeUuid = '6683ebbb-f6a6-4744-8603-371135c36913'
const childChargeUuid = 'b1c8a5e2-3d4f-4a6b-9c7d-2e1f0a9b8c7d'
const otherCaseSentenceUuid = 'f327bc1d-610f-41ee-b700-410c08a9cefa'

context('Appeals journey - sentence consecutive or concurrent', () => {
  beforeEach(() => {
    cy.task('happyPathStubs')
    cy.task('stubSearchCourtCases', {})
    cy.task('stubGetOffencesByCodes', {})
    cy.task('stubGetCourtsByIds')
    cy.task('stubGetCourtById', {})
    cy.task('stubGetLatestCourtAppearance', { courtCaseUuid })
    cy.task('stubGetCourtCaseValidationDates', {
      courtCaseUuid,
      latestSentenceAppearanceDate: '2000-01-01',
    })
    cy.task('stubGetSentencedChargesWithConsecutiveChild', {})
    cy.task('stubGetAllChargeOutcomes')
    cy.task('stubGetChargeOutcomesByIds', [
      {
        outcomeUuid: '63920fee-e43a-45ff-a92d-4679f1af2527',
        outcomeName: 'Imprisonment',
        outcomeType: 'SENTENCING',
      },
    ])
    cy.task('stubGetOffenceByCode', {})
    cy.task('stubGetConsecutiveToDetails', { sentenceUuids: [otherCaseSentenceUuid] })
    cy.task('stubGetSentencesToChainTo', { beforeOrOnAppearanceDate: '2023-05-13' })
    cy.task('stubHasLoopInChain')
    cy.task('stubCreateCourtAppearance')
    cy.task('stubGetAppearanceByUuid', { appearanceUuid: '([a-zA-Z0-9-]*)' })
    cy.signIn()
    cy.visit('/person/A1234AB')
  })

  const completeHearingInformation = () => {
    const startPage = Page.verifyOnPage(StartPage)
    startPage.addAppealsLink(courtCaseUuid).click()
    const taskListPage = Page.verifyOnPageTitle(CourtCaseTaskListPage, 'Add an appeal')
    taskListPage.hearingInformationLink().click()
    const selectReferencePage = Page.verifyOnPageTitle(CourtCaseSelectReferencePage, 'C894623')
    selectReferencePage.radioLabelSelector('true').click()
    selectReferencePage.continueButton().click()
    const criminalOfficeReferencePage = Page.verifyOnPage(CriminalOfficeReferencePage)
    criminalOfficeReferencePage.input().type('A12345')
    criminalOfficeReferencePage.continueButton().click()
    const appealDatePage = Page.verifyOnPage(AppealDatePage)
    appealDatePage.dayDateInput('appealDate').type('13')
    appealDatePage.monthDateInput('appealDate').type('5')
    appealDatePage.yearDateInput('appealDate').type('2023')
    appealDatePage.continueButton().click()
    const appealCourtNamePage = Page.verifyOnPage(AppealCourtNamePage)
    appealCourtNamePage.autoCompleteInput().type('cou')
    appealCourtNamePage.firstAutoCompleteOption().click()
    appealCourtNamePage.continueButton().click()
    const overallCaseOutcomePage = Page.verifyOnPage(AppealOverallCaseOutcomePage)
    overallCaseOutcomePage.radioLabelContains('Sentence varied').click()
    overallCaseOutcomePage.continueButton().click()
    Page.verifyOnPage(AppealCheckHearingAnswersPage).continueButton().click()
    Page.verifyOnPageTitle(CourtCaseTaskListPage, 'Add an appeal').recordAppealLink().click()
  }

  it('should keep the consecutive chain when a non-replacement appeal outcome is recorded on the parent', () => {
    completeHearingInformation()
    let recordAppealPage = Page.verifyOnPage(RecordAppealPage)
    cy.contains('h2', 'Offences without an appeal recorded (2)').should('be.visible')
    recordAppealPage.selectConsecutiveConcurrentLink(childChargeUuid).should('not.exist')

    recordAppealPage.recordOffenceAppealLink(parentChargeUuid).click()
    const selectOffenceAppealOutcomePage = Page.verifyOnPage(SelectOffenceAppealOutcomePage)
    selectOffenceAppealOutcomePage.radioLabelContains('Sentence varied').click()
    selectOffenceAppealOutcomePage.continueButton().click()

    recordAppealPage = Page.verifyOnPage(RecordAppealPage)
    cy.contains('h2', 'Offences without an appeal recorded (1)').should('be.visible')
    recordAppealPage.otherOffenceRecordAppealLink(childChargeUuid).should('be.visible')
    recordAppealPage.updatedOffenceRecordAppealLink(childChargeUuid).should('not.exist')
    recordAppealPage.selectConsecutiveConcurrentLink(childChargeUuid).should('not.exist')
  })

  ;['Concurrent', 'Forthwith', 'Consecutive'].forEach(serveType => {
    it(`should keep the child sentence in 'Offences without an appeal recorded' after a replacement resets its chain and ${serveType} is selected`, () => {
      cy.task('stubHasSentencesAfterOnOtherCourtAppearance', {
        sentenceUuids: '.*',
        hasSentenceAfterOnOtherCourtAppearance: false,
      })
      cy.task('stubGetConsecutiveToDetails', {})
      cy.task('stubGetSentenceTypesByIds', [
        {
          sentenceTypeUuid: '467e2fa8-fce1-41a4-8110-b378c727eed3',
          description: 'SDS (Standard Determinate Sentence)',
          classification: 'STANDARD',
        },
      ])
      cy.task('stubGetChargeOutcomeById', {
        outcomeUuid: '63920fee-e43a-45ff-a92d-4679f1af2527',
        outcomeName: 'Imprisonment',
        outcomeType: 'SENTENCING',
      })
      cy.task('stubSearchSentenceTypes', { convictionDate: '2023-05-12', offenceDate: '2023-05-10' })
      cy.task('stubGetCountNumbersForCourtCase', { courtCaseUuid })
      completeHearingInformation()
      const recordAppealPage = Page.verifyOnPage(RecordAppealPage)
      recordAppealPage.recordOffenceAppealLink(parentChargeUuid).click()
      const select = Page.verifyOnPage(SelectOffenceAppealOutcomePage)
      select.radioLabelContains('Replaced with Another Offence').click()
      select.continueButton().click()
      const datePage = Page.verifyOnPageTitle(OffenceOffenceDatePage, 'Enter the offence dates')
      datePage.dayDateInput('offenceStartDate').type('10')
      datePage.monthDateInput('offenceStartDate').type('5')
      datePage.yearDateInput('offenceStartDate').type('2023')
      datePage.continueButton().click()
      const codePage = Page.verifyOnPage(OffenceOffenceCodePage)
      codePage.input().type('PS90037')
      codePage.continueButton().click()
      Page.verifyOnPage(OffenceOffenceCodeConfirmPage).continueButton().click()
      const outcomePage = Page.verifyOnPageTitle(OffenceOffenceOutcomePage, 'Select the outcome for this offence')
      outcomePage.radioLabelContains('Imprisonment').click()
      outcomePage.continueButton().click()
      const countNumberPage = Page.verifyOnPage(OffenceCountNumberPage)
      countNumberPage.radioLabelSelector('true').click()
      countNumberPage.input().type('5')
      countNumberPage.continueButton().click()
      const convictionDatePage = Page.verifyOnPageTitle(OffenceConvictionDatePage, 'Enter the conviction date')
      convictionDatePage.dayDateInput('convictionDate').type('12')
      convictionDatePage.monthDateInput('convictionDate').type('5')
      convictionDatePage.yearDateInput('convictionDate').type('2023')
      convictionDatePage.continueButton().click()
      const sentenceTypePage = Page.verifyOnPage(OffenceSentenceTypePage)
      sentenceTypePage.radioLabelContains('SDS (Standard Determinate Sentence)').click()
      sentenceTypePage.continueButton().click()
      const periodLengthPage = Page.verifyOnPageTitle(OffencePeriodLengthPage, 'sentence length')
      periodLengthPage.yearsInput().type('4')
      periodLengthPage.continueButton().click()
      const parentServeTypePage = Page.verifyOnPage(OffenceSentenceServeTypePage)
      parentServeTypePage.radioLabelContains('Concurrent').click()
      parentServeTypePage.continueButton().click()

      let recordAppealPageAfterReplacement = Page.verifyOnPage(RecordAppealPage)
      cy.contains('h2', 'Offences without an appeal recorded (1)').should('be.visible')
      recordAppealPageAfterReplacement.otherOffenceRecordAppealLink(childChargeUuid).should('be.visible')
      recordAppealPageAfterReplacement.selectConsecutiveConcurrentLink(childChargeUuid).click()

      const childServeTypePage = Page.verifyOnPage(OffenceSentenceServeTypePage)
      childServeTypePage.radioLabelContains(serveType).click()
      childServeTypePage.continueButton().click()

      if (serveType === 'Consecutive') {
        const consecutiveToPage = Page.verifyOnPage(SentenceConsecutiveToPage)
        consecutiveToPage.consecutiveToSentenceRadio(otherCaseSentenceUuid).check()
        consecutiveToPage.continueButton().click()
      }

      recordAppealPageAfterReplacement = Page.verifyOnPage(RecordAppealPage)
      cy.contains('h2', 'Offences without an appeal recorded (1)').should('be.visible')
      recordAppealPageAfterReplacement.otherOffenceRecordAppealLink(childChargeUuid).should('be.visible')
      recordAppealPageAfterReplacement.updatedOffenceRecordAppealLink(childChargeUuid).should('not.exist')
      recordAppealPageAfterReplacement.selectConsecutiveConcurrentLink(childChargeUuid).should('not.exist')
      recordAppealPageAfterReplacement.otherOffences().should('contain', serveType)
    })
  })
})
