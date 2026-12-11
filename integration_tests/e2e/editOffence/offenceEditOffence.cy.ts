import CourtCaseHearingDetailsPage from '../../pages/courtCaseHearingDetailsPage'
import CourtCaseWarrantDatePage from '../../pages/courtCaseWarrantDatePage'
import ReceivedCustodialSentencePage from '../../pages/receivedCustodialSentencePage'
import OffenceCheckOffenceAnswersPage from '../../pages/offenceCheckOffenceAnswersPage'
import OffenceCountNumberPage from '../../pages/offenceCountNumberPage'
import OffenceEditOffencePage from '../../pages/offenceEditOffencePage'
import OffenceOffenceCodePage from '../../pages/offenceOffenceCodePage'
import OffenceOffenceDatePage from '../../pages/offenceOffenceDatePage'
import OffencePeriodLengthPage from '../../pages/offencePeriodLengthPage'
import OffenceSentenceServeTypePage from '../../pages/offenceSentenceServeTypePage'
import OffenceSentenceTypePage from '../../pages/offenceSentenceTypePage'
import SentenceSentenceConsecutiveToPage from '../../pages/sentenceSentenceConsecutiveToPage'
import Page from '../../pages/page'
import OffenceConvictionDatePage from '../../pages/offenceConvictionDatePage'
import StartPage from '../../pages/startPage'
import CourtCaseOverallSentenceLengthPage from '../../pages/courtCaseOverallSentenceLengthPage'
import OffenceUpdateOffenceOutcomesPage from '../../pages/offenceUpdateOffenceOutcomesPage'
import SentenceIsSentenceConsecutiveToPage from '../../pages/sentenceIsSentenceConsecutiveToPage'
import OffenceFineAmountPage from '../../pages/offenceFineAmountPage'
import OffenceUpdateOutcomePage from '../../pages/offenceUpdateOutcomePage'
import SentencingCorrectManyPeriodLengthPage from '../../pages/sentencingCorrectManyPeriodLengthPage'
import SentencingCorrectManyPeriodLengthInterruptPage from '../../pages/sentencingCorrectManyPeriodLengthInterruptPage'
import CourtCaseOverallCaseOutcomePage from '../../pages/courtCaseOverallCaseOutcomePage'
import AggravatingFactorsSelectWhichAggravatedFactorsApplyPage from '../../pages/aggravatingFactorsSelectWhichAggravatingFactorsApplyPage'
import OffenceOffenceNamePage from '../../pages/offenceOffenceNamePage'

