import Page from '../../pages/page'
import StartPage from '../../pages/startPage'
import ReceivedCustodialSentencePage from '../../pages/receivedCustodialSentencePage'
import OffenceUpdateOffenceOutcomesPage from '../../pages/offenceUpdateOffenceOutcomesPage'
import OffenceBulkOffenceToBeUpdatedPage from '../../pages/offenceBulkOffenceToBeUpdatedPage'
import OffenceUpdateOutcomePage from '../../pages/offenceUpdateOutcomePage'
import OffenceWhichOffencesOutcomeAppliesToPage from '../../pages/offenceWhichOffencesOutcomeAppliesToPage'
import OffenceCountNumberPage from '../../pages/offenceCountNumberPage'

context('Apply outcome to multiple offences feature flag', () => {
  const courtCaseUuid = '3fa85f64-5717-4562-b3fc-2c963f66afa6'
  const chargeUuid = '71bb9f7e-971c-4c34-9a33-43478baee74f'
  const secondChargeUuid = '82cc9f7e-971c-4c34-9a33-43478baee750'
  const thirdChargeUuid = '93dd9f7e-971c-4c34-9a33-43478baee751'
  const appearanceUrl = `/person/A1234AB/edit-court-case/${courtCaseUuid}/add-court-appearance/2`

  const openUpdateOffenceOutcomes = () => {
    cy.visit('/person/A1234AB')
    Page.verifyOnPage(StartPage).addAppearanceLink(courtCaseUuid).click()
    const receivedCustodialSentencePage = Page.verifyOnPage(ReceivedCustodialSentencePage)
    receivedCustodialSentencePage.radioLabelSelector('true').click()
    receivedCustodialSentencePage.continueButton().click()

    cy.visit(`${appearanceUrl}/update-offence-outcomes`)
  }

  beforeEach(() => {
    cy.task('happyPathStubs')
    cy.task('stubSearchCourtCases', {})
    cy.task('stubGetCourtsByIds')
    cy.task('stubGetOffencesByCodes', {})
    cy.task('stubGetOffenceByCode', {})
    cy.task('stubGetAllChargeOutcomes')
    cy.task('stubGetChargeOutcomesByIds', [
      {
        outcomeUuid: '85ffc6bf-6a2c-4f2b-8db8-5b466b602537',
        outcomeName: 'Remanded in custody',
        outcomeType: 'REMAND',
      },
    ])
    cy.signIn()
  })

  context('with more than one offence and no updated outcomes', () => {
    beforeEach(() => {
      cy.task('stubGetLatestCourtAppearanceWithMultipleOffences', {
        offenceCode: 'TH68010',
        firstOffenceValue: 99.9,
        includeThirdOffence: true,
      })
      cy.task('stubGetOffencesByCodes', { offenceCode: 'TH68010', offenceDescription: 'A theft offence' })
      cy.task('stubGetOffenceByCode', { offenceCode: 'TH68010', offenceDescription: 'A theft offence' })
      openUpdateOffenceOutcomes()
      const updateOffenceOutcomesPage = Page.verifyOnPage(OffenceUpdateOffenceOutcomesPage)
      cy.contains('h2', 'Offences with updated outcomes (0)').should('be.visible')
      updateOffenceOutcomesPage.updateOutcomeLink(secondChargeUuid).should('be.visible')
      updateOffenceOutcomesPage.updateOutcomeLink(chargeUuid).click()
    })

    it('opens the multiple-offence question with Yes and No options', () => {
      cy.location('pathname').should('eq', `${appearanceUrl}/offences/${chargeUuid}/outcome-to-multiple-offences`)
      const questionPage = Page.verifyOnPage(OffenceBulkOffenceToBeUpdatedPage)
      questionPage.radioLabelSelector('true').should('contain.text', 'Yes')
      questionPage.radioLabelSelector('false').should('contain.text', 'No')
    })

    it('stays on the flag-on question URL when the form is submitted without a selection', () => {
      Page.verifyOnPage(OffenceBulkOffenceToBeUpdatedPage).continueButton().click()

      cy.location('pathname').should('eq', `${appearanceUrl}/offences/${chargeUuid}/outcome-to-multiple-offences`)
      cy.location('search').should('eq', '?backTo=updateOffenceOutcomes')
      const questionPage = Page.verifyOnPage(OffenceBulkOffenceToBeUpdatedPage)
      questionPage
        .errorSummary()
        .should('contain', 'There is a problem')
        .and('contain', 'Select whether or not the outcome applies to more than one offence')
      questionPage
        .radioSelector('true')
        .closest('.govuk-form-group--error')
        .should('contain', 'Select whether or not the outcome applies to more than one offence')
        .find('input[type="radio"]')
        .should('have.length', 2)
    })

    it('opens offence selection when Yes is selected', () => {
      const questionPage = Page.verifyOnPage(OffenceBulkOffenceToBeUpdatedPage)
      questionPage.radioLabelSelector('true').click()
      questionPage.continueButton().click()

      const offencesPage = Page.verifyOnPage(OffenceWhichOffencesOutcomeAppliesToPage)
      offencesPage
        .checkboxSelector(chargeUuid)
        .should('be.checked')
        .and('be.disabled')
        .parent()
        .should('contain', 'TH68010 - A theft offence')
        .and('contain', 'Value - £99.90')
      offencesPage
        .checkboxSelector(secondChargeUuid)
        .should('not.be.checked')
        .and('be.enabled')
        .parent()
        .should('contain', 'TH68010 - A theft offence')
        .and('not.contain', 'Value -')
      cy.get('input[type="hidden"][name="offenceChargeUuids"]').should('have.value', chargeUuid)
      offencesPage
        .backLink()
        .should(
          'have.attr',
          'href',
          `${appearanceUrl}/offences/${chargeUuid}/outcome-to-multiple-offences?backTo=updateOffenceOutcomes`,
        )
    })

    it('opens the individual outcome page when No is selected', () => {
      const questionPage = Page.verifyOnPage(OffenceBulkOffenceToBeUpdatedPage)
      questionPage.radioLabelSelector('false').click()
      questionPage.continueButton().click()

      const outcomePage = Page.verifyOnPage(OffenceUpdateOutcomePage)
      cy.location('pathname').should('eq', `${appearanceUrl}/offences/${chargeUuid}/update-offence-outcome`)
      outcomePage
        .backLink()
        .should(
          'have.attr',
          'href',
          `${appearanceUrl}/offences/${chargeUuid}/outcome-to-multiple-offences?backTo=updateOffenceOutcomes`,
        )
    })

    it('shows the existing outcome options without an offence hint for multiple offences', () => {
      cy.task('stubGetAllChargeOutcomes', [
        {
          outcomeUuid: '63920fee-e43a-45ff-a92d-4679f1af2527',
          outcomeName: 'Imprisonment',
          outcomeType: 'SENTENCING',
          displayOrder: 10,
          status: 'ACTIVE',
        },
        {
          outcomeUuid: '93920fee-e43a-45ff-a92d-4679f1af2528',
          outcomeName: 'Detention in a young offender institution',
          outcomeType: 'SENTENCING',
          displayOrder: 20,
          status: 'ACTIVE',
        },
      ])
      const expectedOptions = [
        { label: 'Imprisonment', checked: false },
        { label: 'Detention in a young offender institution', checked: false },
      ]

      const questionPage = Page.verifyOnPage(OffenceBulkOffenceToBeUpdatedPage)
      questionPage.radioLabelSelector('false').click()
      questionPage.continueButton().click()
      const singleOutcomePage = Page.verifyOnPage(OffenceUpdateOutcomePage)
      singleOutcomePage.offenceHint().should('contain', 'TH68010 - A theft offence')
      singleOutcomePage.radios().getRadioOptions().should('deep.equal', expectedOptions)

      singleOutcomePage.backLink().click()
      Page.verifyOnPage(OffenceBulkOffenceToBeUpdatedPage).radioLabelSelector('true').click()
      questionPage.continueButton().click()
      const offencesPage = Page.verifyOnPage(OffenceWhichOffencesOutcomeAppliesToPage)
      offencesPage.checkboxLabelSelector(secondChargeUuid).click()
      offencesPage.continueButton().click()

      const multipleOutcomePage = Page.verifyOnPageTitle(
        OffenceUpdateOutcomePage,
        'What is the new outcome for these offences?',
      )
      multipleOutcomePage.offenceHint().should('not.exist')
      multipleOutcomePage.radios().getRadioOptions().should('deep.equal', expectedOptions)
    })

    it('retains additional offence selections when returning from the plural outcome page', () => {
      const questionPage = Page.verifyOnPage(OffenceBulkOffenceToBeUpdatedPage)
      questionPage.radioLabelSelector('true').click()
      questionPage.continueButton().click()

      const offencesPage = Page.verifyOnPage(OffenceWhichOffencesOutcomeAppliesToPage)
      offencesPage.checkboxLabelSelector(secondChargeUuid).click()
      offencesPage.continueButton().click()

      let outcomePage = Page.verifyOnPageTitle(OffenceUpdateOutcomePage, 'What is the new outcome for these offences?')
      outcomePage.backLink().click()
      Page.verifyOnPage(OffenceWhichOffencesOutcomeAppliesToPage)
      offencesPage.checkboxSelector(chargeUuid).should('be.checked').and('be.disabled')
      offencesPage.checkboxSelector(secondChargeUuid).should('be.checked')
      offencesPage.checkboxSelector(thirdChargeUuid).should('not.be.checked')

      offencesPage.checkboxLabelSelector(thirdChargeUuid).click()
      offencesPage.continueButton().click()
      outcomePage = Page.verifyOnPageTitle(OffenceUpdateOutcomePage, 'What is the new outcome for these offences?')
      outcomePage.backLink().click()
      Page.verifyOnPage(OffenceWhichOffencesOutcomeAppliesToPage)
      offencesPage.checkboxSelector(chargeUuid).should('be.checked').and('be.disabled')
      offencesPage.checkboxSelector(secondChargeUuid).should('be.checked')
      offencesPage.checkboxSelector(thirdChargeUuid).should('be.checked')
    })

    it('applies the selected outcome only to the selected offences', () => {
      cy.task('stubGetChargeOutcomeById', {
        outcomeUuid: '63920fee-e43a-45ff-a92d-4679f1af2527',
        outcomeName: 'Imprisonment',
        outcomeType: 'SENTENCING',
      })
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
      const questionPage = Page.verifyOnPage(OffenceBulkOffenceToBeUpdatedPage)
      questionPage.radioLabelSelector('true').click()
      questionPage.continueButton().click()
      const offencesPage = Page.verifyOnPage(OffenceWhichOffencesOutcomeAppliesToPage)
      offencesPage.checkboxLabelSelector(secondChargeUuid).click()
      offencesPage.continueButton().click()

      const outcomePage = Page.verifyOnPageTitle(
        OffenceUpdateOutcomePage,
        'What is the new outcome for these offences?',
      )
      outcomePage.radioLabelContains('Imprisonment').click()
      outcomePage.continueButton().click()

      Page.verifyOnPage(OffenceUpdateOffenceOutcomesPage)
      cy.contains('h2', 'Offences with updated outcomes (0)').should('be.visible')
      cy.contains('h2', 'Offences with outcomes that need updating (3)').should('be.visible')
      ;[chargeUuid, secondChargeUuid].forEach(uuid => {
        cy.get(`[data-qa="offencesNeedUpdating"]`)
          .find(`[data-qa="update-sentence-link-${uuid}"]`)
          .should('be.visible')
          .and('contain', 'Update sentence')
          .closest('.offence-card')
          .should('contain', 'Imprisonment')
          .find(`[data-qa="update-outcome-link-${uuid}"]`)
          .should('not.exist')
      })
      Page.verifyOnPage(OffenceUpdateOffenceOutcomesPage)
        .updateOutcomeLink(thirdChargeUuid)
        .should('be.visible')
        .closest('.offence-card')
        .should('not.contain', 'Imprisonment')
        .find(`[data-qa="update-sentence-link-${thirdChargeUuid}"]`)
        .should('not.exist')

      cy.reload()
      cy.get(`[data-qa="update-sentence-link-${secondChargeUuid}"]`).click()
      Page.verifyOnPage(OffenceCountNumberPage)
      cy.location('pathname').should('eq', `${appearanceUrl}/offences/${secondChargeUuid}/count-number`)
    })

    it('does not apply an outcome when none is selected', () => {
      const questionPage = Page.verifyOnPage(OffenceBulkOffenceToBeUpdatedPage)
      questionPage.radioLabelSelector('true').click()
      questionPage.continueButton().click()
      const offencesPage = Page.verifyOnPage(OffenceWhichOffencesOutcomeAppliesToPage)
      offencesPage.checkboxLabelSelector(secondChargeUuid).click()
      offencesPage.continueButton().click()

      const outcomePage = Page.verifyOnPageTitle(
        OffenceUpdateOutcomePage,
        'What is the new outcome for these offences?',
      )
      outcomePage.continueButton().click()
      outcomePage.errorSummary().should('contain', 'You must select the new outcome for this offence')
      outcomePage.backLink().click()
      Page.verifyOnPage(OffenceWhichOffencesOutcomeAppliesToPage)
      offencesPage.checkboxSelector(chargeUuid).should('be.checked')
      offencesPage.checkboxSelector(secondChargeUuid).should('be.checked')

      cy.visit(`${appearanceUrl}/update-offence-outcomes`)
      cy.contains('h2', 'Offences with updated outcomes (0)').should('be.visible')
    })
  })

  it('opens the individual outcome page directly when there is only one offence', () => {
    cy.task('stubGetLatestCourtAppearance', {})
    openUpdateOffenceOutcomes()

    const updateOffenceOutcomesPage = Page.verifyOnPage(OffenceUpdateOffenceOutcomesPage)
    cy.contains('h2', 'Offences with outcomes that need updating (1)').should('be.visible')
    updateOffenceOutcomesPage.updateOutcomeLink(chargeUuid).click()

    Page.verifyOnPage(OffenceUpdateOutcomePage)
    cy.location('pathname').should('eq', `${appearanceUrl}/offences/${chargeUuid}/update-offence-outcome`)
  })
})
