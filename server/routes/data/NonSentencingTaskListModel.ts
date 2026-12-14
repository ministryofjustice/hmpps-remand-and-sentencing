import type { CourtAppearance, TaskListItem, TaskListItemStatus, UrlParameters } from 'models'
import TaskListModel from './TaskListModel'
import { CourtAppearanceOutcome } from '../../@types/remandAndSentencingApi'
import JourneyUrls from './JourneyUrls'

export default class NonSentencingTaskListModel extends TaskListModel {
  constructor(
    urlParameters: UrlParameters,
    courtAppearance: CourtAppearance,
    caseReferenceSet: boolean,
    appearanceOutcome: CourtAppearanceOutcome,
  ) {
    super(
      urlParameters.nomsId,
      urlParameters.addOrEditCourtCase,
      urlParameters.addOrEditCourtAppearance,
      urlParameters.courtCaseReference,
      urlParameters.appearanceReference,
    )
    this.items = [
      this.getAppearanceInformationItem(courtAppearance, caseReferenceSet),
      this.getOffenceSentencesItem(courtAppearance),
    ]
    const canSetNextCourtAppearance =
      appearanceOutcome?.dispositionCode === 'INTERIM' && !courtAppearance.isMissedHearing
    if (canSetNextCourtAppearance) {
      this.items.push(this.getNextCourtAppearanceItem(courtAppearance))
    }
    this.items.push(this.getCourtDocumentsItem(courtAppearance))
  }

  setPageHeading() {
    if (this.isAddCourtCase()) {
      this.pageHeading = 'Add a court case'
    } else {
      this.pageHeading = 'Add a hearing to a court case'
    }
  }

  setFinishHeading() {
    if (this.isAddCourtCase()) {
      this.finishHeading = 'Finish adding a court case'
    } else {
      this.finishHeading = 'Finish adding a hearing'
    }
  }

  getAppearanceInformationTitleText(): string {
    return 'Add hearing information'
  }

  allAppearanceInformationFilledOut(courtAppearance: CourtAppearance): boolean {
    return courtAppearance.warrantDate && courtAppearance.courtCode && courtAppearance.appearanceInformationAccepted
  }

  anyAppearanceInformationFilledOut(courtAppearance: CourtAppearance): boolean {
    return (
      courtAppearance.caseReferenceNumber !== undefined ||
      courtAppearance.warrantDate !== undefined ||
      courtAppearance.courtCode !== undefined ||
      courtAppearance.appearanceInformationAccepted
    )
  }

  getOffenceSentenceTitleText(): string {
    if (this.isAddCourtCase()) {
      return 'Add offences'
    }

    return 'Review offences'
  }

  getOffenceSentenceHref(courtAppearance: CourtAppearance): string {
    let href
    if (this.allAppearanceInformationFilledOut(courtAppearance)) {
      if (courtAppearance.isMissedHearing && courtAppearance.offences.length === 0) {
        href = JourneyUrls.selectMissedHearingOffences(
          this.nomsId,
          this.addOrEditCourtCase,
          this.courtCaseReference,
          this.addOrEditCourtAppearance,
          this.appearanceReference,
        )
      } else if (courtAppearance.offences.length === 0) {
        href = JourneyUrls.addAnotherOffence(
          this.nomsId,
          this.addOrEditCourtCase,
          this.courtCaseReference,
          this.addOrEditCourtAppearance,
          this.appearanceReference,
          '0',
        )
      } else if (this.isAddCourtCase()) {
        href = JourneyUrls.checkOffenceAnswers(
          this.nomsId,
          this.addOrEditCourtCase,
          this.courtCaseReference,
          this.addOrEditCourtAppearance,
          this.appearanceReference,
        )
      } else {
        href = JourneyUrls.reviewOffences(
          this.nomsId,
          this.addOrEditCourtCase,
          this.courtCaseReference,
          this.addOrEditCourtAppearance,
          this.appearanceReference,
        )
      }
    }
    return href
  }

  getOffenceSentenceStatus(courtAppearance: CourtAppearance): TaskListItemStatus {
    const appearanceInfoComplete = this.allAppearanceInformationFilledOut(courtAppearance)
    const isAddJourney = this.isAddCourtCase()
    if (!appearanceInfoComplete) {
      return {
        text: 'Cannot start yet',
        classes: 'govuk-task-list__status--cannot-start-yet',
      }
    }
    if (courtAppearance.offenceSentenceAccepted) {
      return {
        text: 'Completed',
      }
    }
    if (appearanceInfoComplete && !isAddJourney && courtAppearance.caseOutcomeAppliedAll === 'true') {
      return {
        tag: {
          text: 'Optional',
          classes: 'govuk-tag--grey',
        },
      }
    }

    return {
      tag: {
        text: 'Incomplete',
        classes: 'govuk-tag--blue',
      },
    }
  }

  private getNextCourtAppearanceItem(courtAppearance: CourtAppearance): TaskListItem {
    return {
      title: {
        text: this.getNextCourtAppearanceTitleText(),
        classes: 'govuk-link--no-visited-state',
      },

      href: this.allAppearanceInformationFilledOut(courtAppearance)
        ? this.getNextCourtAppearanceHref(courtAppearance)
        : null,
      status: this.getNextCourtAppearanceStatus(courtAppearance),
    }
  }

  private getNextCourtAppearanceTitleText(): string {
    return 'Next court appearance'
  }

  private getNextCourtAppearanceHref(courtAppearance: CourtAppearance): string {
    if (!this.allAppearanceInformationFilledOut(courtAppearance)) {
      return null
    }
    let href = JourneyUrls.nextAppearanceSelect(
      this.nomsId,
      this.addOrEditCourtCase,
      this.courtCaseReference,
      this.addOrEditCourtAppearance,
      this.appearanceReference,
    )
    if (courtAppearance.nextCourtAppearanceAccepted) {
      href = JourneyUrls.checkNextAppearanceAnswers(
        this.nomsId,
        this.addOrEditCourtCase,
        this.courtCaseReference,
        this.addOrEditCourtAppearance,
        this.appearanceReference,
      )
    }
    return href
  }

  private getNextCourtAppearanceStatus(courtAppearance: CourtAppearance): TaskListItemStatus {
    let status: TaskListItemStatus = {
      tag: {
        text: 'Incomplete',
        classes: 'govuk-tag--blue',
      },
    }
    if (!this.allAppearanceInformationFilledOut(courtAppearance)) {
      status = {
        text: 'Cannot start yet',
        classes: 'govuk-task-list__status--cannot-start-yet',
      }
    } else if (courtAppearance.nextCourtAppearanceAccepted) {
      status = {
        text: 'Completed',
      }
    }

    return status
  }

  getCourtDocumentsHref(courtAppearance: CourtAppearance, documentsAvailable: boolean): string {
    let href
    if (documentsAvailable || this.allAppearanceInformationFilledOut(courtAppearance)) {
      href = JourneyUrls.uploadCourtDocuments(
        this.nomsId,
        this.addOrEditCourtCase,
        this.courtCaseReference,
        this.addOrEditCourtAppearance,
        this.appearanceReference,
      )
    }
    return href
  }
}