context('Add Offence Edit offence Page', () => {
  let offenceEditOffencePage: OffenceEditOffencePage
  let chargeUuid = ''
  beforeEach(() => {
    cy.task('happyPathStubs')
    cy.task('stubGetOffenceByCode', {})
    cy.task('stubGetOffencesByCodes', {})
    cy.task('stubGetAllChargeOutcomes')
    cy.task('stubGetAllAppearanceOutcomes')
    cy.signIn()
  })

  context('non-sentencing', () => {
    beforeEach(() => {
      cy.task('stubGetChargeOutcomesByIds', [
        {
          outcomeUuid: '85ffc6bf-6a2c-4f2b-8db8-5b466b602537',
          outcomeName: 'Remanded in custody',
          outcomeType: 'REMAND',
        },
      ])
      cy.task('stubGetChargeOutcomeById', {})
      cy.visit('/person/A1234AB/add-court-case/0/add-court-appearance/0/received-custodial-sentence')
      const receivedCustodialSentencePage = Page.verifyOnPage(ReceivedCustodialSentencePage)
      receivedCustodialSentencePage.radioLabelSelector('false').click()
      receivedCustodialSentencePage.continueButton().click()
      cy.visit('/person/A1234AB/add-court-case/0/add-court-appearance/0/overall-case-outcome')
      const courtCaseOverallCaseOutcomePage = Page.verifyOnPageTitle(
        CourtCaseOverallCaseOutcomePage,
        'Select the overall case outcome',
      )
      courtCaseOverallCaseOutcomePage.radioLabelContains('Remanded in custody').click()
      courtCaseOverallCaseOutcomePage.continueButton().click()
      cy.visit('/person/A1234AB/add-court-case/0/add-court-appearance/0/warrant-date')
      const courtCaseWarrantDatePage = Page.verifyOnPageTitle(CourtCaseWarrantDatePage, 'warrant')
      courtCaseWarrantDatePage.dayDateInput('warrantDate').type('13')
      courtCaseWarrantDatePage.monthDateInput('warrantDate').type('5')
      courtCaseWarrantDatePage.yearDateInput('warrantDate').type('2025')
      courtCaseWarrantDatePage.continueButton().click()
      cy.createOffence('A1234AB', '0', '0', '0')
      const offenceCheckOffenceAnswersPage = new OffenceCheckOffenceAnswersPage('You have added 1 offence')

      cy.get('[data-qa^="edit-offence-link-"]')
        .first()
        .then($el => {
          const href = $el.attr('href')
          const match = href?.match(/offences\/([a-f0-9-]+)\//)
          if (match) {
            // eslint-disable-next-line prefer-destructuring
            chargeUuid = match[1]
            offenceCheckOffenceAnswersPage.editOffenceLink(chargeUuid).click()
          }
        })

      offenceEditOffencePage = Page.verifyOnPageTitle(OffenceEditOffencePage, 'offence')
    })

    it('can edit offence date and return to edit page', () => {
      offenceEditOffencePage.editFieldLink(chargeUuid, 'offence-date').click()
      const offenceOffenceDatePage = Page.verifyOnPageTitle(OffenceOffenceDatePage, 'Enter the offence dates')
      offenceOffenceDatePage.dayDateInput('offenceStartDate').should('have.value', '15')
      offenceOffenceDatePage.monthDateInput('offenceStartDate').should('have.value', '7')
      offenceOffenceDatePage.yearDateInput('offenceStartDate').should('have.value', '2023')
      offenceOffenceDatePage.dayDateInput('offenceStartDate').clear().type('1')
      offenceOffenceDatePage.dayDateInput('offenceEndDate').clear().type('25')
      offenceOffenceDatePage.monthDateInput('offenceEndDate').clear().type('7')
      offenceOffenceDatePage.yearDateInput('offenceEndDate').clear().type('2023')
      offenceOffenceDatePage.continueButton().click()
      offenceEditOffencePage = Page.verifyOnPageTitle(OffenceEditOffencePage, 'offence')
      offenceEditOffencePage.summaryList().getSummaryList().should('deep.equal', {
        Offence: 'PS90037 An offence description',
        'Committed on': '01/07/2023 to 25/07/2023',
        Outcome: 'Remanded in custody',
      })
    })

    it('can edit offence and return to edit page', () => {
      offenceEditOffencePage.editFieldLink(chargeUuid, 'offence-code').click()
      cy.task('stubGetOffenceByCode', { offenceCode: 'AB11000', offenceDescription: 'Another offence description' })
      cy.task('stubGetOffencesByCodes', { offenceCode: 'AB11000', offenceDescription: 'Another offence description' })
      const offenceOffenceCodePage = Page.verifyOnPage(OffenceOffenceCodePage)
      offenceOffenceCodePage.input().should('have.value', 'PS90037')
      offenceOffenceCodePage.unknownCodeCheckbox().check()
      offenceOffenceCodePage.continueButton().click()
      const offenceOffenceNamePage = Page.verifyOnPage(OffenceOffenceNamePage)
      offenceOffenceNamePage.autoCompleteInput().type('ab11000')
      offenceOffenceNamePage.continueButton().click()

      offenceEditOffencePage = Page.verifyOnPageTitle(OffenceEditOffencePage, 'offence')
      offenceEditOffencePage.summaryList().getSummaryList().should('deep.equal', {
        Offence: 'AB11000 Another offence description',
        'Committed on': '15/07/2023',
        Outcome: 'Remanded in custody',
      })
    })

    it('caption should not show up for edit offence', () => {
      offenceEditOffencePage
        .captionText()
        .invoke('text')
        .then(text => text.trim())
        .should('equal', '')
    })

    it('can cancel edit and return to check offence answers page', () => {
      offenceEditOffencePage.cancelButton().click()
      Page.verifyOnPageTitle(OffenceCheckOffenceAnswersPage, 'You have added 1 offence')
    })
  })

  context('sentence', () => {
    beforeEach(() => {
      cy.task('stubGetSentenceTypeById', {})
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
      cy.task('stubGetChargeOutcomesByIds', [
        {
          outcomeUuid: '63920fee-e43a-45ff-a92d-4679f1af2527',
          outcomeName: 'Imprisonment',
          outcomeType: 'SENTENCING',
        },
      ])
      cy.task('stubHasLoopInChain')
      cy.visit('/person/A1234AB/add-court-case/0/add-court-appearance/0/received-custodial-sentence')
      const receivedCustodialSentencePage = Page.verifyOnPage(ReceivedCustodialSentencePage)
      receivedCustodialSentencePage.radioLabelSelector('true').click()
      receivedCustodialSentencePage.continueButton().click()
      cy.visit('/person/A1234AB/add-court-case/0/add-court-appearance/0/sentencing/overall-case-outcome')
      const courtCaseOverallCaseOutcomePage = Page.verifyOnPageTitle(
        CourtCaseOverallCaseOutcomePage,
        'Select the overall case outcome',
      )
      courtCaseOverallCaseOutcomePage.radioLabelContains('Imprisonment').click()
      courtCaseOverallCaseOutcomePage.continueButton().click()
      cy.visit('/person/A1234AB/add-court-case/0/add-court-appearance/0/warrant-date')
      const courtCaseWarrantDatePage = Page.verifyOnPageTitle(CourtCaseWarrantDatePage, 'warrant')
      courtCaseWarrantDatePage.dayDateInput('warrantDate').type('13')
      courtCaseWarrantDatePage.monthDateInput('warrantDate').type('5')
      courtCaseWarrantDatePage.yearDateInput('warrantDate').type('2023')
      courtCaseWarrantDatePage.continueButton().click()
      cy.createSentencedOffence('A1234AB', '0', '0', '0')
      const offenceCheckOffenceAnswersPage = new OffenceCheckOffenceAnswersPage('You have added 1 offence')
      cy.get('[data-qa^="edit-offence-link-"]')
        .first()
        .then($el => {
          const href = $el.attr('href')
          const match = href?.match(/offences\/([a-f0-9-]+)\//)
          if (match) {
            // eslint-disable-next-line prefer-destructuring
            chargeUuid = match[1]
            offenceCheckOffenceAnswersPage.editOffenceLink(chargeUuid).click()
          }
        })
      offenceEditOffencePage = Page.verifyOnPageTitle(OffenceEditOffencePage, 'offence')
    })

    it('can edit count number and return to edit page', () => {
      offenceEditOffencePage.editFieldLink(chargeUuid, 'count-number').click()
      const offenceCountNumberPage = Page.verifyOnPage(OffenceCountNumberPage)
      offenceCountNumberPage.radioLabelSelector('true').click()
      offenceCountNumberPage.input().should('have.value', '1')
      offenceCountNumberPage.input().clear().type('5')
      offenceCountNumberPage.continueButton().click()
      offenceEditOffencePage = Page.verifyOnPageTitle(OffenceEditOffencePage, 'offence')
      const expectedSummary: Record<string, string> = {
        'Count number': 'Count 5',
        Offence: 'PS90037 An offence description',
        'Committed on': '12/05/2023',
        Outcome: 'Imprisonment',
        'Conviction date': '13/05/2023',
        'Sentence type': 'SDS (Standard Determinate Sentence)',
        'Sentence length': '4 years 5 months 0 weeks 0 days',
        'Consecutive or concurrent': 'Forthwith',
        'Aggravating factors': 'Add aggravating factors',
        'Judicial findings': 'Add judicial finding of domestic abuse',
      }
      offenceEditOffencePage.summaryList().getSummaryList().should('deep.equal', expectedSummary)
    })

    it('can edit sentence length and return to edit page', () => {
      offenceEditOffencePage.editPeriodLengthLink('A1234AB', 'add', '0', '0', chargeUuid, 'SENTENCE_LENGTH').click()
      const offencePeriodLengthPage = Page.verifyOnPageTitle(OffencePeriodLengthPage, 'sentence length')
      offencePeriodLengthPage.yearsInput().should('have.value', '4')
      offencePeriodLengthPage.yearsInput().clear().type('6')
      offencePeriodLengthPage.monthsInput().should('have.value', '5')
      offencePeriodLengthPage.monthsInput().clear().type('6')
      offencePeriodLengthPage.continueButton().click()
      offenceEditOffencePage = Page.verifyOnPageTitle(OffenceEditOffencePage, 'offence')
      const expectedSummary: Record<string, string> = {
        'Count number': 'Count 1',
        Offence: 'PS90037 An offence description',
        'Committed on': '12/05/2023',
        Outcome: 'Imprisonment',
        'Conviction date': '13/05/2023',
        'Sentence type': 'SDS (Standard Determinate Sentence)',
        'Sentence length': '6 years 6 months 0 weeks 0 days',
        'Consecutive or concurrent': 'Forthwith',
        'Aggravating factors': 'Add aggravating factors',
        'Judicial findings': 'Add judicial finding of domestic abuse',
      }
      offenceEditOffencePage.summaryList().getSummaryList().should('deep.equal', expectedSummary)
    })

    it('can edit sentence serve type and return to edit page', () => {
      offenceEditOffencePage.editFieldLink(chargeUuid, 'sentence-serve-type').click()
      const offenceSentenceServeTypePage = Page.verifyOnPage(OffenceSentenceServeTypePage)
      offenceSentenceServeTypePage.radioSelector('FORTHWITH').should('be.checked')
      offenceSentenceServeTypePage.radioLabelSelector('CONCURRENT').click()
      offenceSentenceServeTypePage.continueButton().click()
      offenceEditOffencePage = Page.verifyOnPageTitle(OffenceEditOffencePage, 'offence')
      const expectedSummary: Record<string, string> = {
        'Count number': 'Count 1',
        Offence: 'PS90037 An offence description',
        'Committed on': '12/05/2023',
        Outcome: 'Imprisonment',
        'Conviction date': '13/05/2023',
        'Sentence type': 'SDS (Standard Determinate Sentence)',
        'Sentence length': '4 years 5 months 0 weeks 0 days',
        'Consecutive or concurrent': 'Concurrent',
        'Aggravating factors': 'Add aggravating factors',
        'Judicial findings': 'Add judicial finding of domestic abuse',
      }
      offenceEditOffencePage.summaryList().getSummaryList().should('deep.equal', expectedSummary)
    })

    it('can edit sentence type and return to edit page', () => {
      cy.task('stubGetSentenceTypeById', {
        sentenceTypeUuid: 'bc929dc9-019c-4acc-8fd9-9f9682ebbd72',
        description: 'EDS (Extended Determinate Sentence)',
        classification: 'EXTENDED',
      })
      offenceEditOffencePage.editFieldLink(chargeUuid, 'sentence-type').click()
      const offenceSentenceTypePage = Page.verifyOnPage(OffenceSentenceTypePage)
      offenceSentenceTypePage.radioSelector('467e2fa8-fce1-41a4-8110-b378c727eed3|STANDARD').should('be.checked')
      offenceSentenceTypePage.radioLabelContains('EDS (Extended Determinate Sentence)').click()
      offenceSentenceTypePage.continueButton().click()
      let offencePeriodLengthPage = Page.verifyOnPageTitle(OffencePeriodLengthPage, 'custodial term')
      offencePeriodLengthPage.yearsInput().type('4')
      offencePeriodLengthPage.monthsInput().type('4')
      offencePeriodLengthPage.continueButton().click()
      offencePeriodLengthPage = Page.verifyOnPageTitle(OffencePeriodLengthPage, 'licence period')
      offencePeriodLengthPage.yearsInput().type('2')
      offencePeriodLengthPage.monthsInput().type('2')
      offencePeriodLengthPage.continueButton().click()
      offenceEditOffencePage = Page.verifyOnPageTitle(OffenceEditOffencePage, 'offence')
      const expectedSummary: Record<string, string> = {
        'Count number': 'Count 1',
        Offence: 'PS90037 An offence description',
        'Committed on': '12/05/2023',
        Outcome: 'Imprisonment',
        'Conviction date': '13/05/2023',
        'Sentence type': 'EDS (Extended Determinate Sentence)',
        'Custodial term': '4 years 4 months 0 weeks 0 days',
        'Licence period': '2 years 2 months 0 weeks 0 days',
        'Consecutive or concurrent': 'Forthwith',
        'Aggravating factors': 'Add aggravating factors',
        'Judicial findings': 'Add judicial finding of domestic abuse',
      }
      offenceEditOffencePage.summaryList().getSummaryList().should('deep.equal', expectedSummary)
    })

    it('can edit consecutive to and return to edit page', () => {
      cy.task('stubGetSentencesToChainTo', { beforeOrOnAppearanceDate: '2023-05-13' })
      cy.task('stubGetCourtsByIds')
      cy.task('stubGetOffencesByCodes', {})
      cy.task('stubGetConsecutiveToDetails', { sentenceUuids: ['328fa693-3f99-46bf-9a94-d8578dc399af'] })
      offenceEditOffencePage.editFieldLink(chargeUuid, 'sentence-serve-type').click()
      const offenceSentenceServeTypePage = Page.verifyOnPage(OffenceSentenceServeTypePage)
      offenceSentenceServeTypePage.radioSelector('FORTHWITH').should('be.checked')
      offenceSentenceServeTypePage.radioLabelSelector('CONSECUTIVE').click()
      offenceSentenceServeTypePage.continueButton().click()
      const sentenceSentenceConsecutiveToPage = Page.verifyOnPage(SentenceSentenceConsecutiveToPage)
      sentenceSentenceConsecutiveToPage.radioSelector('328fa693-3f99-46bf-9a94-d8578dc399af').click()
      sentenceSentenceConsecutiveToPage.continueButton().click()
      offenceEditOffencePage = Page.verifyOnPageTitle(OffenceEditOffencePage, 'offence')
      const expectedSummary: Record<string, string> = {
        'Count number': 'Count 1',
        Offence: 'PS90037 An offence description',
        'Committed on': '12/05/2023',
        Outcome: 'Imprisonment',
        'Conviction date': '13/05/2023',
        'Sentence type': 'SDS (Standard Determinate Sentence)',
        'Sentence length': '4 years 5 months 0 weeks 0 days',
        'Consecutive or concurrent': 'Consecutive',
        'Consecutive to': 'Count 1 on case X34345 at Southampton Magistrate Court on 23/02/2023',
        'Aggravating factors': 'Add aggravating factors',
        'Judicial findings': 'Add judicial finding of domestic abuse',
      }
      offenceEditOffencePage.summaryList().getSummaryList().should('deep.equal', expectedSummary)
    })

    it('editing offence date and invalidating means entering sentence type and period lengths again', () => {
      cy.task('stubIsSentenceTypeStillValid', {
        sentenceTypeUuid: '467e2fa8-fce1-41a4-8110-b378c727eed3',
        isStillValid: false,
      })
      cy.task('stubGetSentenceTypeById', {
        sentenceTypeUuid: 'bc929dc9-019c-4acc-8fd9-9f9682ebbd72',
        description: 'EDS (Extended Determinate Sentence)',
        classification: 'EXTENDED',
      })
      cy.task('stubSearchSentenceTypes', {
        convictionDate: '2023-05-13',
        offenceDate: '2023-05-08',
      })
      offenceEditOffencePage.editFieldLink(chargeUuid, 'offence-date').click()
      const offenceOffenceDatePage = Page.verifyOnPageTitle(OffenceOffenceDatePage, 'Enter the offence dates')
      offenceOffenceDatePage.dayDateInput('offenceStartDate').should('have.value', '12').clear().type('8')
      offenceOffenceDatePage.continueButton().click()
      const offenceSentenceTypePage = Page.verifyOnPage(OffenceSentenceTypePage)
      offenceSentenceTypePage.radioLabelContains('EDS (Extended Determinate Sentence)').click()
      offenceSentenceTypePage.continueButton().click()
      let offencePeriodLengthPage = Page.verifyOnPageTitle(OffencePeriodLengthPage, 'custodial term')
      offencePeriodLengthPage.yearsInput().type('4')
      offencePeriodLengthPage.monthsInput().type('4')
      offencePeriodLengthPage.continueButton().click()
      offencePeriodLengthPage = Page.verifyOnPageTitle(OffencePeriodLengthPage, 'licence period')
      offencePeriodLengthPage.yearsInput().type('2')
      offencePeriodLengthPage.monthsInput().type('2')
      offencePeriodLengthPage.continueButton().click()
      offenceEditOffencePage = Page.verifyOnPageTitle(OffenceEditOffencePage, 'offence')
      const expectedSummary: Record<string, string> = {
        'Count number': 'Count 1',
        Offence: 'PS90037 An offence description',
        'Committed on': '08/05/2023',
        Outcome: 'Imprisonment',
        'Conviction date': '13/05/2023',
        'Sentence type': 'EDS (Extended Determinate Sentence)',
        'Custodial term': '4 years 4 months 0 weeks 0 days',
        'Licence period': '2 years 2 months 0 weeks 0 days',
        'Consecutive or concurrent': 'Forthwith',
        'Aggravating factors': 'Add aggravating factors',
        'Judicial findings': 'Add judicial finding of domestic abuse',
      }
      offenceEditOffencePage.summaryList().getSummaryList().should('deep.equal', expectedSummary)
    })

    it('editing conviction date and invalidating means entering sentence type and period lengths again', () => {
      cy.task('stubIsSentenceTypeStillValid', {
        sentenceTypeUuid: '467e2fa8-fce1-41a4-8110-b378c727eed3',
        isStillValid: false,
      })
      cy.task('stubGetSentenceTypeById', {
        sentenceTypeUuid: 'bc929dc9-019c-4acc-8fd9-9f9682ebbd72',
        description: 'EDS (Extended Determinate Sentence)',
        classification: 'EXTENDED',
      })
      cy.task('stubSearchSentenceTypes', {
        convictionDate: '2023-05-13',
        offenceDate: '2023-05-12',
      })
      offenceEditOffencePage.editFieldLink(chargeUuid, 'conviction-date').click()
      const offenceConvictionDatePage = Page.verifyOnPageTitle(OffenceConvictionDatePage, 'Enter the conviction date')
      offenceConvictionDatePage.dayDateInput('convictionDate').clear().type('13')
      offenceConvictionDatePage.monthDateInput('convictionDate').clear().type('5')
      offenceConvictionDatePage.yearDateInput('convictionDate').clear().type('2023')
      offenceConvictionDatePage.continueButton().click()
      const offenceSentenceTypePage = Page.verifyOnPage(OffenceSentenceTypePage)
      offenceSentenceTypePage.radioSelector('467e2fa8-fce1-41a4-8110-b378c727eed3|STANDARD').should('not.be.checked')
      offenceSentenceTypePage.radioLabelContains('EDS (Extended Determinate Sentence)').click()
      offenceSentenceTypePage.continueButton().click()
      let offencePeriodLengthPage = Page.verifyOnPageTitle(OffencePeriodLengthPage, 'custodial term')
      offencePeriodLengthPage.yearsInput().type('4')
      offencePeriodLengthPage.monthsInput().type('4')
      offencePeriodLengthPage.continueButton().click()
      offencePeriodLengthPage = Page.verifyOnPageTitle(OffencePeriodLengthPage, 'licence period')
      offencePeriodLengthPage.yearsInput().type('2')
      offencePeriodLengthPage.monthsInput().type('2')
      offencePeriodLengthPage.continueButton().click()
      offenceEditOffencePage = Page.verifyOnPageTitle(OffenceEditOffencePage, 'offence')
      const expectedSummary: Record<string, string> = {
        'Count number': 'Count 1',
        Offence: 'PS90037 An offence description',
        'Committed on': '12/05/2023',
        Outcome: 'Imprisonment',
        'Conviction date': '13/05/2023',
        'Sentence type': 'EDS (Extended Determinate Sentence)',
        'Custodial term': '4 years 4 months 0 weeks 0 days',
        'Licence period': '2 years 2 months 0 weeks 0 days',
        'Consecutive or concurrent': 'Forthwith',
        'Aggravating factors': 'Add aggravating factors',
        'Judicial findings': 'Add judicial finding of domestic abuse',
      }
      offenceEditOffencePage.summaryList().getSummaryList().should('deep.equal', expectedSummary)
    })

    it('shows fine amount when entered', () => {
      cy.task('stubGetSentenceTypeById', {
        sentenceTypeUuid: 'c71ceefe-932b-4a69-b87c-7c1294e37cf7',
        description: 'Imprisonment in Default of Fine',
        classification: 'FINE',
      })
      offenceEditOffencePage.editFieldLink(chargeUuid, 'sentence-type').click()
      const offenceSentenceTypePage = Page.verifyOnPage(OffenceSentenceTypePage)
      offenceSentenceTypePage.radioLabelContains('Imprisonment in Default of Fine').click()
      offenceSentenceTypePage.continueButton().click()
      const offencePeriodLengthPage = Page.verifyOnPageTitle(OffencePeriodLengthPage, 'term length')
      offencePeriodLengthPage.yearsInput().type('5')
      offencePeriodLengthPage.continueButton().click()
      const offenceFineAmountPage = Page.verifyOnPage(OffenceFineAmountPage)
      offenceFineAmountPage.input().type('500')
      offenceFineAmountPage.continueButton().click()
      offenceEditOffencePage = Page.verifyOnPageTitle(OffenceEditOffencePage, 'offence')
      const expectedSummary: Record<string, string> = {
        Offence: 'PS90037 An offence description',
        'Committed on': '12/05/2023',
        Outcome: 'Imprisonment',
        'Count number': 'Count 1',
        'Conviction date': '13/05/2023',
        'Sentence type': 'Imprisonment in Default of Fine',
        'Fine Amount': '£500',
        'Term length': '5 years 0 months 0 weeks 0 days',
        'Consecutive or concurrent': 'Forthwith',
        'Aggravating factors': 'Add aggravating factors',
        'Judicial findings': 'Add judicial finding of domestic abuse',
      }
      offenceEditOffencePage.summaryList().getSummaryList().should('deep.equal', expectedSummary)
      offenceEditOffencePage.editFieldLink(chargeUuid, 'fine-amount').click()
      Page.verifyOnPage(OffenceFineAmountPage)
      offenceFineAmountPage.input().should('have.value', '500')
      offenceFineAmountPage.input().clear()
      offenceFineAmountPage.input().type('200')
      offenceFineAmountPage.continueButton().click()
      offenceEditOffencePage = Page.verifyOnPageTitle(OffenceEditOffencePage, 'offence')
      const expectedSummary1: Record<string, string> = {
        Offence: 'PS90037 An offence description',
        'Committed on': '12/05/2023',
        Outcome: 'Imprisonment',
        'Count number': 'Count 1',
        'Conviction date': '13/05/2023',
        'Sentence type': 'Imprisonment in Default of Fine',
        'Fine Amount': '£200',
        'Term length': '5 years 0 months 0 weeks 0 days',
        'Consecutive or concurrent': 'Forthwith',
        'Aggravating factors': 'Add aggravating factors',
        'Judicial findings': 'Add judicial finding of domestic abuse',
      }
      offenceEditOffencePage.summaryList().getSummaryList().should('deep.equal', expectedSummary1)
    })

    it('can add aggravating factors from edit page and return to edit page', () => {
      cy.task('stubGetAllAggravatingFactors')
      // Click the Add aggravating factors link on the edit offence page
      offenceEditOffencePage.addAggravatingFactorsLink(chargeUuid).click()

      // Should land on the select-which-aggravating-factors page
      const selectPage = Page.verifyOnPage(AggravatingFactorsSelectWhichAggravatedFactorsApplyPage)

      // Submitting without selecting anything should keep us on the same page (validation)
      selectPage.continueButton().click()
      Page.verifyOnPage(AggravatingFactorsSelectWhichAggravatedFactorsApplyPage)

      // Select a factor and continue - should return to the edit offence page
      selectPage.checkboxByValue('OAFPC').click()
      selectPage.continueButton().click()

      offenceEditOffencePage = Page.verifyOnPageTitle(OffenceEditOffencePage, 'offence')
      const expectedSummary: Record<string, string> = {
        'Count number': 'Count 1',
        Offence: 'PS90037 An offence description',
        'Committed on': '12/05/2023',
        Outcome: 'Imprisonment',
        'Conviction date': '13/05/2023',
        'Sentence type': 'SDS (Standard Determinate Sentence)',
        'Sentence length': '4 years 5 months 0 weeks 0 days',
        'Consecutive or concurrent': 'Forthwith',
        'Aggravating factors': 'Offence aggravated by foreign power condition being met',
        'Judicial findings': 'Add judicial finding of domestic abuse',
      }
      offenceEditOffencePage.summaryList().getSummaryList().should('deep.equal', expectedSummary)
    })

    it('can edit aggravating factors using action link and return to edit page', () => {
      cy.task('stubGetAllAggravatingFactors')
      // First add an aggravating factor so the action link is rendered
      offenceEditOffencePage.addAggravatingFactorsLink(chargeUuid).click()

      // Land on the select page and choose a factor
      const selectPage = Page.verifyOnPage(AggravatingFactorsSelectWhichAggravatedFactorsApplyPage)
      selectPage.checkboxByValue('OATC').click()
      selectPage.continueButton().click()

      // Back on edit offence page with the factor present
      offenceEditOffencePage = Page.verifyOnPageTitle(OffenceEditOffencePage, 'offence')

      // Click the right-hand Edit action for aggravating factors
      cy.get(`a[data-qa="edit-aggravating-factors-${chargeUuid}"]`).click()

      // Should land back on the select page and the previously selected checkbox should be checked
      const selectPage2 = Page.verifyOnPage(AggravatingFactorsSelectWhichAggravatedFactorsApplyPage)
      selectPage2.checkboxByValue('OATC').should('not.be.checked')
      selectPage2.checkboxByValue('OAFPC').should('not.be.checked')
      selectPage2.checkboxByValue('OATC').click()
      selectPage2.checkboxByValue('OAFPC').click()

      // Submit without changes and return to the edit offence page
      selectPage2.continueButton().click()
      offenceEditOffencePage = Page.verifyOnPageTitle(OffenceEditOffencePage, 'offence')
      offenceEditOffencePage.summaryList().getSummaryList().should('deep.equal', {
        'Count number': 'Count 1',
        Offence: 'PS90037 An offence description',
        'Committed on': '12/05/2023',
        Outcome: 'Imprisonment',
        'Conviction date': '13/05/2023',
        'Sentence type': 'SDS (Standard Determinate Sentence)',
        'Sentence length': '4 years 5 months 0 weeks 0 days',
        'Consecutive or concurrent': 'Forthwith',
        'Aggravating factors':
          'Offence aggravated by foreign power condition being met Offence aggravated by a terrorist connection',
        'Judicial findings': 'Add judicial finding of domestic abuse',
      })
    })
  })

  context('edit remand', () => {
    let courtCaseHearingDetailsPage: CourtCaseHearingDetailsPage
    beforeEach(() => {
      cy.task('stubGetRemandNomisAppearanceDetails')
      cy.task('stubGetCourtsByIds')
      cy.task('stubGetCourtById', {
        courtId: 'STHHPM',
        courtName: 'Southampton Magistrate Court',
      })
      cy.task('stubGetChargeOutcomesByIds', [
        {
          outcomeUuid: '85ffc6bf-6a2c-4f2b-8db8-5b466b602537',
          outcomeName: 'Imprisonment',
          outcomeType: 'SENTENCING',
        },
      ])
      cy.task('stubGetChargeOutcomeById', {})
      cy.task('stubGetAppearanceTypeByUuid')
      cy.task('stubGetChargeOutcomeById', {})
      cy.visit(
        '/person/A1234AB/edit-court-case/83517113-5c14-4628-9133-1e3cb12e31fa/edit-court-appearance/3fa85f64-5717-4562-b3fc-2c963f66afa6/sentencing/hearing-details',
      )
      courtCaseHearingDetailsPage = Page.verifyOnPageTitle(CourtCaseHearingDetailsPage, 'Edit hearing')
      courtCaseHearingDetailsPage
        .editOffenceLink(
          'A1234AB',
          '83517113-5c14-4628-9133-1e3cb12e31fa',
          '3fa85f64-5717-4562-b3fc-2c963f66afa6',
          '71bb9f7e-971c-4c34-9a33-43478baee74f',
        )
        .click()
      offenceEditOffencePage = Page.verifyOnPageTitle(OffenceEditOffencePage, 'offence')
    })

    it('can cancel edit and return to appearance details page', () => {
      offenceEditOffencePage.cancelButton().click()
      Page.verifyOnPageTitle(CourtCaseHearingDetailsPage, 'Edit hearing')
    })
  })
  context('edit sentence many period lengths of same type', () => {
    let courtCaseHearingDetailsPage: CourtCaseHearingDetailsPage
    beforeEach(() => {
      cy.task('stubGetSentenceAppearanceDetailsManyPeriodLengthsSameType')
      cy.task('stubGetCourtsByIds')
      cy.task('stubGetCourtById', {
        courtId: 'STHHPM',
        courtName: 'Southampton Magistrate Court',
      })
      cy.task('stubGetSentenceTypesByIds', [
        {
          sentenceTypeUuid: '467e2fa8-fce1-41a4-8110-b378c727eed3',
          description: 'SDS (Standard Determinate Sentence)',
          classification: 'STANDARD',
        },
      ])
      cy.task('stubHasSentencesAfterOnOtherCourtAppearance', {
        sentenceUuids: '([a-z0-9-]*,)*[a-z0-9-]*',
        hasSentenceAfterOnOtherCourtAppearance: false,
      })
      cy.visit(
        '/person/A1234AB/edit-court-case/83517113-5c14-4628-9133-1e3cb12e31fa/edit-court-appearance/3fa85f64-5717-4562-b3fc-2c963f66afa6/sentencing/hearing-details',
      )
      courtCaseHearingDetailsPage = Page.verifyOnPageTitle(CourtCaseHearingDetailsPage, 'Edit hearing')
      courtCaseHearingDetailsPage
        .editOffenceLink(
          'A1234AB',
          '83517113-5c14-4628-9133-1e3cb12e31fa',
          '3fa85f64-5717-4562-b3fc-2c963f66afa6',
          '71bb9f7e-971c-4c34-9a33-43478baee74f',
        )
        .click()
      const sentencingCorrectManyPeriodLengthInterruptPage = Page.verifyOnPage(
        SentencingCorrectManyPeriodLengthInterruptPage,
      )
      sentencingCorrectManyPeriodLengthInterruptPage.continueButton().click()
      offenceEditOffencePage = Page.verifyOnPageTitle(OffenceEditOffencePage, 'offence')
    })

    it('shows period length types grouped', () => {
      const expectedSummary: Record<string, string> = {
        'Committed on': '15/12/2023',
        'Consecutive or concurrent': 'Forthwith',
        'Conviction date': 'Enter conviction date',
        'Count number': 'Count 1',
        Offence: 'PS90037 An offence description',
        Outcome: 'Imprisonment',
        'Sentence type': 'SDS (Standard Determinate Sentence)',
        'Sentence length': '4 years 0 months 0 weeks 0 days 4 years 0 months 0 weeks 0 days',
        'Aggravating factors': 'Add aggravating factors',
        'Judicial findings': 'Add judicial finding of domestic abuse',
      }
      offenceEditOffencePage.editSummaryList().getSummaryList().should('deep.equal', expectedSummary)
    })

    it('correcting period length type to a single length', () => {
      offenceEditOffencePage
        .editFieldLink('71bb9f7e-971c-4c34-9a33-43478baee74f', 'period-length-SENTENCE_LENGTH')
        .click()
      const sentencingCorrectManyPeriodLengthPage = Page.verifyOnPageTitle(
        SentencingCorrectManyPeriodLengthPage,
        'sentence length',
      )
      sentencingCorrectManyPeriodLengthPage.radioLabelSelector('bf6e75e4-2137-48ee-84fe-df0a18e65047').click()
      sentencingCorrectManyPeriodLengthPage.continueButton().click()
      offenceEditOffencePage = Page.verifyOnPageTitle(OffenceEditOffencePage, 'offence')
      const expectedSummary: Record<string, string> = {
        'Committed on': '15/12/2023',
        'Consecutive or concurrent': 'Forthwith',
        'Conviction date': 'Enter conviction date',
        'Count number': 'Count 1',
        Offence: 'PS90037 An offence description',
        Outcome: 'Imprisonment',
        'Sentence type': 'SDS (Standard Determinate Sentence)',
        'Sentence length': '4 years 0 months 0 weeks 0 days',
        'Aggravating factors': 'Add aggravating factors',
        'Judicial findings': 'Add judicial finding of domestic abuse',
      }
      offenceEditOffencePage.editSummaryList().getSummaryList().should('deep.equal', expectedSummary)
    })
  })
  context('remand to sentencing', () => {
    beforeEach(() => {
      cy.task('stubSearchCourtCases', {})
      cy.task('stubGetCourtsByIds')
      cy.task('stubGetCourtById', {})
      cy.task('stubGetLatestCourtAppearance', {})
      cy.task('stubGetOffencesByCodes', {})
      cy.task('stubGetCountNumbersForCourtCase', {})
      cy.task('stubGetChargeOutcomesByIds', [
        {
          outcomeUuid: '85ffc6bf-6a2c-4f2b-8db8-5b466b602537',
          outcomeName: 'Remanded in custody',
          outcomeType: 'REMAND',
        },
      ])
      cy.task('stubGetCourtCaseValidationDates', {})
      cy.task('stubSearchSentenceTypes', {
        convictionDate: '2023-05-13',
        offenceDate: '2023-05-12',
      })
      cy.visit('/person/A1234AB')
      const startPage = Page.verifyOnPage(StartPage)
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
        '/person/A1234AB/edit-court-case/3fa85f64-5717-4562-b3fc-2c963f66afa6/add-court-appearance/5286de02-77ed-4ff6-b597-a05c3e2c4e0f/warrant-date',
      )
      const courtCaseWarrantDatePage = Page.verifyOnPageTitle(CourtCaseWarrantDatePage, 'warrant')
      courtCaseWarrantDatePage.dayDateInput('warrantDate').type('13')
      courtCaseWarrantDatePage.monthDateInput('warrantDate').type('5')
      courtCaseWarrantDatePage.yearDateInput('warrantDate').type('2023')
      courtCaseWarrantDatePage.continueButton().click()

      cy.visit(
        '/person/A1234AB/edit-court-case/3fa85f64-5717-4562-b3fc-2c963f66afa6/add-court-appearance/5286de02-77ed-4ff6-b597-a05c3e2c4e0f/sentencing/overall-sentence-length',
      )
      const courtCaseOverallSentenceLengthPage = Page.verifyOnPage(CourtCaseOverallSentenceLengthPage)
      courtCaseOverallSentenceLengthPage.radioLabelSelector('true').click()
      courtCaseOverallSentenceLengthPage.yearsInput().type('4')
      courtCaseOverallSentenceLengthPage.monthsInput().type('5')
      courtCaseOverallSentenceLengthPage.weeksInput().type('3')
      courtCaseOverallSentenceLengthPage.daysInput().type('2')
      courtCaseOverallSentenceLengthPage.continueButton().click()
      cy.visit(
        '/person/A1234AB/edit-court-case/3fa85f64-5717-4562-b3fc-2c963f66afa6/add-court-appearance/5286de02-77ed-4ff6-b597-a05c3e2c4e0f/update-offence-outcomes',
      )
      const offenceUpdateOffenceOutcomesPage = Page.verifyOnPage(OffenceUpdateOffenceOutcomesPage)
      cy.task('stubGetChargeOutcomeById', {})
      cy.task('stubGetOffenceByCode', {})
      cy.task('stubGetAllChargeOutcomes')
      cy.task('stubGetChargeOutcomeById', {
        outcomeUuid: '63920fee-e43a-45ff-a92d-4679f1af2527',
        outcomeName: 'Imprisonment',
        outcomeType: 'SENTENCING',
      })
      offenceUpdateOffenceOutcomesPage
        .editOffenceLink(
          'A1234AB',
          '3fa85f64-5717-4562-b3fc-2c963f66afa6',
          '5286de02-77ed-4ff6-b597-a05c3e2c4e0f',
          '71bb9f7e-971c-4c34-9a33-43478baee74f',
        )
        .click()
      offenceEditOffencePage = Page.verifyOnPageTitle(OffenceEditOffencePage, 'offence')
    })

    it('editing outcome from remand to sentence leads to entering sentence information', () => {
      offenceEditOffencePage.editFieldLink('71bb9f7e-971c-4c34-9a33-43478baee74f', 'offence-date').click()
      const offenceOffenceDatePage = Page.verifyOnPageTitle(OffenceOffenceDatePage, 'Enter the offence dates')
      offenceOffenceDatePage.dayDateInput('offenceStartDate').clear().type('12')
      offenceOffenceDatePage.continueButton().click()
      offenceEditOffencePage.updateOutcomeCta().click()
      const offenceUpdateOutcomePage = Page.verifyOnPage(OffenceUpdateOutcomePage)
      offenceUpdateOutcomePage.radioLabelContains('Imprisonment').click()
      offenceUpdateOutcomePage.continueButton().click()

      const offenceCountNumberPage = Page.verifyOnPage(OffenceCountNumberPage)
      offenceCountNumberPage.radioLabelSelector('true').click()
      offenceCountNumberPage.input().clear()
      offenceCountNumberPage.input().type('1')
      offenceCountNumberPage.continueButton().click()

      const offenceConvictionDatePage = Page.verifyOnPageTitle(OffenceConvictionDatePage, 'Enter the conviction date')
      offenceConvictionDatePage.dayDateInput('convictionDate').clear()
      offenceConvictionDatePage.dayDateInput('convictionDate').type('13')
      offenceConvictionDatePage.monthDateInput('convictionDate').clear()
      offenceConvictionDatePage.monthDateInput('convictionDate').type('5')
      offenceConvictionDatePage.yearDateInput('convictionDate').clear()
      offenceConvictionDatePage.yearDateInput('convictionDate').type('2023')
      offenceConvictionDatePage.continueButton().click()

      const offenceSentenceTypePage = Page.verifyOnPage(OffenceSentenceTypePage)
      offenceSentenceTypePage.radioLabelContains('SDS (Standard Determinate Sentence)').click()
      offenceSentenceTypePage.continueButton().click()

      const offencePeriodLengthPage = Page.verifyOnPageTitle(OffencePeriodLengthPage, 'sentence length')
      offencePeriodLengthPage.yearsInput().clear()
      offencePeriodLengthPage.yearsInput().type('4')
      offencePeriodLengthPage.monthsInput().clear()
      offencePeriodLengthPage.monthsInput().type('5')
      offencePeriodLengthPage.continueButton().click()

      const sentenceIsConsecutiveToPage = Page.verifyOnPage(SentenceIsSentenceConsecutiveToPage)
      sentenceIsConsecutiveToPage.radioLabelSelector('false').click()
      sentenceIsConsecutiveToPage.continueButton().click()
      offenceEditOffencePage = Page.verifyOnPageTitle(OffenceEditOffencePage, 'offence')
      const expectedSummary: Record<string, string> = {
        'Count number': 'Count 1',
        Offence: 'PS90037 An offence description',
        'Committed on': '12/05/2023',
        Outcome: 'Imprisonment',
        'Conviction date': '13/05/2023',
        'Sentence type': 'SDS (Standard Determinate Sentence)',
        'Sentence length': '4 years 5 months 0 weeks 0 days',
        'Consecutive or concurrent': 'Forthwith',
        'Aggravating factors': 'Add aggravating factors',
        'Judicial findings': 'Add judicial finding of domestic abuse',
      }
      offenceEditOffencePage.summaryList().getSummaryList().should('deep.equal', expectedSummary)
    })

    it('should redirect to enter offence date if replaced by another offence is chosen while editing outcome', () => {
      offenceEditOffencePage.updateOutcomeCta().click()
      const offenceUpdateOutcomePage = Page.verifyOnPage(OffenceUpdateOutcomePage)
      offenceUpdateOutcomePage.radioLabelContains('Replaced with Another Offence').click()
      offenceUpdateOutcomePage.continueButton().click()
      const offenceOffenceDatePage = Page.verifyOnPageTitle(OffenceOffenceDatePage, 'Enter the offence date')
      offenceOffenceDatePage.hintText().should('contain', 'This offence will replace PS90037 - An offence description')
    })

    it('canceling the edit offence takes you back to the update offence outcome page', () => {
      offenceEditOffencePage.cancelButton().click()
      Page.verifyOnPageTitle(
        OffenceUpdateOffenceOutcomesPage,
        'Update offence outcomes for appearance on 13 May 2023 at Southampton Magistrate Court',
      )
    })
  })
})
