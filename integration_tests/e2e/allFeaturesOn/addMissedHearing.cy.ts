import Page from '../../pages/page'
import CourtCaseDetailsPage from '../../pages/courtCaseDetailsPage'
import CourtCaseTaskListPage from '../../pages/courtCaseTaskListPage'
import CourtCaseOverallCaseOutcomePage from '../../pages/courtCaseOverallCaseOutcomePage'
import CourtCaseSelectReferencePage from '../../pages/courtCaseSelectReferencePage'
import CourtCaseWarrantDatePage from '../../pages/courtCaseWarrantDatePage'
import CourtCaseSelectCourtNamePage from '../../pages/courtCaseSelectCourtNamePage'
import CourtCaseCheckAnswersPage from '../../pages/courtCaseCheckAnswersPage'
import SelectMissedHearingOffencesPage from '../../pages/selectMissedHearingOffencesPage'
import OffenceReviewOffencesPage from '../../pages/offenceReviewOffencesPage'
import OffenceUpdateOutcomePage from '../../pages/offenceUpdateOutcomePage'

context('Add missed hearing', () => {
  const courtCaseUuid = '83517113-5c14-4628-9133-1e3cb12e31fa'
  const firstAppearance = {
    appearanceUuid: '3fa85f64-5717-4562-b3fc-2c963f66afa6',
    appearanceDate: '2025-07-10',
    courtCode: 'STHHPM',
    warrantType: 'NON_SENTENCING',
    courtCaseReference: '1234567',
    outcome: { outcomeUuid: '1', outcomeName: 'Remanded in custody' },
    charges: [
      {
        chargeUuid: '11111111-1111-4111-8111-111111111111',
        offenceCode: 'PS90037',
        offenceStartDate: '2025-01-02',
        outcome: { outcomeUuid: '1', outcomeName: 'Remanded in custody', dispositionCode: 'INTERIM' },
      },
    ],
    source: 'DPS',
    deleteStatus: 'SUPPORTED',
    documents: [],
    periodLengths: [],
  }
  const secondAppearance = {
    ...firstAppearance,
    appearanceUuid: '6fa85f64-5717-4562-b3fc-2c963f66afa7',
    appearanceDate: '2025-07-21',
    charges: [
      {
        ...firstAppearance.charges[0],
        chargeUuid: '22111111-1111-4111-8111-111111111111',
        offenceStartDate: '2025-01-01',
      },
    ],
  }

  beforeEach(() => {
    cy.task('reset')
    cy.task('happyPathStubs')
    cy.task('stubGetOffencesByCodes', {})
    cy.task('stubGetCourtsByIds')
    cy.task('stubGetCourtById', { courtId: 'STHHPM', courtName: 'Southampton Magistrate Court' })
    cy.task('stubGetCourtById', { courtId: 'ACCRYC', courtName: 'Accrington Youth Court' })
    cy.task('stubGetCourtCaseDetails', { courtCaseUuid, appearances: [firstAppearance, secondAppearance] })
    cy.task('stubGetLatestCourtAppearance', { courtCaseUuid })
    cy.task('stubGetAllAppearanceOutcomes')
    cy.task('stubGetOffenceByCode', {})
    cy.task('stubGetAllChargeOutcomes', [
      { outcomeUuid: '1', outcomeName: 'Remanded in custody', outcomeType: 'REMAND' },
      { outcomeUuid: '66032e17-977a-40f9-b634-1bc2b45e874d', outcomeName: 'Lie on file', outcomeType: 'NON_CUSTODIAL' },
    ])
    cy.task('stubGetChargeOutcomesByIds', [
      { outcomeUuid: '1', outcomeName: 'Remanded in custody', outcomeType: 'REMAND' },
      { outcomeUuid: '66032e17-977a-40f9-b634-1bc2b45e874d', outcomeName: 'Lie on file', outcomeType: 'NON_CUSTODIAL' },
    ])
    cy.task('stubGetLatestOffenceDate', { courtCaseUuid })
    cy.task('stubGetCourtCaseValidationDates', {
      courtCaseUuid,
      latestRemandAppearanceDate: secondAppearance.appearanceDate,
    })
    cy.signIn()
    cy.visit(`/person/A1234AB/edit-court-case/${courtCaseUuid}/details`)
  })

  it('should start a new hearing on the task list without reusing an existing appearance', () => {
    const detailsPage = Page.verifyOnPageTitle(CourtCaseDetailsPage, 'Hearings for 1234567 at')
    detailsPage
      .addMissedHearingButton()
      .should('contain.text', 'Add missed hearing')
      .and('have.attr', 'href')
      .and('match', /\/add-court-appearance\/[0-9a-f-]{36}\/missed-hearing\/new-journey$/)
      .and('not.contain', firstAppearance.appearanceUuid)

    detailsPage.addMissedHearingButton().click()

    const courtCaseTaskListPage = Page.verifyOnPageTitle(CourtCaseTaskListPage, 'Add a hearing to a court case')
    courtCaseTaskListPage
      .taskList()
      .getTaskList()
      .should('deep.equal', [
        {
          name: 'Add hearing information',
          status: 'Incomplete',
        },
        {
          name: 'Review offences',
          status: 'Cannot start yet',
        },
        {
          name: 'Upload court documents',
          status: 'Cannot start yet',
        },
      ])

    courtCaseTaskListPage.continueButton().should('be.disabled')
  })

  it('should complete hearing information starting from the overall case outcome set as Remanded in custody', () => {
    Page.verifyOnPageTitle(CourtCaseDetailsPage, 'Hearings for 1234567 at').addMissedHearingButton().click()

    const taskListPage = Page.verifyOnPageTitle(CourtCaseTaskListPage, 'Add a hearing to a court case')
    taskListPage
      .hearingInformationLink()
      .should('have.attr', 'href')
      .and('match', /\/overall-case-outcome\?backTo=taskList$/)
    taskListPage.hearingInformationLink().click()

    const outcomePage = Page.verifyOnPageTitle(CourtCaseOverallCaseOutcomePage, 'Select the overall case outcome')
    outcomePage.radioLabelContains('Remanded in custody').click()
    outcomePage.continueButton().click()

    const referencePage = Page.verifyOnPageTitle(CourtCaseSelectReferencePage, 'C894623')
    referencePage
      .backLink()
      .should('have.attr', 'href')
      .and('match', /\/overall-case-outcome\?backTo=taskList$/)
    referencePage.radioLabelSelector('true').click()
    referencePage.continueButton().click()

    const warrantDatePage = Page.verifyOnPageTitle(CourtCaseWarrantDatePage, 'warrant')
    warrantDatePage.dayDateInput('warrantDate').type('15')
    warrantDatePage.monthDateInput('warrantDate').type('7')
    warrantDatePage.yearDateInput('warrantDate').type('2025')
    warrantDatePage.continueButton().click()

    const courtPage = Page.verifyOnPageTitle(CourtCaseSelectCourtNamePage, 'Was the hearing at Accrington Youth Court?')
    courtPage.radioLabelSelector('true').click()
    courtPage.continueButton().click()

    const checkAnswersPage = Page.verifyOnPage(CourtCaseCheckAnswersPage)
    checkAnswersPage.summaryList().getSummaryList().should('deep.equal', {
      'Case reference': 'C894623',
      'Warrant date': '15/07/2025',
      'Court name': 'Accrington Youth Court',
      'Overall case outcome': 'Remanded in custody',
    })
    checkAnswersPage.continueButton().click()

    const completedTaskListPage = Page.verifyOnPageTitle(CourtCaseTaskListPage, 'Add a hearing to a court case')
    completedTaskListPage.nextCourtAppearanceLink().should('not.exist')

    completedTaskListPage.reviewOffencesLink().click()
    const selectOffencesPage = Page.verifyOnPage(SelectMissedHearingOffencesPage)
    selectOffencesPage.noHearing().should('not.exist')
    cy.contains('legend', 'Southampton Magistrate Court on 10/07/2025')
    cy.contains('.govuk-checkboxes__hint', 'Committed on 02/01/2025')
    cy.contains('legend', 'Southampton Magistrate Court on 21/07/2025')
    cy.contains('.govuk-checkboxes__hint', 'Committed on 01/01/2025')
    selectOffencesPage.offenceCheckbox(firstAppearance.charges[0].chargeUuid).check()
    selectOffencesPage.continueButton().click()

    let reviewOffencesPage = Page.verifyOnPage(OffenceReviewOffencesPage)
    cy.contains('legend', 'Have you finished adding offences?')
    cy.contains('label', "Yes, I've finished adding offences")
    cy.contains('label', "No, I'll come back to it later")
    reviewOffencesPage.radioLabelSelector('true').click()
    reviewOffencesPage.continueButton().click()
    reviewOffencesPage = Page.verifyOnPage(OffenceReviewOffencesPage)
    reviewOffencesPage.errorSummary().trimTextContent().should('equal', 'There is a problem Update the offence outcome')

    reviewOffencesPage.updateOutcomeLink(firstAppearance.charges[0].chargeUuid).click()
    const updateOutcomePage = Page.verifyOnPage(OffenceUpdateOutcomePage)
    updateOutcomePage.radioLabelContains('Lie on file').click()
    updateOutcomePage.continueButton().click()

    reviewOffencesPage = Page.verifyOnPage(OffenceReviewOffencesPage)
    reviewOffencesPage.addMultipleCountsLink(firstAppearance.charges[0].chargeUuid).should('exist')
    reviewOffencesPage.radioLabelSelector('true').click()
    reviewOffencesPage.continueButton().click()

    Page.verifyOnPageTitle(CourtCaseTaskListPage, 'Add a hearing to a court case')
      .taskList()
      .getTaskList()
      .should('deep.equal', [
        { name: 'Add hearing information', status: 'Completed' },
        { name: 'Review offences', status: 'Completed' },
        { name: 'Upload court documents', status: 'Optional' },
      ])
  })

  it('should complete hearing information starting from the overall case outcome set as Lie on file', () => {
    Page.verifyOnPageTitle(CourtCaseDetailsPage, 'Hearings for 1234567 at').addMissedHearingButton().click()

    const taskListPage = Page.verifyOnPageTitle(CourtCaseTaskListPage, 'Add a hearing to a court case')
    taskListPage
      .hearingInformationLink()
      .should('have.attr', 'href')
      .and('match', /\/overall-case-outcome\?backTo=taskList$/)
    taskListPage.hearingInformationLink().click()

    const outcomePage = Page.verifyOnPageTitle(CourtCaseOverallCaseOutcomePage, 'Select the overall case outcome')
    outcomePage.radioLabelContains('Lie on file').click()
    outcomePage.continueButton().click()

    const referencePage = Page.verifyOnPageTitle(CourtCaseSelectReferencePage, 'C894623')
    referencePage
      .backLink()
      .should('have.attr', 'href')
      .and('match', /\/overall-case-outcome\?backTo=taskList$/)
    referencePage.radioLabelSelector('true').click()
    referencePage.continueButton().click()

    const hearingDatePage = Page.verifyOnPageTitle(CourtCaseWarrantDatePage, 'hearing')
    hearingDatePage.dayDateInput('warrantDate').type('15')
    hearingDatePage.monthDateInput('warrantDate').type('7')
    hearingDatePage.yearDateInput('warrantDate').type('2025')
    hearingDatePage.continueButton().click()

    const courtPage = Page.verifyOnPageTitle(CourtCaseSelectCourtNamePage, 'Was the hearing at Accrington Youth Court?')
    courtPage.radioLabelSelector('true').click()
    courtPage.continueButton().click()

    const checkAnswersPage = Page.verifyOnPage(CourtCaseCheckAnswersPage)
    checkAnswersPage.summaryList().getSummaryList().should('deep.equal', {
      'Case reference': 'C894623',
      'Hearing date': '15/07/2025',
      'Court name': 'Accrington Youth Court',
      'Overall case outcome': 'Lie on file',
    })
    checkAnswersPage.continueButton().click()

    const completedTaskListPage = Page.verifyOnPageTitle(CourtCaseTaskListPage, 'Add a hearing to a court case')
    completedTaskListPage.nextCourtAppearanceLink().should('not.exist')
  })

  it('should not allow the missed hearing date to be on or after the most recent hearing', () => {
    Page.verifyOnPageTitle(CourtCaseDetailsPage, 'Hearings for 1234567 at').addMissedHearingButton().click()
    Page.verifyOnPageTitle(CourtCaseTaskListPage, 'Add a hearing to a court case').hearingInformationLink().click()

    const outcomePage = Page.verifyOnPageTitle(CourtCaseOverallCaseOutcomePage, 'Select the overall case outcome')
    outcomePage.radioLabelContains('Remanded in custody').click()
    outcomePage.continueButton().click()

    const referencePage = Page.verifyOnPageTitle(CourtCaseSelectReferencePage, 'C894623')
    referencePage.radioLabelSelector('true').click()
    referencePage.continueButton().click()

    let warrantDatePage = Page.verifyOnPageTitle(CourtCaseWarrantDatePage, 'warrant')
    warrantDatePage.dayDateInput('warrantDate').type('21')
    warrantDatePage.monthDateInput('warrantDate').type('7')
    warrantDatePage.yearDateInput('warrantDate').type('2025')
    warrantDatePage.continueButton().click()

    warrantDatePage = Page.verifyOnPageTitle(CourtCaseWarrantDatePage, 'warrant')
    warrantDatePage
      .errorSummary()
      .should('contain.text', 'The missed hearing must not be the most recent hearing on the case')

    warrantDatePage.dayDateInput('warrantDate').clear().type('20')
    warrantDatePage.continueButton().click()

    Page.verifyOnPageTitle(CourtCaseSelectCourtNamePage, 'Was the hearing at Accrington Youth Court?')
  })

  it('should show offences from both the previous and next hearing on the select offences page', () => {
    const previousCharge = {
      ...firstAppearance.charges[0],
      chargeUuid: '22222222-2222-4222-8222-222222222222',
      offenceStartDate: '2023-01-10',
    }
    const previousAppearance = {
      ...firstAppearance,
      appearanceUuid: '4fa85f64-5717-4562-b3fc-2c963f66afa7',
      appearanceDate: '2023-01-10',
      charges: [previousCharge],
    }
    cy.task('stubGetCourtCaseDetails', {
      courtCaseUuid,
      appearances: [firstAppearance, secondAppearance, previousAppearance],
    })
    cy.visit(`/person/A1234AB/edit-court-case/${courtCaseUuid}/details`)
    Page.verifyOnPageTitle(CourtCaseDetailsPage, 'Hearings for 1234567 at').addMissedHearingButton().click()
    Page.verifyOnPageTitle(CourtCaseTaskListPage, 'Add a hearing to a court case').hearingInformationLink().click()

    const outcomePage = Page.verifyOnPageTitle(CourtCaseOverallCaseOutcomePage, 'Select the overall case outcome')
    outcomePage.radioLabelContains('Remanded in custody').click()
    outcomePage.continueButton().click()

    const referencePage = Page.verifyOnPageTitle(CourtCaseSelectReferencePage, 'C894623')
    referencePage.radioLabelSelector('true').click()
    referencePage.continueButton().click()

    const warrantDatePage = Page.verifyOnPageTitle(CourtCaseWarrantDatePage, 'warrant')
    warrantDatePage.dayDateInput('warrantDate').type('13')
    warrantDatePage.monthDateInput('warrantDate').type('5')
    warrantDatePage.yearDateInput('warrantDate').type('2025')
    warrantDatePage.continueButton().click()

    const courtPage = Page.verifyOnPageTitle(CourtCaseSelectCourtNamePage, 'Was the hearing at Accrington Youth Court?')
    courtPage.radioLabelSelector('true').click()
    courtPage.continueButton().click()

    Page.verifyOnPage(CourtCaseCheckAnswersPage).continueButton().click()
    Page.verifyOnPageTitle(CourtCaseTaskListPage, 'Add a hearing to a court case').reviewOffencesLink().click()

    const selectOffencesPage = Page.verifyOnPage(SelectMissedHearingOffencesPage)
    selectOffencesPage.noHearing().should('not.exist')
    cy.contains('legend', 'Southampton Magistrate Court on 10/01/2023')
    cy.contains('legend', 'Southampton Magistrate Court on 10/07/2025')
    selectOffencesPage.offenceCheckbox(previousCharge.chargeUuid).check()
    selectOffencesPage.offenceCheckbox(firstAppearance.charges[0].chargeUuid).check()
    selectOffencesPage.continueButton().click()

    const reviewPage = Page.verifyOnPage(OffenceReviewOffencesPage)
    reviewPage.updateOutcomeLink(previousCharge.chargeUuid).should('exist')
    reviewPage.updateOutcomeLink(firstAppearance.charges[0].chargeUuid).should('exist')
  })

  it('should allow a missed hearing date before the offence dates of a later hearing', () => {
    const hearing1 = {
      ...firstAppearance,
      appearanceUuid: '5fa85f64-5717-4562-b3fc-2c963f66afa8',
      appearanceDate: '2026-01-01',
      charges: [
        {
          ...firstAppearance.charges[0],
          chargeUuid: 'e1c8b395-fee8-48a1-b8da-e68216fa7c11',
          offenceStartDate: '2026-01-01',
        },
      ],
    }
    const hearing3 = {
      ...firstAppearance,
      appearanceUuid: '6fa85f64-5717-4562-b3fc-2c963f66afa9',
      appearanceDate: '2026-03-01',
      charges: [
        { ...hearing1.charges[0], chargeUuid: '361721cd-9dd5-4128-b72f-d57337f7b340' },
        {
          ...firstAppearance.charges[0],
          chargeUuid: '827b3acd-59d1-4b50-8a66-6eb2709442be',
          offenceStartDate: '2026-03-01',
        },
      ],
    }
    cy.task('stubGetCourtCaseDetails', { courtCaseUuid, appearances: [hearing3, hearing1] })
    cy.task('stubGetCourtCaseValidationDates', {
      courtCaseUuid,
      offenceDate: '2026-03-01',
      latestRemandAppearanceDate: '2026-03-01',
    })
    cy.visit(`/person/A1234AB/edit-court-case/${courtCaseUuid}/details`)
    Page.verifyOnPageTitle(CourtCaseDetailsPage, 'Hearings for 1234567 at').addMissedHearingButton().click()
    Page.verifyOnPageTitle(CourtCaseTaskListPage, 'Add a hearing to a court case').hearingInformationLink().click()

    const outcomePage = Page.verifyOnPageTitle(CourtCaseOverallCaseOutcomePage, 'Select the overall case outcome')
    outcomePage.radioLabelContains('Remanded in custody').click()
    outcomePage.continueButton().click()

    const referencePage = Page.verifyOnPageTitle(CourtCaseSelectReferencePage, 'C894623')
    referencePage.radioLabelSelector('true').click()
    referencePage.continueButton().click()

    const warrantDatePage = Page.verifyOnPageTitle(CourtCaseWarrantDatePage, 'warrant')
    warrantDatePage.dayDateInput('warrantDate').type('1')
    warrantDatePage.monthDateInput('warrantDate').type('2')
    warrantDatePage.yearDateInput('warrantDate').type('2026')
    warrantDatePage.continueButton().click()

    Page.verifyOnPageTitle(CourtCaseSelectCourtNamePage, 'Was the hearing at Accrington Youth Court?')
  })

  it('should show no hearing available when there are no hearings to select', () => {
    cy.task('stubGetCourtCaseDetails', { courtCaseUuid, appearances: [] })
    cy.task('stubGetCourtCaseValidationDates', { courtCaseUuid, latestRemandAppearanceDate: null })
    cy.visit(`/person/A1234AB/edit-court-case/${courtCaseUuid}/details`)
    Page.verifyOnPageTitle(CourtCaseDetailsPage, 'Hearings').addMissedHearingButton().click()
    Page.verifyOnPageTitle(CourtCaseTaskListPage, 'Add a hearing to a court case').hearingInformationLink().click()

    const outcomePage = Page.verifyOnPageTitle(CourtCaseOverallCaseOutcomePage, 'Select the overall case outcome')
    outcomePage.radioLabelContains('Remanded in custody').click()
    outcomePage.continueButton().click()

    const referencePage = Page.verifyOnPageTitle(CourtCaseSelectReferencePage, 'C894623')
    referencePage.radioLabelSelector('true').click()
    referencePage.continueButton().click()

    const warrantDatePage = Page.verifyOnPageTitle(CourtCaseWarrantDatePage, 'warrant')
    warrantDatePage.dayDateInput('warrantDate').type('13')
    warrantDatePage.monthDateInput('warrantDate').type('5')
    warrantDatePage.yearDateInput('warrantDate').type('2023')
    warrantDatePage.continueButton().click()

    const courtPage = Page.verifyOnPageTitle(CourtCaseSelectCourtNamePage, 'Was the hearing at Accrington Youth Court?')
    courtPage.radioLabelSelector('true').click()
    courtPage.continueButton().click()

    Page.verifyOnPage(CourtCaseCheckAnswersPage).continueButton().click()
    Page.verifyOnPageTitle(CourtCaseTaskListPage, 'Add a hearing to a court case').reviewOffencesLink().click()

    const selectOffencesPage = Page.verifyOnPage(SelectMissedHearingOffencesPage)
    selectOffencesPage.noHearing().should('contain.text', 'No hearing available to select offences from')
    cy.get('.govuk-checkboxes__input').should('not.exist')
  })

  it('should hide offences that have a start date after the warrant date of the hearing being added', () => {
    const hearing1 = {
      ...firstAppearance,
    }
    const hearing2 = {
      ...secondAppearance,
      charges: [
        {
          ...firstAppearance.charges[0],
          chargeUuid: '22111111-1111-4111-8111-111111111111',
          offenceStartDate: '2025-07-16',
        },
      ],
    }
    cy.task('stubGetCourtCaseDetails', { courtCaseUuid, appearances: [hearing1, hearing2] })
    Page.verifyOnPageTitle(CourtCaseDetailsPage, 'Hearings for 1234567 at').addMissedHearingButton().click()

    const taskListPage = Page.verifyOnPageTitle(CourtCaseTaskListPage, 'Add a hearing to a court case')
    taskListPage
      .hearingInformationLink()
      .should('have.attr', 'href')
      .and('match', /\/overall-case-outcome\?backTo=taskList$/)
    taskListPage.hearingInformationLink().click()

    const outcomePage = Page.verifyOnPageTitle(CourtCaseOverallCaseOutcomePage, 'Select the overall case outcome')
    outcomePage.radioLabelContains('Remanded in custody').click()
    outcomePage.continueButton().click()

    const referencePage = Page.verifyOnPageTitle(CourtCaseSelectReferencePage, 'C894623')
    referencePage
      .backLink()
      .should('have.attr', 'href')
      .and('match', /\/overall-case-outcome\?backTo=taskList$/)
    referencePage.radioLabelSelector('true').click()
    referencePage.continueButton().click()

    const warrantDatePage = Page.verifyOnPageTitle(CourtCaseWarrantDatePage, 'warrant')
    warrantDatePage.dayDateInput('warrantDate').type('15')
    warrantDatePage.monthDateInput('warrantDate').type('7')
    warrantDatePage.yearDateInput('warrantDate').type('2025')
    warrantDatePage.continueButton().click()

    const courtPage = Page.verifyOnPageTitle(CourtCaseSelectCourtNamePage, 'Was the hearing at Accrington Youth Court?')
    courtPage.radioLabelSelector('true').click()
    courtPage.continueButton().click()

    const checkAnswersPage = Page.verifyOnPage(CourtCaseCheckAnswersPage)
    checkAnswersPage.summaryList().getSummaryList().should('deep.equal', {
      'Case reference': 'C894623',
      'Warrant date': '15/07/2025',
      'Court name': 'Accrington Youth Court',
      'Overall case outcome': 'Remanded in custody',
    })
    checkAnswersPage.continueButton().click()

    const completedTaskListPage = Page.verifyOnPageTitle(CourtCaseTaskListPage, 'Add a hearing to a court case')
    completedTaskListPage.nextCourtAppearanceLink().should('not.exist')

    completedTaskListPage.reviewOffencesLink().click()
    const selectOffencesPage = Page.verifyOnPage(SelectMissedHearingOffencesPage)
    selectOffencesPage.noHearing().should('not.exist')
    cy.contains('legend', 'Southampton Magistrate Court on 10/07/2025')
    cy.contains('.govuk-checkboxes__hint', 'Committed on 02/01/2025')
    cy.contains('legend', 'Southampton Magistrate Court on 21/07/2025').should('not.exist')
    cy.contains('.govuk-checkboxes__hint', 'Committed on 16/07/2025').should('not.exist')
  })
})
