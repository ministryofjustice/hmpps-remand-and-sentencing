import Page, { PageElement } from './page'

export default class SelectMissedHearingOffencesPage extends Page {
  constructor() {
    super('Select which hearing includes the relevant offences')
  }

  offenceCheckbox = (chargeUuid: string): PageElement => cy.get(`[data-qa="offence-checkbox-${chargeUuid}"]`)

  noHearing = (): PageElement => cy.get('[data-qa="no-hearing"]')

  continueButton = (): PageElement => cy.get('[data-qa="continue-button"]')
}
