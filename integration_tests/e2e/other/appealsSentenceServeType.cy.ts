import AppealCheckHearingAnswersPage from '../../pages/AppealCheckHearingAnswersPage'
import AppealCourtNamePage from '../../pages/AppealCourtNamePage'
import AppealDatePage from '../../pages/AppealDatePage'
import AppealOverallCaseOutcomePage from '../../pages/AppealOverallCaseOutcomePage'
import CourtCaseSelectReferencePage from '../../pages/courtCaseSelectReferencePage'
import CourtCaseTaskListPage from '../../pages/courtCaseTaskListPage'
import CriminalOfficeReferencePage from '../../pages/CriminalOfficeReferencePage'
import OffenceSentenceServeTypePage from '../../pages/offenceSentenceServeTypePage'
import Page from '../../pages/page'
import RecordAppealPage from '../../pages/RecordAppealPage'
import SelectOffenceAppealOutcomePage from '../../pages/SelectOffenceAppealOutcomePage'
import SentenceConsecutiveToPage from '../../pages/sentenceSentenceConsecutiveToPage'
import StartPage from '../../pages/startPage'

const courtCaseUuid = '261911e2-6346-42e0-b025-a806048f4d04'
const parentChargeUuid = '6683ebbb-f6a6-4744-8603-371135c36913'
const childChargeUuid = 'b1c8a5e2-3d4f-4a6b-9c7d-2e1f0a9b8c7d'
const otherCaseSentenceUuid = '328fa693-3f99-46bf-9a94-d8578dc399af'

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

  const childIsStillWithoutAppeal = (recordAppealPage: RecordAppealPage) => {
    cy.contains('h2', 'Offences without an appeal recorded (1)').should('be.visible')
    recordAppealPage.otherOffenceRecordAppealLink(childChargeUuid).should('be.visible')
    recordAppealPage.updatedOffenceRecordAppealLink(childChargeUuid).should('not.exist')
    return recordAppealPage
  }

  // Note: Recording a non-sentencing outcome on the parent removes its sentence
  // which clears the child's serve type
  const recordAppealOnParentSoChildLosesServeType = () => {
    let recordAppealPage = Page.verifyOnPage(RecordAppealPage)
    cy.contains('h2', 'Offences without an appeal recorded (2)').should('be.visible')
    recordAppealPage.selectConsecutiveConcurrentLink(childChargeUuid).should('not.exist')
    recordAppealPage.recordOffenceAppealLink(parentChargeUuid).click()
    const selectOffenceAppealOutcomePage = Page.verifyOnPage(SelectOffenceAppealOutcomePage)
    selectOffenceAppealOutcomePage.radioLabelContains('Sentence varied').click()
    selectOffenceAppealOutcomePage.continueButton().click()
    recordAppealPage = Page.verifyOnPage(RecordAppealPage)
    recordAppealPage.selectConsecutiveConcurrentLink(childChargeUuid).should('be.visible')
    return childIsStillWithoutAppeal(recordAppealPage)
  }

  it(`should keep the sentence in 'Offences without an appeal recorded' after selecting Concurrent`, () => {
    completeHearingInformation()
    const recordAppealPage = recordAppealOnParentSoChildLosesServeType()

    recordAppealPage.selectConsecutiveConcurrentLink(childChargeUuid).click()
    const serveTypePage = Page.verifyOnPage(OffenceSentenceServeTypePage)
    serveTypePage.radioLabelContains('Concurrent').click()
    serveTypePage.continueButton().click()

    const updatedPage = childIsStillWithoutAppeal(Page.verifyOnPage(RecordAppealPage))
    updatedPage.otherOffences().should('contain', 'Concurrent')
    updatedPage.selectConsecutiveConcurrentLink(childChargeUuid).should('not.exist')
  })

  it('should keep the sentence in place when the user opens the serve type page and goes back without selecting', () => {
    completeHearingInformation()
    const recordAppealPage = recordAppealOnParentSoChildLosesServeType()
    recordAppealPage.selectConsecutiveConcurrentLink(childChargeUuid).click()
    Page.verifyOnPage(OffenceSentenceServeTypePage)
    cy.go('back')
    childIsStillWithoutAppeal(Page.verifyOnPage(RecordAppealPage))
  })

  it('should keep the sentence in place after selecting Consecutive and the chain is kept', () => {
    cy.task('stubGetConsecutiveToDetails', { sentenceUuids: [otherCaseSentenceUuid] })
    completeHearingInformation()
    const recordAppealPage = recordAppealOnParentSoChildLosesServeType()
    recordAppealPage.selectConsecutiveConcurrentLink(childChargeUuid).click()
    const serveTypePage = Page.verifyOnPage(OffenceSentenceServeTypePage)
    serveTypePage.radioLabelContains('Consecutive').click()
    serveTypePage.continueButton().click()

    const consecutiveToPage = Page.verifyOnPage(SentenceConsecutiveToPage)
    consecutiveToPage.consecutiveToSentenceRadio(otherCaseSentenceUuid).check()
    consecutiveToPage.continueButton().click()

    const updatedPage = childIsStillWithoutAppeal(Page.verifyOnPage(RecordAppealPage))
    updatedPage.otherOffences().should('contain', 'Consecutive')
    updatedPage.selectConsecutiveConcurrentLink(childChargeUuid).should('not.exist')
  })

  it('should move sentence only once the appeal has been successfully recorded', () => {
    completeHearingInformation()
    let recordAppealPage = recordAppealOnParentSoChildLosesServeType()
    recordAppealPage.selectConsecutiveConcurrentLink(childChargeUuid).click()
    const serveTypePage = Page.verifyOnPage(OffenceSentenceServeTypePage)
    serveTypePage.radioLabelContains('Concurrent').click()
    serveTypePage.continueButton().click()
    recordAppealPage = childIsStillWithoutAppeal(Page.verifyOnPage(RecordAppealPage))

    recordAppealPage.recordOffenceAppealLink(childChargeUuid).click()
    const selectOffenceAppealOutcomePage = Page.verifyOnPage(SelectOffenceAppealOutcomePage)
    selectOffenceAppealOutcomePage.radioLabelContains('Sentence varied').click()
    selectOffenceAppealOutcomePage.continueButton().click()

    recordAppealPage = Page.verifyOnPage(RecordAppealPage)
    cy.contains('h2', 'Offences with an appeal recorded (2)').should('be.visible')
    recordAppealPage.updatedOffenceRecordAppealLink(childChargeUuid).should('not.exist')
    recordAppealPage.otherOffences().should('not.contain', 'PS90037')
  })
})
