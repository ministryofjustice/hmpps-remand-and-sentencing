import Page, { PageElement } from './page'

export default class RecordAppealPage extends Page {
  constructor() {
    super('Record appeal')
  }

  otherOffences = (): PageElement => cy.get('[data-qa="otherOffences"]')

  noWithAppealOutcomeInset = (): PageElement => cy.get('[data-qa="noWithAppealOutcomeInset"]')

  recordOffenceAppealLink = (chargeUuid: string): PageElement => cy.get(`[data-qa="record-appeal-link-${chargeUuid}"]`)

  otherOffenceRecordAppealLink = (chargeUuid: string): PageElement =>
    this.otherOffences().find(`[data-qa="record-appeal-link-${chargeUuid}"]`)

  updatedOffenceRecordAppealLink = (chargeUuid: string): PageElement =>
    this.updatedOffences().find(`[data-qa="record-appeal-link-${chargeUuid}"]`)

  updateAppealOutcomeLink = (chargeUuid: string): PageElement => cy.get(`[data-qa="update-outcome-link-${chargeUuid}"]`)

  selectConsecutiveConcurrentLink = (chargeUuid: string): PageElement =>
    cy.get(`a[href$="/offences/${chargeUuid}/select-consecutive-concurrent"]`)

  updatedOffences = (): PageElement => cy.get('[data-qa="updatedOffences"]')
}
