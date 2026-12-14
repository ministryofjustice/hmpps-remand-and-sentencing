import { RequestHandler } from 'express'
import type { UrlParameters } from 'models'
import CourtAppearanceService from '../services/courtAppearanceService'
import CourtRegisterService from '../services/courtRegisterService'
import logger from '../../logger'
import ManageOffencesService from '../services/manageOffencesService'
import { offencesToOffenceDescriptions } from '../utils/utils'
import RefDataService from '../services/refDataService'

export default function setupCurrentCourtAppearance(
  courtAppearanceService: CourtAppearanceService,
  courtRegisterService: CourtRegisterService,
  manageOffenceService: ManageOffencesService,
  refDataService: RefDataService,
): RequestHandler {
  return async (req, res, next) => {
    const urlParameters = req.params as unknown as UrlParameters
    const courtAppearance = courtAppearanceService.getSessionCourtAppearance(req.session, urlParameters)

    res.locals.courtAppearance = courtAppearance
    res.locals.offences = courtAppearance.offences
    res.locals.isAddCourtAppearance = urlParameters.addOrEditCourtAppearance === 'add-court-appearance'
    res.locals.isNonSentencingToSentencingJourney =
      urlParameters.addOrEditCourtCase === 'edit-court-case' &&
      urlParameters.addOrEditCourtAppearance === 'add-court-appearance' &&
      courtAppearance.warrantType === 'SENTENCING'

    res.locals.warrantOrHearing = courtAppearance.warrantType === 'SENTENCING' ? 'warrant' : 'hearing'
    let hearingDetailsPanelDateKey = 'Hearing date'
    if (courtAppearance.warrantType === 'SENTENCING') {
      hearingDetailsPanelDateKey = 'Warrant date'
    } else if (courtAppearance.warrantType === 'APPEAL') {
      hearingDetailsPanelDateKey = 'Appeal date'
    }
    res.locals.hearingDetailsPanelDateKey = hearingDetailsPanelDateKey
    const offenceCodes = Array.from(new Set(courtAppearance.offences.map(offence => offence.offenceCode)))
    res.locals.offenceNameMap = await manageOffenceService.getOffenceMap(
      offenceCodes,
      req.user.username,
      offencesToOffenceDescriptions(courtAppearance.offences, []),
    )
    if (courtAppearance.courtCode) {
      try {
        const court = await courtRegisterService.findCourtById(courtAppearance.courtCode, req.user.username)
        res.locals.courtAppearanceCourtName = court.courtName
      } catch (e) {
        logger.error(e)
        res.locals.courtAppearanceCourtName = courtAppearance.courtCode
      }
    }
    let overallCaseOutcome: string = courtAppearance.legacyData?.outcomeDescription ?? 'Not entered'
    if (courtAppearance.appearanceOutcomeUuid) {
      overallCaseOutcome = (
        await refDataService.getAppearanceOutcomeByUuid(courtAppearance.appearanceOutcomeUuid, req.user.username)
      ).outcomeName
    }
    res.locals.overallCaseOutcome = overallCaseOutcome
    res.locals.showHearingDetails = true
    next()
  }
}
