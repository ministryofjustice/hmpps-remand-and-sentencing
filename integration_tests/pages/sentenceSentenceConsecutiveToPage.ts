import Page, { PageElement } from './page'

export default class SentenceConsecutiveToPage extends Page {
  constructor() {
    super('Select the sentence this is consecutive to')
  }

  sentencesOnOtherCasesHeader = (): PageElement => cy.get('[data-qa=sentencesOnOtherCasesHeader]')

  consecutiveToSentenceRadio = (sentenceUuid: string): PageElement =>
    cy.get(`input[name="consecutiveToSentenceUuid"][value="${sentenceUuid}"]`)

  sentencesOnSameCaseRadio = (position: number): PageElement =>
    cy.contains('h2', 'Sentences on this case').nextAll('.govuk-radios__item').eq(position).find('input[type="radio"]')
}
