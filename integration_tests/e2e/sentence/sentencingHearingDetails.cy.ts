import CourtCaseHearingDetailsPage from '../../pages/courtCaseHearingDetailsPage'
import OffencePeriodLengthPage from '../../pages/offencePeriodLengthPage'
import OffenceEditOffencePage from '../../pages/offenceEditOffencePage'
import Page from '../../pages/page'
import HearingUpdatedConfirmationPage from '../../pages/HearingUpdatedConfirmationPage'
import CourtCaseOverallSentenceLengthPage from '../../pages/courtCaseOverallSentenceLengthPage'
import CourtCaseAlternativeSentenceLengthPage from '../../pages/courtCaseAlternativeSentenceLengthPage'
import OffenceDeleteOffencePage from '../../pages/offenceDeleteOffencePage'
import CannotDeleteSentencePage from '../../pages/cannotDeleteSentencePage'
import SentencingDeleteSentenceInChainPage from '../../pages/sentencingDeleteSentenceInChainPage'
import OffenceSentenceServeTypePage from '../../pages/offenceSentenceServeTypePage'
import OffenceEditSentenceTypePage from '../../pages/offenceEditSentenceTypePage'
import OffenceOffenceOutcomePage from '../../pages/offenceOffenceOutcomePage'
import OffenceCountNumberPage from '../../pages/offenceCountNumberPage'
import OffenceConvictionDatePage from '../../pages/offenceConvictionDatePage'
import CannotChangeSentenceOutcomePage from '../../pages/cannotChangeSentenceOutcomePage'
import CourtCaseOverallCaseOutcomePage from '../../pages/courtCaseOverallCaseOutcomePage'
import ErrorPage from '../../pages/error'
import CannotDeletePeriodLengthOffencePage from '../../pages/CannotDeletePeriodLengthOffencePage'
import SelectJudicialFindingsPage from '../../pages/SelectJudicialFindingsPage'

context('Sentencing appearance details Page', () => {
  let courtCaseHearingDetailsPage: CourtCaseHearingDetailsPage
  beforeEach(() => {
    cy.task('happyPathStubs')
    cy.task('stubGetOffencesByCodes', {})
    cy.task('stubGetOffenceByCode', {})
    cy.task('stubGetAllChargeOutcomes', [
      {
        outcomeUuid: '85ffc6bf-6a2c-4f2b-8db8-5b466b602537',
        outcomeName: 'Imprisonment',
        outcomeType: 'SENTENCING',
      },
      {
        outcomeUuid: '66032e17-977a-40f9-b634-1bc2b45e874d',
        outcomeName: 'Lie on file',
        outcomeType: 'NON_CUSTODIAL',
      },
    ])
    cy.task('stubGetCourtsByIds')
    cy.task('stubGetCourtById', {
      courtId: 'STHHPM',
      courtName: 'Southampton Magistrate Court',
    })
    cy.task('stubHasSentencesAfterOnOtherCourtAppearance', {
      sentenceUuids: '([a-z0-9-]*,)*[a-z0-9-]*',
      hasSentenceAfterOnOtherCourtAppearance: false,
    })
  })

  context('DPS sentence hearing', () => {
    beforeEach(() => {
      cy.task('stubGetSentenceAppearanceDetails')
      cy.task('stubGetSentenceTypesByIds', [
        {
          sentenceTypeUuid: 'c71ceefe-932b-4a69-b87c-7c1294e37cf7',
          description: 'Imprisonment in Default of Fine',
          classification: 'FINE',
        },
        {
          sentenceTypeUuid: '0197d1a8-3663-432d-b78d-16933b219ec7',
          description: 'EDS (Extended Determinate Sentence)',
          classification: 'EXTENDED',
        },
        {
          sentenceTypeUuid: '467e2fa8-fce1-41a4-8110-b378c727eed3',
          description: 'SDS (Standard Determinate Sentence)',
          classification: 'STANDARD',
        },
      ])
      cy.task('stubGetChargeOutcomesByIds', [
        {
          outcomeUuid: '85ffc6bf-6a2c-4f2b-8db8-5b466b602537',
          outcomeName: 'Imprisonment',
          outcomeType: 'SENTENCING',
        },
      ])
      cy.task('stubOverallSentenceLengthPass')
      cy.task('stubGetAllAppearanceOutcomes')
      cy.signIn()
      cy.visit(
        '/person/A1234AB/edit-court-case/83517113-5c14-4628-9133-1e3cb12e31fa/edit-court-appearance/3fa85f64-5717-4562-b3fc-2c963f66afa6/sentencing/hearing-details',
      )
      courtCaseHearingDetailsPage = Page.verifyOnPageTitle(CourtCaseHearingDetailsPage, 'Edit hearing')
    })

    it('hearing summary shows correct data', () => {
      courtCaseHearingDetailsPage.hearingSummaryList().getSummaryList().should('deep.equal', {
        'Case reference': 'C894623',
        'Hearing date': '15/12/2023',
        'Court name': 'Southampton Magistrate Court',
        'Overall case outcome': 'Imprisonment',
      })
    })

    it('overall displays correctly', () => {
      courtCaseHearingDetailsPage.overallSummaryList().getSummaryList().should('deep.equal', {
        'Overall sentence length': '4 years 0 months 0 weeks 0 days',
      })
    })

    it('displays offences correctly', () => {
      courtCaseHearingDetailsPage
        .custodialOffences()
        .getOffenceCards()
        .should('deep.equal', [
          {
            offenceCardHeader: 'PS90037 An offence description',
            'Committed on': '15/12/2023',
            'Conviction date': 'Not entered',
            Outcome: 'Imprisonment',
            'Sentence length': '4 years 0 months 0 weeks 0 days',
            'Sentence type': 'SDS (Standard Determinate Sentence)',
            'Consecutive or concurrent': 'Forthwith',
          },
          {
            offenceCardHeader: 'PS90037 An offence description',
            'Committed on': '14/12/2023',
            'Conviction date': 'Not entered',
            Outcome: 'Imprisonment',
            'Sentence type': 'A Nomis sentence type',
            'Sentence length': '1 years 2 months 0 weeks 0 days',
            'Consecutive or concurrent': 'Consecutive to count 3',
          },
          {
            offenceCardHeader: 'PS90037 An offence description',
            'Committed on': '15/12/2023',
            'Conviction date': 'Not entered',
            Outcome: 'Imprisonment',
            'Custodial term': '1 years 0 months 0 weeks 0 days',
            'Licence period': '2 years 0 months 0 weeks 0 days',
            'Sentence type': 'EDS (Extended Determinate Sentence)',
            'Consecutive or concurrent': 'Consecutive to count 1',
          },
          {
            offenceCardHeader: 'PS90037 An offence description',
            'Committed on': '10/12/2023',
            'Conviction date': '12/09/2024',
            Outcome: 'Imprisonment',
            'Sentence type': 'Imprisonment in Default of Fine',
            'Fine amount': '£50',
            'Term length': '1 years 0 months 0 weeks 0 days',
            'Consecutive or concurrent': 'Concurrent',
          },
        ])
      courtCaseHearingDetailsPage
        .noNonCustodialOutcomeInset()
        .trimTextContent()
        .should('equal', 'There are no offences with non-custodial outcomes.')
    })

    it('can edit sentence information', () => {
      cy.task('stubCreateCourtAppearance')
      cy.task('stubGetSentenceTypeById', {
        sentenceTypeUuid: '0197d1a8-3663-432d-b78d-16933b219ec7',
        description: 'EDS (Extended Determinate Sentence)',
        classification: 'EXTENDED',
      })
      cy.task('stubGetChargeOutcomeById', {})
      cy.task('stubGetLatestCourtAppearanceWithSentencing', { courtCaseUuid: '83517113-5c14-4628-9133-1e3cb12e31fa' })
      cy.task('stubGetCourtById', {})
      cy.task('stubGetAllChargeOutcomes', [
        {
          outcomeUuid: '85ffc6bf-6a2c-4f2b-8db8-5b466b602537',
          outcomeName: 'Remanded in custody',
          outcomeType: 'REMAND',
        },
      ])
      courtCaseHearingDetailsPage
        .editOffenceLink(
          'A1234AB',
          '83517113-5c14-4628-9133-1e3cb12e31fa',
          '3fa85f64-5717-4562-b3fc-2c963f66afa6',
          'a6d6dbaf-9dc8-443d-acb4-5b52dd919f11',
        )
        .click()
      let offenceEditOffencePage = Page.verifyOnPageTitle(OffenceEditOffencePage, 'offence')
      offenceEditOffencePage
        .editPeriodLengthLink(
          'A1234AB',
          'edit',
          '83517113-5c14-4628-9133-1e3cb12e31fa',
          '3fa85f64-5717-4562-b3fc-2c963f66afa6',
          'a6d6dbaf-9dc8-443d-acb4-5b52dd919f11',
          'CUSTODIAL_TERM',
        )
        .click()
      const offencePeriodLengthPage = Page.verifyOnPageTitle(OffencePeriodLengthPage, 'custodial term')
      offencePeriodLengthPage.yearsInput().should('have.value', '1')
      offencePeriodLengthPage.yearsInput().clear()
      offencePeriodLengthPage.yearsInput().type('2')
      offencePeriodLengthPage.continueButton().click()
      offenceEditOffencePage = Page.verifyOnPageTitle(OffenceEditOffencePage, 'offence')
      const expectedSummary: Record<string, string> = {
        'Count number': 'Count 3',
        Offence: 'PS90037 An offence description',
        Outcome: 'Remanded in custody',
        'Committed on': '15/12/2023',
        'Conviction date': 'Enter conviction date',
        'Sentence type': 'EDS (Extended Determinate Sentence)',
        'Custodial term': '2 years 0 months 0 weeks 0 days',
        'Licence period': '2 years 0 months 0 weeks 0 days',
        'Consecutive or concurrent': 'Consecutive',
        'Consecutive to': 'Count 1',
        'Aggravating factors': 'Add aggravating factors',
        'Judicial findings': 'Add judicial finding of domestic abuse',
      }
      offenceEditOffencePage.editSummaryList().getSummaryList().should('deep.equal', expectedSummary)
      offenceEditOffencePage.continueButton().click()
      courtCaseHearingDetailsPage = Page.verifyOnPageTitle(CourtCaseHearingDetailsPage, 'Edit hearing')
      courtCaseHearingDetailsPage.confirmButton().click()
      Page.verifyOnPage(HearingUpdatedConfirmationPage)
      cy.task('verifyUpdateSentenceCourtAppearanceRequest').should('equal', 1)
    })

    it('shows an error and goes to the generic error page when the appearance has been deleted', () => {
      cy.task('stubUpdateSentenceCourtAppearanceConflict')
      cy.task('stubGetLatestCourtAppearanceWithSentencing', { courtCaseUuid: '83517113-5c14-4628-9133-1e3cb12e31fa' })

      courtCaseHearingDetailsPage.confirmButton().click()

      cy.url().should(
        'include',
        '/person/A1234AB/edit-court-case/83517113-5c14-4628-9133-1e3cb12e31fa/edit-court-appearance/3fa85f64-5717-4562-b3fc-2c963f66afa6/sentencing/hearing-details',
      )
      const errorPage = Page.verifyOnPageTitle(ErrorPage, 'There is a problem')
      errorPage
        .bodyText()
        .trimTextContent()
        .should(
          'equal',
          "This appearance has been deleted. You cannot make an update to an appearance that's been deleted.",
        )

      errorPage.courtCasesLink().should('have.attr', 'href', '/person/A1234AB')
    })

    it('can edit alternative overall sentence length', () => {
      courtCaseHearingDetailsPage
        .editFieldLink(
          'A1234AB',
          '83517113-5c14-4628-9133-1e3cb12e31fa',
          '3fa85f64-5717-4562-b3fc-2c963f66afa6',
          'overall-sentence-length',
          '/sentencing',
        )
        .click()
      const courtCaseOverallSentenceLengthPage = Page.verifyOnPage(CourtCaseOverallSentenceLengthPage)
      courtCaseOverallSentenceLengthPage
        .editAlternativeLink('A1234AB', '83517113-5c14-4628-9133-1e3cb12e31fa', '3fa85f64-5717-4562-b3fc-2c963f66afa6')
        .click()
      const courtCaseAlternativeSentenceLengthPage = Page.verifyOnPage(CourtCaseAlternativeSentenceLengthPage)
      courtCaseAlternativeSentenceLengthPage.sentenceLengthInput('first').clear().type('2')
      courtCaseAlternativeSentenceLengthPage.sentenceLengthDropDown('first').select('months')
      courtCaseAlternativeSentenceLengthPage.sentenceLengthInput('second').clear().type('2')
      courtCaseAlternativeSentenceLengthPage.sentenceLengthDropDown('second').select('years')
      courtCaseAlternativeSentenceLengthPage.continueButton().click()
      Page.verifyOnPageTitle(CourtCaseHearingDetailsPage, 'Edit hearing')
    })

    it('can delete an offence sentences after on same case', () => {
      cy.task('stubGetSentenceDeleteStatus', {
        sentenceUuid: 'b0f83d31-efbe-462c-970d-5293975acb17',
        sentenceUuidsInChain: 'b0f83d31-efbe-462c-970d-5293975acb17,10a45197-642a-4b20-b9d8-1ae89edf77cc',
        status: 'SUPPORTED',
      })
      cy.task('stubGetSentenceTypeById', {
        sentenceTypeUuid: '0197d1a8-3663-432d-b78d-16933b219ec7',
        description: 'EDS (Extended Determinate Sentence)',
        classification: 'EXTENDED',
      })
      cy.task('stubGetChargeOutcomeById', {
        outcomeUuid: '85ffc6bf-6a2c-4f2b-8db8-5b466b602537',
        outcomeName: 'Imprisonment',
        outcomeType: 'SENTENCING',
      })
      cy.task('stubGetSentenceTypesByIds', [
        {
          sentenceTypeUuid: 'c71ceefe-932b-4a69-b87c-7c1294e37cf7',
          description: 'Imprisonment in Default of Fine',
          classification: 'FINE',
        },
        {
          sentenceTypeUuid: '467e2fa8-fce1-41a4-8110-b378c727eed3',
          description: 'SDS (Standard Determinate Sentence)',
          classification: 'STANDARD',
        },
      ])
      courtCaseHearingDetailsPage
        .deleteOffenceLink(
          'A1234AB',
          '83517113-5c14-4628-9133-1e3cb12e31fa',
          '3fa85f64-5717-4562-b3fc-2c963f66afa6',
          'sentencing',
          'a6d6dbaf-9dc8-443d-acb4-5b52dd919f11',
        )
        .click()
      const offenceDeleteOffencePage = Page.verifyOnPage(OffenceDeleteOffencePage)
      offenceDeleteOffencePage.deleteButton().click()
      const sentencingDeleteSentenceInChainPage = Page.verifyOnPage(SentencingDeleteSentenceInChainPage)
      sentencingDeleteSentenceInChainPage.continueButton().click()
      courtCaseHearingDetailsPage = Page.verifyOnPageTitle(CourtCaseHearingDetailsPage, 'Edit hearing')
      courtCaseHearingDetailsPage
        .custodialOffences()
        .getOffenceCards()
        .should('deep.equal', [
          {
            offenceCardHeader: 'PS90037 An offence description',
            'Committed on': '15/12/2023',
            'Conviction date': 'Not entered',
            Outcome: 'Imprisonment',
            'Sentence length': '4 years 0 months 0 weeks 0 days',
            'Sentence type': 'SDS (Standard Determinate Sentence)',
            'Consecutive or concurrent': 'Forthwith',
          },
          {
            offenceCardHeader: 'PS90037 An offence description',
            'Committed on': '14/12/2023',
            'Conviction date': 'Not entered',
            Outcome: 'Imprisonment',
            'Sentence type': 'A Nomis sentence type',
            'Sentence length': '1 years 2 months 0 weeks 0 days',
            'Consecutive or concurrent': 'Select consecutive or concurrent',
          },
          {
            offenceCardHeader: 'PS90037 An offence description',
            'Committed on': '10/12/2023',
            'Conviction date': '12/09/2024',
            Outcome: 'Imprisonment',
            'Sentence type': 'Imprisonment in Default of Fine',
            'Fine amount': '£50',
            'Term length': '1 years 0 months 0 weeks 0 days',
            'Consecutive or concurrent': 'Concurrent',
          },
        ])
      courtCaseHearingDetailsPage.confirmButton().click()
      courtCaseHearingDetailsPage
        .errorSummary()
        .trimTextContent()
        .should('equal', 'There is a problem Select consecutive or concurrent')
      courtCaseHearingDetailsPage
        .selectConsecutiveConcurrentLink(
          'A1234AB',
          '83517113-5c14-4628-9133-1e3cb12e31fa',
          '3fa85f64-5717-4562-b3fc-2c963f66afa6',
          'a94b4ba8-d6b4-443e-bf69-7f1dab98a6bf',
        )
        .click()
      const offenceSentenceServeTypePage = Page.verifyOnPage(OffenceSentenceServeTypePage)
      offenceSentenceServeTypePage.radioLabelSelector('CONCURRENT').click()
      offenceSentenceServeTypePage.continueButton().click()
      courtCaseHearingDetailsPage = Page.verifyOnPageTitle(CourtCaseHearingDetailsPage, 'Edit hearing')
      courtCaseHearingDetailsPage
        .custodialOffences()
        .getOffenceCards()
        .should('deep.equal', [
          {
            offenceCardHeader: 'PS90037 An offence description',
            'Committed on': '15/12/2023',
            'Conviction date': 'Not entered',
            Outcome: 'Imprisonment',
            'Sentence length': '4 years 0 months 0 weeks 0 days',
            'Sentence type': 'SDS (Standard Determinate Sentence)',
            'Consecutive or concurrent': 'Forthwith',
          },
          {
            offenceCardHeader: 'PS90037 An offence description',
            'Committed on': '14/12/2023',
            'Conviction date': 'Not entered',
            Outcome: 'Imprisonment',
            'Sentence type': 'A Nomis sentence type',
            'Sentence length': '1 years 2 months 0 weeks 0 days',
            'Consecutive or concurrent': 'Concurrent',
          },
          {
            offenceCardHeader: 'PS90037 An offence description',
            'Committed on': '10/12/2023',
            'Conviction date': '12/09/2024',
            Outcome: 'Imprisonment',
            'Sentence type': 'Imprisonment in Default of Fine',
            'Fine amount': '£50',
            'Term length': '1 years 0 months 0 weeks 0 days',
            'Consecutive or concurrent': 'Concurrent',
          },
        ])
    })

    it('cannot delete an offence when there are sentences after', () => {
      cy.task('stubGetSentenceDeleteStatus', {
        sentenceUuid: 'b0f83d31-efbe-462c-970d-5293975acb17',
        sentenceUuidsInChain: 'b0f83d31-efbe-462c-970d-5293975acb17,10a45197-642a-4b20-b9d8-1ae89edf77cc',
        status: 'NOT_SUPPORTED',
        reasons: [
          {
            reason: 'HAS_SENTENCES_AFTER_ON_OTHER_COURT_APPEARANCE',
          },
        ],
      })
      cy.task('stubSentencesAfterOnOtherCourtAppearanceDetails', {
        sentenceUuids: 'b0f83d31-efbe-462c-970d-5293975acb17,10a45197-642a-4b20-b9d8-1ae89edf77cc',
      })

      courtCaseHearingDetailsPage
        .deleteOffenceLink(
          'A1234AB',
          '83517113-5c14-4628-9133-1e3cb12e31fa',
          '3fa85f64-5717-4562-b3fc-2c963f66afa6',
          'sentencing',
          'a6d6dbaf-9dc8-443d-acb4-5b52dd919f11',
        )
        .click()
      const cannotDeleteSentencePage = Page.verifyOnPage(CannotDeleteSentencePage)
      cannotDeleteSentencePage
        .appearanceDetails()
        .getListItems()
        .should('deep.equal', [
          'Case  CASE123 at Accrington Youth Court on 17/05/2002',
          'Case  at Southampton Magistrate Court on 28/01/2010',
        ])
    })

    it('cannot amend outcome to non custodial when there are sentences after', () => {
      cy.task('stubGetSentenceTypeById', {
        sentenceTypeUuid: '0197d1a8-3663-432d-b78d-16933b219ec7',
        description: 'EDS (Extended Determinate Sentence)',
        classification: 'EXTENDED',
      })
      cy.task('stubGetChargeOutcomeById', {})
      cy.task('stubGetChargeOutcomeById', {
        outcomeUuid: '66032e17-977a-40f9-b634-1bc2b45e874d',
        outcomeName: 'Lie on file',
        outcomeType: 'NON_CUSTODIAL',
      })
      cy.task('stubHasSentencesAfterOnOtherCourtAppearance', {
        sentenceUuids: 'b0f83d31-efbe-462c-970d-5293975acb17,10a45197-642a-4b20-b9d8-1ae89edf77cc',
        hasSentenceAfterOnOtherCourtAppearance: true,
      })
      cy.task('stubSentencesAfterOnOtherCourtAppearanceDetails', {
        sentenceUuids: 'b0f83d31-efbe-462c-970d-5293975acb17,10a45197-642a-4b20-b9d8-1ae89edf77cc',
      })
      courtCaseHearingDetailsPage
        .editOffenceLink(
          'A1234AB',
          '83517113-5c14-4628-9133-1e3cb12e31fa',
          '3fa85f64-5717-4562-b3fc-2c963f66afa6',
          'a6d6dbaf-9dc8-443d-acb4-5b52dd919f11',
        )
        .click()
      const offenceEditOffencePage = Page.verifyOnPageTitle(OffenceEditOffencePage, 'offence')
      offenceEditOffencePage.editFieldLink('a6d6dbaf-9dc8-443d-acb4-5b52dd919f11', 'offence-outcome').click()
      const offenceOffenceOutcomePage = Page.verifyOnPageTitle(
        OffenceOffenceOutcomePage,
        'Select the outcome for this offence',
      )
      offenceOffenceOutcomePage.radioLabelContains('Lie on file').click()
      offenceOffenceOutcomePage.continueButton().click()
      const cannotChangeSentenceOutcomePage = Page.verifyOnPage(CannotChangeSentenceOutcomePage)
      cannotChangeSentenceOutcomePage
        .appearanceDetails()
        .getListItems()
        .should('deep.equal', [
          'Case  CASE123 at Accrington Youth Court on 17/05/2002',
          'Case  at Southampton Magistrate Court on 28/01/2010',
        ])
    })

    it('Fine amount should not be displayed if the sentence type is changed from FINE to any other', () => {
      cy.task('stubGetSentenceTypeById', {
        sentenceTypeUuid: 'c71ceefe-932b-4a69-b87c-7c1294e37cf7',
        description: 'Imprisonment in Default of Fine',
        classification: 'FINE',
      })
      cy.task('stubGetChargeOutcomeById', {})
      cy.task('stubSearchSentenceTypes', {
        convictionDate: '2024-09-12',
        offenceDate: '2023-12-10',
        age: '59',
      })
      cy.task('stubGetSentenceTypesByIds', [
        {
          sentenceTypeUuid: '467e2fa8-fce1-41a4-8110-b378c727eed3',
          description: 'SDS (Standard Determinate Sentence)',
          classification: 'STANDARD',
        },
        {
          sentenceTypeUuid: '0197d1a8-3663-432d-b78d-16933b219ec7',
          description: 'EDS (Extended Determinate Sentence)',
          classification: 'EXTENDED',
        },
      ])
      courtCaseHearingDetailsPage
        .editOffenceLink(
          'A1234AB',
          '83517113-5c14-4628-9133-1e3cb12e31fa',
          '3fa85f64-5717-4562-b3fc-2c963f66afa6',
          '8cb559d1-b9e9-4c60-8ef7-f40abf368196',
        )
        .click()
      let offenceEditOffencePage = Page.verifyOnPageTitle(OffenceEditOffencePage, 'offence')

      offenceEditOffencePage.editFieldLink('8cb559d1-b9e9-4c60-8ef7-f40abf368196', 'sentence-type').click()
      const offenceSentenceTypePage = Page.verifyOnPage(OffenceEditSentenceTypePage)
      offenceSentenceTypePage.radioLabelSelector('467e2fa8-fce1-41a4-8110-b378c727eed3|STANDARD').click()
      offenceSentenceTypePage.continueButton().click()
      const offencePeriodLengthPage = Page.verifyOnPageTitle(OffencePeriodLengthPage, 'sentence length')
      offencePeriodLengthPage.yearsInput().type('1')
      offencePeriodLengthPage.continueButton().click()
      offenceEditOffencePage = Page.verifyOnPageTitle(OffenceEditOffencePage, 'offence')
      offenceEditOffencePage.continueButton().click()

      // Fine amount is no longer displayed
      courtCaseHearingDetailsPage
        .custodialOffences()
        .getOffenceCards()
        .should('deep.equal', [
          {
            offenceCardHeader: 'PS90037 An offence description',
            'Committed on': '15/12/2023',
            'Conviction date': 'Not entered',
            Outcome: 'Imprisonment',
            'Sentence type': 'SDS (Standard Determinate Sentence)',
            'Sentence length': '4 years 0 months 0 weeks 0 days',
            'Consecutive or concurrent': 'Forthwith',
          },
          {
            offenceCardHeader: 'PS90037 An offence description',
            'Committed on': '14/12/2023',
            'Conviction date': 'Not entered',
            Outcome: 'Imprisonment',
            'Sentence type': 'A Nomis sentence type',
            'Sentence length': '1 years 2 months 0 weeks 0 days',
            'Consecutive or concurrent': 'Consecutive to count 3',
          },
          {
            offenceCardHeader: 'PS90037 An offence description',
            'Committed on': '15/12/2023',
            'Conviction date': 'Not entered',
            Outcome: 'Imprisonment',
            'Sentence type': 'EDS (Extended Determinate Sentence)',
            'Custodial term': '1 years 0 months 0 weeks 0 days',
            'Licence period': '2 years 0 months 0 weeks 0 days',
            'Consecutive or concurrent': 'Consecutive to count 1',
          },
          {
            offenceCardHeader: 'PS90037 An offence description',
            'Committed on': '10/12/2023',
            'Conviction date': '12/09/2024',
            Outcome: 'Imprisonment',
            'Sentence type': 'SDS (Standard Determinate Sentence)',
            'Sentence length': '1 years 0 months 0 weeks 0 days',
            'Consecutive or concurrent': 'Concurrent',
          },
        ])
    })

    it('cannot delete an offence when there are period lengths associated to court appearances', () => {
      cy.task('stubGetSentenceDeleteStatus', {
        sentenceUuid: 'b0f83d31-efbe-462c-970d-5293975acb17',
        sentenceUuidsInChain: 'b0f83d31-efbe-462c-970d-5293975acb17,10a45197-642a-4b20-b9d8-1ae89edf77cc',
        status: 'NOT_SUPPORTED',
        reasons: [
          {
            reason: 'HAS_APPEARANCE_PERIOD_LENGTH',
            metadata: {
              appearanceUuid: 'f7a6222c-f0f9-4d37-8630-5d8a0fc6eee8',
              periodLengthType: 'BREACH_OF_SUPERVISION_REQUIREMENTS',
            },
          },
        ],
      })
      courtCaseHearingDetailsPage
        .deleteOffenceLink(
          'A1234AB',
          '83517113-5c14-4628-9133-1e3cb12e31fa',
          '3fa85f64-5717-4562-b3fc-2c963f66afa6',
          'sentencing',
          'a6d6dbaf-9dc8-443d-acb4-5b52dd919f11',
        )
        .click()
      Page.verifyOnPage(CannotDeletePeriodLengthOffencePage)
    })

    it('can add judicial findings onto sentenced offence', () => {
      cy.task('stubGetSentenceTypeById', {
        sentenceTypeUuid: '0197d1a8-3663-432d-b78d-16933b219ec7',
        description: 'EDS (Extended Determinate Sentence)',
        classification: 'EXTENDED',
      })
      cy.task('stubGetChargeOutcomeById', {})
      courtCaseHearingDetailsPage
        .editOffenceLink(
          'A1234AB',
          '83517113-5c14-4628-9133-1e3cb12e31fa',
          '3fa85f64-5717-4562-b3fc-2c963f66afa6',
          'a6d6dbaf-9dc8-443d-acb4-5b52dd919f11',
        )
        .click()
      let offenceEditOffencePage = Page.verifyOnPageTitle(OffenceEditOffencePage, 'offence')
      offenceEditOffencePage.editSummaryList().getSummaryList().should('deep.equal', {
        'Count number': 'Count 3',
        Offence: 'PS90037 An offence description',
        Outcome: 'Imprisonment',
        'Committed on': '15/12/2023',
        'Conviction date': 'Enter conviction date',
        'Sentence type': 'EDS (Extended Determinate Sentence)',
        'Custodial term': '1 years 0 months 0 weeks 0 days',
        'Licence period': '2 years 0 months 0 weeks 0 days',
        'Consecutive or concurrent': 'Consecutive',
        'Consecutive to': 'Count 1',
        'Aggravating factors': 'Add aggravating factors',
        'Judicial findings': 'Add judicial finding of domestic abuse',
      })
      offenceEditOffencePage.addJudicialFindingsCta().click()
      const selectJudicialFindingsPage = Page.verifyOnPage(SelectJudicialFindingsPage)
      selectJudicialFindingsPage.checkboxSelector('FINDING_OF_DOMESTIC_ABUSE').should('not.be.checked').click()
      selectJudicialFindingsPage.continueButton().click()
      offenceEditOffencePage = Page.verifyOnPageTitle(OffenceEditOffencePage, 'offence')
      offenceEditOffencePage.editSummaryList().getSummaryList().should('deep.equal', {
        'Count number': 'Count 3',
        Offence: 'PS90037 An offence description',
        Outcome: 'Imprisonment',
        'Committed on': '15/12/2023',
        'Conviction date': 'Enter conviction date',
        'Sentence type': 'EDS (Extended Determinate Sentence)',
        'Custodial term': '1 years 0 months 0 weeks 0 days',
        'Licence period': '2 years 0 months 0 weeks 0 days',
        'Consecutive or concurrent': 'Consecutive',
        'Consecutive to': 'Count 1',
        'Aggravating factors': 'Add aggravating factors',
        'Judicial findings': 'Finding of domestic abuse',
      })
      offenceEditOffencePage.continueButton().click()
      courtCaseHearingDetailsPage = Page.verifyOnPageTitle(CourtCaseHearingDetailsPage, 'Edit hearing')
      courtCaseHearingDetailsPage
        .custodialOffences()
        .getOffenceCards()
        .should('deep.equal', [
          {
            offenceCardHeader: 'PS90037 An offence description',
            'Committed on': '15/12/2023',
            'Conviction date': 'Not entered',
            Outcome: 'Imprisonment',
            'Sentence length': '4 years 0 months 0 weeks 0 days',
            'Sentence type': 'SDS (Standard Determinate Sentence)',
            'Consecutive or concurrent': 'Forthwith',
          },
          {
            offenceCardHeader: 'PS90037 An offence description',
            'Committed on': '14/12/2023',
            'Conviction date': 'Not entered',
            Outcome: 'Imprisonment',
            'Sentence type': 'A Nomis sentence type',
            'Sentence length': '1 years 2 months 0 weeks 0 days',
            'Consecutive or concurrent': 'Consecutive to count 3',
          },
          {
            offenceCardHeader: 'PS90037 An offence description',
            'Committed on': '15/12/2023',
            'Conviction date': 'Not entered',
            Outcome: 'Imprisonment',
            'Judicial findings': 'Finding of domestic abuse',
            'Custodial term': '1 years 0 months 0 weeks 0 days',
            'Licence period': '2 years 0 months 0 weeks 0 days',
            'Sentence type': 'EDS (Extended Determinate Sentence)',
            'Consecutive or concurrent': 'Consecutive to count 1',
          },
          {
            offenceCardHeader: 'PS90037 An offence description',
            'Committed on': '10/12/2023',
            'Conviction date': '12/09/2024',
            Outcome: 'Imprisonment',
            'Sentence type': 'Imprisonment in Default of Fine',
            'Fine amount': '£50',
            'Term length': '1 years 0 months 0 weeks 0 days',
            'Consecutive or concurrent': 'Concurrent',
          },
        ])
    })
  })

  context('legacy sentence hearing', () => {
    beforeEach(() => {
      cy.task('stubGetLegacySentenceAppearanceDetails')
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
      cy.signIn()
      cy.visit(
        '/person/A1234AB/edit-court-case/83517113-5c14-4628-9133-1e3cb12e31fa/edit-court-appearance/3f20856f-fa17-493b-89c7-205970c749b8/sentencing/hearing-details',
      )
      courtCaseHearingDetailsPage = Page.verifyOnPageTitle(CourtCaseHearingDetailsPage, 'Edit hearing')
    })

    it('hearing details are correct', () => {
      courtCaseHearingDetailsPage.hearingSummaryList().getSummaryList().should('deep.equal', {
        'Case reference': 'BB7937',
        'Hearing date': '27/01/2025',
        'Court name': 'Southampton Magistrate Court',
        'Overall case outcome': 'A Nomis description',
      })
    })

    it('can edit an unsupported period length', () => {
      courtCaseHearingDetailsPage
        .editOffenceLink(
          'A1234AB',
          '83517113-5c14-4628-9133-1e3cb12e31fa',
          '3f20856f-fa17-493b-89c7-205970c749b8',
          'b2565181-6066-4b55-b4a7-32c2ddf8c36d',
        )
        .click()

      let offenceEditOffencePage = Page.verifyOnPageTitle(OffenceEditOffencePage, 'offence')
      offenceEditOffencePage
        .editPeriodLengthLink(
          'A1234AB',
          'edit',
          '83517113-5c14-4628-9133-1e3cb12e31fa',
          '3f20856f-fa17-493b-89c7-205970c749b8',
          'b2565181-6066-4b55-b4a7-32c2ddf8c36d',
          'UNSUPPORTED',
        )
        .click()
      const offencePeriodLengthPage = Page.verifyOnPageTitle(OffencePeriodLengthPage, 'Section 86 of 2000 Act')
      offencePeriodLengthPage.yearsInput().should('have.value', '2')
      offencePeriodLengthPage.yearsInput().clear().type('5')
      offencePeriodLengthPage.continueButton().click()
      offenceEditOffencePage = Page.verifyOnPageTitle(OffenceEditOffencePage, 'offence')
      offenceEditOffencePage
        .editPeriodLengthLink(
          'A1234AB',
          'edit',
          '83517113-5c14-4628-9133-1e3cb12e31fa',
          '3f20856f-fa17-493b-89c7-205970c749b8',
          'b2565181-6066-4b55-b4a7-32c2ddf8c36d',
          'SENTENCE_LENGTH',
        )
        .click()
      offencePeriodLengthPage.yearsInput().clear().type('5')
      offencePeriodLengthPage.continueButton().click()
      const expectedSummary: Record<string, string> = {
        'Count number': 'Count 1',
        Offence: 'PS90037 An offence description',
        Outcome: 'A Nomis description',
        'Committed on': '15/12/2023',
        'Conviction date': 'Enter conviction date',
        'Sentence type': 'SDS (Standard Determinate Sentence)',
        'Sentence length': '5 years 0 months 0 weeks 0 days',
        'Section 86 of 2000 act': '5 years 0 months 0 weeks 0 days',
        'Consecutive or concurrent': 'Concurrent',
        'Aggravating factors': 'Add aggravating factors',
        'Judicial findings': 'Add judicial finding of domestic abuse',
      }
      offenceEditOffencePage.editSummaryList().getSummaryList().should('deep.equal', expectedSummary)
      offenceEditOffencePage.continueButton().click()
      Page.verifyOnPageTitle(CourtCaseHearingDetailsPage, 'Edit hearing')
    })

    it('editing charge with legacy outcome to sentencing results in adding sentence information', () => {
      cy.task('stubGetChargeOutcomeById', {
        outcomeUuid: '63920fee-e43a-45ff-a92d-4679f1af2527',
        outcomeName: 'Imprisonment',
        outcomeType: 'SENTENCING',
      })
      cy.task('stubSearchSentenceTypes', {
        convictionDate: '2023-12-17',
        offenceDate: '2023-12-15',
      })
      courtCaseHearingDetailsPage
        .editFieldLink(
          'A1234AB',
          '83517113-5c14-4628-9133-1e3cb12e31fa',
          '3f20856f-fa17-493b-89c7-205970c749b8',
          'overall-case-outcome?backTo=sentencingCourtAppearance',
          '/sentencing',
        )
        .click()
      const courtCaseOverallCaseOutcomePage = Page.verifyOnPageTitle(
        CourtCaseOverallCaseOutcomePage,
        'Edit the overall case outcome',
      )
      courtCaseOverallCaseOutcomePage.legendParagraph().should('contain', 'A Nomis description')
      courtCaseOverallCaseOutcomePage.radioLabelContains('Imprisonment').click()
      courtCaseOverallCaseOutcomePage.continueButton().click()
      Page.verifyOnPageTitle(CourtCaseHearingDetailsPage, 'Edit hearing')
      courtCaseHearingDetailsPage
        .editOffenceLink(
          'A1234AB',
          '83517113-5c14-4628-9133-1e3cb12e31fa',
          '3f20856f-fa17-493b-89c7-205970c749b8',
          '9ac07cd8-dbb8-4136-87a2-002b7496fc5f',
        )
        .click()
      let offenceEditOffencePage = Page.verifyOnPageTitle(OffenceEditOffencePage, 'offence')
      offenceEditOffencePage.editFieldLink('9ac07cd8-dbb8-4136-87a2-002b7496fc5f', 'offence-outcome').click()
      const offenceOffenceOutcomePage = Page.verifyOnPageTitle(
        OffenceOffenceOutcomePage,
        'Select the outcome for this offence',
      )
      offenceOffenceOutcomePage.radioLabelContains('Imprisonment').click()
      offenceOffenceOutcomePage.continueButton().click()

      const offenceCountNumberPage = Page.verifyOnPage(OffenceCountNumberPage)
      offenceCountNumberPage.radioLabelSelector('true').click()
      offenceCountNumberPage.input().clear()
      offenceCountNumberPage.input().type('2')
      offenceCountNumberPage.continueButton().click()

      const offenceConvictionDatePage = Page.verifyOnPageTitle(OffenceConvictionDatePage, 'Enter the conviction date')
      offenceConvictionDatePage.dayDateInput('convictionDate').clear().type('17')
      offenceConvictionDatePage.monthDateInput('convictionDate').clear().type('12')
      offenceConvictionDatePage.yearDateInput('convictionDate').clear().type('2023')
      offenceConvictionDatePage.continueButton().click()

      const offenceSentenceTypePage = Page.verifyOnPage(OffenceEditSentenceTypePage)
      offenceSentenceTypePage.radioLabelContains('SDS (Standard Determinate Sentence)').click()
      offenceSentenceTypePage.continueButton().click()

      const offencePeriodLengthPage = Page.verifyOnPageTitle(OffencePeriodLengthPage, 'sentence length')
      offencePeriodLengthPage.yearsInput().clear().type('4')
      offencePeriodLengthPage.monthsInput().clear().type('5')
      offencePeriodLengthPage.continueButton().click()

      const offenceSentenceServeTypePage = Page.verifyOnPage(OffenceSentenceServeTypePage)
      offenceSentenceServeTypePage.radioLabelSelector('CONCURRENT').click()
      offenceSentenceServeTypePage.continueButton().click()
      offenceEditOffencePage = Page.verifyOnPageTitle(OffenceEditOffencePage, 'offence')
      const expectedSummary: Record<string, string> = {
        'Count number': 'Count 2',
        Offence: 'PS90037 An offence description',
        Outcome: 'Imprisonment',
        'Committed on': '15/12/2023',
        'Conviction date': '17/12/2023',
        'Sentence type': 'SDS (Standard Determinate Sentence)',
        'Sentence length': '4 years 5 months 0 weeks 0 days',
        'Consecutive or concurrent': 'Concurrent',
        'Aggravating factors': 'Add aggravating factors',
        'Judicial findings': 'Add judicial finding of domestic abuse',
      }
      offenceEditOffencePage.editSummaryList().getSummaryList().should('deep.equal', expectedSummary)
    })

    it('should show error if sentence type is tried to add while offence date is not available', () => {
      courtCaseHearingDetailsPage
        .editOffenceLink(
          'A1234AB',
          '83517113-5c14-4628-9133-1e3cb12e31fa',
          '3f20856f-fa17-493b-89c7-205970c749b8',
          'b2565181-6066-4b55-b4a7-32c2ddf8c36e',
        )
        .click()

      const offenceEditOffencePage = Page.verifyOnPageTitle(OffenceEditOffencePage, 'offence')
      offenceEditOffencePage.editFieldLink('b2565181-6066-4b55-b4a7-32c2ddf8c36e', 'sentence-type').click()
      offenceEditOffencePage
        .errorSummary()
        .trimTextContent()
        .should('equal', 'There is a problem You must enter the offence date before editing a sentence type')
    })

    it('should show error if sentence type is tried to add while conviction date is not available', () => {
      courtCaseHearingDetailsPage
        .editOffenceLink(
          'A1234AB',
          '83517113-5c14-4628-9133-1e3cb12e31fa',
          '3f20856f-fa17-493b-89c7-205970c749b8',
          'b2565181-6066-4b55-b4a7-32c2ddf8c36d',
        )
        .click()

      const offenceEditOffencePage = Page.verifyOnPageTitle(OffenceEditOffencePage, 'offence')
      offenceEditOffencePage.editFieldLink('b2565181-6066-4b55-b4a7-32c2ddf8c36d', 'sentence-type').click()
      offenceEditOffencePage
        .errorSummary()
        .trimTextContent()
        .should('equal', 'There is a problem You must enter the conviction date before editing a sentence type')
    })
  })

  context('DPS sentence hearing with a recall', () => {
    beforeEach(() => {
      cy.task('stubGetSentenceAppearanceDetails', { firstChargeHasRecall: true })
      cy.task('stubGetSentenceTypesByIds', [
        {
          sentenceTypeUuid: 'c71ceefe-932b-4a69-b87c-7c1294e37cf7',
          description: 'Imprisonment in Default of Fine',
          classification: 'FINE',
        },
        {
          sentenceTypeUuid: '0197d1a8-3663-432d-b78d-16933b219ec7',
          description: 'EDS (Extended Determinate Sentence)',
          classification: 'EXTENDED',
        },
        {
          sentenceTypeUuid: '467e2fa8-fce1-41a4-8110-b378c727eed3',
          description: 'SDS (Standard Determinate Sentence)',
          classification: 'STANDARD',
        },
      ])
      cy.task('stubGetChargeOutcomesByIds', [
        {
          outcomeUuid: '85ffc6bf-6a2c-4f2b-8db8-5b466b602537',
          outcomeName: 'Imprisonment',
          outcomeType: 'SENTENCING',
        },
      ])
      cy.task('stubOverallSentenceLengthPass')
      cy.task('stubGetAllAppearanceOutcomes')
      cy.signIn()
      cy.visit(
        '/person/A1234AB/edit-court-case/83517113-5c14-4628-9133-1e3cb12e31fa/edit-court-appearance/3fa85f64-5717-4562-b3fc-2c963f66afa6/sentencing/hearing-details',
      )
      courtCaseHearingDetailsPage = Page.verifyOnPageTitle(CourtCaseHearingDetailsPage, 'Edit hearing')
    })

    it('shows the inset and hides edit links', () => {
      courtCaseHearingDetailsPage
        .hasAnyRecallsInset()
        .should('exist')
        .contains("You can't edit information on a sentencing hearing that's been recalled")
      courtCaseHearingDetailsPage.hearingSummaryList().find('a').should('not.exist')
      courtCaseHearingDetailsPage.overallSummaryList().find('a').should('not.exist')
      cy.get('[data-qa=addAnotherOffence]').should('not.exist')
      courtCaseHearingDetailsPage
        .editOffenceLink(
          'A1234AB',
          '83517113-5c14-4628-9133-1e3cb12e31fa',
          '3fa85f64-5717-4562-b3fc-2c963f66afa6',
          '71bb9f7e-971c-4c34-9a33-43478baee74f',
        )
        .should('not.exist')
      courtCaseHearingDetailsPage.confirmButton().should('exist')
      courtCaseHearingDetailsPage.markAsActiveLink('71bb9f7e-971c-4c34-9a33-43478baee74f').should('exist')
    })
  })
})
