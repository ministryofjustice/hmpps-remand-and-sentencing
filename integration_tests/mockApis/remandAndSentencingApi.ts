import { SuperAgentRequest } from 'superagent'
import { stubFor, verifyRequest } from './wiremock'
import REPLACEMENT_OUTCOME_UUID from '../../server/utils/constants'

export type SentenceType = { sentenceTypeUuid: string; description: string; classification: string }

export default {
  stubCreateCourtCase: (): SuperAgentRequest => {
    return stubFor({
      request: {
        method: 'PUT',
        urlPattern:
          '/remand-and-sentencing-api/court-case/([a-f0-9]{8}-?[a-f0-9]{4}-?4[a-f0-9]{3}-?[89ab][a-f0-9]{3}-?[a-f0-9]{12})',
      },
      response: {
        status: 201,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: {
          courtCaseUuid: 'c455ab5b-fb49-4ac3-bf44-57b7f9b73019',
        },
      },
    })
  },

  stubSearchCourtCases: ({ sortBy = 'STATUS_APPEARANCE_DATE_DESC' }: { sortBy: string }): SuperAgentRequest => {
    return stubFor({
      request: {
        method: 'GET',
        urlPath: '/remand-and-sentencing-api/court-case/paged/search',
        queryParameters: {
          prisonerId: {
            equalTo: 'A1234AB',
          },
          pagedCourtCaseOrderBy: {
            equalTo: sortBy,
          },
        },
      },
      response: {
        status: 200,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: {
          totalPages: 0,
          totalElements: 1,
          size: 20,
          content: [
            {
              prisonerId: 'A1234AB',
              courtCaseUuid: '3fa85f64-5717-4562-b3fc-2c963f66afa6',
              courtCaseStatus: 'ACTIVE',
              appearanceCount: 2,
              caseReferences: ['C894623', 'F23325', 'J39596'],
              firstDayInCustody: '2022-10-15',
              firstDayInCustodyWarrantType: 'NON_SENTENCING',
              latestCourtAppearance: {
                caseReference: 'C894623',
                courtCode: 'ACCRYC',
                warrantDate: '2023-12-15',
                warrantType: 'NON_SENTENCING',
                outcome: 'Remanded in custody',
                nextCourtAppearance: {
                  appearanceDate: '2024-12-15',
                  appearanceTime: '10:30:00.000000000',
                  courtCode: 'BCC',
                  appearanceTypeDescription: 'Court appearance',
                  futureSkeletonAppearanceUuid: '5286de02-77ed-4ff6-b597-a05c3e2c4e0f',
                },
                charges: [
                  {
                    offenceCode: 'PS90037',
                    offenceStartDate: '2023-12-15',
                    createdAt: '2025-07-10T14:30:00.000Z',
                    outcome: {
                      outcomeUuid: '85ffc6bf-6a2c-4f2b-8db8-5b466b602537',
                      outcomeName: 'Remanded in custody',
                    },
                  },
                  {
                    offenceCode: 'PS11111',
                    createdAt: '2025-07-10T14:31:00.000Z',
                    outcome: {
                      outcomeUuid: '92e69bb5-9769-478b-9ee6-77c91808d9af',
                      outcomeName: 'Commit to Crown Court for trial in custody',
                    },
                    legacyData: {
                      offenceDescription: 'A legacy offence description',
                    },
                  },
                ],
                periodLengths: [],
              },
              legacyData: {
                caseReferences: [
                  {
                    offenderCaseReference: 'C894623',
                    updatedDate: '2023-12-15T10:15:30',
                  },
                  {
                    offenderCaseReference: 'F23325',
                    updatedDate: '2022-10-15T10:15:30',
                  },
                  {
                    offenderCaseReference: 'J39596',
                    updatedDate: '2021-10-15T10:15:30',
                  },
                ],
              },
              canBreach: false,
              canAppeal: false,
              hasUnconfirmedConsecutiveToFixSentences: false,
              hasRecalls: false,
              canAddHearing: true,
            },
            {
              prisonerId: 'A1234AB',
              courtCaseUuid: '84ab3dc4-7bd7-4b14-a1ae-6434f7e2cc8b',
              courtCaseStatus: 'INACTIVE',
              appearanceCount: 1,
              caseReferences: ['C894623'],
              firstDayInCustody: '2023-12-15',
              firstDayInCustodyWarrantType: 'NON_SENTENCING',
              latestCourtAppearance: {
                caseReference: 'C894623',
                courtCode: 'ACCRYC',
                warrantDate: '2023-12-15',
                warrantType: 'NON_SENTENCING',
                outcome: 'A Nomis outcome',
                legacyData: {
                  postedDate: '10-10-2015',
                  nomisOutcomeCode: '5789714',
                  outcomeDescription: 'A Nomis outcome',
                  outcomeDispositionCode: 'I',
                  outcomeConvictionFlag: false,
                },
                nextCourtAppearance: {
                  appearanceDate: '2024-12-15',
                  courtCode: 'Birmingham Crown Court',
                  appearanceTypeDescription: 'Court appearance',
                },
                charges: [
                  {
                    offenceCode: 'PS90037',
                    offenceStartDate: '2023-12-15',
                    legacyData: {
                      postedDate: '10-10-2015',
                      nomisOutcomeCode: '5789714',
                      outcomeDescription: 'A Nomis outcome',
                      outcomeDispositionCode: 'I',
                      outcomeConvictionFlag: false,
                    },
                  },
                ],
                periodLengths: [],
              },
              canBreach: false,
              canAppeal: false,
              hasUnconfirmedConsecutiveToFixSentences: false,
              hasRecalls: false,
              canAddHearing: true,
            },
            {
              prisonerId: 'A1234AB',
              courtCaseUuid: '261911e2-6346-42e0-b025-a806048f4d04',
              courtCaseStatus: 'ACTIVE',
              legacyData: {
                caseReferences: [
                  {
                    updatedDate: '2024-10-10T08:47:37Z',
                    offenderCaseReference: 'XX1234',
                  },
                  {
                    updatedDate: '2024-10-09T13:40:56Z',
                    offenderCaseReference: 'YY1234',
                  },
                ],
              },
              appearanceCount: 1,
              caseReferences: ['XX1234', 'YY1234'],
              firstDayInCustody: '2024-01-23',
              firstDayInCustodyWarrantType: 'SENTENCING',
              overallSentenceLength: {
                years: 1,
                months: null,
                weeks: null,
                days: null,
                order: 'years,months,weeks,days',
                type: 'OVERALL_SENTENCE_LENGTH',
              },
              mergedFromCases: null,
              latestCourtAppearance: {
                caseReference: 'XX1234',
                courtCode: 'ACCRYC',
                warrantDate: '2024-01-23',
                warrantType: 'SENTENCING',
                outcome: 'Imprisonment',
                convictionDate: '2023-10-23',
                legacyData: null,
                nextCourtAppearance: null,
                charges: [
                  {
                    offenceCode: 'PS90037',
                    offenceStartDate: '2023-10-11',
                    offenceEndDate: null,
                    outcome: {
                      outcomeUuid: 'f4617346-3b8e-467b-acc4-a4fab809ed3b',
                      outcomeName: 'Imprisonment',
                    },
                    legacyData: null,
                    sentence: {
                      sentenceUuid: '29fa8c7f-7ba1-4033-ac4d-83ff0c125a45',
                      chargeNumber: '1',
                      sentenceServeType: 'FORTHWITH',
                      consecutiveToSentenceUuid: null,
                      convictionDate: '2023-10-12',
                      sentenceType: null,
                      legacyData: {
                        sentenceCalcType: 'A',
                        sentenceCategory: 'B',
                        sentenceTypeDesc: 'A NOMIS Sentence Type',
                      },
                      fineAmount: null,
                      periodLengths: [
                        {
                          periodLengthUuid: '5f4214fe-f607-4c04-9990-e7dacc9ba26d',
                          years: 1,
                          months: null,
                          weeks: null,
                          days: null,
                          order: 'years,months,weeks,days',
                          type: 'TARIFF_LENGTH',
                          legacyData: null,
                        },
                      ],
                      hasRecall: false,
                      status: 'INACTIVE',
                    },
                  },
                  {
                    offenceCode: 'PS90037',
                    offenceStartDate: '2024-05-11',
                    offenceEndDate: null,
                    outcome: {
                      outcomeUuid: 'f4617346-3b8e-467b-acc4-a4fab809ed3b',
                      outcomeName: 'Imprisonment',
                    },
                    legacyData: null,
                    sentence: {
                      sentenceUuid: '7484fdbc-8e74-4590-b842-b131a004ab61',
                      chargeNumber: '2',
                      sentenceServeType: 'CONCURRENT',
                      consecutiveToSentenceUuid: null,
                      convictionDate: '2024-05-11',
                      sentenceType: null,
                      legacyData: {
                        sentenceCalcType: 'C',
                        sentenceCategory: 'D',
                        sentenceTypeDesc: 'A NOMIS Fine Sentence Type',
                      },
                      fineAmount: 10,
                      periodLengths: [
                        {
                          periodLengthUuid: '103273ac-3c40-4f93-82e0-d1680bfd12a4',
                          years: null,
                          months: 6,
                          weeks: null,
                          days: null,
                          order: 'years,months,weeks,days',
                          type: 'TERM_LENGTH',
                          legacyData: null,
                        },
                      ],
                    },
                  },
                  {
                    offenceCode: 'PS90037',
                    offenceStartDate: '2023-05-11',
                    offenceEndDate: null,
                    legacyData: null,
                    outcome: {
                      outcomeUuid: 'f4617346-3b8e-467b-acc4-a4fab809ed3b',
                      outcomeName: 'Imprisonment',
                    },
                    sentence: {
                      sentenceUuid: 'fda6e6b3-fd5d-480d-b7e6-cf6457e2826b',
                      chargeNumber: '3',
                      sentenceServeType: 'CONSECUTIVE',
                      consecutiveToSentenceUuid: '8e33074a-3240-4073-923a-b69b642e037c',
                      convictionDate: '2024-05-11',
                      sentenceType: null,
                      legacyData: {
                        sentenceCalcType: 'C',
                        sentenceCategory: 'D',
                        sentenceTypeDesc: 'A NOMIS Fine Sentence Type',
                      },
                      fineAmount: 10,
                      periodLengths: [
                        {
                          periodLengthUuid: '3599b7c7-7393-4022-b23d-5eb889b02af5',
                          years: null,
                          months: 2,
                          weeks: null,
                          days: null,
                          order: 'years,months,weeks,days',
                          type: 'TERM_LENGTH',
                          legacyData: null,
                        },
                      ],
                    },
                  },
                  {
                    offenceCode: 'PS90037',
                    offenceStartDate: '2024-01-07',
                    offenceEndDate: null,
                    outcome: {
                      outcomeUuid: 'f4617346-3b8e-467b-acc4-a4fab809ed3b',
                      outcomeName: 'Imprisonment',
                    },
                    legacyData: null,
                    sentence: {
                      sentenceUuid: 'f8fb24e0-aef2-4cab-ab39-23ba9429579d',
                      chargeNumber: '4',
                      sentenceServeType: 'CONSECUTIVE',
                      consecutiveToSentenceUuid: '29fa8c7f-7ba1-4033-ac4d-83ff0c125a45',
                      convictionDate: '2024-05-11',
                      sentenceType: null,
                      legacyData: {
                        sentenceCalcType: 'C',
                        sentenceCategory: 'D',
                        sentenceTypeDesc: 'A NOMIS Fine Sentence Type',
                      },
                      fineAmount: 10,
                      periodLengths: [
                        {
                          periodLengthUuid: '1f099408-29fb-4636-8d66-fc95b8f1540d',
                          years: null,
                          months: 3,
                          weeks: null,
                          days: null,
                          order: 'years,months,weeks,days',
                          type: 'TERM_LENGTH',
                          legacyData: null,
                        },
                      ],
                    },
                  },
                ],
                periodLengths: [
                  {
                    years: 1,
                    months: null,
                    weeks: null,
                    days: null,
                    order: 'years,months,weeks,days',
                    type: 'OVERALL_SENTENCE_LENGTH',
                  },
                ],
              },
              canAppeal: true,
              canBreach: true,
              hasUnconfirmedConsecutiveToFixSentences: false,
              hasRecalls: false,
              canAddHearing: false,
            },
            {
              prisonerId: 'A1234AB',
              courtCaseUuid: 'e3ef1929-98b7-4034-bfdf-5c597f51fca7',
              courtCaseStatus: 'INACTIVE',
              appearanceCount: 1,
              caseReferences: ['XX1234'],
              firstDayInCustody: '2024-01-23',
              firstDayInCustodyWarrantType: 'SENTENCING',
              latestCourtAppearance: {
                caseReference: 'XX1234',
                courtCode: 'ACCRYC',
                warrantDate: '2024-01-23',
                warrantType: 'SENTENCING',
                outcome: 'Imprisonment',
                convictionDate: null,
                legacyData: null,
                nextCourtAppearance: null,
                charges: [
                  {
                    offenceCode: 'PS90037',
                    offenceStartDate: '2025-05-20',
                    outcome: {
                      outcomeUuid: 'f4617346-3b8e-467b-acc4-a4fab809ed3b',
                      outcomeName: 'Imprisonment',
                    },
                    legacyData: null,
                    sentence: {
                      sentenceUuid: 'f327bc1d-610f-41ee-b700-410c08a9cefa',
                      chargeNumber: '1',
                      sentenceServeType: 'FORTHWITH',
                      consecutiveToSentenceUuid: null,
                      convictionDate: '2023-10-12',
                      sentenceType: null,
                      legacyData: {
                        sentenceCalcType: 'A',
                        sentenceCategory: 'B',
                        sentenceTypeDesc: 'A NOMIS Sentence Type',
                      },
                      fineAmount: null,
                      periodLengths: [
                        {
                          periodLengthUuid: '88d80943-fb33-4e48-a694-2e4a980261d9',
                          years: 1,
                          months: null,
                          weeks: null,
                          days: null,
                          order: 'years,months,weeks,days',
                          type: 'TARIFF_LENGTH',
                          legacyData: null,
                        },
                      ],
                      hasRecall: true,
                    },
                  },
                ],
                periodLengths: [],
              },
              canBreach: false,
              canAppeal: true,
              hasUnconfirmedConsecutiveToFixSentences: false,
              hasRecalls: true,
              canAddHearing: true,
            },
            {
              prisonerId: 'PRI123',
              courtCaseUuid: 'c0f90a3c-f1c5-4e2e-9360-2a9d7bd33dda',
              courtCaseStatus: 'MERGED',
              legacyData: {
                caseReferences: [
                  {
                    offenderCaseReference: 'NOMIS123',
                    updatedDate: '2025-06-05T07:23:16.79636',
                  },
                ],
              },
              appearanceCount: 1,
              caseReferences: ['NOMIS123'],
              firstDayInCustody: '2025-06-05',
              firstDayInCustodyWarrantType: 'NON_SENTENCING',
              overallSentenceLength: null,
              latestCourtAppearance: {
                caseReference: 'NOMIS123',
                courtCode: 'ACCRYC',
                warrantDate: '2025-06-05',
                warrantType: 'NON_SENTENCING',
                outcome: 'Outcome Description',
                convictionDate: null,
                legacyData: {
                  postedDate: '2025-06-05',
                  nomisOutcomeCode: '1',
                  outcomeDescription: 'Outcome Description',
                  nextEventDateTime: '2025-06-15T07:23:16.796353',
                  appearanceTime: '07:23:16',
                  outcomeDispositionCode: 'I',
                  outcomeConvictionFlag: false,
                },
                nextCourtAppearance: null,
                charges: [
                  {
                    offenceCode: 'PS90037',
                    offenceStartDate: '2025-06-05',
                    offenceEndDate: null,
                    outcome: null,
                    legacyData: {
                      postedDate: '2025-06-05',
                      nomisOutcomeCode: '1',
                      outcomeDescription: 'Outcome Description',
                      outcomeDispositionCode: 'I',
                      outcomeConvictionFlag: false,
                    },
                    sentence: null,
                    mergedFromCase: {
                      caseReference: 'NOMIS123',
                      courtCode: 'ACCRYC',
                      warrantDate: '2025-06-05',
                      mergedFromDate: '2019-06-05',
                    },
                  },
                ],
                periodLengths: [],
              },
              mergedFromCases: [
                {
                  caseReference: 'NOMIS123',
                  courtCode: 'ACCRYC',
                  warrantDate: '2025-06-05',
                  mergedFromDate: '2019-06-05',
                },
              ],
              mergedToCase: {
                caseReference: 'NOMIS897',
                courtCode: 'ACCRYC',
                warrantDate: '2025-06-26',
                mergedToDate: '2024-02-25',
              },
              canBreach: false,
              canAppeal: false,
              hasUnconfirmedConsecutiveToFixSentences: false,
              hasRecalls: false,
              canAddHearing: false,
            },
            {
              prisonerId: 'PRI123',
              courtCaseUuid: 'fa078b3d-7c29-4f61-8120-b40b16ed9633',
              courtCaseStatus: 'ACTIVE',
              legacyData: {
                caseReferences: [
                  {
                    offenderCaseReference: 'C894623',
                    updatedDate: '2025-06-05T07:23:16.79636',
                  },
                ],
              },
              appearanceCount: 2,
              caseReferences: ['C894623'],
              firstDayInCustody: '2025-06-05',
              firstDayInCustodyWarrantType: 'NON_SENTENCING',
              overallSentenceLength: null,
              latestCourtAppearance: {
                caseReference: 'C894623',
                criminalAppealOfficeReference: 'G35461',
                courtCode: 'ACCRYC',
                warrantDate: '2025-10-05',
                warrantType: 'APPEAL',
                outcome: 'Sentence varied',
                convictionDate: null,
                legacyData: null,
                nextCourtAppearance: null,
                charges: [
                  {
                    offenceCode: 'PS90037',
                    offenceStartDate: '2025-09-05',
                    offenceEndDate: null,
                    outcome: {
                      outcomeUuid: '42a30fcd-51c0-4c18-95f9-e3a364eb9176',
                      outcomeName: 'Sentence varied',
                    },
                    legacyData: {
                      postedDate: '2025-06-05',
                      nomisOutcomeCode: null,
                      outcomeDescription: null,
                      outcomeDispositionCode: null,
                      outcomeConvictionFlag: false,
                      offenceDescription: 'A NOMIS description',
                    },
                    sentence: null,
                    mergedFromCase: null,
                  },
                ],
                periodLengths: [],
              },
              mergedFromCase: [],
              mergedToCase: null,
              allAppearancesHaveRecall: false,
              canAppeal: true,
              canBreach: false,
              hasUnconfirmedConsecutiveToFixSentences: false,
              hasRecalls: false,
              canAddHearing: false,
            },
            {
              prisonerId: 'PRI123',
              courtCaseUuid: 'cb0469bd-aca1-4ae7-9a65-46366ea5d48e',
              courtCaseStatus: 'ACTIVE',
              legacyData: {
                caseReferences: [
                  {
                    offenderCaseReference: 'C894623',
                    updatedDate: '2025-06-05T07:23:16.79636',
                  },
                ],
              },
              appearanceCount: 2,
              caseReferences: ['C894623'],
              firstDayInCustody: '2025-06-05',
              firstDayInCustodyWarrantType: 'NON_SENTENCING',
              overallSentenceLength: null,
              latestCourtAppearance: {
                caseReference: 'C894623',
                criminalAppealOfficeReference: null,
                courtCode: 'ACCRYC',
                warrantDate: '2026-06-05',
                warrantType: 'BREACH_OF_SUPERVISION_REQUIREMENTS',
                outcome: 'DTO (Detention and Training Order)',
                convictionDate: null,
                legacyData: null,
                nextCourtAppearance: null,
                charges: [
                  {
                    offenceCode: 'PS90037',
                    offenceStartDate: '2025-09-05',
                    offenceEndDate: null,
                    outcome: {
                      outcomeUuid: 'e022f78a-016a-4e11-905b-66a1fee27584',
                      outcomeName: 'DTO (Detention and Training Order)',
                    },
                    legacyData: {
                      postedDate: '2025-06-05',
                      nomisOutcomeCode: null,
                      outcomeDescription: null,
                      outcomeDispositionCode: null,
                      outcomeConvictionFlag: false,
                      offenceDescription: 'A NOMIS description',
                    },
                    sentence: null,
                    mergedFromCase: null,
                  },
                ],
                periodLengths: [
                  {
                    periodLengthUuid: '8a42be27-ece5-44a8-9636-3af62a3903a7',
                    years: null,
                    months: null,
                    weeks: null,
                    days: 41,
                    order: 'years,months,weeks,days',
                    type: 'BREACH_OF_SUPERVISION_REQUIREMENTS',
                  },
                ],
              },
              mergedFromCase: [],
              mergedToCase: null,
              allAppearancesHaveRecall: false,
              canAppeal: true,
              canBreach: true,
              hasUnconfirmedConsecutiveToFixSentences: false,
              hasRecalls: false,
              canAddHearing: false,
            },
            {
              prisonerId: 'PRI123',
              courtCaseUuid: 'db3e04ce-69f9-4480-ae3b-d17eb6ba15ef',
              courtCaseStatus: 'ACTIVE',
              legacyData: {
                caseReferences: [
                  {
                    offenderCaseReference: 'HT32511',
                    updatedDate: '2025-06-05T07:23:16.79636',
                  },
                ],
              },
              appearanceCount: 2,
              caseReferences: ['HT32511'],
              firstDayInCustody: '2025-06-05',
              firstDayInCustodyWarrantType: 'NON_SENTENCING',
              overallSentenceLength: null,
              latestCourtAppearance: {
                caseReference: 'HT32511',
                criminalAppealOfficeReference: null,
                courtCode: 'ACCRYC',
                warrantDate: '2026-06-05',
                warrantType: 'BREACH_OF_IMPRISONABLE_OFFENCE',
                outcome: 'DTO (Detention and Training Order)',
                convictionDate: null,
                legacyData: null,
                nextCourtAppearance: null,
                charges: [
                  {
                    offenceCode: 'PS90037',
                    offenceStartDate: '2025-09-05',
                    offenceEndDate: null,
                    outcome: {
                      outcomeUuid: 'e022f78a-016a-4e11-905b-66a1fee27584',
                      outcomeName: 'DTO (Detention and Training Order)',
                    },
                    legacyData: {
                      postedDate: '2025-06-05',
                      nomisOutcomeCode: null,
                      outcomeDescription: null,
                      outcomeDispositionCode: null,
                      outcomeConvictionFlag: false,
                      offenceDescription: 'A NOMIS description',
                    },
                    sentence: {
                      sentenceUuid: 'e6728527-d9fd-4108-8166-58db8338e083',
                      chargeNumber: '-1',
                      sentenceServeType: 'CONCURRENT',
                      sentenceType: {
                        sentenceTypeUuid: 'cab9e914-e0de-48d0-9e72-0e1fc9a19cf4',
                        description: 'DTO',
                        classification: 'DTO',
                      },
                      periodLengths: [
                        {
                          periodLengthUuid: 'c86b943b-fd7e-4bb2-86f5-c4da25f8690d',
                          years: null,
                          months: 3,
                          weeks: null,
                          days: null,
                          order: 'years,months,weeks,days',
                          type: 'BREACH_OF_IMPRISONABLE_OFFENCE',
                        },
                      ],
                      hasRecall: false,
                    },
                    mergedFromCase: null,
                  },
                ],
                periodLengths: [
                  {
                    periodLengthUuid: 'c86b943b-fd7e-4bb2-86f5-c4da25f8690d',
                    years: null,
                    months: 3,
                    weeks: null,
                    days: null,
                    order: 'years,months,weeks,days',
                    type: 'BREACH_OF_IMPRISONABLE_OFFENCE',
                  },
                ],
              },
              mergedFromCase: [],
              mergedToCase: null,
              allAppearancesHaveRecall: false,
              canAppeal: true,
              canBreach: true,
              hasUnconfirmedConsecutiveToFixSentences: false,
              hasRecalls: false,
              canAddHearing: false,
            },
          ],
          number: 0,
          sort: {
            empty: true,
            sorted: true,
            unsorted: true,
          },
          numberOfElements: 0,
          pageable: {
            offset: 0,
            sort: {
              empty: true,
              sorted: true,
              unsorted: true,
            },
            pageSize: 0,
            pageNumber: 0,
            paged: true,
            unpaged: true,
          },
          last: true,
          first: true,
          empty: true,
          prisonerCourtCaseTotal: 1,
        },
      },
    })
  },

  stubEmptySearchCourtCases: ({ sortBy = 'STATUS_APPEARANCE_DATE_DESC' }: { sortBy: string }): SuperAgentRequest => {
    return stubFor({
      request: {
        method: 'GET',
        urlPath: '/remand-and-sentencing-api/court-case/paged/search',
        queryParameters: {
          prisonerId: {
            equalTo: 'A1234AB',
          },
          pagedCourtCaseOrderBy: {
            equalTo: sortBy,
          },
        },
      },
      response: {
        status: 200,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: {
          totalPages: 0,
          totalElements: 0,
          size: 0,
          content: [],
          number: 0,
          sort: {
            empty: true,
            sorted: true,
            unsorted: true,
          },
          numberOfElements: 0,
          pageable: {
            offset: 0,
            sort: {
              empty: true,
              sorted: true,
              unsorted: true,
            },
            pageSize: 0,
            pageNumber: 0,
            paged: true,
            unpaged: true,
          },
          last: false,
          first: false,
          empty: true,
          prisonerCourtCaseTotal: 0,
        },
      },
    })
  },

  stubGetLatestCourtAppearance: ({
    courtCaseUuid = '3fa85f64-5717-4562-b3fc-2c963f66afa6',
  }: {
    courtCaseUuid: string
  }): SuperAgentRequest => {
    return stubFor({
      request: {
        method: 'GET',
        urlPattern: `/remand-and-sentencing-api/court-case/${courtCaseUuid}/latest-appearance`,
      },
      response: {
        status: 200,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: {
          appearanceUuid: 'a6400fd8-aef4-4567-b18c-d1f452651933',
          warrantType: 'NON_SENTENCING',
          outcome: {
            outcomeUuid: '6da892fa-d85e-44de-95d4-a7f06c3a2dcb',
            outcomeName: 'Remanded in custody',
            nomisCode: '3452',
            outcomeType: 'REMAND',
            displayOrder: 10,
            relatedChargeOutcomeUuid: '85ffc6bf-6a2c-4f2b-8db8-5b466b602537',
          },
          courtCode: 'ACCRYC',
          courtCaseReference: 'C894623',
          appearanceDate: '2023-12-15',
          nextCourtAppearance: {
            appearanceDate: '2024-12-15',
            courtCode: 'ACCRYC',
            appearanceType: {
              appearanceTypeUuid: '63e8fce0-033c-46ad-9edf-391b802d547a',
              description: 'Court appearance',
              displayOrder: 10,
            },
            futureSkeletonAppearanceUuid: '5286de02-77ed-4ff6-b597-a05c3e2c4e0f',
          },
          charges: [
            {
              chargeUuid: '71bb9f7e-971c-4c34-9a33-43478baee74f',
              offenceCode: 'PS90037',
              offenceStartDate: '2023-05-12',
              outcome: {
                outcomeUuid: '85ffc6bf-6a2c-4f2b-8db8-5b466b602537',
                outcomeName: 'Remanded in custody',
                nomisCode: '3452',
                outcomeType: 'REMAND',
                displayOrder: 10,
                dispositionCode: 'INTERIM',
              },
            },
          ],
          deleteStatus: 'SUPPORTED',
          periodLengths: [],
        },
      },
    })
  },

  stubGetLatestCourtAppearanceWithMultipleOffences: ({
    courtCaseUuid = '3fa85f64-5717-4562-b3fc-2c963f66afa6',
    offenceCode = 'PS90037',
    firstOffenceValue,
    includeThirdOffence = false,
  }: {
    courtCaseUuid: string
    offenceCode?: string
    firstOffenceValue?: number
    includeThirdOffence?: boolean
  }): SuperAgentRequest => {
    return stubFor({
      request: {
        method: 'GET',
        urlPattern: `/remand-and-sentencing-api/court-case/${courtCaseUuid}/latest-appearance`,
      },
      response: {
        status: 200,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: {
          appearanceUuid: 'a6400fd8-aef4-4567-b18c-d1f452651933',
          warrantType: 'NON_SENTENCING',
          outcome: {
            outcomeUuid: '6da892fa-d85e-44de-95d4-a7f06c3a2dcb',
            outcomeName: 'Remanded in custody',
            nomisCode: '3452',
            outcomeType: 'REMAND',
            displayOrder: 10,
            relatedChargeOutcomeUuid: '85ffc6bf-6a2c-4f2b-8db8-5b466b602537',
          },
          courtCode: 'ACCRYC',
          courtCaseReference: 'C894623',
          appearanceDate: '2023-12-15',
          nextCourtAppearance: {
            appearanceDate: '2024-12-15',
            courtCode: 'ACCRYC',
            appearanceType: {
              appearanceTypeUuid: '63e8fce0-033c-46ad-9edf-391b802d547a',
              description: 'Court appearance',
              displayOrder: 10,
            },
            futureSkeletonAppearanceUuid: '5286de02-77ed-4ff6-b597-a05c3e2c4e0f',
          },
          charges: [
            {
              chargeUuid: '71bb9f7e-971c-4c34-9a33-43478baee74f',
              offenceCode,
              offenceStartDate: '2023-05-12',
              value: firstOffenceValue,
              outcome: {
                outcomeUuid: '85ffc6bf-6a2c-4f2b-8db8-5b466b602537',
                outcomeName: 'Remanded in custody',
                nomisCode: '3452',
                outcomeType: 'REMAND',
                displayOrder: 10,
                dispositionCode: 'INTERIM',
              },
            },
            {
              chargeUuid: '82cc9f7e-971c-4c34-9a33-43478baee750',
              offenceCode,
              offenceStartDate: '2023-05-12',
              outcome: {
                outcomeUuid: '85ffc6bf-6a2c-4f2b-8db8-5b466b602537',
                outcomeName: 'Remanded in custody',
                nomisCode: '3452',
                outcomeType: 'REMAND',
                displayOrder: 10,
                dispositionCode: 'INTERIM',
              },
            },
            ...(includeThirdOffence
              ? [
                  {
                    chargeUuid: '93dd9f7e-971c-4c34-9a33-43478baee751',
                    offenceCode,
                    offenceStartDate: '2023-05-12',
                    outcome: {
                      outcomeUuid: '85ffc6bf-6a2c-4f2b-8db8-5b466b602537',
                      outcomeName: 'Remanded in custody',
                      nomisCode: '3452',
                      outcomeType: 'REMAND',
                      displayOrder: 10,
                      dispositionCode: 'INTERIM',
                    },
                  },
                ]
              : []),
          ],
          deleteStatus: 'SUPPORTED',
          periodLengths: [],
        },
      },
    })
  },

  stubGetLatestCourtAppearanceWithSentencing: ({
    courtCaseUuid = '3fa85f64-5717-4562-b3fc-2c963f66afa6',
  }: {
    courtCaseUuid: string
  }): SuperAgentRequest => {
    return stubFor({
      request: {
        method: 'GET',
        urlPattern: `/remand-and-sentencing-api/court-case/${courtCaseUuid}/latest-appearance`,
      },
      response: {
        status: 200,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: {
          appearanceUuid: 'a6400fd8-aef4-4567-b18c-d1f452651933',
          outcome: {
            outcomeUuid: '62412083-9892-48c9-bf01-7864af4a8b3c',
            outcomeName: 'Imprisonment',
            nomisCode: '09753',
            outcomeType: 'SENTENCING',
            displayOrder: 10,
            relatedChargeOutcomeUuid: '85ffc6bf-6a2c-4f2b-8db8-5b466b602537',
          },
          courtCode: 'ACCRYC',
          courtCaseReference: 'C894623',
          appearanceDate: '2023-12-15',
          warrantType: 'SENTENCING',
          overallSentenceLength: {
            years: 4,
            months: 5,
            weeks: null,
            days: null,
            periodOrder: 'years,months',
            periodLengthType: 'OVERALL_SENTENCE_LENGTH',
          },
          charges: [
            {
              chargeUuid: '71bb9f7e-971c-4c34-9a33-43478baee74f',
              offenceCode: 'PS90037',
              offenceStartDate: '2023-12-15',
              outcome: {
                outcomeUuid: '62412083-9892-48c9-bf01-7864af4a8b3c',
                outcomeName: 'Imprisonment',
                nomisCode: '09753',
                outcomeType: 'SENTENCING',
                displayOrder: 10,
                dispositionCode: 'FINAL',
              },
              sentence: {
                sentenceUuid: '3a0a10d5-1ba0-403b-86d6-8cc75ee88454',
                countNumber: '1',
                periodLengths: [
                  {
                    years: 4,
                    months: 5,
                    periodOrder: 'years,months',
                    periodLengthType: 'SENTENCE_LENGTH',
                  },
                ],
                sentenceServeType: 'FORTHWITH',
                sentenceType: {
                  sentenceTypeUuid: '467e2fa8-fce1-41a4-8110-b378c727eed3',
                  description: 'SDS (Standard Determinate Sentence)',
                  classification: 'STANDARD',
                },
              },
            },
          ],
          deleteStatus: 'SUPPORTED',
          periodLengths: [
            {
              years: 4,
              months: 5,
              weeks: null,
              days: null,
              periodOrder: 'years,months',
              periodLengthType: 'OVERALL_SENTENCE_LENGTH',
            },
          ],
        },
      },
    })
  },

  stubGetLatestCourtAppearanceSameNextAppearanceDate: ({
    warrantDate = '',
  }: {
    warrantDate: string
  }): SuperAgentRequest => {
    return stubFor({
      request: {
        method: 'GET',
        urlPattern: '/remand-and-sentencing-api/court-case/3fa85f64-5717-4562-b3fc-2c963f66afa6/latest-appearance',
      },
      response: {
        status: 200,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: {
          appearanceUuid: 'a6400fd8-aef4-4567-b18c-d1f452651933',
          outcome: {
            outcomeUuid: '6da892fa-d85e-44de-95d4-a7f06c3a2dcb',
            outcomeName: 'Remanded in custody',
            nomisCode: '3452',
            outcomeType: 'REMAND',
            displayOrder: 10,
            relatedChargeOutcomeUuid: '85ffc6bf-6a2c-4f2b-8db8-5b466b602537',
          },
          courtCode: 'ACCRYC',
          courtCaseReference: 'C894623',
          appearanceDate: '2023-12-15',
          nextCourtAppearance: {
            appearanceDate: warrantDate,
            courtCode: 'WRTH',
            appearanceType: {
              appearanceTypeUuid: '63e8fce0-033c-46ad-9edf-391b802d547a',
              description: 'Court appearance',
              displayOrder: 10,
            },
          },
          charges: [
            {
              chargeUuid: '71bb9f7e-971c-4c34-9a33-43478baee74f',
              offenceCode: 'PS90037',
              offenceStartDate: '2023-12-15',
              outcome: {
                outcomeUuid: '85ffc6bf-6a2c-4f2b-8db8-5b466b602537',
                outcomeName: 'Remanded in custody',
                nomisCode: '3452',
                outcomeType: 'REMAND',
                displayOrder: 10,
                dispositionCode: 'INTERIM',
              },
            },
          ],
          deleteStatus: 'SUPPORTED',
          periodLengths: [],
        },
      },
    })
  },

  verifyCreateNonSentenceCourtCaseRequest: ({
    nextAppearanceDate = '',
  }: {
    nextAppearanceDate: string
  }): Promise<number> => {
    return verifyRequest({
      requestUrlPattern:
        '/remand-and-sentencing-api/court-case/([a-f0-9]{8}-?[a-f0-9]{4}-?4[a-f0-9]{3}-?[89ab][a-f0-9]{3}-?[a-f0-9]{12})',
      method: 'PUT',
      body: {
        prisonerId: 'A1234AB',
        prisonId: 'MDI',
        appearances: [
          {
            // eslint-disable-next-line no-template-curly-in-string
            courtCaseUuid: '${json-unit.any-string}',
            // eslint-disable-next-line no-template-curly-in-string
            appearanceUuid: '${json-unit.any-string}',
            outcomeUuid: '6da892fa-d85e-44de-95d4-a7f06c3a2dcb',
            courtCode: 'ACCRYC',
            courtCaseReference: 'T12345678',
            appearanceDate: '2023-05-13',
            warrantType: 'NON_SENTENCING',
            prisonId: 'MDI',
            nextCourtAppearance: {
              appearanceDate: nextAppearanceDate,
              courtCode: 'ACCRYC',
              appearanceTypeUuid: '63e8fce0-033c-46ad-9edf-391b802d547a',
              courtAppearanceSubtypeUuid: '3f1c9e42-7c8a-4c1e-9a5d-2f6b8d1a9e73',
              prisonId: 'MDI',
            },
            charges: [
              {
                // eslint-disable-next-line no-template-curly-in-string
                chargeUuid: '${json-unit.any-string}',
                // eslint-disable-next-line no-template-curly-in-string
                appearanceUuid: '${json-unit.any-string}',
                offenceCode: 'PS90037',
                offenceStartDate: '2023-05-10',
                outcomeUuid: '85ffc6bf-6a2c-4f2b-8db8-5b466b602537',
                prisonId: 'MDI',
                createChargeOrder: 0,
              },
            ],
          },
        ],
      },
    })
  },

  verifyCreateSentenceCourtCaseRequest: (): Promise<number> => {
    return verifyRequest({
      requestUrlPattern:
        '/remand-and-sentencing-api/court-case/([a-f0-9]{8}-?[a-f0-9]{4}-?4[a-f0-9]{3}-?[89ab][a-f0-9]{3}-?[a-f0-9]{12})',
      method: 'PUT',
      body: {
        prisonerId: 'A1234AB',
        appearances: [
          {
            // eslint-disable-next-line no-template-curly-in-string
            courtCaseUuid: '${json-unit.any-string}',
            // eslint-disable-next-line no-template-curly-in-string
            appearanceUuid: '${json-unit.any-string}',
            outcomeUuid: '62412083-9892-48c9-bf01-7864af4a8b3c',
            courtCode: 'ACCRYC',
            courtCaseReference: 'T12345678',
            appearanceDate: '2023-05-12',
            charges: [
              {
                // eslint-disable-next-line no-template-curly-in-string
                chargeUuid: '${json-unit.any-string}',
                // eslint-disable-next-line no-template-curly-in-string
                appearanceUuid: '${json-unit.any-string}',
                offenceCode: 'PS90037',
                offenceStartDate: '2023-05-10',
                outcomeUuid: 'f17328cf-ceaa-43c2-930a-26cf74480e18',
                prisonId: 'MDI',
                createChargeOrder: 0,
                sentence: {
                  // eslint-disable-next-line no-template-curly-in-string
                  sentenceUuid: '${json-unit.any-string}',
                  chargeNumber: '1',
                  periodLengths: [
                    {
                      // eslint-disable-next-line no-template-curly-in-string
                      periodLengthUuid: '${json-unit.any-string}',
                      days: 4,
                      weeks: 3,
                      months: 2,
                      years: 1,
                      periodOrder: 'years,months,weeks,days',
                      type: 'SENTENCE_LENGTH',
                      prisonId: 'MDI',
                    },
                  ],
                  sentenceServeType: 'FORTHWITH',
                  sentenceTypeId: '467e2fa8-fce1-41a4-8110-b378c727eed3',
                  prisonId: 'MDI',
                  convictionDate: '2023-05-12',
                },
              },
            ],
            warrantType: 'SENTENCING',
            prisonId: 'MDI',
            periodLengths: [
              {
                // eslint-disable-next-line no-template-curly-in-string
                periodLengthUuid: '${json-unit.any-string}',
                days: 2,
                weeks: 3,
                months: 5,
                years: 4,
                periodOrder: 'years,months,weeks,days',
                type: 'OVERALL_SENTENCE_LENGTH',
                prisonId: 'MDI',
              },
            ],
            overallConvictionDate: '2023-05-12',
          },
        ],
        prisonId: 'MDI',
      },
    })
  },

  verifyNonSentenceCreateCourtCaseRequestFromHmctsData: ({
    nextAppearanceDate = '',
  }: {
    nextAppearanceDate: string
  }): Promise<number> => {
    return verifyRequest({
      requestUrlPattern:
        '/remand-and-sentencing-api/court-case/([a-f0-9]{8}-?[a-f0-9]{4}-?4[a-f0-9]{3}-?[89ab][a-f0-9]{3}-?[a-f0-9]{12})',
      method: 'PUT',
      body: {
        prisonerId: 'A1234AB',
        appearances: [
          {
            // eslint-disable-next-line no-template-curly-in-string
            courtCaseUuid: '${json-unit.any-string}',
            // eslint-disable-next-line no-template-curly-in-string
            appearanceUuid: '${json-unit.any-string}',
            hmctsCourtHearingId: '2f29211a-3938-46ad-8a22-53d1b5819bbf',
            outcomeUuid: '6da892fa-d85e-44de-95d4-a7f06c3a2dcb',
            courtCode: 'ACCRYC',
            courtCaseReference: 'C894623',
            appearanceDate: '2023-12-15',
            charges: [
              {
                // eslint-disable-next-line no-template-curly-in-string
                chargeUuid: '${json-unit.any-string}',
                // eslint-disable-next-line no-template-curly-in-string
                appearanceUuid: '${json-unit.any-string}',
                offenceCode: 'PS90037',
                outcomeUuid: '85ffc6bf-6a2c-4f2b-8db8-5b466b602537',
                prisonId: 'MDI',
                createChargeOrder: 0,
                offenceStartDate: '2023-05-10',
              },
            ],
            warrantType: 'NON_SENTENCING',
            documents: [
              {
                documentUUID: 'doc-uuid-1',
                fileName: 'court-document.pdf',
                documentType: 'HMCTS_WARRANT',
                uploadedAt: '2024-06-01T10:00:00Z',
                uploadedBy: 'user1',
                courtDataIngested: true,
              },
            ],
            prisonId: 'MDI',
            nextCourtAppearance: {
              appearanceDate: nextAppearanceDate,
              courtCode: 'ACCRYC',
              appearanceTypeUuid: '63e8fce0-033c-46ad-9edf-391b802d547a',
              prisonId: 'MDI',
              courtAppearanceSubtypeUuid: '3f1c9e42-7c8a-4c1e-9a5d-2f6b8d1a9e73',
            },
          },
        ],
        prisonId: 'MDI',
      },
    })
  },

  verifyNonSentenceCreateCourtCaseRequestFromHmctsOffenceData: ({
    nextAppearanceDate = '',
  }: {
    nextAppearanceDate: string
  }): Promise<number> => {
    return verifyRequest({
      requestUrlPattern:
        '/remand-and-sentencing-api/court-case/([a-f0-9]{8}-?[a-f0-9]{4}-?4[a-f0-9]{3}-?[89ab][a-f0-9]{3}-?[a-f0-9]{12})',
      method: 'PUT',
      body: {
        prisonerId: 'A1234AB',
        appearances: [
          {
            // eslint-disable-next-line no-template-curly-in-string
            courtCaseUuid: '${json-unit.any-string}',
            // eslint-disable-next-line no-template-curly-in-string
            appearanceUuid: '${json-unit.any-string}',
            hmctsCourtHearingId: '2f29211a-3938-46ad-8a22-53d1b5819bbf',
            outcomeUuid: '6da892fa-d85e-44de-95d4-a7f06c3a2dcb',
            courtCode: 'ACCRYC',
            courtCaseReference: 'C894623',
            appearanceDate: '2026-07-05',
            charges: [
              {
                // eslint-disable-next-line no-template-curly-in-string
                chargeUuid: '${json-unit.any-string}',
                // eslint-disable-next-line no-template-curly-in-string
                appearanceUuid: '${json-unit.any-string}',
                hmctsChargeId: 'd8d6a30e-d923-42fe-b661-0a7afa42291d',
                offenceCode: 'FS13012',
                outcomeUuid: '6d2eb21d-ec02-48fa-9fcd-02e73b8e45ca',
                aggravatingFactors: [],
                prisonId: 'MDI',
                createChargeOrder: 0,
                offenceStartDate: '2026-06-06',
              },
              {
                // eslint-disable-next-line no-template-curly-in-string
                appearanceUuid: '${json-unit.any-string}',
                offenceCode: 'PS90037',
                outcomeUuid: '85ffc6bf-6a2c-4f2b-8db8-5b466b602537',
                hmctsChargeId: '58f3bc60-e9a3-4700-a272-4b34350ceccb',
                prisonId: 'MDI',
                createChargeOrder: 1,
                aggravatingFactors: [],
                offenceStartDate: '2026-06-06',
                // eslint-disable-next-line no-template-curly-in-string
                chargeUuid: '${json-unit.any-string}',
              },
              {
                // eslint-disable-next-line no-template-curly-in-string
                appearanceUuid: '${json-unit.any-string}',
                offenceCode: 'BC90005',
                outcomeUuid: '315280e5-d53e-43b3-8ba6-44da25676ce2',
                hmctsChargeId: 'f6807f7d-cd92-4e13-937e-2ce14cc156da',
                prisonId: 'MDI',
                createChargeOrder: 2,
                aggravatingFactors: [],
                offenceStartDate: '2026-06-06',
                // eslint-disable-next-line no-template-curly-in-string
                chargeUuid: '${json-unit.any-string}',
              },
            ],
            warrantType: 'NON_SENTENCING',
            documents: [
              {
                documentUUID: 'doc-uuid-1',
                fileName: 'court-document.pdf',
                documentType: 'HMCTS_WARRANT',
                uploadedAt: '2024-06-01T10:00:00Z',
                uploadedBy: 'user1',
                courtDataIngested: true,
              },
            ],
            prisonId: 'MDI',
            nextCourtAppearance: {
              appearanceDate: nextAppearanceDate,
              appearanceTime: '10:00:00.000000',
              courtCode: 'STHHPM',
              appearanceTypeUuid: '63e8fce0-033c-46ad-9edf-391b802d547a',
              prisonId: 'MDI',
              courtAppearanceSubtypeUuid: '3f1c9e42-7c8a-4c1e-9a5d-2f6b8d1a9e73',
              hmctsCourtHearingId: 'effc137e-7f66-441d-99ee-6bec9551eb0c',
            },
          },
        ],
        prisonId: 'MDI',
      },
    })
  },

  verifySentenceCreateCourtCaseRequestFromHmctsData: (): Promise<number> => {
    return verifyRequest({
      requestUrlPattern:
        '/remand-and-sentencing-api/court-case/([a-f0-9]{8}-?[a-f0-9]{4}-?4[a-f0-9]{3}-?[89ab][a-f0-9]{3}-?[a-f0-9]{12})',
      method: 'PUT',
      body: {
        prisonerId: 'A1234AB',
        appearances: [
          {
            // eslint-disable-next-line no-template-curly-in-string
            courtCaseUuid: '${json-unit.any-string}',
            // eslint-disable-next-line no-template-curly-in-string
            appearanceUuid: '${json-unit.any-string}',
            hmctsCourtHearingId: '2f29211a-3938-46ad-8a22-53d1b5819bbf',
            outcomeUuid: '62412083-9892-48c9-bf01-7864af4a8b3c',
            courtCode: 'ACCRYC',
            courtCaseReference: 'C894623',
            appearanceDate: '2023-12-15',
            charges: [
              {
                // eslint-disable-next-line no-template-curly-in-string
                appearanceUuid: '${json-unit.any-string}',
                offenceCode: 'PS90037',
                outcomeUuid: '66032e17-977a-40f9-b634-1bc2b45e874d',
                prisonId: 'MDI',
                createChargeOrder: 0,
                aggravatingFactors: [],
                offenceStartDate: '2022-07-04',
                chargeUuid: 'afa047e8-cbcd-4f57-ae7f-88cffca94fae',
              },
              {
                // eslint-disable-next-line no-template-curly-in-string
                appearanceUuid: '${json-unit.any-string}',
                offenceCode: 'PS90037',
                outcomeUuid: '63920fee-e43a-45ff-a92d-4679f1af2527',
                prisonId: 'MDI',
                createChargeOrder: 1,
                aggravatingFactors: [],
                offenceStartDate: '2022-07-04',
                chargeUuid: 'e15b62d4-1ae9-417d-b442-5c7b768d4d6d',
                sentence: {
                  chargeNumber: '-1',
                  periodLengths: [
                    {
                      days: 4,
                      weeks: 3,
                      months: 2,
                      years: 1,
                      periodOrder: 'years,months,weeks,days',
                      type: 'SENTENCE_LENGTH',
                      // eslint-disable-next-line no-template-curly-in-string
                      periodLengthUuid: '${json-unit.any-string}',
                      prisonId: 'MDI',
                    },
                  ],
                  sentenceServeType: 'CONSECUTIVE',
                  sentenceTypeId: '467e2fa8-fce1-41a4-8110-b378c727eed3',
                  prisonId: 'MDI',
                  sentenceUuid: 'c7099dc3-67e2-4adc-bc50-eb38a9a75f31',
                  consecutiveToSentenceUuid: 'f092b4ee-80dc-4acf-9813-43f45665119e',
                  convictionDate: '2023-12-15',
                  status: 'ACTIVE',
                },
              },
              {
                // eslint-disable-next-line no-template-curly-in-string
                appearanceUuid: '${json-unit.any-string}',
                offenceCode: 'PS90037',
                outcomeUuid: '63920fee-e43a-45ff-a92d-4679f1af2527',
                prisonId: 'MDI',
                createChargeOrder: 2,
                aggravatingFactors: [],
                offenceStartDate: '2022-07-04',
                chargeUuid: '1dd5a6cf-0594-44b8-bc99-7e45ccf1d1c0',
                sentence: {
                  chargeNumber: '-1',
                  periodLengths: [
                    {
                      months: 2,
                      periodOrder: 'years,months,weeks,days',
                      type: 'SENTENCE_LENGTH',
                      // eslint-disable-next-line no-template-curly-in-string
                      periodLengthUuid: '${json-unit.any-string}',
                      prisonId: 'MDI',
                      legacyData: null,
                    },
                  ],
                  sentenceServeType: 'FORTHWITH',
                  sentenceTypeId: '467e2fa8-fce1-41a4-8110-b378c727eed3',
                  prisonId: 'MDI',
                  // eslint-disable-next-line no-template-curly-in-string
                  sentenceUuid: '${json-unit.any-string}',
                  convictionDate: '2023-12-15',
                  status: 'ACTIVE',
                },
              },
            ],
            warrantType: 'SENTENCING',
            documents: [
              {
                documentUUID: 'doc-uuid-1',
                fileName: 'court-document.pdf',
                documentType: 'HMCTS_WARRANT',
                uploadedAt: '2024-06-01T10:00:00Z',
                uploadedBy: 'user1',
                courtDataIngested: true,
              },
            ],
            prisonId: 'MDI',
            periodLengths: [
              {
                months: 2,
                periodOrder: 'years,months,weeks,days',
                type: 'OVERALL_SENTENCE_LENGTH',
                // eslint-disable-next-line no-template-curly-in-string
                periodLengthUuid: '${json-unit.any-string}',
                prisonId: 'MDI',
                legacyData: null,
              },
            ],
            overallConvictionDate: '2023-12-15',
          },
        ],
        prisonId: 'MDI',
      },
    })
  },

  stubCreateCourtAppearance: (): SuperAgentRequest => {
    return stubFor({
      request: {
        method: 'PUT',
        urlPattern:
          '/remand-and-sentencing-api/court-appearance/([a-f0-9]{8}-?[a-f0-9]{4}-?4[a-f0-9]{3}-?[89ab][a-f0-9]{3}-?[a-f0-9]{12})',
      },
      response: {
        status: 201,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: {
          courtCaseUuid: 'c455ab5b-fb49-4ac3-bf44-57b7f9b73019',
        },
      },
    })
  },

  verifyCreateCourtAppearanceRequest: ({
    courtCaseUuid = '3fa85f64-5717-4562-b3fc-2c963f66afa6',
    hmctsCourtHearingId = undefined,
    nextAppearanceDate = '',
    appearanceDate = '2023-05-13',
    documents = undefined,
  }: {
    courtCaseUuid: string
    hmctsCourtHearingId?: string
    nextAppearanceDate: string
    appearanceDate: string
    documents?: unknown[]
  }): Promise<number> => {
    return verifyRequest({
      requestUrlPattern: '/remand-and-sentencing-api/court-appearance/5286de02-77ed-4ff6-b597-a05c3e2c4e0f',
      method: 'PUT',
      body: {
        courtCaseUuid,
        appearanceUuid: '5286de02-77ed-4ff6-b597-a05c3e2c4e0f',
        outcomeUuid: '6da892fa-d85e-44de-95d4-a7f06c3a2dcb',
        hmctsCourtHearingId,
        courtCode: 'ACCRYC',
        courtCaseReference: 'C894623',
        appearanceDate,
        prisonId: 'MDI',
        charges: [
          {
            offenceCode: 'PS90037',
            offenceStartDate: '2023-05-12',
            outcomeUuid: '85ffc6bf-6a2c-4f2b-8db8-5b466b602537',
            chargeUuid: '71bb9f7e-971c-4c34-9a33-43478baee74f',
            appearanceUuid: '5286de02-77ed-4ff6-b597-a05c3e2c4e0f',
            prisonId: 'MDI',
            createChargeOrder: 0,
          },
          {
            // eslint-disable-next-line no-template-curly-in-string
            chargeUuid: '${json-unit.any-string}',
            appearanceUuid: '5286de02-77ed-4ff6-b597-a05c3e2c4e0f',
            offenceCode: 'PS90037',
            offenceStartDate: '2023-05-10',
            outcomeUuid: '85ffc6bf-6a2c-4f2b-8db8-5b466b602537',
            prisonId: 'MDI',
            createChargeOrder: 1,
          },
        ],
        warrantType: 'NON_SENTENCING',
        nextCourtAppearance: {
          appearanceDate: nextAppearanceDate,
          courtCode: 'ACCRYC',
          appearanceTypeUuid: '63e8fce0-033c-46ad-9edf-391b802d547a',
          courtAppearanceSubtypeUuid: '3f1c9e42-7c8a-4c1e-9a5d-2f6b8d1a9e73',
          prisonId: 'MDI',
        },
        documents,
      },
    })
  },

  verifyCreateSentenceCourtAppearanceRequest: (): Promise<number> => {
    return verifyRequest({
      requestUrlPattern: '/remand-and-sentencing-api/court-appearance/5286de02-77ed-4ff6-b597-a05c3e2c4e0f',
      method: 'PUT',
      body: {
        courtCaseUuid: '3fa85f64-5717-4562-b3fc-2c963f66afa6',
        appearanceUuid: '5286de02-77ed-4ff6-b597-a05c3e2c4e0f',
        outcomeUuid: '62412083-9892-48c9-bf01-7864af4a8b3c',
        courtCode: 'ACCRYC',
        courtCaseReference: 'C894623',
        appearanceDate: '2023-05-13',
        charges: [
          {
            offenceCode: 'PS90037',
            offenceStartDate: '2023-05-12',
            outcomeUuid: '63920fee-e43a-45ff-a92d-4679f1af2527',
            prisonId: 'MDI',
            createChargeOrder: 0,
            chargeUuid: '71bb9f7e-971c-4c34-9a33-43478baee74f',
            appearanceUuid: '5286de02-77ed-4ff6-b597-a05c3e2c4e0f',
            sentence: {
              // eslint-disable-next-line no-template-curly-in-string
              sentenceUuid: '${json-unit.any-string}',
              chargeNumber: '1',
              periodLengths: [
                {
                  // eslint-disable-next-line no-template-curly-in-string
                  periodLengthUuid: '${json-unit.any-string}',
                  months: 5,
                  years: 4,
                  periodOrder: 'years,months,weeks,days',
                  type: 'SENTENCE_LENGTH',
                  prisonId: 'MDI',
                },
              ],
              sentenceServeType: 'FORTHWITH',
              sentenceTypeId: '467e2fa8-fce1-41a4-8110-b378c727eed3',
              prisonId: 'MDI',
              convictionDate: '2023-05-12',
            },
          },
        ],
        warrantType: 'SENTENCING',
        prisonId: 'MDI',
        periodLengths: [
          {
            // eslint-disable-next-line no-template-curly-in-string
            periodLengthUuid: '${json-unit.any-string}',
            months: 5,
            years: 4,
            periodOrder: 'years,months,weeks,days',
            type: 'OVERALL_SENTENCE_LENGTH',
            prisonId: 'MDI',
          },
        ],
        overallConvictionDate: '2023-05-12',
      },
    })
  },

  stubGetRemandAppearanceDetails: (appearanceUuid = '3fa85f64-5717-4562-b3fc-2c963f66afa6'): SuperAgentRequest => {
    return stubFor({
      request: {
        method: 'GET',
        urlPattern: `/remand-and-sentencing-api/court-appearance/${appearanceUuid}`,
      },
      response: {
        status: 200,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: {
          appearanceUuid,
          outcome: {
            outcomeUuid: '6da892fa-d85e-44de-95d4-a7f06c3a2dcb',
            outcomeName: 'Remanded in custody',
            nomisCode: '3452',
            outcomeType: 'REMAND',
            displayOrder: 10,
            relatedChargeOutcomeUuid: '85ffc6bf-6a2c-4f2b-8db8-5b466b602537',
          },
          warrantType: 'NON_SENTENCING',
          courtCode: 'STHHPM',
          courtCaseReference: 'C894623',
          appearanceDate: '2023-12-15',
          nextCourtAppearance: {
            appearanceDate: '2024-12-15',
            appearanceTime: null,
            courtCode: 'STHHPM',
            appearanceType: {
              appearanceTypeUuid: '63e8fce0-033c-46ad-9edf-391b802d547a',
              description: 'Court appearance',
              displayOrder: 10,
            },
          },
          charges: [
            {
              chargeUuid: '71bb9f7e-971c-4c34-9a33-43478baee74f',
              offenceCode: 'PS90037',
              offenceStartDate: '2023-12-15',
              outcome: {
                outcomeUuid: '85ffc6bf-6a2c-4f2b-8db8-5b466b602537',
                outcomeName: 'Remanded in custody',
                nomisCode: '3452',
                outcomeType: 'REMAND',
                displayOrder: 10,
                dispositionCode: 'INTERIM',
              },
              mergedFromCase: {
                caseReference: 'C894623',
                courtCode: 'STHHPM',
                warrantDate: '2023-12-15',
                mergedFromDate: '2023-12-15',
              },
            },
          ],
          periodLengths: [],
        },
      },
    })
  },
  stubGetRemandAppearanceDetailsWithRecall: ({
    sentenceStatus,
  }: { sentenceStatus?: 'ACTIVE' | 'INACTIVE' } = {}): SuperAgentRequest => {
    const appearanceUuid = '3fa85f64-5717-4562-b3fc-2c963f66afa6'
    return stubFor({
      request: {
        method: 'GET',
        urlPattern: `/remand-and-sentencing-api/court-appearance/${appearanceUuid}`,
      },
      response: {
        status: 200,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: {
          appearanceUuid,
          outcome: {
            outcomeUuid: '6da892fa-d85e-44de-95d4-a7f06c3a2dcb',
            outcomeName: 'Remanded in custody',
            nomisCode: '3452',
            outcomeType: 'REMAND',
            displayOrder: 10,
            relatedChargeOutcomeUuid: '85ffc6bf-6a2c-4f2b-8db8-5b466b602537',
          },
          warrantType: 'NON_SENTENCING',
          courtCode: 'STHHPM',
          courtCaseReference: 'C894623',
          appearanceDate: '2023-12-15',
          nextCourtAppearance: {
            appearanceDate: '2024-12-15',
            appearanceTime: null,
            courtCode: 'STHHPM',
            appearanceType: {
              appearanceTypeUuid: '63e8fce0-033c-46ad-9edf-391b802d547a',
              description: 'Court appearance',
              displayOrder: 10,
            },
          },
          charges: [
            {
              chargeUuid: '71bb9f7e-971c-4c34-9a33-43478baee74f',
              offenceCode: 'PS90037',
              offenceStartDate: '2023-12-15',
              outcome: {
                outcomeUuid: '85ffc6bf-6a2c-4f2b-8db8-5b466b602537',
                outcomeName: 'Remanded in custody',
                nomisCode: '3452',
                outcomeType: 'REMAND',
                displayOrder: 10,
                dispositionCode: 'INTERIM',
              },
              mergedFromCase: {
                caseReference: 'C894623',
                courtCode: 'STHHPM',
                warrantDate: '2023-12-15',
                mergedFromDate: '2023-12-15',
              },
              sentence: {
                sentenceUuid: '317d1108-6b2a-4aa2-8091-79f0e190542c',
                countNumber: '1',
                periodLengths: [],
                sentenceServeType: 'FORTHWITH',
                hasRecall: true,
                sentenceType: {
                  sentenceTypeUuid: '467e2fa8-fce1-41a4-8110-b378c727eed3',
                  description: 'SDS (Standard Determinate Sentence)',
                  classification: 'STANDARD',
                },
                status: sentenceStatus,
              },
            },
          ],
          periodLengths: [],
        },
      },
    })
  },
  stubGetUnknownRecallSentenceAppearanceDetails: (): SuperAgentRequest => {
    return stubFor({
      request: {
        method: 'GET',
        urlPattern: '/remand-and-sentencing-api/court-appearance/474fd702-b329-4284-b89e-0d37fdd09eff',
      },
      response: {
        status: 200,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: {
          appearanceUuid: '474fd702-b329-4284-b89e-0d37fdd09eff',
          outcome: {
            outcomeUuid: '62412083-9892-48c9-bf01-7864af4a8b3c',
            outcomeName: 'Imprisonment',
            nomisCode: '09753',
            outcomeType: 'SENTENCING',
            displayOrder: 10,
            relatedChargeOutcomeUuid: '85ffc6bf-6a2c-4f2b-8db8-5b466b602537',
          },
          warrantType: 'SENTENCING',
          courtCode: 'ACCRYC',
          courtCaseReference: 'C894623',
          appearanceDate: '2025-07-08',
          charges: [
            {
              chargeUuid: '71bb9f7e-971c-4c34-9a33-43478baee74f',
              offenceCode: 'PS90037',
              outcome: {
                outcomeUuid: '63920fee-e43a-45ff-a92d-4679f1af2527',
                outcomeName: 'Imprisonment',
                nomisCode: '09753',
                outcomeType: 'SENTENCING',
                displayOrder: 10,
                dispositionCode: 'FINAL',
              },
              sentence: {
                sentenceUuid: 'b2e13910-348b-4bd3-96d9-7c7eeb8ebd9a',
                periodLengths: [],
                sentenceServeType: 'CONCURRENT',
                legacyData: {
                  active: true,
                  bookingId: 87,
                  postedDate: '2017-04-12T17:24:24.007909',
                  sentenceCalcType: '14FTR_ORA',
                  sentenceCategory: '2003',
                  sentenceTypeDesc: 'ORA 14 Day Fixed Term Recall',
                  nomisLineReference: '3',
                },
                sentenceType: {
                  sentenceTypeUuid: 'f9a1551e-86b1-425b-96f7-23465a0f05fc',
                  description: 'Unknown pre-recall sentence',
                  classification: 'LEGACY_RECALL',
                },
              },
            },
          ],
          periodLengths: [],
        },
      },
    })
  },
  stubGetRemandNomisAppearanceDetails: (): SuperAgentRequest => {
    return stubFor({
      request: {
        method: 'GET',
        urlPattern: '/remand-and-sentencing-api/court-appearance/3fa85f64-5717-4562-b3fc-2c963f66afa6',
      },
      response: {
        status: 200,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: {
          appearanceUuid: '3fa85f64-5717-4562-b3fc-2c963f66afa6',
          outcome: {
            outcomeUuid: '6da892fa-d85e-44de-95d4-a7f06c3a2dcb',
            outcomeName: 'Remanded in custody',
            nomisCode: '3452',
            outcomeType: 'REMAND',
            displayOrder: 10,
            relatedChargeOutcomeUuid: '85ffc6bf-6a2c-4f2b-8db8-5b466b602537',
          },
          warrantType: 'NON_SENTENCING',
          courtCode: 'STHHPM',
          courtCaseReference: 'C894623',
          appearanceDate: '2023-12-15',
          charges: [
            {
              chargeUuid: '71bb9f7e-971c-4c34-9a33-43478baee74f',
              offenceCode: 'PS90037',
              offenceStartDate: null,
              outcome: {
                outcomeUuid: '85ffc6bf-6a2c-4f2b-8db8-5b466b602537',
                outcomeName: 'Remanded in custody',
                nomisCode: '3452',
                outcomeType: 'REMAND',
                displayOrder: 10,
                dispositionCode: 'INTERIM',
              },
            },
          ],
          periodLengths: [],
        },
      },
    })
  },

  stubGetSentenceAppearanceDetailsManyPeriodLengthsSameType: (): SuperAgentRequest => {
    return stubFor({
      request: {
        method: 'GET',
        urlPattern: '/remand-and-sentencing-api/court-appearance/3fa85f64-5717-4562-b3fc-2c963f66afa6',
      },
      response: {
        status: 200,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: {
          appearanceUuid: '3fa85f64-5717-4562-b3fc-2c963f66afa6',
          outcome: {
            outcomeUuid: '62412083-9892-48c9-bf01-7864af4a8b3c',
            outcomeName: 'Imprisonment',
            nomisCode: '09753',
            outcomeType: 'SENTENCING',
            displayOrder: 10,
            relatedChargeOutcomeUuid: '63920fee-e43a-45ff-a92d-4679f1af2527',
          },
          warrantType: 'SENTENCING',
          courtCode: 'STHHPM',
          courtCaseReference: 'C894623',
          appearanceDate: '2023-12-15',
          overallConvictionDate: '2024-09-12',
          charges: [
            {
              chargeUuid: '71bb9f7e-971c-4c34-9a33-43478baee74f',
              offenceCode: 'PS90037',
              offenceStartDate: '2023-12-15',
              outcome: {
                outcomeUuid: '63920fee-e43a-45ff-a92d-4679f1af2527',
                outcomeName: 'Imprisonment',
                nomisCode: '09753',
                outcomeType: 'SENTENCING',
                displayOrder: 10,
                dispositionCode: 'FINAL',
              },
              sentence: {
                sentenceUuid: '3a0a10d5-1ba0-403b-86d6-8cc75ee88454',
                chargeNumber: '1',
                periodLengths: [
                  {
                    periodLengthUuid: 'bf6e75e4-2137-48ee-84fe-df0a18e65047',
                    years: 4,
                    periodOrder: 'years,months,weeks,days',
                    periodLengthType: 'SENTENCE_LENGTH',
                  },
                  {
                    periodLengthUuid: '1dc4f0d4-4967-4717-b174-400a86e55a6c',
                    years: 4,
                    periodOrder: 'years,months,weeks,days',
                    periodLengthType: 'SENTENCE_LENGTH',
                  },
                ],
                sentenceServeType: 'FORTHWITH',
                sentenceType: {
                  sentenceTypeUuid: '467e2fa8-fce1-41a4-8110-b378c727eed3',
                  description: 'SDS (Standard Determinate Sentence)',
                  classification: 'STANDARD',
                },
              },
            },
          ],
          periodLengths: [
            {
              years: 4,
              months: null,
              weeks: null,
              days: null,
              periodOrder: 'years',
              periodLengthType: 'OVERALL_SENTENCE_LENGTH',
            },
          ],
        },
      },
    })
  },

  stubGetLegacyAppearanceDetails: (): SuperAgentRequest => {
    return stubFor({
      request: {
        method: 'GET',
        urlPattern: '/remand-and-sentencing-api/court-appearance/3fa85f64-5717-4562-b3fc-2c963f66afa6',
      },
      response: {
        status: 200,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: {
          appearanceUuid: '3fa85f64-5717-4562-b3fc-2c963f66afa6',
          legacyData: {
            eventId: '1',
            caseId: '1',
            postedDate: '10-10-2015',
            nomisOutcomeCode: 'NOMISCODE',
            outcomeDescription: 'A Nomis description',
          },
          warrantType: 'NON_SENTENCING',
          courtCode: 'STHHPM',
          courtCaseReference: 'C894623',
          appearanceDate: '2023-12-15',
          nextCourtAppearance: {
            appearanceDate: '2024-12-15',
            appearanceTime: null,
            courtCode: 'Birmingham Crown Court',
            appearanceType: {
              appearanceTypeUuid: '63e8fce0-033c-46ad-9edf-391b802d547a',
              description: 'Court appearance',
              displayOrder: 10,
            },
          },
          charges: [
            {
              chargeUuid: '71bb9f7e-971c-4c34-9a33-43478baee74f',
              offenceCode: 'PS90037',
              offenceStartDate: '2023-12-15',
              legacyData: {
                offenderChargeId: '1',
                bookingId: '1',
                postedDate: '10-10-2015',
                nomisOutcomeCode: 'NOMISCODE',
                outcomeDescription: 'A Nomis description',
                outcomeDispositionCode: 'I',
              },
            },
            {
              chargeUuid: '9b622879-8191-4a7f-9fe8-71b680417220',
              offenceCode: 'PS90037',
              outcome: {
                outcomeUuid: '85ffc6bf-6a2c-4f2b-8db8-5b466b602537',
                outcomeName: 'Remanded in custody',
                nomisCode: '3452',
                outcomeType: 'REMAND',
                displayOrder: 10,
                dispositionCode: 'I',
              },
            },
          ],
          periodLengths: [],
        },
      },
    })
  },

  stubGetLegacySentenceAppearanceDetails: (): SuperAgentRequest => {
    return stubFor({
      request: {
        method: 'GET',
        urlPattern: '/remand-and-sentencing-api/court-appearance/3f20856f-fa17-493b-89c7-205970c749b8',
      },
      response: {
        status: 200,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: {
          appearanceUuid: '3f20856f-fa17-493b-89c7-205970c749b8',
          legacyData: {
            eventId: '1',
            caseId: '1',
            postedDate: '10-10-2015',
            nomisOutcomeCode: 'NOMISCODE',
            outcomeDescription: 'A Nomis description',
            outcomeDispositionCode: 'F',
            outcomeConvictionFlag: true,
          },
          warrantType: 'SENTENCING',
          courtCode: 'STHHPM',
          courtCaseReference: 'BB7937',
          appearanceDate: '2025-01-27',
          nextCourtAppearance: null,
          charges: [
            {
              chargeUuid: 'b2565181-6066-4b55-b4a7-32c2ddf8c36d',
              offenceCode: 'PS90037',
              offenceStartDate: '2023-12-15',
              legacyData: {
                offenderChargeId: '1',
                bookingId: '1',
                postedDate: '10-10-2015',
                nomisOutcomeCode: 'NOMISCODE',
                outcomeDescription: 'A Nomis description',
                outcomeDispositionCode: 'F',
                outcomeConvictionFlag: true,
              },
              sentence: {
                sentenceUuid: '4fec0281-ec54-4a15-b588-dee8fab6c250',
                sentenceLifetimeUuid: '11060e5b-da7e-4475-94f6-a27d27e28672',
                chargeNumber: '1',
                periodLengths: [
                  {
                    years: 2,
                    periodOrder: 'years',
                    periodLengthType: 'UNSUPPORTED',
                    legacyData: {
                      lifeSentence: false,
                      sentenceTermCode: 'SEC_86',
                      sentenceTermDescription: 'Section 86 of 2000 Act',
                    },
                  },
                ],
                sentenceServeType: 'CONCURRENT',
                consecutiveToChargeNumber: null,
                sentenceType: {
                  sentenceTypeUuid: '467e2fa8-fce1-41a4-8110-b378c727eed3',
                  description: 'SDS (Standard Determinate Sentence)',
                  classification: 'STANDARD',
                },
                convictionDate: null,
                fineAmount: null,
                legacyData: {
                  sentenceCalcType: '1',
                  sentenceCategory: '1',
                  sentenceTypeDesc: 'A Nomis sentence type description',
                  postedDate: '10-10-2015',
                },
              },
            },
            {
              chargeUuid: 'b2565181-6066-4b55-b4a7-32c2ddf8c36e',
              offenceCode: 'PS90037',
              offenceStartDate: null,
              legacyData: {
                offenderChargeId: '1',
                bookingId: '1',
                postedDate: '10-10-2015',
                nomisOutcomeCode: 'NOMISCODE',
                outcomeDescription: 'A Nomis description',
                outcomeDispositionCode: 'F',
                outcomeConvictionFlag: true,
              },
              sentence: {
                sentenceUuid: '4fec0281-ec54-4a15-b588-dee8fab6c250',
                sentenceLifetimeUuid: '11060e5b-da7e-4475-94f6-a27d27e28672',
                chargeNumber: '1',
                periodLengths: [
                  {
                    years: 2,
                    periodOrder: 'years',
                    periodLengthType: 'UNSUPPORTED',
                    legacyData: {
                      lifeSentence: false,
                      sentenceTermCode: 'SEC_86',
                      sentenceTermDescription: 'Section 86 of 2000 Act',
                    },
                  },
                ],
                sentenceServeType: 'CONCURRENT',
                consecutiveToChargeNumber: null,
                sentenceType: {
                  sentenceTypeUuid: '467e2fa8-fce1-41a4-8110-b378c727eed3',
                  description: 'SDS (Standard Determinate Sentence)',
                  classification: 'STANDARD',
                },
                convictionDate: null,
                fineAmount: null,
                legacyData: {
                  sentenceCalcType: '1',
                  sentenceCategory: '1',
                  sentenceTypeDesc: 'A Nomis sentence type description',
                  postedDate: '10-10-2015',
                },
              },
            },
            {
              chargeUuid: '9ac07cd8-dbb8-4136-87a2-002b7496fc5f',
              offenceCode: 'PS90037',
              offenceStartDate: '2023-12-15',
              legacyData: {
                offenderChargeId: '1',
                bookingId: '1',
                postedDate: '10-10-2015',
                nomisOutcomeCode: 'NOMISCODE',
                outcomeDescription: 'A Nomis description',
                outcomeDispositionCode: 'F',
                outcomeConvictionFlag: true,
              },
            },
          ],
          periodLengths: [],
        },
      },
    })
  },

  stubGetSentenceAppearanceDetails: ({
    firstChargeHasRecall = false,
  }: { firstChargeHasRecall?: boolean } = {}): SuperAgentRequest => {
    return stubFor({
      request: {
        method: 'GET',
        urlPattern: '/remand-and-sentencing-api/court-appearance/3fa85f64-5717-4562-b3fc-2c963f66afa6',
      },
      response: {
        status: 200,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: {
          appearanceUuid: '3fa85f64-5717-4562-b3fc-2c963f66afa6',
          outcome: {
            outcomeUuid: '62412083-9892-48c9-bf01-7864af4a8b3c',
            outcomeName: 'Imprisonment',
            nomisCode: '09753',
            outcomeType: 'SENTENCING',
            displayOrder: 10,
            relatedChargeOutcomeUuid: '85ffc6bf-6a2c-4f2b-8db8-5b466b602537',
          },
          warrantType: 'SENTENCING',
          courtCode: 'STHHPM',
          courtCaseReference: 'C894623',
          appearanceDate: '2023-12-15',
          overallConvictionDate: '2024-09-12',
          charges: [
            {
              chargeUuid: '71bb9f7e-971c-4c34-9a33-43478baee74f',
              offenceCode: 'PS90037',
              offenceStartDate: '2023-12-15',
              createdAt: '2025-07-10T14:30:00.000Z',
              outcome: {
                outcomeUuid: '85ffc6bf-6a2c-4f2b-8db8-5b466b602537',
                outcomeName: 'Imprisonment',
                nomisCode: '09753',
                outcomeType: 'SENTENCING',
                displayOrder: 10,
                dispositionCode: 'FINAL',
              },
              sentence: {
                sentenceUuid: '3a0a10d5-1ba0-403b-86d6-8cc75ee88454',
                chargeNumber: '1',
                periodLengths: [
                  {
                    periodLengthUuid: 'bf6e75e4-2137-48ee-84fe-df0a18e65047',
                    years: 4,
                    periodOrder: 'years,months,weeks,days',
                    periodLengthType: 'SENTENCE_LENGTH',
                  },
                ],
                sentenceServeType: 'FORTHWITH',
                hasRecall: firstChargeHasRecall,
                sentenceType: {
                  sentenceTypeUuid: '467e2fa8-fce1-41a4-8110-b378c727eed3',
                  description: 'SDS (Standard Determinate Sentence)',
                  classification: 'STANDARD',
                },
                status: 'INACTIVE',
              },
            },
            {
              chargeUuid: 'a94b4ba8-d6b4-443e-bf69-7f1dab98a6bf',
              offenceCode: 'PS90037',
              offenceStartDate: '2023-12-14',
              createdAt: '2025-07-10T14:30:30.000Z',
              outcome: {
                outcomeUuid: '85ffc6bf-6a2c-4f2b-8db8-5b466b602537',
                outcomeName: 'Imprisonment',
                nomisCode: '09753',
                outcomeType: 'SENTENCING',
                displayOrder: 10,
                dispositionCode: 'FINAL',
              },
              sentence: {
                sentenceUuid: '10a45197-642a-4b20-b9d8-1ae89edf77cc',
                chargeNumber: '2',
                periodLengths: [
                  {
                    periodLengthUuid: 'f15d1f04-f124-4662-b076-f9be92727304',
                    months: 2,
                    years: 1,
                    periodOrder: 'years,months,weeks,days',
                    periodLengthType: 'SENTENCE_LENGTH',
                  },
                ],
                sentenceServeType: 'CONSECUTIVE',
                hasRecall: false,
                consecutiveToSentenceUuid: 'b0f83d31-efbe-462c-970d-5293975acb17',
                sentenceType: null,
                legacyData: {
                  sentenceCalcType: '1',
                  sentenceCategory: '1',
                  sentenceTypeDesc: 'A Nomis sentence type',
                  postedDate: '10-10-2024',
                },
              },
            },
            {
              chargeUuid: 'a6d6dbaf-9dc8-443d-acb4-5b52dd919f11',
              offenceCode: 'PS90037',
              offenceStartDate: '2023-12-15',
              createdAt: '2025-07-10T14:31:00.000Z',
              outcome: {
                outcomeUuid: '85ffc6bf-6a2c-4f2b-8db8-5b466b602537',
                outcomeName: 'Imprisonment',
                nomisCode: '09753',
                outcomeType: 'SENTENCING',
                displayOrder: 10,
                dispositionCode: 'FINAL',
              },
              sentence: {
                sentenceUuid: 'b0f83d31-efbe-462c-970d-5293975acb17',
                chargeNumber: '3',
                periodLengths: [
                  {
                    periodLengthUuid: '2b8002ad-f2d4-45a6-a186-df2326e37159',
                    years: 1,
                    months: null,
                    weeks: null,
                    days: null,
                    periodOrder: 'years,months,weeks,days',
                    periodLengthType: 'CUSTODIAL_TERM',
                    legacyData: null,
                  },
                  {
                    periodLengthUuid: 'ef7984c6-fcbf-407b-b5dd-896cb5793d7f',
                    years: 2,
                    months: null,
                    weeks: null,
                    days: null,
                    periodOrder: 'years,months,weeks,days',
                    periodLengthType: 'LICENCE_PERIOD',
                    legacyData: null,
                  },
                ],
                sentenceServeType: 'CONSECUTIVE',
                hasRecall: false,
                consecutiveToSentenceUuid: '3a0a10d5-1ba0-403b-86d6-8cc75ee88454',
                sentenceType: {
                  sentenceTypeUuid: '0197d1a8-3663-432d-b78d-16933b219ec7',
                  description: 'EDS (Extended Determinate Sentence)',
                  classification: 'EXTENDED',
                  hintText: null,
                },
              },
            },
            {
              chargeUuid: '8cb559d1-b9e9-4c60-8ef7-f40abf368196',
              offenceCode: 'PS90037',
              offenceStartDate: '2023-12-10',
              createdAt: '2025-07-10T14:32:00.000Z',
              outcome: {
                outcomeUuid: '85ffc6bf-6a2c-4f2b-8db8-5b466b602537',
                outcomeName: 'Imprisonment',
                nomisCode: '09753',
                outcomeType: 'SENTENCING',
                displayOrder: 10,
                dispositionCode: 'FINAL',
              },
              sentence: {
                sentenceUuid: 'd70e57ae-09c3-40c0-a513-132f040b09a5',
                chargeNumber: '4',
                periodLengths: [
                  {
                    periodLengthUuid: '64953986-1bf2-4bcb-a981-c391621cc863',
                    years: 1,
                    months: null,
                    weeks: null,
                    days: null,
                    periodOrder: 'years,months,weeks,days',
                    periodLengthType: 'TERM_LENGTH',
                    legacyData: null,
                  },
                ],
                sentenceServeType: 'CONCURRENT',
                hasRecall: false,
                consecutiveToSentenceUuid: null,
                sentenceType: {
                  sentenceTypeUuid: 'c71ceefe-932b-4a69-b87c-7c1294e37cf7',
                  description: 'Imprisonment in Default of Fine',
                  classification: 'FINE',
                  hintText: null,
                },
                convictionDate: '2024-09-12',
                fineAmount: {
                  fineAmount: 50,
                },
              },
            },
          ],
          periodLengths: [
            {
              years: 4,
              months: null,
              weeks: null,
              days: null,
              periodOrder: 'years',
              periodLengthType: 'OVERALL_SENTENCE_LENGTH',
            },
          ],
        },
      },
    })
  },

  stubGetCourtCaseDetails: ({
    courtCaseUuid = '83517113-5c14-4628-9133-1e3cb12e31fa',
    status = 'ACTIVE',
    appearances = [],
  }: {
    courtCaseUuid?: string
    status?: string
    appearances?: object[]
  } = {}): SuperAgentRequest => {
    return stubFor({
      request: {
        method: 'GET',
        urlPath: `/remand-and-sentencing-api/court-case/${courtCaseUuid}`,
      },
      response: {
        status: 200,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: {
          prisonerId: 'A1234AB',
          courtCaseUuid,
          status,
          latestAppearance: appearances[0],
          appearances,
        },
      },
    })
  },

  stubUpdateCourtCaseStatus: ({
    courtCaseUuid = '83517113-5c14-4628-9133-1e3cb12e31fa',
  }: {
    courtCaseUuid?: string
  } = {}): SuperAgentRequest => {
    return stubFor({
      request: {
        method: 'PUT',
        urlPath: `/remand-and-sentencing-api/court-case/${courtCaseUuid}/status`,
      },
      response: {
        status: 204,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
      },
    })
  },

  stubGetSentenceAppearanceDetailsSupportedSentenceLengthsForMismatch: (): SuperAgentRequest => {
    return stubFor({
      request: {
        method: 'GET',
        urlPattern: '/remand-and-sentencing-api/court-appearance/3fa85f64-5717-4562-b3fc-2c963f66afa6',
      },
      response: {
        status: 200,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: {
          appearanceUuid: '3fa85f64-5717-4562-b3fc-2c963f66afa6',
          outcome: {
            outcomeUuid: '62412083-9892-48c9-bf01-7864af4a8b3c',
            outcomeName: 'Imprisonment',
            nomisCode: '09753',
            outcomeType: 'SENTENCING',
            displayOrder: 10,
            relatedChargeOutcomeUuid: '85ffc6bf-6a2c-4f2b-8db8-5b466b602537',
          },
          warrantType: 'SENTENCING',
          courtCode: 'STHHPM',
          courtCaseReference: 'C894623',
          appearanceDate: '2023-12-15',
          overallConvictionDate: '2024-09-12',
          charges: [
            {
              chargeUuid: '71bb9f7e-971c-4c34-9a33-43478baee74f',
              offenceCode: 'PS90037',
              offenceStartDate: '2023-12-15',
              outcome: {
                outcomeUuid: '85ffc6bf-6a2c-4f2b-8db8-5b466b602537',
                outcomeName: 'Imprisonment',
                nomisCode: '09753',
                outcomeType: 'SENTENCING',
                displayOrder: 10,
                dispositionCode: 'FINAL',
              },
              sentence: {
                sentenceUuid: '3a0a10d5-1ba0-403b-86d6-8cc75ee88454',
                chargeNumber: '1',
                periodLengths: [
                  {
                    periodLengthUuid: 'bf6e75e4-2137-48ee-84fe-df0a18e65047',
                    years: 4,
                    periodOrder: 'years,months,weeks,days',
                    periodLengthType: 'SENTENCE_LENGTH',
                  },
                ],
                sentenceServeType: 'FORTHWITH',
                sentenceType: {
                  sentenceTypeUuid: '467e2fa8-fce1-41a4-8110-b378c727eed3',
                  description: 'SDS (Standard Determinate Sentence)',
                  classification: 'STANDARD',
                },
              },
            },
            {
              chargeUuid: 'a94b4ba8-d6b4-443e-bf69-7f1dab98a6bf',
              offenceCode: 'PS90037',
              offenceStartDate: '2023-12-14',
              outcome: {
                outcomeUuid: '85ffc6bf-6a2c-4f2b-8db8-5b466b602537',
                outcomeName: 'Imprisonment',
                nomisCode: '09753',
                outcomeType: 'SENTENCING',
                displayOrder: 10,
                dispositionCode: 'FINAL',
              },
              sentence: {
                sentenceUuid: '10a45197-642a-4b20-b9d8-1ae89edf77cc',
                chargeNumber: '2',
                periodLengths: [
                  {
                    periodLengthUuid: 'f15d1f04-f124-4662-b076-f9be92727304',
                    months: 2,
                    years: 1,
                    periodOrder: 'years,months,weeks,days',
                    periodLengthType: 'SENTENCE_LENGTH',
                  },
                ],
                sentenceServeType: 'CONSECUTIVE',
                consecutiveToSentenceUuid: 'b0f83d31-efbe-462c-970d-5293975acb17',
                sentenceType: null,
                legacyData: {
                  sentenceCalcType: '1',
                  sentenceCategory: '1',
                  sentenceTypeDesc: 'A Nomis sentence type',
                  postedDate: '10-10-2024',
                },
              },
            },
            {
              chargeUuid: 'a6d6dbaf-9dc8-443d-acb4-5b52dd919f11',
              offenceCode: 'PS90037',
              offenceStartDate: '2023-12-15',
              outcome: {
                outcomeUuid: '85ffc6bf-6a2c-4f2b-8db8-5b466b602537',
                outcomeName: 'Imprisonment',
                nomisCode: '09753',
                outcomeType: 'SENTENCING',
                displayOrder: 10,
                dispositionCode: 'FINAL',
              },
              sentence: {
                sentenceUuid: 'b0f83d31-efbe-462c-970d-5293975acb17',
                chargeNumber: '3',
                periodLengths: [
                  {
                    periodLengthUuid: '2b8002ad-f2d4-45a6-a186-df2326e37159',
                    years: 1,
                    months: null,
                    weeks: null,
                    days: null,
                    periodOrder: 'years,months,weeks,days',
                    periodLengthType: 'CUSTODIAL_TERM',
                    legacyData: null,
                  },
                  {
                    periodLengthUuid: 'ef7984c6-fcbf-407b-b5dd-896cb5793d7f',
                    years: 2,
                    months: null,
                    weeks: null,
                    days: null,
                    periodOrder: 'years,months,weeks,days',
                    periodLengthType: 'LICENCE_PERIOD',
                    legacyData: null,
                  },
                ],
                sentenceServeType: 'CONSECUTIVE',
                consecutiveToSentenceUuid: '3a0a10d5-1ba0-403b-86d6-8cc75ee88454',
                sentenceType: {
                  sentenceTypeUuid: '0197d1a8-3663-432d-b78d-16933b219ec7',
                  description: 'EDS (Extended Determinate Sentence)',
                  classification: 'EXTENDED',
                  hintText: null,
                },
              },
            },
          ],
          overallSentenceLength: {
            years: 4,
            months: null,
            weeks: null,
            days: null,
            periodOrder: 'years',
            periodLengthType: 'OVERALL_SENTENCE_LENGTH',
          },
          periodLengths: [
            {
              years: 4,
              months: null,
              weeks: null,
              days: null,
              periodOrder: 'years',
              periodLengthType: 'OVERALL_SENTENCE_LENGTH',
            },
          ],
        },
      },
    })
  },

  stubUpdateCourtAppearance: (): SuperAgentRequest => {
    return stubFor({
      request: {
        method: 'PUT',
        urlPattern: '/remand-and-sentencing-api/court-appearance/3fa85f64-5717-4562-b3fc-2c963f66afa6',
        bodyPatterns: [
          {
            equalToJson:
              '{"courtCaseUuid": "83517113-5c14-4628-9133-1e3cb12e31fa", "appearanceUuid": "3fa85f64-5717-4562-b3fc-2c963f66afa6", "outcomeUuid": "6da892fa-d85e-44de-95d4-a7f06c3a2dcb", "warrantType": "NON_SENTENCING", "courtCode": "STHHPM", "courtCaseReference": "T12345678", "appearanceDate": "2023-12-15", "prisonId": "MDI", "nextCourtAppearance": {"appearanceDate": "2024-12-15", "courtCode": "STHHPM", "appearanceTypeUuid": "63e8fce0-033c-46ad-9edf-391b802d547a", "prisonId": "MDI"}, "charges": [{"chargeUuid": "71bb9f7e-971c-4c34-9a33-43478baee74f", "appearanceUuid": "3fa85f64-5717-4562-b3fc-2c963f66afa6", "offenceCode": "PS90037", "offenceStartDate": "2023-12-15", "outcomeUuid": "85ffc6bf-6a2c-4f2b-8db8-5b466b602537", "prisonId": "MDI", "createChargeOrder": 0}]}',
          },
        ],
      },
      response: {
        status: 201,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: {
          courtCaseUuid: 'c455ab5b-fb49-4ac3-bf44-57b7f9b73019',
        },
      },
    })
  },

  verifyUpdateCourtAppearanceRequest: (): Promise<number> => {
    return verifyRequest({
      requestUrlPattern: '/remand-and-sentencing-api/court-appearance/3fa85f64-5717-4562-b3fc-2c963f66afa6',
      method: 'PUT',
      body: {
        courtCaseUuid: '83517113-5c14-4628-9133-1e3cb12e31fa',
        appearanceUuid: '3fa85f64-5717-4562-b3fc-2c963f66afa6',
        outcomeUuid: '6da892fa-d85e-44de-95d4-a7f06c3a2dcb',
        warrantType: 'NON_SENTENCING',
        courtCode: 'STHHPM',
        courtCaseReference: 'T12345678',
        appearanceDate: '2023-12-15',
        prisonId: 'MDI',
        nextCourtAppearance: {
          appearanceDate: '2024-12-15',
          courtCode: 'STHHPM',
          appearanceTypeUuid: '63e8fce0-033c-46ad-9edf-391b802d547a',
          prisonId: 'MDI',
        },
        charges: [
          {
            chargeUuid: '71bb9f7e-971c-4c34-9a33-43478baee74f',
            appearanceUuid: '3fa85f64-5717-4562-b3fc-2c963f66afa6',
            offenceCode: 'PS90037',
            offenceStartDate: '2023-12-15',
            outcomeUuid: '85ffc6bf-6a2c-4f2b-8db8-5b466b602537',
            prisonId: 'MDI',
            createChargeOrder: 0,
          },
        ],
      },
    })
  },

  verifyUpdateSentenceCourtAppearanceRequest: (): Promise<number> => {
    return verifyRequest({
      requestUrlPattern: '/remand-and-sentencing-api/court-appearance/3fa85f64-5717-4562-b3fc-2c963f66afa6',
      method: 'PUT',
      body: {
        courtCaseUuid: '83517113-5c14-4628-9133-1e3cb12e31fa',
        appearanceUuid: '3fa85f64-5717-4562-b3fc-2c963f66afa6',
        outcomeUuid: '62412083-9892-48c9-bf01-7864af4a8b3c',
        courtCode: 'STHHPM',
        courtCaseReference: 'C894623',
        appearanceDate: '2023-12-15',
        charges: [
          {
            appearanceUuid: '3fa85f64-5717-4562-b3fc-2c963f66afa6',
            offenceCode: 'PS90037',
            offenceStartDate: '2023-12-15',
            outcomeUuid: '85ffc6bf-6a2c-4f2b-8db8-5b466b602537',
            prisonId: 'MDI',
            createChargeOrder: 0,
            chargeUuid: '71bb9f7e-971c-4c34-9a33-43478baee74f',
            sentence: {
              chargeNumber: '1',
              periodLengths: [
                {
                  years: 4,
                  periodOrder: 'years,months,weeks,days',
                  type: 'SENTENCE_LENGTH',
                  periodLengthUuid: 'bf6e75e4-2137-48ee-84fe-df0a18e65047',
                  prisonId: 'MDI',
                },
              ],
              sentenceServeType: 'FORTHWITH',
              sentenceTypeId: '467e2fa8-fce1-41a4-8110-b378c727eed3',
              prisonId: 'MDI',
              sentenceUuid: '3a0a10d5-1ba0-403b-86d6-8cc75ee88454',
              status: 'INACTIVE',
            },
          },
          {
            appearanceUuid: '3fa85f64-5717-4562-b3fc-2c963f66afa6',
            offenceCode: 'PS90037',
            offenceStartDate: '2023-12-14',
            outcomeUuid: '85ffc6bf-6a2c-4f2b-8db8-5b466b602537',
            prisonId: 'MDI',
            createChargeOrder: 1,
            chargeUuid: 'a94b4ba8-d6b4-443e-bf69-7f1dab98a6bf',
            sentence: {
              chargeNumber: '2',
              periodLengths: [
                {
                  months: 2,
                  years: 1,
                  periodOrder: 'years,months,weeks,days',
                  type: 'SENTENCE_LENGTH',
                  periodLengthUuid: 'f15d1f04-f124-4662-b076-f9be92727304',
                  prisonId: 'MDI',
                },
              ],
              sentenceServeType: 'CONSECUTIVE',
              prisonId: 'MDI',
              sentenceUuid: '10a45197-642a-4b20-b9d8-1ae89edf77cc',
              consecutiveToSentenceUuid: 'b0f83d31-efbe-462c-970d-5293975acb17',
            },
          },
          {
            appearanceUuid: '3fa85f64-5717-4562-b3fc-2c963f66afa6',
            offenceCode: 'PS90037',
            offenceStartDate: '2023-12-15',
            outcomeUuid: '85ffc6bf-6a2c-4f2b-8db8-5b466b602537',
            prisonId: 'MDI',
            createChargeOrder: 2,
            chargeUuid: 'a6d6dbaf-9dc8-443d-acb4-5b52dd919f11',
            sentence: {
              chargeNumber: '3',
              periodLengths: [
                {
                  years: 2,
                  periodOrder: 'years,months,weeks,days',
                  type: 'CUSTODIAL_TERM',
                  periodLengthUuid: '2b8002ad-f2d4-45a6-a186-df2326e37159',
                  prisonId: 'MDI',
                  legacyData: null,
                },
                {
                  years: 2,
                  periodOrder: 'years,months,weeks,days',
                  type: 'LICENCE_PERIOD',
                  periodLengthUuid: 'ef7984c6-fcbf-407b-b5dd-896cb5793d7f',
                  prisonId: 'MDI',
                  legacyData: null,
                },
              ],
              sentenceServeType: 'CONSECUTIVE',
              sentenceTypeId: '0197d1a8-3663-432d-b78d-16933b219ec7',
              prisonId: 'MDI',
              sentenceUuid: 'b0f83d31-efbe-462c-970d-5293975acb17',
              consecutiveToSentenceUuid: '3a0a10d5-1ba0-403b-86d6-8cc75ee88454',
            },
          },
          {
            appearanceUuid: '3fa85f64-5717-4562-b3fc-2c963f66afa6',
            offenceCode: 'PS90037',
            offenceStartDate: '2023-12-10',
            outcomeUuid: '85ffc6bf-6a2c-4f2b-8db8-5b466b602537',
            prisonId: 'MDI',
            createChargeOrder: 3,
            chargeUuid: '8cb559d1-b9e9-4c60-8ef7-f40abf368196',
            sentence: {
              chargeNumber: '4',
              periodLengths: [
                {
                  years: 1,
                  periodOrder: 'years,months,weeks,days',
                  type: 'TERM_LENGTH',
                  periodLengthUuid: '64953986-1bf2-4bcb-a981-c391621cc863',
                  prisonId: 'MDI',
                  legacyData: null,
                },
              ],
              sentenceServeType: 'CONCURRENT',
              sentenceTypeId: 'c71ceefe-932b-4a69-b87c-7c1294e37cf7',
              prisonId: 'MDI',
              sentenceUuid: 'd70e57ae-09c3-40c0-a513-132f040b09a5',
              convictionDate: '2024-09-12',
              fineAmount: {
                fineAmount: 50,
              },
            },
          },
        ],
        warrantType: 'SENTENCING',
        prisonId: 'MDI',
        periodLengths: [
          {
            years: 4,
            periodOrder: 'years',
            type: 'OVERALL_SENTENCE_LENGTH',
            prisonId: 'MDI',
          },
        ],
        overallConvictionDate: '2024-09-12',
      },
    })
  },

  stubGetCourtCaseRemandLatest: ({
    firstChargeHasRecall = false,
  }: { firstChargeHasRecall?: boolean } = {}): SuperAgentRequest => {
    return stubFor({
      request: {
        method: 'GET',
        urlPath: '/remand-and-sentencing-api/court-case/3fa85f64-5717-4562-b3fc-2c963f66afa6',
      },
      response: {
        status: 200,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: {
          prisonerId: 'A1234AB',
          courtCaseUuid: '3fa85f64-5717-4562-b3fc-2c963f66afa6',
          latestAppearance: {
            appearanceUuid: 'a6400fd8-aef4-4567-b18c-d1f452651933',
            outcome: {
              outcomeUuid: '6da892fa-d85e-44de-95d4-a7f06c3a2dcb',
              outcomeName: 'Remanded in custody',
              nomisCode: '3452',
              outcomeType: 'REMAND',
              displayOrder: 10,
            },
            courtCode: 'ACCRYC',
            courtCaseReference: 'C894623',
            appearanceDate: '2023-12-15',
            warrantType: 'NON_SENTENCING',
            nextCourtAppearance: {
              appearanceDate: '2024-12-15',
              courtCode: 'ACCRYC',
              appearanceType: {
                appearanceTypeUuid: '63e8fce0-033c-46ad-9edf-391b802d547a',
                description: 'Court appearance',
                displayOrder: 10,
              },
            },
            charges: [
              {
                chargeUuid: '71bb9f7e-971c-4c34-9a33-43478baee74f',
                offenceCode: 'PS90037',
                offenceStartDate: '2025-12-15',
                outcome: {
                  outcomeUuid: '85ffc6bf-6a2c-4f2b-8db8-5b466b602537',
                  outcomeName: 'Remanded in custody',
                  nomisCode: '3452',
                  outcomeType: 'REMAND',
                  displayOrder: 10,
                  dispositionCode: 'INTERIM',
                },
                ...(firstChargeHasRecall && {
                  sentence: {
                    sentenceUuid: '317d1108-6b2a-4aa2-8091-79f0e190542c',
                    chargeNumber: '1',
                    periodLengths: [],
                    sentenceServeType: 'FORTHWITH',
                    hasRecall: true,
                  },
                }),
              },
              {
                chargeUuid: '9b622879-8191-4a7f-9fe8-71b680417220',
                offenceCode: 'PS90037',
                outcome: {
                  outcomeUuid: '92e69bb5-9769-478b-9ee6-77c91808d9af',
                  outcomeName: 'Commit to Crown Court for trial in custody',
                  nomisCode: '7869',
                  outcomeType: 'REMAND',
                  displayOrder: 20,
                  dispositionCode: 'INTERIM',
                },
              },
            ],
            deleteStatus: 'SUPPORTED',
            periodLengths: [],
          },
          appearances: [
            {
              appearanceUuid: '5b4cbea0-edd3-4bac-9485-b3e3cd46ad77',
              outcome: {
                outcomeUuid: '7fd9efee-200e-4579-a766-e6bf9a499096',
                outcomeName: 'Lie on file',
                nomisCode: '7863',
                outcomeType: 'REMAND',
                displayOrder: 20,
              },
              courtCode: 'BCC',
              courtCaseReference: 'F23325',
              appearanceDate: '2022-10-15',
              warrantType: 'NON_SENTENCING',
              nextCourtAppearance: {
                appearanceDate: '2023-12-15',
                courtCode: 'BCC',
                appearanceType: {
                  appearanceTypeUuid: '63e8fce0-033c-46ad-9edf-391b802d547a',
                  description: 'Court appearance',
                  displayOrder: 10,
                },
              },
              charges: [
                {
                  chargeUuid: '9056c1f3-b090-4d1e-bc6e-4f66ebed2ed5',
                  offenceCode: 'PS90037',
                  offenceStartDate: '2025-12-15',
                  legacyData: {
                    offenderChargeId: '1',
                    bookingId: '1',
                    postedDate: '1-1-2010',
                    nomisOutcomeCode: '678324',
                    outcomeDescription: 'A Nomis Outcome',
                    outcomeDispositionCode: 'I',
                  },
                  mergedFromCase: {
                    caseReference: 'NOMIS123',
                    courtCode: 'ACCRYC',
                    warrantDate: '2025-06-05',
                    mergedFromDate: '2019-06-05',
                  },
                },
              ],
              deleteStatus: 'SUPPORTED',
              periodLengths: [],
            },
            {
              appearanceUuid: 'a6400fd8-aef4-4567-b18c-d1f452651933',
              outcome: {
                outcomeUuid: '6da892fa-d85e-44de-95d4-a7f06c3a2dcb',
                outcomeName: 'Remanded in custody',
                nomisCode: '3452',
                outcomeType: 'REMAND',
                displayOrder: 10,
              },
              courtCode: 'ACCRYC',
              courtCaseReference: 'C894623',
              appearanceDate: '2023-12-15',
              warrantType: 'NON_SENTENCING',
              nextCourtAppearance: {
                appearanceDate: '2024-12-15',
                courtCode: 'ACCRYC',
                appearanceType: {
                  appearanceTypeUuid: '63e8fce0-033c-46ad-9edf-391b802d547a',
                  description: 'Court appearance',
                  displayOrder: 10,
                },
              },
              charges: [
                {
                  chargeUuid: '71bb9f7e-971c-4c34-9a33-43478baee74f',
                  offenceCode: 'PS90037',
                  offenceStartDate: '2023-12-15',
                  outcome: {
                    outcomeUuid: '85ffc6bf-6a2c-4f2b-8db8-5b466b602537',
                    outcomeName: 'Remanded in custody',
                    nomisCode: '3452',
                    outcomeType: 'REMAND',
                    displayOrder: 10,
                    dispositionCode: 'INTERIM',
                  },
                  ...(firstChargeHasRecall && {
                    sentence: {
                      sentenceUuid: '317d1108-6b2a-4aa2-8091-79f0e190542c',
                      chargeNumber: '1',
                      periodLengths: [],
                      sentenceServeType: 'FORTHWITH',
                      hasRecall: true,
                    },
                  }),
                },
                {
                  chargeUuid: '9b622879-8191-4a7f-9fe8-71b680417220',
                  offenceCode: 'PS90037',
                  outcome: {
                    outcomeUuid: '92e69bb5-9769-478b-9ee6-77c91808d9af',
                    outcomeName: 'Commit to Crown Court for trial in custody',
                    nomisCode: '7869',
                    outcomeType: 'REMAND',
                    displayOrder: 20,
                    dispositionCode: 'INTERIM',
                  },
                },
              ],
              deleteStatus: 'SUPPORTED',
              periodLengths: [],
            },
          ],
        },
      },
    })
  },

  stubGetCourtCaseWithOneAppearance: (): SuperAgentRequest => {
    return stubFor({
      request: {
        method: 'GET',
        urlPath: '/remand-and-sentencing-api/court-case/3fa85f64-5717-4562-b3fc-2c963f66afa6',
      },
      response: {
        status: 200,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: {
          prisonerId: 'A1234AB',
          courtCaseUuid: '3fa85f64-5717-4562-b3fc-2c963f66afa6',
          latestAppearance: {
            appearanceUuid: 'a6400fd8-aef4-4567-b18c-d1f452651933',
            outcome: {
              outcomeUuid: '6da892fa-d85e-44de-95d4-a7f06c3a2dcb',
              outcomeName: 'Remanded in custody',
              nomisCode: '3452',
              outcomeType: 'REMAND',
              displayOrder: 10,
            },
            courtCode: 'ACCRYC',
            courtCaseReference: 'C894623',
            appearanceDate: '2023-12-15',
            warrantType: 'NON_SENTENCING',
            nextCourtAppearance: {
              appearanceDate: '2024-12-15',
              courtCode: 'ACCRYC',
              appearanceType: {
                appearanceTypeUuid: '63e8fce0-033c-46ad-9edf-391b802d547a',
                description: 'Court appearance',
                displayOrder: 10,
              },
            },
            charges: [
              {
                chargeUuid: '71bb9f7e-971c-4c34-9a33-43478baee74f',
                offenceCode: 'PS90037',
                offenceStartDate: '2025-12-15',
                outcome: {
                  outcomeUuid: '85ffc6bf-6a2c-4f2b-8db8-5b466b602537',
                  outcomeName: 'Remanded in custody',
                  nomisCode: '3452',
                  outcomeType: 'REMAND',
                  displayOrder: 10,
                  dispositionCode: 'INTERIM',
                },
              },
              {
                chargeUuid: '9b622879-8191-4a7f-9fe8-71b680417220',
                offenceCode: 'PS90037',
                outcome: {
                  outcomeUuid: '92e69bb5-9769-478b-9ee6-77c91808d9af',
                  outcomeName: 'Commit to Crown Court for trial in custody',
                  nomisCode: '7869',
                  outcomeType: 'REMAND',
                  displayOrder: 20,
                  dispositionCode: 'INTERIM',
                },
              },
            ],
            deleteStatus: 'SUPPORTED',
            periodLengths: [],
          },
          appearances: [
            {
              appearanceUuid: 'a6400fd8-aef4-4567-b18c-d1f452651933',
              outcome: {
                outcomeUuid: '6da892fa-d85e-44de-95d4-a7f06c3a2dcb',
                outcomeName: 'Remanded in custody',
                nomisCode: '3452',
                outcomeType: 'REMAND',
                displayOrder: 10,
              },
              courtCode: 'ACCRYC',
              courtCaseReference: 'C894623',
              appearanceDate: '2023-12-15',
              warrantType: 'NON_SENTENCING',
              nextCourtAppearance: {
                appearanceDate: '2024-12-15',
                courtCode: 'ACCRYC',
                appearanceType: {
                  appearanceTypeUuid: '63e8fce0-033c-46ad-9edf-391b802d547a',
                  description: 'Court appearance',
                  displayOrder: 10,
                },
              },
              charges: [
                {
                  chargeUuid: '71bb9f7e-971c-4c34-9a33-43478baee74f',
                  offenceCode: 'PS90037',
                  offenceStartDate: '2023-12-15',
                  outcome: {
                    outcomeUuid: '85ffc6bf-6a2c-4f2b-8db8-5b466b602537',
                    outcomeName: 'Remanded in custody',
                    nomisCode: '3452',
                    outcomeType: 'REMAND',
                    displayOrder: 10,
                    dispositionCode: 'INTERIM',
                  },
                },
                {
                  chargeUuid: '9b622879-8191-4a7f-9fe8-71b680417220',
                  offenceCode: 'PS90037',
                  outcome: {
                    outcomeUuid: '92e69bb5-9769-478b-9ee6-77c91808d9af',
                    outcomeName: 'Commit to Crown Court for trial in custody',
                    nomisCode: '7869',
                    outcomeType: 'REMAND',
                    displayOrder: 20,
                    dispositionCode: 'INTERIM',
                  },
                },
              ],
              deleteStatus: 'SUPPORTED',
              periodLengths: [],
            },
          ],
        },
      },
    })
  },

  stubGetCourtCaseSentenceLatest: (): SuperAgentRequest => {
    return stubFor({
      request: {
        method: 'GET',
        urlPath: '/remand-and-sentencing-api/court-case/3fa85f64-5717-4562-b3fc-2c963f66afa6',
      },
      response: {
        status: 200,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: {
          prisonerId: 'A1234AB',
          courtCaseUuid: '3fa85f64-5717-4562-b3fc-2c963f66afa6',
          latestAppearance: {
            appearanceUuid: 'a6400fd8-aef4-4567-b18c-d1f452651933',
            outcome: {
              outcomeUuid: '62412083-9892-48c9-bf01-7864af4a8b3c',
              outcomeName: 'Imprisonment',
              nomisCode: '09753',
              outcomeType: 'SENTENCING',
              displayOrder: 10,
            },
            courtCode: 'ACCRYC',
            courtCaseReference: 'C894623',
            warrantType: 'SENTENCING',
            appearanceDate: '2023-12-15',
            overallSentenceLength: {
              months: 5,
              years: 4,
              periodOrder: 'years,months',
              periodLengthType: 'OVERALL_SENTENCE_LENGTH',
            },
            charges: [
              {
                chargeUuid: '71bb9f7e-971c-4c34-9a33-43478baee74f',
                offenceCode: 'PS90037',
                offenceStartDate: '2023-12-15',
                outcome: {
                  outcomeUuid: '62412083-9892-48c9-bf01-7864af4a8b3c',
                  outcomeName: 'Imprisonment',
                  nomisCode: '09753',
                  outcomeType: 'SENTENCING',
                  displayOrder: 10,
                  dispositionCode: 'FINAL',
                },
                sentence: {
                  chargeNumber: '1',
                  periodLengths: [
                    {
                      months: 5,
                      years: 4,
                      periodOrder: 'years,months',
                      periodLengthType: 'SENTENCE_LENGTH',
                    },
                  ],
                  sentenceServeType: 'FORTHWITH',
                  sentenceType: {
                    sentenceTypeUuid: '467e2fa8-fce1-41a4-8110-b378c727eed3',
                    description: 'SDS (Standard Determinate Sentence)',
                    classification: 'STANDARD',
                  },
                },
              },
              {
                chargeUuid: 'a94b4ba8-d6b4-443e-bf69-7f1dab98a6bf',
                offenceCode: 'PS90037',
                offenceStartDate: '2023-12-15',
                outcome: {
                  outcomeUuid: '62412083-9892-48c9-bf01-7864af4a8b3c',
                  outcomeName: 'Imprisonment',
                  nomisCode: '09753',
                  outcomeType: 'SENTENCING',
                  displayOrder: 10,
                  dispositionCode: 'FINAL',
                },
                sentence: {
                  chargeNumber: '2',
                  periodLengths: [
                    {
                      months: 2,
                      years: 1,
                      periodOrder: 'years,months',
                      periodLengthType: 'SENTENCE_LENGTH',
                    },
                  ],
                  sentenceServeType: 'UNKNOWN',
                  sentenceType: null,
                  legacyData: {
                    sentenceCalcType: '1',
                    sentenceCategory: '1',
                    sentenceTypeDesc: 'A Nomis sentence type',
                    postedDate: '10-10-2024',
                  },
                },
              },
            ],
            deleteStatus: 'NOT_SUPPORTED',
            periodLengths: [
              {
                months: 5,
                years: 4,
                periodOrder: 'years,months',
                periodLengthType: 'OVERALL_SENTENCE_LENGTH',
              },
            ],
          },
          appearances: [
            {
              appearanceUuid: 'a6400fd8-aef4-4567-b18c-d1f452651933',
              outcome: {
                outcomeUuid: '62412083-9892-48c9-bf01-7864af4a8b3c',
                outcomeName: 'Imprisonment',
                nomisCode: '09753',
                outcomeType: 'SENTENCING',
                displayOrder: 10,
              },
              courtCode: 'ACCRYC',
              courtCaseReference: 'C894623',
              appearanceDate: '2023-12-15',
              overallSentenceLength: {
                months: 5,
                years: 4,
                periodOrder: 'years,months',
                periodLengthType: 'OVERALL_SENTENCE_LENGTH',
              },
              charges: [
                {
                  chargeUuid: '71bb9f7e-971c-4c34-9a33-43478baee74f',
                  offenceCode: 'PS90037',
                  offenceStartDate: '2023-12-15',
                  outcome: {
                    outcomeUuid: '62412083-9892-48c9-bf01-7864af4a8b3c',
                    outcomeName: 'Imprisonment',
                    nomisCode: '09753',
                    outcomeType: 'SENTENCING',
                    displayOrder: 10,
                    dispositionCode: 'FINAL',
                  },
                  sentence: {
                    sentenceUuid: '29fa8c7f-7ba1-4033-ac4d-83ff0c125a45',
                    chargeNumber: '1',
                    periodLengths: [
                      {
                        months: 5,
                        years: 4,
                        periodOrder: 'years,months',
                        periodLengthType: 'SENTENCE_LENGTH',
                      },
                    ],
                    sentenceServeType: 'FORTHWITH',
                    sentenceType: {
                      sentenceTypeUuid: '467e2fa8-fce1-41a4-8110-b378c727eed3',
                      description: 'SDS (Standard Determinate Sentence)',
                      classification: 'STANDARD',
                    },
                    status: 'INACTIVE',
                  },
                },
                {
                  chargeUuid: 'a94b4ba8-d6b4-443e-bf69-7f1dab98a6bf',
                  offenceCode: 'PS90037',
                  offenceStartDate: '2023-12-16',
                  outcome: {
                    outcomeUuid: '62412083-9892-48c9-bf01-7864af4a8b3c',
                    outcomeName: 'Imprisonment',
                    nomisCode: '09753',
                    outcomeType: 'SENTENCING',
                    displayOrder: 10,
                    dispositionCode: 'FINAL',
                  },
                  sentence: {
                    sentenceUuid: '88d332ae-903d-47a9-8dda-1fafa5c60157',
                    chargeNumber: '2',
                    periodLengths: [
                      {
                        months: 2,
                        years: 1,
                        periodOrder: 'years,months',
                        periodLengthType: 'SENTENCE_LENGTH',
                      },
                    ],
                    sentenceServeType: 'UNKNOWN',
                    sentenceType: null,
                    legacyData: {
                      sentenceCalcType: '1',
                      sentenceCategory: '1',
                      sentenceTypeDesc: 'A Nomis sentence type',
                      postedDate: '10-10-2024',
                    },
                    hasRecall: true,
                  },
                },
                {
                  chargeUuid: 'cd0ea79d-7604-4d1d-93e0-993e08689111',
                  offenceCode: 'PS90037',
                  offenceStartDate: '2023-06-03',
                  outcome: {
                    outcomeUuid: '62412083-9892-48c9-bf01-7864af4a8b3c',
                    outcomeName: 'Imprisonment',
                    nomisCode: '09753',
                    outcomeType: 'SENTENCING',
                    displayOrder: 10,
                    dispositionCode: 'FINAL',
                  },
                  sentence: {
                    sentenceUuid: '17890cf5-042b-4794-84f8-3fd283c240c0',
                    chargeNumber: '3',
                    periodLengths: [
                      {
                        months: 5,
                        years: 4,
                        periodOrder: 'years,months',
                        periodLengthType: 'SENTENCE_LENGTH',
                      },
                    ],
                    sentenceServeType: 'CONSECUTIVE',
                    consecutiveToSentenceUuid: '8e33074a-3240-4073-923a-b69b642e037c',
                    sentenceType: {
                      sentenceTypeUuid: '467e2fa8-fce1-41a4-8110-b378c727eed3',
                      description: 'SDS (Standard Determinate Sentence)',
                      classification: 'STANDARD',
                    },
                  },
                },
                {
                  chargeUuid: '7042e101-c9fa-4ad5-b2dd-904ddb75a909',
                  offenceCode: 'PS90037',
                  offenceStartDate: '2024-02-15',
                  outcome: {
                    outcomeUuid: '62412083-9892-48c9-bf01-7864af4a8b3c',
                    outcomeName: 'Imprisonment',
                    nomisCode: '09753',
                    outcomeType: 'SENTENCING',
                    displayOrder: 10,
                    dispositionCode: 'FINAL',
                  },
                  sentence: {
                    sentenceUuid: '1b04face-354d-43f3-8191-ee9f1f055666',
                    chargeNumber: '4',
                    periodLengths: [
                      {
                        months: 5,
                        years: 4,
                        periodOrder: 'years,months',
                        periodLengthType: 'SENTENCE_LENGTH',
                      },
                    ],
                    sentenceServeType: 'CONSECUTIVE',
                    consecutiveToSentenceUuid: '29fa8c7f-7ba1-4033-ac4d-83ff0c125a45',
                    sentenceType: {
                      sentenceTypeUuid: '467e2fa8-fce1-41a4-8110-b378c727eed3',
                      description: 'SDS (Standard Determinate Sentence)',
                      classification: 'STANDARD',
                    },
                  },
                },
              ],
              deleteStatus: 'NOT_SUPPORTED',
              periodLengths: [
                {
                  months: 5,
                  years: 4,
                  periodOrder: 'years,months',
                  periodLengthType: 'OVERALL_SENTENCE_LENGTH',
                },
              ],
            },
            {
              appearanceUuid: '5b4cbea0-edd3-4bac-9485-b3e3cd46ad77',
              courtCode: 'Birmingham Crown Court',
              courtCaseReference: 'F23325',
              appearanceDate: '2022-10-15',
              nextCourtAppearance: {
                appearanceDate: '2023-12-15',
                courtCode: 'Birmingham Crown Court',
                appearanceType: {
                  appearanceTypeUuid: '63e8fce0-033c-46ad-9edf-391b802d547a',
                  description: 'Court appearance',
                  displayOrder: 10,
                },
              },
              charges: [
                {
                  chargeUuid: '9056c1f3-b090-4d1e-bc6e-4f66ebed2ed5',
                  offenceCode: 'PS90037',
                  offenceStartDate: '2023-12-15',
                  outcome: {
                    outcomeUuid: '85ffc6bf-6a2c-4f2b-8db8-5b466b602537',
                    outcomeName: 'Remanded in custody',
                    nomisCode: '3452',
                    outcomeType: 'REMAND',
                    displayOrder: 10,
                    dispositionCode: 'INTERIM',
                  },
                },
              ],
              deleteStatus: 'SUPPORTED',
              periodLengths: [],
              legacyData: {
                eventId: '1',
                caseId: '1',
                postedDate: '10-10-2015',
                nomisOutcomeCode: '3567',
                outcomeDescription: 'A Nomis Outcome',
              },
            },
          ],
        },
      },
    })
  },
  stubGetCourtCaseWithSentencingAppearance: ({
    periodLengthType,
    sentenceType,
  }: {
    periodLengthType: string
    sentenceType: SentenceType
  }): SuperAgentRequest => {
    const courtCaseUuid = '3fa85f64-5717-4562-b3fc-2c963f66afa6'
    const sentencingAppearance = {
      appearanceUuid: '3fa85f64-5717-4562-b3fc-2c963f66afa6',
      outcome: {
        outcomeUuid: '62412083-9892-48c9-bf01-7864af4a8b3c',
        outcomeName: 'Imprisonment',
        nomisCode: '09753',
        outcomeType: 'SENTENCING',
        displayOrder: 10,
      },
      courtCode: 'ACCRYC',
      courtCaseReference: 'C894623',
      warrantType: 'SENTENCING',
      appearanceDate: '2023-12-15',
      charges: [
        {
          chargeUuid: '71bb9f7e-971c-4c34-9a33-43478baee74f',
          offenceCode: 'PS90037',
          offenceStartDate: '2023-12-15',
          outcome: {
            outcomeUuid: '62412083-9892-48c9-bf01-7864af4a8b3c',
            outcomeName: 'Imprisonment',
            nomisCode: '09753',
            outcomeType: 'SENTENCING',
            displayOrder: 10,
            dispositionCode: 'FINAL',
          },
          sentence: {
            sentenceUuid: '29fa8c7f-7ba1-4033-ac4d-83ff0c125a45',
            chargeNumber: '1',
            periodLengths: [{ years: 4, periodOrder: 'years', periodLengthType }],
            sentenceServeType: 'FORTHWITH',
            sentenceType,
          },
        },
      ],
      deleteStatus: 'NOT_SUPPORTED',
      periodLengths: [],
    }
    return stubFor({
      request: {
        method: 'GET',
        urlPath: `/remand-and-sentencing-api/court-case/${courtCaseUuid}`,
      },
      response: {
        status: 200,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: {
          prisonerId: 'A1234AB',
          courtCaseUuid,
          latestAppearance: sentencingAppearance,
          appearances: [sentencingAppearance],
        },
      },
    })
  },
  stubGetCourtAppearanceWithPeriodLength: ({
    periodLengthType,
    sentenceType,
  }: {
    periodLengthType: string
    sentenceType: SentenceType
  }): SuperAgentRequest => {
    return stubFor({
      request: {
        method: 'GET',
        urlPattern: '/remand-and-sentencing-api/court-appearance/3fa85f64-5717-4562-b3fc-2c963f66afa6',
      },
      response: {
        status: 200,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: {
          appearanceUuid: '3fa85f64-5717-4562-b3fc-2c963f66afa6',
          outcome: {
            outcomeUuid: '62412083-9892-48c9-bf01-7864af4a8b3c',
            outcomeName: 'Imprisonment',
            outcomeType: 'SENTENCING',
          },
          warrantType: 'SENTENCING',
          courtCode: 'STHHPM',
          courtCaseReference: 'C894623',
          appearanceDate: '2023-12-15',
          overallConvictionDate: '2024-09-12',
          charges: [
            {
              chargeUuid: '71bb9f7e-971c-4c34-9a33-43478baee74f',
              offenceCode: 'PS90037',
              offenceStartDate: '2023-12-15',
              outcome: {
                outcomeUuid: '85ffc6bf-6a2c-4f2b-8db8-5b466b602537',
                outcomeName: 'Imprisonment',
                outcomeType: 'SENTENCING',
              },
              sentence: {
                sentenceUuid: '3a0a10d5-1ba0-403b-86d6-8cc75ee88454',
                chargeNumber: '1',
                periodLengths: [{ years: 4, periodOrder: 'years,months,weeks,days', periodLengthType }],
                sentenceServeType: 'FORTHWITH',
                sentenceType,
              },
            },
          ],
          periodLengths: [],
        },
      },
    })
  },
  stubHasSentenceVariedChargeOutcome: ({
    courtCaseUuid = '3fa85f64-5717-4562-b3fc-2c963f66afa6',
    chargeUuid = '71bb9f7e-971c-4c34-9a33-43478baee74f',
    hasSentenceVariedChargeOutcome = true,
  }: {
    courtCaseUuid?: string
    chargeUuid?: string
    hasSentenceVariedChargeOutcome?: boolean
  } = {}): SuperAgentRequest => {
    return stubFor({
      request: {
        method: 'GET',
        urlPath: `/remand-and-sentencing-api/court-case/${courtCaseUuid}/charge/${chargeUuid}/sentence-varied`,
      },
      response: {
        status: 200,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: hasSentenceVariedChargeOutcome,
      },
    })
  },
  stubSearchSentenceTypes: ({
    convictionDate = '2023-05-12',
    offenceDate = '2023-05-10',
    age = '58',
  }: {
    convictionDate: string
    offenceDate: string
    age: string
  }): SuperAgentRequest => {
    return stubFor({
      request: {
        method: 'GET',
        urlPath: '/remand-and-sentencing-api/sentence-type/search',
        queryParameters: {
          age: {
            equalTo: age,
          },
          convictionDate: {
            equalTo: convictionDate,
          },
          statuses: {
            equalTo: 'ACTIVE',
          },
          offenceDate: {
            equalTo: offenceDate,
          },
        },
      },
      response: {
        status: 200,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: [
          {
            sentenceTypeUuid: '467e2fa8-fce1-41a4-8110-b378c727eed3',
            description: 'SDS (Standard Determinate Sentence)',
            classification: 'STANDARD',
            displayOrder: 100,
            nomisCjaCode: '2020',
            nomisSentenceCalcType: 'IMP',
            status: 'ACTIVE',
            isRecallable: true,
          },
          {
            sentenceTypeUuid: 'bc929dc9-019c-4acc-8fd9-9f9682ebbd72',
            description: 'EDS (Extended Determinate Sentence)',
            classification: 'EXTENDED',
            displayOrder: 50,
            nomisCjaCode: '2020',
            nomisSentenceCalcType: 'EXT',
            status: 'ACTIVE',
            isRecallable: true,
          },
          {
            sentenceTypeUuid: 'c71ceefe-932b-4a69-b87c-7c1294e37cf7',
            description: 'Imprisonment in Default of Fine',
            classification: 'FINE',
            displayOrder: 200,
            nomisCjaCode: '2020',
            nomisSentenceCalcType: 'FINE',
            status: 'ACTIVE',
            isRecallable: true,
          },
        ],
      },
    })
  },
  stubGetSentenceTypeById: ({
    sentenceTypeUuid = '467e2fa8-fce1-41a4-8110-b378c727eed3',
    description = 'SDS (Standard Determinate Sentence)',
    classification = 'STANDARD',
  }: {
    sentenceTypeUuid: string
    description: string
    classification: string
  }): SuperAgentRequest => {
    return stubFor({
      request: {
        method: 'GET',
        urlPath: `/remand-and-sentencing-api/sentence-type/${sentenceTypeUuid}`,
      },
      response: {
        status: 200,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: {
          sentenceTypeUuid,
          description,
          classification,
        },
      },
    })
  },
  stubGetSentenceTypesByIds: (
    sentenceTypes: [
      {
        sentenceTypeUuid: string
        description: string
        classification: string
      },
    ],
  ): SuperAgentRequest => {
    const uuidMatcher =
      sentenceTypes.length === 1
        ? { contains: sentenceTypes[0].sentenceTypeUuid }
        : {
            and: sentenceTypes.map(sentenceType => {
              return {
                contains: sentenceType.sentenceTypeUuid,
              }
            }),
          }
    return stubFor({
      request: {
        method: 'GET',
        urlPath: '/remand-and-sentencing-api/sentence-type/uuid/multiple',
        queryParameters: {
          uuids: uuidMatcher,
        },
      },
      response: {
        status: 200,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: sentenceTypes,
      },
    })
  },

  stubGetAllAppearanceOutcomes: (): SuperAgentRequest => {
    return stubFor({
      request: {
        method: 'GET',
        urlPath: '/remand-and-sentencing-api/appearance-outcome/status',
        queryParameters: {
          statuses: {
            or: [
              {
                equalTo: 'ACTIVE',
              },
              {
                equalTo: 'ACTIVE,INACTIVE',
              },
            ],
          },
        },
      },
      response: {
        status: 200,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: [
          {
            outcomeUuid: '6da892fa-d85e-44de-95d4-a7f06c3a2dcb',
            outcomeName: 'Remanded in custody',
            nomisCode: '3452',
            outcomeType: 'REMAND',
            displayOrder: 10,
            relatedChargeOutcomeUuid: '85ffc6bf-6a2c-4f2b-8db8-5b466b602537',
            dispositionCode: 'INTERIM',
            status: 'ACTIVE',
            warrantType: 'NON_SENTENCING',
            isSubList: false,
          },
          {
            outcomeUuid: '6da892fa-d85e-44de-95d4-a7f06c3a2dcc',
            outcomeName: 'Another option',
            nomisCode: '3454',
            outcomeType: 'REMAND',
            displayOrder: 10,
            relatedChargeOutcomeUuid: '85ffc6bf-6a2c-4f2b-8db8-5b466b602537',
            dispositionCode: 'INTERIM',
            status: 'ACTIVE',
            warrantType: 'NON_SENTENCING',
            isSubList: false,
          },
          {
            outcomeUuid: '7fd9efee-200e-4579-a766-e6bf9a499096',
            outcomeName: 'Lie on file',
            nomisCode: '7863',
            outcomeType: 'NON_CUSTODIAL',
            displayOrder: 20,
            relatedChargeOutcomeUuid: '66032e17-977a-40f9-b634-1bc2b45e874d',
            dispositionCode: 'INTERIM',
            status: 'ACTIVE',
            warrantType: 'NON_SENTENCING',
            isSubList: true,
          },
          {
            outcomeUuid: '62412083-9892-48c9-bf01-7864af4a8b3c',
            outcomeName: 'Imprisonment',
            nomisCode: '1002',
            outcomeType: 'SENTENCING',
            displayOrder: 10,
            relatedChargeOutcomeUuid: 'f17328cf-ceaa-43c2-930a-26cf74480e18',
            dispositionCode: 'FINAL',
            status: 'ACTIVE',
            warrantType: 'SENTENCING',
            isSubList: false,
          },
          {
            outcomeUuid: '4b2a225e-5bb1-4bf7-8719-6ff9f3ee0d11',
            outcomeName: 'Another option',
            nomisCode: '09753',
            outcomeType: 'SENTENCING',
            displayOrder: 20,
            relatedChargeOutcomeUuid: '63920fee-e43a-45ff-a92d-4679f1af2527',
            dispositionCode: 'FINAL',
            status: 'ACTIVE',
            warrantType: 'SENTENCING',
            isSubList: false,
          },
          {
            outcomeUuid: 'cd8c02aa-0599-4eb3-9e73-c88836258be2',
            outcomeName: 'Sentence varied',
            nomisCode: '6677',
            outcomeType: 'APPEAL',
            displayOrder: 20,
            relatedChargeOutcomeUuid: '34549557-b2f9-4c24-b850-5b70f096bd09',
            dispositionCode: 'FINAL',
            status: 'ACTIVE',
            warrantType: 'APPEAL',
            isSubList: false,
          },
          {
            outcomeUuid: '390b505b-f5ee-4e5c-94b2-04c20bcab3ca',
            outcomeName: 'Sentence quashed',
            nomisCode: '6677',
            outcomeType: 'APPEAL',
            displayOrder: 20,
            relatedChargeOutcomeUuid: '34549557-b2f9-4c24-b850-5b70f096bd09',
            dispositionCode: 'INTERIM',
            status: 'ACTIVE',
            warrantType: 'APPEAL',
            isSubList: false,
          },
          {
            outcomeUuid: 'bcc438da-b3b4-4ca8-a870-9d17543e4317',
            outcomeName: 'DTO (Detention and Training Order)',
            nomisCode: '3576',
            outcomeType: 'SENTENCING',
            displayOrder: 30,
            relatedChargeOutcomeUuid: '8558b94a-79c1-4cc9-bd97-666048c6bc11',
            dispositionCode: 'FINAL',
            status: 'ACTIVE',
            warrantType: 'SENTENCING',
            isSubList: false,
          },
        ],
      },
    })
  },
  stubGetAllAppearanceOutcomesWithSingleResults: (): SuperAgentRequest => {
    return stubFor({
      request: {
        method: 'GET',
        urlPath: '/remand-and-sentencing-api/appearance-outcome/status',
        queryParameters: {
          statuses: {
            equalTo: 'ACTIVE',
          },
        },
      },
      response: {
        status: 200,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: [
          {
            outcomeUuid: '6da892fa-d85e-44de-95d4-a7f06c3a2dcb',
            outcomeName: 'Remanded in custody',
            nomisCode: '3452',
            outcomeType: 'REMAND',
            displayOrder: 10,
            relatedChargeOutcomeUuid: '85ffc6bf-6a2c-4f2b-8db8-5b466b602537',
          },
          {
            outcomeUuid: '7fd9efee-200e-4579-a766-e6bf9a499096',
            outcomeName: 'Lie on file',
            nomisCode: '7863',
            outcomeType: 'REMAND',
            displayOrder: 20,
            relatedChargeOutcomeUuid: '66032e17-977a-40f9-b634-1bc2b45e874d',
          },
          {
            outcomeUuid: '62412083-9892-48c9-bf01-7864af4a8b3c',
            outcomeName: 'Imprisonment',
            nomisCode: '1002',
            outcomeType: 'SENTENCING',
            displayOrder: 10,
            relatedChargeOutcomeUuid: 'f17328cf-ceaa-43c2-930a-26cf74480e18',
          },
        ],
      },
    })
  },

  stubGetAllAggravatingFactors: (customResponseBody?: unknown): SuperAgentRequest => {
    return stubFor({
      request: {
        method: 'GET',
        urlPath: '/remand-and-sentencing-api/aggravating-factors/status',
        queryParameters: {
          statuses: {
            or: [
              {
                equalTo: 'ACTIVE',
              },
              {
                equalTo: 'ACTIVE,INACTIVE',
              },
            ],
          },
        },
      },
      response: {
        status: 200,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: (customResponseBody as object[]) ?? [
          {
            code: 'OAFPC',
            title: 'Offence aggravated by foreign power condition being met',
            description: 'Offence aggravated by foreign power condition being met',
            displayOrder: 20,
          },
          {
            code: 'OATC',
            title: 'Offence aggravated by a terrorist connection',
            description: 'Offence aggravated by a terrorist connection',
            displayOrder: 10,
          },
        ],
      },
    })
  },

  stubGetAllChargeOutcomes: (customResponseBody?): SuperAgentRequest => {
    return stubFor({
      request: {
        method: 'GET',
        urlPath: '/remand-and-sentencing-api/charge-outcome/status',
        queryParameters: {
          statuses: {
            or: [
              {
                equalTo: 'ACTIVE',
              },
              {
                equalTo: 'ACTIVE,INACTIVE',
              },
            ],
          },
        },
      },
      response: {
        status: 200,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: customResponseBody ?? [
          {
            outcomeUuid: '85ffc6bf-6a2c-4f2b-8db8-5b466b602537',
            outcomeName: 'Remanded in custody',
            nomisCode: '3452',
            outcomeType: 'REMAND',
            displayOrder: 10,
            dispositionCode: 'INTERIM',
            status: 'ACTIVE',
          },
          {
            outcomeUuid: '66032e17-977a-40f9-b634-1bc2b45e874d',
            outcomeName: 'Lie on file',
            nomisCode: '7863',
            outcomeType: 'NON_CUSTODIAL',
            displayOrder: 20,
            dispositionCode: 'INTERIM',
            status: 'ACTIVE',
          },
          {
            outcomeUuid: '63920fee-e43a-45ff-a92d-4679f1af2527',
            outcomeName: 'Imprisonment',
            nomisCode: '09753',
            outcomeType: 'SENTENCING',
            displayOrder: 10,
            dispositionCode: 'FINAL',
            status: 'ACTIVE',
          },
          {
            outcomeUuid: REPLACEMENT_OUTCOME_UUID,
            outcomeName: 'Replaced with Another Offence',
            nomisCode: '2060',
            outcomeType: 'NON_CUSTODIAL',
            displayOrder: 30,
            dispositionCode: 'FINAL',
            status: 'ACTIVE',
          },
          {
            outcomeUuid: '42a30fcd-51c0-4c18-95f9-e3a364eb9176',
            outcomeName: 'Sentence varied',
            nomisCode: '6677',
            outcomeType: 'APPEAL',
            displayOrder: 20,
            dispositionCode: 'FINAL',
            status: 'ACTIVE',
          },
          {
            outcomeUuid: 'd50a4db1-47f8-4fbd-9f7f-be7a4f0eb267',
            outcomeName: 'Sentence quashed',
            nomisCode: '6677',
            outcomeType: 'APPEAL',
            displayOrder: 20,
            dispositionCode: 'INTERIM',
            status: 'ACTIVE',
          },
        ],
      },
    })
  },

  stubGetChargeOutcomeById: ({
    outcomeUuid = '85ffc6bf-6a2c-4f2b-8db8-5b466b602537',
    outcomeName = 'Remanded in custody',
    outcomeType = 'REMAND',
  }: {
    outcomeUuid: string
    outcomeName: string
    outcomeType: string
  }): SuperAgentRequest => {
    const nomisCode = outcomeType === 'REMAND' ? '3452' : '1002'
    return stubFor({
      request: {
        method: 'GET',
        urlPath: `/remand-and-sentencing-api/charge-outcome/${outcomeUuid}`,
      },
      response: {
        status: 200,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: {
          outcomeUuid,
          outcomeName,
          nomisCode,
          outcomeType,
          displayOrder: 10,
        },
      },
    })
  },

  stubGetAppearanceOutcomeById: ({
    outcomeUuid = '85ffc6bf-6a2c-4f2b-8db8-5b466b602537',
    outcomeName = 'Remanded in custody',
    outcomeType = 'REMAND',
  }: {
    outcomeUuid: string
    outcomeName: string
    outcomeType: string
  }): SuperAgentRequest => {
    const nomisCode = outcomeType === 'REMAND' ? '3452' : '1002'
    return stubFor({
      request: {
        method: 'GET',
        urlPath: `/remand-and-sentencing-api/appearance-outcome/${outcomeUuid}`,
      },
      response: {
        status: 200,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: {
          outcomeUuid,
          outcomeName,
          nomisCode,
          outcomeType,
          displayOrder: 10,
        },
      },
    })
  },

  stubGetChargeOutcomesByIds: (
    outcomes: Array<{
      outcomeUuid: string
      outcomeName: string
      outcomeType: string
    }>,
  ): SuperAgentRequest => {
    return stubFor({
      request: {
        method: 'GET',
        urlPath: '/remand-and-sentencing-api/charge-outcome/uuid/multiple',
        queryParameters: {
          uuids: {
            equalTo: outcomes.map(outcome => outcome.outcomeUuid).join(','),
          },
        },
      },
      response: {
        status: 200,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: outcomes.map(outcome => ({
          nomisCode: outcome.outcomeType === 'REMAND' ? '3452' : '09753',
          displayOrder: 10,
          ...outcome,
        })),
      },
    })
  },

  stubGetAllAppearanceTypes: (): SuperAgentRequest => {
    return stubFor({
      request: {
        method: 'GET',
        urlPath: '/remand-and-sentencing-api/appearance-type/status',
        queryParameters: {
          statuses: {
            equalTo: 'ACTIVE',
          },
        },
      },
      response: {
        status: 200,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: [
          {
            appearanceTypeUuid: '1da09b6e-55cb-4838-a157-ee6944f2094c',
            description: 'Video link',
            displayOrder: 20,
          },
          {
            appearanceTypeUuid: '63e8fce0-033c-46ad-9edf-391b802d547a',
            description: 'Court appearance',
            displayOrder: 10,
          },
        ],
      },
    })
  },

  stubGetAppearanceTypeByUuid: (): SuperAgentRequest => {
    return stubFor({
      request: {
        method: 'GET',
        urlPath: '/remand-and-sentencing-api/appearance-type/63e8fce0-033c-46ad-9edf-391b802d547a',
      },
      response: {
        status: 200,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: {
          appearanceTypeUuid: '63e8fce0-033c-46ad-9edf-391b802d547a',
          description: 'Court appearance',
          displayOrder: 10,
        },
      },
    })
  },

  stubGetAppearanceByUuid: ({ appearanceUuid = 'a6400fd8-aef4-4567-b18c-d1f452651933' } = {}): SuperAgentRequest => {
    return stubFor({
      request: {
        method: 'GET',
        urlPathPattern: `/remand-and-sentencing-api/court-appearance/${appearanceUuid}`,
      },
      response: {
        status: 200,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: {
          appearanceUuid,
          outcome: {
            outcomeUuid: '6da892fa-d85e-44de-95d4-a7f06c3a2dcb',
            outcomeName: 'Remanded in custody',
            nomisCode: '3452',
            outcomeType: 'REMAND',
            displayOrder: 10,
          },
          courtCode: 'ACCRYC',
          courtCaseReference: 'C894623',
          appearanceDate: '2023-12-15',
          warrantId: 'W12345',
          warrantType: 'NON_SENTENCING',
          nextCourtAppearance: {
            appearanceDate: '2024-12-15',
            courtCode: 'ACCRYC',
            appearanceType: {
              appearanceTypeUuid: '63e8fce0-033c-46ad-9edf-391b802d547a',
              description: 'Court appearance',
              displayOrder: 10,
            },
          },
          charges: [
            {
              chargeUuid: '71bb9f7e-971c-4c34-9a33-43478baee74f',
              offenceCode: 'PS90037',
              offenceStartDate: '2023-12-15',
              outcome: {
                outcomeUuid: '85ffc6bf-6a2c-4f2b-8db8-5b466b602537',
                outcomeName: 'Remanded in custody',
                nomisCode: '3452',
                outcomeType: 'REMAND',
                displayOrder: 10,
                dispositionCode: 'INTERIM',
              },
            },
          ],
          overallSentenceLength: {
            years: 4,
            months: 5,
            periodOrder: 'years,months',
            type: 'OVERALL_SENTENCE_LENGTH',
            prisonId: 'MDI',
          },
          overallConvictionDate: '2024-09-12',
          legacyData: {
            eventId: '1',
            caseId: '1',
            postedDate: '10-10-2015',
            nomisOutcomeCode: '3567',
            outcomeDescription: 'A Nomis Outcome',
          },
          documents: [
            {
              documentUUID: 'doc-uuid-1',
              fileName: 'court-document.pdf',
              uploadedAt: '2024-06-01T10:00:00Z',
              uploadedBy: 'user1',
              courtDataIngested: false,
            },
          ],
        },
      },
    })
  },

  stubDeleteAppearanceByUuid: ({
    appearanceUuid = 'a6400fd8-aef4-4567-b18c-d1f452651933',
  }: {
    appearanceUuid: string
  }): SuperAgentRequest => {
    return stubFor({
      request: {
        method: 'DELETE',
        urlPath: `/remand-and-sentencing-api/court-appearance/${appearanceUuid}`,
      },
      response: {
        status: 204,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
      },
    })
  },

  stubGetHasSentenceToChainTo: ({
    beforeOrOnAppearanceDate = '2023-05-12',
    bookingId = '1234',
  }: {
    beforeOrOnAppearanceDate: string
    bookingId: string
  }): SuperAgentRequest => {
    return stubFor({
      request: {
        method: 'GET',
        urlPath: '/remand-and-sentencing-api/person/A1234AB/has-sentence-to-chain-to',
        queryParameters: {
          beforeOrOnAppearanceDate: {
            equalTo: beforeOrOnAppearanceDate,
          },
          bookingId: {
            equalTo: bookingId,
          },
        },
      },
      response: {
        status: 200,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: {
          hasSentenceToChainTo: true,
        },
      },
    })
  },

  stubGetSentencesToChainTo: ({
    beforeOrOnAppearanceDate = '2023-05-12',
    bookingId = '1234',
  }: {
    beforeOrOnAppearanceDate: string
    bookingId: string
  }): SuperAgentRequest => {
    return stubFor({
      request: {
        method: 'GET',
        urlPath: '/remand-and-sentencing-api/person/A1234AB/sentences-to-chain-to',
        queryParameters: {
          beforeOrOnAppearanceDate: {
            equalTo: beforeOrOnAppearanceDate,
          },
          bookingId: {
            equalTo: bookingId,
          },
        },
      },
      response: {
        status: 200,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: {
          appearances: [
            {
              courtCode: 'STHHPM',
              courtCaseReference: 'X34345',
              appearanceDate: '2023-02-23',
              sentences: [
                {
                  offenceCode: 'PS90037',
                  offenceStartDate: '2023-01-17',
                  sentenceUuid: '328fa693-3f99-46bf-9a94-d8578dc399af',
                  countNumber: '1',
                },
                {
                  offenceCode: 'PS90037',
                  offenceStartDate: '2023-01-05',
                  sentenceUuid: '10ea37b9-4dc6-4d5a-86ea-2dafc590d12e',
                  countNumber: '2',
                },
              ],
            },
            {
              courtCode: 'BCC',
              courtCaseReference: 'B34345',
              appearanceDate: '2022-06-13',
              sentences: [
                {
                  offenceCode: 'PS90037',
                  offenceStartDate: '2022-01-25',
                  sentenceUuid: 'b2d12149-8497-481c-beaa-4413c4f37a2f',
                  countNumber: '6',
                },
                {
                  offenceCode: 'PS90037',
                  sentenceUuid: '223d297b-3052-4b6b-a321-02f8413d9043',
                },
                {
                  offenceCode: 'PS90037',
                  offenceStartDate: '2022-02-17',
                  sentenceUuid: '1d59ec87-b732-463d-b17e-4c489a52f233',
                  countNumber: '1',
                },
              ],
            },
          ],
        },
      },
    })
  },

  stubGetEmptySentencesToChainTo: (): SuperAgentRequest => {
    return stubFor({
      request: {
        method: 'GET',
        urlPath: '/remand-and-sentencing-api/person/A1234AB/sentences-to-chain-to',
        queryParameters: {
          beforeOrOnAppearanceDate: {
            equalTo: '2023-05-13',
          },
          bookingId: {
            equalTo: '1234',
          },
        },
      },
      response: {
        status: 200,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: {
          appearances: [],
        },
      },
    })
  },

  stubGetConsecutiveToDetails: ({
    sentenceUuids = ['8e33074a-3240-4073-923a-b69b642e037c', '29fa8c7f-7ba1-4033-ac4d-83ff0c125a45'],
  }: {
    sentenceUuids: string[]
  }): SuperAgentRequest => {
    const consecutiveToDetails = {
      '8e33074a-3240-4073-923a-b69b642e037c': {
        courtCode: 'STHHPM',
        courtCaseReference: 'X34345',
        appearanceDate: '2023-02-23',
        offenceCode: 'PS90037',
        offenceStartDate: '2023-01-17',
        sentenceUuid: '8e33074a-3240-4073-923a-b69b642e037c',
        countNumber: '1',
      },
      '29fa8c7f-7ba1-4033-ac4d-83ff0c125a45': {
        courtCode: 'ACCRYC',
        courtCaseReference: 'XX1234',
        appearanceDate: '2024-01-23',
        offenceCode: 'PS90037',
        offenceStartDate: '2023-10-11',
        sentenceUuid: '29fa8c7f-7ba1-4033-ac4d-83ff0c125a45',
        countNumber: '1',
      },
      DEFAULT: {
        courtCode: 'STHHPM',
        courtCaseReference: 'X34345',
        appearanceDate: '2023-02-23',
        offenceCode: 'PS90037',
        offenceStartDate: '2023-01-17',
        countNumber: '1',
      },
    }
    return stubFor({
      request: {
        method: 'GET',
        urlPath: '/remand-and-sentencing-api/sentence/consecutive-to-details',
        queryParameters: {
          sentenceUuids: {
            equalTo: sentenceUuids.join(','),
          },
        },
      },
      response: {
        status: 200,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: {
          sentences: sentenceUuids.map(sentenceUuid => {
            return {
              ...(consecutiveToDetails[sentenceUuid] ?? { ...consecutiveToDetails.DEFAULT, sentenceUuid }),
              sentenceUuid,
            }
          }),
        },
      },
    })
  },

  stubGetCountNumbersForCourtCase({
    courtCaseUuid = '3fa85f64-5717-4562-b3fc-2c963f66afa6',
    countNumbers = [],
  }: {
    courtCaseUuid: string
    countNumbers: string[]
  }) {
    const countNumbersResponse = countNumbers.map(countNumber => {
      return {
        countNumber,
      }
    })
    return stubFor({
      request: {
        method: 'GET',
        urlPath: `/remand-and-sentencing-api/court-case/${courtCaseUuid}/count-numbers`,
      },
      response: {
        status: 200,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: {
          countNumbers: countNumbersResponse,
        },
      },
    })
  },

  stubIsSentenceTypeStillValid({
    sentenceTypeUuid = '467e2fa8-fce1-41a4-8110-b378c727eed3',
    isStillValid = true,
  }: {
    sentenceTypeUuid: string
    isStillValid: boolean
  }) {
    return stubFor({
      request: {
        method: 'GET',
        urlPath: `/remand-and-sentencing-api/sentence-type/${sentenceTypeUuid}/is-still-valid`,
      },
      response: {
        status: 200,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: {
          isStillValid,
        },
      },
    })
  },

  stubGetLatestOffenceDate({
    courtCaseUuid = '3fa85f64-5717-4562-b3fc-2c963f66afa6',
    latestOffenceDate = '2000-01-01',
  }: {
    courtCaseUuid?: string
    latestOffenceDate?: string
  }) {
    return stubFor({
      request: {
        method: 'GET',
        url: `/remand-and-sentencing-api/court-case/${courtCaseUuid}/latest-offence-date`,
      },
      response: {
        status: 200,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: {
          offenceDate: latestOffenceDate,
        },
      },
    })
  },

  stubGetLatestOffenceDateExcludeAppearance({
    courtCaseUuid = '3fa85f64-5717-4562-b3fc-2c963f66afa6',
    appearanceUuidToExclude = 'a6400fd8-aef4-4567-b18c-d1f452651933',
    latestOffenceDate = '2000-01-01',
  }: {
    courtCaseUuid?: string
    appearanceUuidToExclude?: string
    latestOffenceDate?: string
  }) {
    return stubFor({
      request: {
        method: 'GET',
        url: `/remand-and-sentencing-api/court-case/${courtCaseUuid}/latest-offence-date?appearanceUuidToExclude=${appearanceUuidToExclude}`,
      },
      response: {
        status: 200,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: {
          offenceDate: latestOffenceDate,
        },
      },
    })
  },

  stubGetCourtCaseValidationDates({
    courtCaseUuid = '3fa85f64-5717-4562-b3fc-2c963f66afa6',
    offenceDate = '2000-01-01',
    latestRemandAppearanceDate = '2000-01-01',
    latestSentenceAppearanceDate = null,
  }: {
    courtCaseUuid?: string
    offenceDate?: string
    latestRemandAppearanceDate?: string
    latestSentenceAppearanceDate?: string | null
  }) {
    return stubFor({
      request: {
        method: 'GET',
        urlPath: `/remand-and-sentencing-api/court-case/${courtCaseUuid}/validation-dates`,
      },
      response: {
        status: 200,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: {
          offenceDate,
          latestRemandAppearanceDate,
          latestSentenceAppearanceDate,
        },
      },
    })
  },

  stubUploadDocument: (): SuperAgentRequest => {
    return stubFor({
      request: {
        method: 'POST',
        urlPath: '/remand-and-sentencing-api/uploaded-documents',
        bodyPatterns: [
          {
            matchesJsonPath: '$.documents[*].documentUUID',
          },
        ],
      },
      response: {
        status: 200,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        // No jsonBody, as the endpoint returns void
      },
    })
  },

  stubHasSentencesAfterOnOtherCourtAppearance: ({
    sentenceUuids = 'b0f83d31-efbe-462c-970d-5293975acb17',
    hasSentenceAfterOnOtherCourtAppearance = false,
  }: {
    sentenceUuids: string
    hasSentenceAfterOnOtherCourtAppearance: boolean
  }): SuperAgentRequest => {
    return stubFor({
      request: {
        method: 'GET',
        urlPathTemplate: `/remand-and-sentencing-api/sentence/has-sentences-after-on-other-court-appearance`,
        queryParameters: {
          sentenceUuids: {
            matches: sentenceUuids,
          },
        },
      },
      response: {
        status: 200,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: {
          hasSentenceAfterOnOtherCourtAppearance,
        },
      },
    })
  },

  stubGetSentenceUuidsWithActiveSentencesAfter: ({
    sentenceUuids = 'b0f83d31-efbe-462c-970d-5293975acb17',
    sentenceUuidsWithActiveSentencesAfter = [],
  }: {
    sentenceUuids?: string
    sentenceUuidsWithActiveSentencesAfter?: string[]
  }): SuperAgentRequest => {
    return stubFor({
      request: {
        method: 'GET',
        urlPathTemplate: `/remand-and-sentencing-api/sentence/has-active-sentences-after-on-other-court-appearance`,
        queryParameters: {
          sentenceUuids: {
            matches: sentenceUuids,
          },
        },
      },
      response: {
        status: 200,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: {
          sentenceUuidsWithActiveSentencesAfter,
        },
      },
    })
  },

  stubGetSentenceAppearanceDetailsWithActiveSentences: (): SuperAgentRequest => {
    return stubFor({
      request: {
        method: 'GET',
        urlPattern: '/remand-and-sentencing-api/court-appearance/3fa85f64-5717-4562-b3fc-2c963f66afa6',
      },
      response: {
        status: 200,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: {
          appearanceUuid: '3fa85f64-5717-4562-b3fc-2c963f66afa6',
          outcome: {
            outcomeUuid: '85ffc6bf-6a2c-4f2b-8db8-5b466b602537',
            outcomeName: 'Imprisonment',
            nomisCode: '09753',
            outcomeType: 'SENTENCING',
            displayOrder: 10,
            relatedChargeOutcomeUuid: '85ffc6bf-6a2c-4f2b-8db8-5b466b602537',
          },
          warrantType: 'SENTENCING',
          courtCode: 'STHHPM',
          courtCaseReference: 'C894623',
          appearanceDate: '2023-12-15',
          overallConvictionDate: '2024-09-12',
          charges: [
            {
              chargeUuid: '71bb9f7e-971c-4c34-9a33-43478baee74f',
              offenceCode: 'PS90037',
              offenceStartDate: '2023-12-15',
              createdAt: '2025-07-10T14:30:00.000Z',
              outcome: {
                outcomeUuid: '85ffc6bf-6a2c-4f2b-8db8-5b466b602537',
                outcomeName: 'Imprisonment',
                nomisCode: '09753',
                outcomeType: 'SENTENCING',
                displayOrder: 10,
                dispositionCode: 'FINAL',
              },
              sentence: {
                sentenceUuid: '3a0a10d5-1ba0-403b-86d6-8cc75ee88454',
                chargeNumber: '1',
                status: 'ACTIVE',
                periodLengths: [
                  {
                    periodLengthUuid: 'bf6e75e4-2137-48ee-84fe-df0a18e65047',
                    years: 4,
                    periodOrder: 'years,months,weeks,days',
                    periodLengthType: 'SENTENCE_LENGTH',
                  },
                ],
                sentenceServeType: 'FORTHWITH',
                sentenceType: {
                  sentenceTypeUuid: '467e2fa8-fce1-41a4-8110-b378c727eed3',
                  description: 'SDS (Standard Determinate Sentence)',
                  classification: 'STANDARD',
                },
              },
            },
            {
              chargeUuid: 'a94b4ba8-d6b4-443e-bf69-7f1dab98a6bf',
              offenceCode: 'PS90037',
              offenceStartDate: '2023-12-14',
              createdAt: '2025-07-10T14:30:30.000Z',
              outcome: {
                outcomeUuid: '85ffc6bf-6a2c-4f2b-8db8-5b466b602537',
                outcomeName: 'Imprisonment',
                nomisCode: '09753',
                outcomeType: 'SENTENCING',
                displayOrder: 10,
                dispositionCode: 'FINAL',
              },
              sentence: {
                sentenceUuid: '10a45197-642a-4b20-b9d8-1ae89edf77cc',
                chargeNumber: '2',
                status: 'ACTIVE',
                periodLengths: [
                  {
                    periodLengthUuid: 'f15d1f04-f124-4662-b076-f9be92727304',
                    months: 2,
                    years: 1,
                    periodOrder: 'years,months,weeks,days',
                    periodLengthType: 'SENTENCE_LENGTH',
                  },
                ],
                sentenceServeType: 'CONSECUTIVE',
                consecutiveToSentenceUuid: '3a0a10d5-1ba0-403b-86d6-8cc75ee88454',
                sentenceType: {
                  sentenceTypeUuid: '467e2fa8-fce1-41a4-8110-b378c727eed3',
                  description: 'SDS (Standard Determinate Sentence)',
                  classification: 'STANDARD',
                },
              },
            },
          ],
          periodLengths: [
            {
              years: 4,
              months: null,
              weeks: null,
              days: null,
              periodOrder: 'years',
              periodLengthType: 'OVERALL_SENTENCE_LENGTH',
            },
          ],
        },
      },
    })
  },

  stubGetSentenceAppearanceDetailsWithInactiveSentences: (): SuperAgentRequest => {
    return stubFor({
      request: {
        method: 'GET',
        urlPattern: '/remand-and-sentencing-api/court-appearance/3fa85f64-5717-4562-b3fc-2c963f66afa6',
      },
      response: {
        status: 200,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: {
          appearanceUuid: '3fa85f64-5717-4562-b3fc-2c963f66afa6',
          outcome: {
            outcomeUuid: '85ffc6bf-6a2c-4f2b-8db8-5b466b602537',
            outcomeName: 'Imprisonment',
            nomisCode: '09753',
            outcomeType: 'SENTENCING',
            displayOrder: 10,
            relatedChargeOutcomeUuid: '85ffc6bf-6a2c-4f2b-8db8-5b466b602537',
          },
          warrantType: 'SENTENCING',
          courtCode: 'STHHPM',
          courtCaseReference: 'C894623',
          appearanceDate: '2023-12-15',
          overallConvictionDate: '2024-09-12',
          charges: [
            {
              chargeUuid: '11111111-1111-4111-8111-111111111111',
              offenceCode: 'PS90037',
              offenceStartDate: '2023-12-15',
              createdAt: '2025-07-10T14:30:00.000Z',
              outcome: {
                outcomeUuid: '85ffc6bf-6a2c-4f2b-8db8-5b466b602537',
                outcomeName: 'Imprisonment',
                nomisCode: '09753',
                outcomeType: 'SENTENCING',
                displayOrder: 10,
                dispositionCode: 'FINAL',
              },
              sentence: {
                sentenceUuid: '11111111-1111-4111-8111-111111111112',
                chargeNumber: '1',
                status: 'INACTIVE',
                periodLengths: [
                  {
                    periodLengthUuid: 'bf6e75e4-2137-48ee-84fe-df0a18e65047',
                    years: 4,
                    periodOrder: 'years,months,weeks,days',
                    periodLengthType: 'SENTENCE_LENGTH',
                  },
                ],
                sentenceServeType: 'FORTHWITH',
                sentenceType: {
                  sentenceTypeUuid: '467e2fa8-fce1-41a4-8110-b378c727eed3',
                  description: 'SDS (Standard Determinate Sentence)',
                  classification: 'STANDARD',
                },
              },
            },
            {
              chargeUuid: '22222222-2222-4222-8222-222222222222',
              offenceCode: 'PS90037',
              offenceStartDate: '2023-12-14',
              createdAt: '2025-07-10T14:30:30.000Z',
              outcome: {
                outcomeUuid: '85ffc6bf-6a2c-4f2b-8db8-5b466b602537',
                outcomeName: 'Imprisonment',
                nomisCode: '09753',
                outcomeType: 'SENTENCING',
                displayOrder: 10,
                dispositionCode: 'FINAL',
              },
              sentence: {
                sentenceUuid: '22222222-2222-4222-8222-222222222223',
                chargeNumber: '2',
                status: 'INACTIVE',
                periodLengths: [
                  {
                    periodLengthUuid: 'f15d1f04-f124-4662-b076-f9be92727304',
                    months: 2,
                    years: 1,
                    periodOrder: 'years,months,weeks,days',
                    periodLengthType: 'SENTENCE_LENGTH',
                  },
                ],
                sentenceServeType: 'CONSECUTIVE',
                consecutiveToSentenceUuid: '33333333-3333-4333-8333-333333333334',
                sentenceType: {
                  sentenceTypeUuid: '467e2fa8-fce1-41a4-8110-b378c727eed3',
                  description: 'SDS (Standard Determinate Sentence)',
                  classification: 'STANDARD',
                },
              },
            },
            {
              chargeUuid: '33333333-3333-4333-8333-333333333333',
              offenceCode: 'PS90037',
              offenceStartDate: '2023-12-13',
              createdAt: '2025-07-10T14:31:00.000Z',
              outcome: {
                outcomeUuid: '85ffc6bf-6a2c-4f2b-8db8-5b466b602537',
                outcomeName: 'Imprisonment',
                nomisCode: '09753',
                outcomeType: 'SENTENCING',
                displayOrder: 10,
                dispositionCode: 'FINAL',
              },
              sentence: {
                sentenceUuid: '33333333-3333-4333-8333-333333333334',
                chargeNumber: '3',
                status: 'INACTIVE',
                periodLengths: [
                  {
                    periodLengthUuid: '2b8002ad-f2d4-45a6-a186-df2326e37159',
                    years: 2,
                    periodOrder: 'years,months,weeks,days',
                    periodLengthType: 'SENTENCE_LENGTH',
                  },
                ],
                sentenceServeType: 'FORTHWITH',
                sentenceType: {
                  sentenceTypeUuid: '467e2fa8-fce1-41a4-8110-b378c727eed3',
                  description: 'SDS (Standard Determinate Sentence)',
                  classification: 'STANDARD',
                },
              },
            },
          ],
          periodLengths: [
            {
              years: 4,
              months: null,
              weeks: null,
              days: null,
              periodOrder: 'years',
              periodLengthType: 'OVERALL_SENTENCE_LENGTH',
            },
          ],
        },
      },
    })
  },

  stubSentencesAfterOnOtherCourtAppearanceDetails: ({
    sentenceUuids = 'b0f83d31-efbe-462c-970d-5293975acb17',
  }: {
    sentenceUuids: string
  }): SuperAgentRequest => {
    return stubFor({
      request: {
        method: 'GET',
        urlPath: `/remand-and-sentencing-api/sentence/sentences-after-on-other-court-appearance-details`,
        queryParameters: {
          sentenceUuids: {
            matches: sentenceUuids,
          },
        },
      },
      response: {
        status: 200,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: {
          appearances: [
            {
              appearanceUuid: '3e46419c-aa43-48dd-b944-21b36d1e819c',
              caseReference: 'CASE123',
              appearanceDate: '2002-05-17',
              courtCode: 'ACCRYC',
            },
            {
              appearanceUuid: 'c2703fdc-6446-48b2-bbec-64617bfca5f0',
              appearanceDate: '2010-01-28',
              courtCode: 'STHHPM',
            },
          ],
        },
      },
    })
  },

  stubRemandAndSentencingPing: (httpStatus = 200): SuperAgentRequest =>
    stubFor({
      request: {
        method: 'GET',
        urlPattern: '/remand-and-sentencing-api/health/ping',
      },
      response: {
        status: httpStatus,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: { status: httpStatus === 200 ? 'UP' : 'DOWN' },
      },
    }),

  stubHasLoopInChain: (): SuperAgentRequest => {
    return stubFor({
      request: {
        method: 'POST',
        urlPathPattern: '/remand-and-sentencing-api/sentence/consecutive-chain/has-a-loop',
      },
      response: {
        status: 200,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: false,
      },
    })
  },

  stubUpdateCourtAppearanceConflict: (): SuperAgentRequest => {
    return stubFor({
      request: {
        method: 'PUT',
        urlPattern:
          '/remand-and-sentencing-api/court-appearance/([a-f0-9]{8}-?[a-f0-9]{4}-?[a-f0-9]{4}-?[a-f0-9]{4}-?[a-f0-9]{12})',
      },
      response: {
        status: 409,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: {
          status: 409,
          userMessage: "You cannot make an update to an appearance that's been deleted.",
        },
      },
    })
  },

  stubUpdateSentenceCourtAppearanceConflict: (): SuperAgentRequest => {
    return stubFor({
      request: {
        method: 'PUT',
        urlPattern:
          '/remand-and-sentencing-api/court-appearance/([a-f0-9]{8}-?[a-f0-9]{4}-?[a-f0-9]{4}-?[a-f0-9]{4}-?[a-f0-9]{12})',
      },
      response: {
        status: 409,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: {
          status: 409,
          userMessage: "You cannot make an update to an appearance that's been deleted.",
        },
      },
    })
  },

  stubCreateNonCustodialCourtAppearance: (): SuperAgentRequest => {
    return stubFor({
      request: {
        method: 'PUT',
        urlPattern: '/remand-and-sentencing-api/court-appearance/5286de02-77ed-4ff6-b597-a05c3e2c4e0f',
        bodyPatterns: [
          {
            equalToJson:
              // eslint-disable-next-line no-template-curly-in-string
              '{"courtCaseUuid": "3fa85f64-5717-4562-b3fc-2c963f66afa6", "appearanceUuid": "5286de02-77ed-4ff6-b597-a05c3e2c4e0f", "outcomeUuid": "7fd9efee-200e-4579-a766-e6bf9a499096", "courtCode": "ACCRYC", "courtCaseReference": "C894623", "appearanceDate": "2023-05-13", "prisonId": "MDI", "charges": [{"offenceCode": "PS90037", "offenceStartDate": "2023-05-12", "outcomeUuid": "66032e17-977a-40f9-b634-1bc2b45e874d", "prisonId": "MDI", "chargeUuid": "71bb9f7e-971c-4c34-9a33-43478baee74f"}, {"chargeUuid": "${json-unit.any-string}", "offenceCode": "PS90037", "offenceStartDate": "2023-05-10", "outcomeUuid": "66032e17-977a-40f9-b634-1bc2b45e874d", "prisonId": "MDI"}], "warrantType": "NON_CUSTODIAL", "documents": [{"documentUUID": "${json-unit.any-string}", "documentType": "PRISON_COURT_REGISTER", "fileName": "testfile.doc"}]}',
          },
        ],
      },
      response: {
        status: 201,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: {
          courtCaseUuid: 'c455ab5b-fb49-4ac3-bf44-57b7f9b73019',
        },
      },
    })
  },

  verifyCreateNonCustodialCourtAppearanceRequest: (): Promise<number> => {
    return verifyRequest({
      requestUrlPattern: '/remand-and-sentencing-api/court-appearance/5286de02-77ed-4ff6-b597-a05c3e2c4e0f',
      method: 'PUT',
      body: {
        courtCaseUuid: '3fa85f64-5717-4562-b3fc-2c963f66afa6',
        appearanceUuid: '5286de02-77ed-4ff6-b597-a05c3e2c4e0f',
        outcomeUuid: '7fd9efee-200e-4579-a766-e6bf9a499096',
        courtCode: 'ACCRYC',
        courtCaseReference: 'C894623',
        appearanceDate: '2023-05-13',
        prisonId: 'MDI',
        charges: [
          {
            offenceCode: 'PS90037',
            offenceStartDate: '2023-05-12',
            outcomeUuid: '66032e17-977a-40f9-b634-1bc2b45e874d',
            prisonId: 'MDI',
            chargeUuid: '71bb9f7e-971c-4c34-9a33-43478baee74f',
            appearanceUuid: '5286de02-77ed-4ff6-b597-a05c3e2c4e0f',
          },
          {
            // eslint-disable-next-line no-template-curly-in-string
            chargeUuid: '${json-unit.any-string}',
            appearanceUuid: '5286de02-77ed-4ff6-b597-a05c3e2c4e0f',
            offenceCode: 'PS90037',
            offenceStartDate: '2023-05-10',
            outcomeUuid: '66032e17-977a-40f9-b634-1bc2b45e874d',
            prisonId: 'MDI',
          },
        ],
        warrantType: 'NON_CUSTODIAL',
        documents: [
          {
            // eslint-disable-next-line no-template-curly-in-string
            documentUUID: '${json-unit.any-string}',
            documentType: 'PRISON_COURT_REGISTER',
            fileName: 'testfile.doc',
            courtDataIngested: false,
          },
        ],
      },
    })
  },

  stubGetSentencesWithUnknownRecallType: (): SuperAgentRequest => {
    return stubFor({
      request: {
        method: 'GET',
        urlPath: '/remand-and-sentencing-api/sentence/unknown-recall-type',
        queryParameters: {
          sentenceUuids: {
            equalTo: 'a-sentence-uuid',
          },
        },
      },
      response: {
        status: 200,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: [
          {
            appearanceDate: '2023-11-15',
            courtCode: 'ACCRYC',
            courtCaseReference: 'T20231234',
            sentences: [
              {
                chargeUuid: '123e4567-e89b-12d3-a456-426614174000',
                offenceCode: 'PS90037',
                offenceStartDate: '2023-11-15',
                convictionDate: '2023-11-15',
                sentenceServeType: 'CONCURRENT',
              },
            ],
          },
        ],
      },
    })
  },

  stubBadRequestCreateChargeOutcome: (): SuperAgentRequest => {
    return stubFor({
      request: {
        method: 'POST',
        urlPath: '/remand-and-sentencing-api/charge-outcome',
      },
      response: {
        status: 400,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: {
          status: 400,
          userMessage: 'Failed validation',
          fieldErrors: [
            {
              field: 'nomisCode',
              message: 'nomisCode outcome code is already mapped',
            },
          ],
        },
      },
    })
  },

  stubBadRequestUpdateChargeOutcome: (): SuperAgentRequest => {
    return stubFor({
      request: {
        method: 'PUT',
        urlPath: '/remand-and-sentencing-api/charge-outcome/85ffc6bf-6a2c-4f2b-8db8-5b466b602537',
      },
      response: {
        status: 400,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: {
          status: 400,
          userMessage: 'Failed validation',
          fieldErrors: [
            {
              field: 'nomisCode',
              message: 'nomisCode outcome code is already mapped',
            },
          ],
        },
      },
    })
  },

  stubBadRequestCreateAppearanceOutcome: (): SuperAgentRequest => {
    return stubFor({
      request: {
        method: 'POST',
        urlPath: '/remand-and-sentencing-api/appearance-outcome',
      },
      response: {
        status: 400,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: {
          status: 400,
          userMessage: 'Failed validation',
          fieldErrors: [
            {
              field: 'nomisCode',
              message: 'nomisCode outcome code is already mapped',
            },
          ],
        },
      },
    })
  },

  stubBadRequestUpdateAppearanceOutcome: (): SuperAgentRequest => {
    return stubFor({
      request: {
        method: 'PUT',
        urlPath: '/remand-and-sentencing-api/appearance-outcome/6da892fa-d85e-44de-95d4-a7f06c3a2dcb',
      },
      response: {
        status: 400,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: {
          status: 400,
          userMessage: 'Failed validation',
          fieldErrors: [
            {
              field: 'nomisCode',
              message: 'nomisCode outcome code is already mapped',
            },
          ],
        },
      },
    })
  },

  stubBadRequestCreateSentenceType: (): SuperAgentRequest => {
    return stubFor({
      request: {
        method: 'POST',
        urlPath: '/remand-and-sentencing-api/sentence-type',
      },
      response: {
        status: 400,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: {
          status: 400,
          userMessage: 'Failed validation',
          fieldErrors: [
            {
              field: 'nomisCjaCode',
              message: 'CJA code and Sentence Calc Type combination is already mapped',
            },
          ],
        },
      },
    })
  },

  stubGetAllAppearanceSubtypes: (): SuperAgentRequest => {
    return stubFor({
      request: {
        method: 'GET',
        urlPath: '/remand-and-sentencing-api/court-appearance-subtype/status',
        queryParameters: {
          statuses: {
            equalTo: 'ACTIVE',
          },
        },
      },
      response: {
        status: 200,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: [
          {
            appearanceSubtypeUuid: '3f1c9e42-7c8a-4c1e-9a5d-2f6b8d1a9e73',
            description: 'Discharged to court',
            displayOrder: 10,
            appearanceTypeUuid: '63e8fce0-033c-46ad-9edf-391b802d547a',
          },
          {
            appearanceSubtypeUuid: '8b7d2a91-5e3c-4f6f-8c2d-9a1b7e4c5d20',
            description: 'Production of unsentenced prisoner',
            displayOrder: 20,
            appearanceTypeUuid: '63e8fce0-033c-46ad-9edf-391b802d547a',
          },
        ],
      },
    })
  },

  stubGetBookingCourtCaseCount: (): SuperAgentRequest => {
    return stubFor({
      request: {
        method: 'GET',
        urlPath: '/remand-and-sentencing-api/person/A1234AB/booking-court-case-count',
        queryParameters: {
          bookingId: {
            equalTo: '1234',
          },
        },
      },
      response: {
        status: 200,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: {
          suppliedBookingCount: 1,
          otherBookingCount: 1,
        },
      },
    })
  },

  stubGetEmptyBookingCourtCaseCount: (): SuperAgentRequest => {
    return stubFor({
      request: {
        method: 'GET',
        urlPath: '/remand-and-sentencing-api/person/A1234AB/booking-court-case-count',
        queryParameters: {
          bookingId: {
            equalTo: '1234',
          },
        },
      },
      response: {
        status: 200,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: {
          suppliedBookingCount: 0,
          otherBookingCount: 0,
        },
      },
    })
  },

  stubGetSentenceTypeDetails: (): SuperAgentRequest => {
    return stubFor({
      request: {
        method: 'GET',
        urlPath: '/remand-and-sentencing-api/sentence-type/467e2fa8-fce1-41a4-8110-b378c727eed3/details',
      },
      response: {
        status: 200,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: {
          sentenceTypeUuid: '467e2fa8-fce1-41a4-8110-b378c727eed3',
          description: 'SDS (Standard Determinate Sentence)',
          minAgeInclusive: 18,
          maxAgeExclusive: null,
          minDateInclusive: null,
          maxDateExclusive: '2020-12-01',
          minOffenceDateInclusive: null,
          maxOffenceDateExclusive: null,
          classification: 'STANDARD',
          hintText: null,
          nomisCjaCode: '2003',
          nomisSentenceCalcType: 'ADIMP',
          displayOrder: 10,
          status: 'ACTIVE',
          isRecallable: true,
        },
      },
    })
  },

  stubGetAllSentenceTypes: (): SuperAgentRequest => {
    return stubFor({
      request: {
        method: 'GET',
        urlPath: '/remand-and-sentencing-api/sentence-type/all',
      },
      response: {
        status: 200,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: {
          sentenceTypes: [
            {
              sentenceTypeUuid: '467e2fa8-fce1-41a4-8110-b378c727eed3',
              description: 'SDS (Standard Determinate Sentence)',
              minAgeInclusive: 18,
              maxAgeExclusive: null,
              minDateInclusive: null,
              maxDateExclusive: '2020-12-01',
              minOffenceDateInclusive: null,
              maxOffenceDateExclusive: null,
              classification: 'STANDARD',
              hintText: null,
              nomisCjaCode: '2003',
              nomisSentenceCalcType: 'ADIMP',
              displayOrder: 10,
              status: 'ACTIVE',
              isRecallable: true,
            },
            {
              sentenceTypeUuid: 'bc929dc9-019c-4acc-8fd9-9f9682ebbd72',
              description: 'EDS (Extended Determinate Sentence)',
              minAgeInclusive: 21,
              maxAgeExclusive: null,
              minDateInclusive: '2020-12-01',
              maxDateExclusive: null,
              minOffenceDateInclusive: null,
              maxOffenceDateExclusive: null,
              classification: 'EXTENDED',
              hintText: null,
              nomisCjaCode: '2020',
              nomisSentenceCalcType: 'EDS21',
              displayOrder: 20,
              status: 'ACTIVE',
              isRecallable: true,
            },
            {
              sentenceTypeUuid: 'c71ceefe-932b-4a69-b87c-7c1294e37cf7',
              description: 'Imprisonment in Default of Fine',
              minAgeInclusive: null,
              maxAgeExclusive: null,
              minDateInclusive: '2020-12-01',
              maxDateExclusive: null,
              minOffenceDateInclusive: null,
              maxOffenceDateExclusive: null,
              classification: 'FINE',
              hintText: null,
              nomisCjaCode: '2020',
              nomisSentenceCalcType: 'A/FINE',
              displayOrder: 110,
              status: 'ACTIVE',
              isRecallable: false,
            },
          ],
        },
      },
    })
  },

  stubBadRequestUpdateSentenceType: (): SuperAgentRequest => {
    return stubFor({
      request: {
        method: 'PUT',
        urlPath: '/remand-and-sentencing-api/sentence-type/467e2fa8-fce1-41a4-8110-b378c727eed3',
      },
      response: {
        status: 400,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: {
          status: 400,
          userMessage: 'Failed validation',
          fieldErrors: [
            {
              field: 'nomisCjaCode',
              message: 'CJA code and Sentence Calc Type combination is already mapped',
            },
          ],
        },
      },
    })
  },

  stubGetSentenceTypeChargeOutcomes: (): SuperAgentRequest => {
    return stubFor({
      request: {
        method: 'GET',
        urlPath: '/remand-and-sentencing-api/sentence-type/charge-outcome/all',
      },
      response: {
        status: 200,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: {
          chargeOutcomes: [
            {
              outcomeUuid: '85ffc6bf-6a2c-4f2b-8db8-5b466b602537',
              outcomeName: 'Remanded in custody',
              nomisCode: '3452',
              outcomeType: 'REMAND',
              displayOrder: 10,
              dispositionCode: 'INTERIM',
              status: 'ACTIVE',
            },
            {
              outcomeUuid: '66032e17-977a-40f9-b634-1bc2b45e874d',
              outcomeName: 'Lie on file',
              nomisCode: '7863',
              outcomeType: 'NON_CUSTODIAL',
              displayOrder: 20,
              dispositionCode: 'INTERIM',
              status: 'ACTIVE',
            },
          ],
        },
      },
    })
  },

  stubEmptySearchSentenceTypes: (): SuperAgentRequest => {
    return stubFor({
      request: {
        method: 'GET',
        urlPath: '/remand-and-sentencing-api/sentence-type/search',
      },
      response: {
        status: 200,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: [],
      },
    })
  },

  stubGetSentencedCharges: ({
    courtCaseUuid = '261911e2-6346-42e0-b025-a806048f4d04',
  }: {
    courtCaseUuid: string
  }): SuperAgentRequest => {
    return stubFor({
      request: {
        method: 'GET',
        urlPath: `/remand-and-sentencing-api/court-case/${courtCaseUuid}/sentenced-charges`,
        queryParameters: {
          sentenceStatuses: {
            equalTo: 'ACTIVE',
          },
        },
      },
      response: {
        status: 200,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: {
          charges: [
            {
              chargeUuid: '6683ebbb-f6a6-4744-8603-371135c36913',
              offenceCode: 'PS90037',
              offenceStartDate: '2025-05-20',
              outcome: {
                outcomeUuid: '63920fee-e43a-45ff-a92d-4679f1af2527',
                outcomeName: 'Imprisonment',
              },
              legacyData: null,
              createdAt: '2023-10-12T14:00:00Z',
              sentence: {
                sentenceUuid: 'f327bc1d-610f-41ee-b700-410c08a9cefa',
                chargeNumber: '1',
                sentenceServeType: 'FORTHWITH',
                consecutiveToSentenceUuid: null,
                convictionDate: '2023-10-12',
                sentenceType: null,
                legacyData: {
                  sentenceCalcType: 'A',
                  sentenceCategory: 'B',
                  sentenceTypeDesc: 'A NOMIS Sentence Type',
                },
                fineAmount: null,
                periodLengths: [
                  {
                    periodLengthUuid: '88d80943-fb33-4e48-a694-2e4a980261d9',
                    years: 1,
                    months: null,
                    weeks: null,
                    days: null,
                    periodOrder: 'years,months,weeks,days',
                    periodLengthType: 'SENTENCE_LENGTH',
                    legacyData: null,
                  },
                ],
              },
            },
          ],
        },
      },
    })
  },

  stubGetSentencedChargesWithConsecutiveChild: ({
    courtCaseUuid = '261911e2-6346-42e0-b025-a806048f4d04',
  }: {
    courtCaseUuid?: string
  }): SuperAgentRequest => {
    return stubFor({
      request: {
        method: 'GET',
        urlPath: `/remand-and-sentencing-api/court-case/${courtCaseUuid}/sentenced-charges`,
        queryParameters: {
          sentenceStatuses: {
            equalTo: 'ACTIVE',
          },
        },
      },
      response: {
        status: 200,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: {
          charges: [
            {
              chargeUuid: '6683ebbb-f6a6-4744-8603-371135c36913',
              offenceCode: 'PS90037',
              offenceStartDate: '2025-05-20',
              outcome: {
                outcomeUuid: '63920fee-e43a-45ff-a92d-4679f1af2527',
                outcomeName: 'Imprisonment',
              },
              legacyData: null,
              createdAt: '2023-10-12T14:00:00Z',
              sentence: {
                sentenceUuid: 'f327bc1d-610f-41ee-b700-410c08a9cefa',
                chargeNumber: '1',
                sentenceServeType: 'FORTHWITH',
                consecutiveToSentenceUuid: null,
                convictionDate: '2023-10-12',
                sentenceType: null,
                legacyData: {
                  sentenceCalcType: 'A',
                  sentenceCategory: 'B',
                  sentenceTypeDesc: 'A NOMIS Sentence Type',
                },
                fineAmount: null,
                periodLengths: [
                  {
                    periodLengthUuid: '88d80943-fb33-4e48-a694-2e4a980261d9',
                    years: 1,
                    months: null,
                    weeks: null,
                    days: null,
                    periodOrder: 'years,months,weeks,days',
                    periodLengthType: 'SENTENCE_LENGTH',
                    legacyData: null,
                  },
                ],
              },
            },
            {
              chargeUuid: 'b1c8a5e2-3d4f-4a6b-9c7d-2e1f0a9b8c7d',
              offenceCode: 'PS90037',
              offenceStartDate: '2025-05-20',
              outcome: {
                outcomeUuid: '63920fee-e43a-45ff-a92d-4679f1af2527',
                outcomeName: 'Imprisonment',
              },
              legacyData: null,
              createdAt: '2023-10-12T14:05:00Z',
              sentence: {
                sentenceUuid: '0d9a4f6c-5b3e-4c2a-8f1d-7e6b5a4c3d2e',
                chargeNumber: '2',
                sentenceServeType: 'CONSECUTIVE',
                consecutiveToSentenceUuid: 'f327bc1d-610f-41ee-b700-410c08a9cefa',
                convictionDate: '2023-10-12',
                sentenceType: null,
                legacyData: {
                  sentenceCalcType: 'A',
                  sentenceCategory: 'B',
                  sentenceTypeDesc: 'A NOMIS Sentence Type',
                },
                fineAmount: null,
                periodLengths: [
                  {
                    periodLengthUuid: '3c1f7e52-9a4b-4d8e-b6a1-5f2e8d7c4b90',
                    years: 1,
                    months: null,
                    weeks: null,
                    days: null,
                    periodOrder: 'years,months,weeks,days',
                    periodLengthType: 'SENTENCE_LENGTH',
                    legacyData: null,
                  },
                ],
              },
            },
          ],
        },
      },
    })
  },

  verifyCreateAppealHearingRequest: (): Promise<number> => {
    return verifyRequest({
      requestUrlPattern: '/remand-and-sentencing-api/court-appearance/([a-zA-Z0-9-]*)',
      method: 'PUT',
      body: {
        courtCaseUuid: '261911e2-6346-42e0-b025-a806048f4d04',
        // eslint-disable-next-line no-template-curly-in-string
        appearanceUuid: '${json-unit.any-string}',
        outcomeUuid: 'cd8c02aa-0599-4eb3-9e73-c88836258be2',
        courtCode: 'ACCRYC',
        courtCaseReference: 'C894623',
        criminalAppealOfficeReference: 'A12345',
        appearanceDate: '2023-05-13',
        charges: [
          {
            // eslint-disable-next-line no-template-curly-in-string
            appearanceUuid: '${json-unit.any-string}',
            offenceCode: 'PS90037',
            offenceStartDate: '2025-05-20',
            outcomeUuid: '42a30fcd-51c0-4c18-95f9-e3a364eb9176',
            prisonId: 'MDI',
            createChargeOrder: 0,
            chargeUuid: '6683ebbb-f6a6-4744-8603-371135c36913',
          },
        ],
        warrantType: 'APPEAL',
        documents: [
          {
            // eslint-disable-next-line no-template-curly-in-string
            documentUUID: '${json-unit.any-string}',
            documentType: 'APPEAL_ORDER',
            fileName: 'testfile.doc',
            courtDataIngested: false,
          },
        ],
        prisonId: 'MDI',
      },
    })
  },

  stubGetCourtCaseAppealLatest: ({
    firstChargeHasRecall = false,
  }: { firstChargeHasRecall?: boolean } = {}): SuperAgentRequest => {
    return stubFor({
      request: {
        method: 'GET',
        urlPath: '/remand-and-sentencing-api/court-case/fa078b3d-7c29-4f61-8120-b40b16ed9633',
      },
      response: {
        status: 200,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: {
          prisonerId: 'A1234AB',
          courtCaseUuid: 'fa078b3d-7c29-4f61-8120-b40b16ed9633',
          status: 'ACTIVE',
          latestAppearance: {
            appearanceUuid: '94608b2e-c532-4cea-bae7-57bfff4566cb',
            outcome: {
              outcomeUuid: 'cd8c02aa-0599-4eb3-9e73-c88836258be2',
              outcomeName: 'Sentence varied',
              nomisCode: '6677',
              outcomeType: 'APPEAL',
              displayOrder: 20,
            },
            courtCode: 'ACCRYC',
            courtCaseReference: 'C894623',
            criminalAppealOfficeReference: 'G35461',
            appearanceDate: '2023-12-15',
            warrantType: 'APPEAL',
            nextCourtAppearance: null,
            documents: [],
            charges: [
              {
                chargeUuid: '71bb9f7e-971c-4c34-9a33-43478baee74f',
                ...(firstChargeHasRecall && {
                  sentence: {
                    sentenceUuid: '317d1108-6b2a-4aa2-8091-79f0e190542c',
                    chargeNumber: '1',
                    periodLengths: [],
                    sentenceServeType: 'FORTHWITH',
                    hasRecall: true,
                  },
                }),
                offenceCode: 'PS90037',
                offenceStartDate: '2025-12-15',
                outcome: {
                  outcomeUuid: '42a30fcd-51c0-4c18-95f9-e3a364eb9176',
                  outcomeName: 'Sentence varied',
                  nomisCode: '6677',
                  outcomeType: 'APPEAL',
                  displayOrder: 20,
                  dispositionCode: 'FINAL',
                  status: 'ACTIVE',
                },
              },
              {
                chargeUuid: '9b622879-8191-4a7f-9fe8-71b680417220',
                offenceCode: 'PS90037',
                outcome: {
                  outcomeUuid: 'd50a4db1-47f8-4fbd-9f7f-be7a4f0eb267',
                  outcomeName: 'Sentence quashed',
                  nomisCode: '6677',
                  outcomeType: 'APPEAL',
                  displayOrder: 20,
                  dispositionCode: 'INTERIM',
                  status: 'ACTIVE',
                },
              },
            ],
            deleteStatus: 'SUPPORTED',
            periodLengths: [],
          },
          appearances: [
            {
              appearanceUuid: '94608b2e-c532-4cea-bae7-57bfff4566cb',
              outcome: {
                outcomeUuid: 'cd8c02aa-0599-4eb3-9e73-c88836258be2',
                outcomeName: 'Sentence varied',
                nomisCode: '6677',
                outcomeType: 'APPEAL',
                displayOrder: 20,
              },
              courtCode: 'ACCRYC',
              courtCaseReference: 'C894623',
              criminalAppealOfficeReference: 'G35461',
              appearanceDate: '2023-12-15',
              warrantType: 'APPEAL',
              nextCourtAppearance: null,
              documents: [],
              charges: [
                {
                  chargeUuid: '71bb9f7e-971c-4c34-9a33-43478baee74f',
                  ...(firstChargeHasRecall && {
                    sentence: {
                      sentenceUuid: '317d1108-6b2a-4aa2-8091-79f0e190542c',
                      chargeNumber: '1',
                      periodLengths: [],
                      sentenceServeType: 'FORTHWITH',
                      hasRecall: true,
                    },
                  }),
                  offenceCode: 'PS90037',
                  offenceStartDate: '2025-12-15',
                  outcome: {
                    outcomeUuid: '42a30fcd-51c0-4c18-95f9-e3a364eb9176',
                    outcomeName: 'Sentence varied',
                    nomisCode: '6677',
                    outcomeType: 'APPEAL',
                    displayOrder: 20,
                    dispositionCode: 'FINAL',
                    status: 'ACTIVE',
                  },
                },
                {
                  chargeUuid: '9b622879-8191-4a7f-9fe8-71b680417220',
                  offenceCode: 'PS90037',
                  outcome: {
                    outcomeUuid: 'd50a4db1-47f8-4fbd-9f7f-be7a4f0eb267',
                    outcomeName: 'Sentence quashed',
                    nomisCode: '6677',
                    outcomeType: 'APPEAL',
                    displayOrder: 20,
                    dispositionCode: 'INTERIM',
                    status: 'ACTIVE',
                  },
                },
              ],
              deleteStatus: 'SUPPORTED',
              periodLengths: [],
            },
          ],
        },
      },
    })
  },

  stubGetAppealAppearanceDetails: ({
    firstChargeHasRecall = false,
    firstChargeSentenceStatus,
  }: { firstChargeHasRecall?: boolean; firstChargeSentenceStatus?: 'ACTIVE' | 'INACTIVE' } = {}): SuperAgentRequest => {
    return stubFor({
      request: {
        method: 'GET',
        urlPath: '/remand-and-sentencing-api/court-appearance/94608b2e-c532-4cea-bae7-57bfff4566cb',
      },
      response: {
        status: 200,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: {
          appearanceUuid: '94608b2e-c532-4cea-bae7-57bfff4566cb',
          outcome: {
            outcomeUuid: 'cd8c02aa-0599-4eb3-9e73-c88836258be2',
            outcomeName: 'Sentence varied',
            nomisCode: '6677',
            outcomeType: 'APPEAL',
            displayOrder: 20,
          },
          courtCode: 'ACCRYC',
          courtCaseReference: 'C894623',
          criminalAppealOfficeReference: 'G35461',
          appearanceDate: '2023-12-15',
          warrantType: 'APPEAL',
          nextCourtAppearance: null,
          documents: [],
          charges: [
            {
              chargeUuid: '71bb9f7e-971c-4c34-9a33-43478baee74f',
              offenceCode: 'PS90037',
              offenceStartDate: '2025-12-15',
              outcome: {
                outcomeUuid: '42a30fcd-51c0-4c18-95f9-e3a364eb9176',
                outcomeName: 'Sentence varied',
                nomisCode: '6677',
                outcomeType: 'APPEAL',
                displayOrder: 20,
                dispositionCode: 'FINAL',
                status: 'ACTIVE',
              },
            },
            {
              chargeUuid: '9b622879-8191-4a7f-9fe8-71b680417220',
              offenceCode: 'PS90037',
              offenceStartDate: '2025-12-15',
              outcome: {
                outcomeUuid: 'd50a4db1-47f8-4fbd-9f7f-be7a4f0eb267',
                outcomeName: 'Sentence quashed',
                nomisCode: '6677',
                outcomeType: 'APPEAL',
                displayOrder: 20,
                dispositionCode: 'INTERIM',
                status: 'ACTIVE',
              },
            },
            {
              chargeUuid: '121b701b-cae8-4e69-b1aa-b465d506110f',
              offenceCode: 'PS90037',
              offenceStartDate: '2025-12-15',
              outcome: {
                outcomeUuid: '68e56c1f-b179-43da-9d00-1272805a7ad3',
                outcomeName: 'Replaced with another offence',
                nomisCode: '8876',
                outcomeType: 'NON_CUSTODIAL',
                displayOrder: 20,
                dispositionCode: 'FINAL',
                status: 'ACTIVE',
              },
            },
            {
              chargeUuid: 'd67f6e1d-b0d4-4bbf-8ba3-8330d270ad51',
              offenceCode: 'PS90037',
              offenceStartDate: '2025-12-15',
              outcome: {
                outcomeUuid: 'f17328cf-ceaa-43c2-930a-26cf74480e18',
                outcomeName: 'Imprisonment',
                nomisCode: '1002',
                outcomeType: 'SENTENCING',
                displayOrder: 10,
                dispositionCode: 'FINAL',
                hmctsCode: 'IMP',
                status: 'ACTIVE',
              },
              sentence: {
                sentenceUuid: '317d1108-6b2a-4aa2-8091-79f0e190542c',
                countNumber: '1',
                periodLengths: [
                  {
                    years: 4,
                    periodOrder: 'years',
                    periodLengthType: 'SENTENCE_LENGTH',
                  },
                ],
                sentenceServeType: 'CONCURRENT',
                hasRecall: firstChargeHasRecall,
                sentenceType: {
                  sentenceTypeUuid: '467e2fa8-fce1-41a4-8110-b378c727eed3',
                  description: 'SDS (Standard Determinate Sentence)',
                  classification: 'STANDARD',
                },
                ...(firstChargeSentenceStatus && { status: firstChargeSentenceStatus }),
                legacyData: {
                  nomisLineReference: '1',
                },
              },
            },
          ],
          deleteStatus: 'SUPPORTED',
          periodLengths: [],
        },
      },
    })
  },

  verifyUpdateAppealCourtAppearanceRequest: (): Promise<number> => {
    return verifyRequest({
      requestUrlPattern: '/remand-and-sentencing-api/court-appearance/94608b2e-c532-4cea-bae7-57bfff4566cb',
      method: 'PUT',
      body: {
        courtCaseUuid: 'fa078b3d-7c29-4f61-8120-b40b16ed9633',
        appearanceUuid: '94608b2e-c532-4cea-bae7-57bfff4566cb',
        outcomeUuid: 'cd8c02aa-0599-4eb3-9e73-c88836258be2',
        courtCode: 'ACCRYC',
        courtCaseReference: 'C894623',
        appearanceDate: '2023-12-15',
        charges: [
          {
            appearanceUuid: '94608b2e-c532-4cea-bae7-57bfff4566cb',
            offenceCode: 'PS90037',
            outcomeUuid: 'f17328cf-ceaa-43c2-930a-26cf74480e18',
            prisonId: 'MDI',
            createChargeOrder: 0,
            offenceStartDate: '2025-12-15',
            chargeUuid: 'd67f6e1d-b0d4-4bbf-8ba3-8330d270ad51',
            sentence: {
              periodLengths: [
                {
                  years: 4,
                  periodOrder: 'years',
                  type: 'SENTENCE_LENGTH',
                  prisonId: 'MDI',
                },
              ],
              sentenceServeType: 'CONCURRENT',
              sentenceTypeId: '467e2fa8-fce1-41a4-8110-b378c727eed3',
              prisonId: 'MDI',
              sentenceUuid: '317d1108-6b2a-4aa2-8091-79f0e190542c',
            },
          },
          {
            appearanceUuid: '94608b2e-c532-4cea-bae7-57bfff4566cb',
            offenceCode: 'PS90037',
            outcomeUuid: '68e56c1f-b179-43da-9d00-1272805a7ad3',
            prisonId: 'MDI',
            createChargeOrder: 1,
            offenceStartDate: '2025-12-15',
            chargeUuid: '121b701b-cae8-4e69-b1aa-b465d506110f',
          },
          {
            appearanceUuid: '94608b2e-c532-4cea-bae7-57bfff4566cb',
            offenceCode: 'PS90037',
            outcomeUuid: '42a30fcd-51c0-4c18-95f9-e3a364eb9176',
            prisonId: 'MDI',
            createChargeOrder: 2,
            offenceStartDate: '2025-12-15',
            chargeUuid: '9b622879-8191-4a7f-9fe8-71b680417220',
          },
          {
            appearanceUuid: '94608b2e-c532-4cea-bae7-57bfff4566cb',
            offenceCode: 'PS90037',
            outcomeUuid: '42a30fcd-51c0-4c18-95f9-e3a364eb9176',
            prisonId: 'MDI',
            createChargeOrder: 3,
            offenceStartDate: '2025-12-15',
            chargeUuid: '71bb9f7e-971c-4c34-9a33-43478baee74f',
          },
        ],
        warrantType: 'APPEAL',
        documents: [],
        prisonId: 'MDI',
        criminalAppealOfficeReference: 'G35461',
      },
    })
  },

  stubGetLatestCourtAppearanceWithAppeal: ({
    courtCaseUuid = 'fa078b3d-7c29-4f61-8120-b40b16ed9633',
  }: {
    courtCaseUuid: string
  }): SuperAgentRequest => {
    return stubFor({
      request: {
        method: 'GET',
        urlPattern: `/remand-and-sentencing-api/court-case/${courtCaseUuid}/latest-appearance`,
      },
      response: {
        status: 200,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: {
          appearanceUuid: '94608b2e-c532-4cea-bae7-57bfff4566cb',
          outcome: {
            outcomeUuid: 'cd8c02aa-0599-4eb3-9e73-c88836258be2',
            outcomeName: 'Sentence varied',
            nomisCode: '6677',
            outcomeType: 'APPEAL',
            displayOrder: 20,
          },
          courtCode: 'ACCRYC',
          courtCaseReference: 'C894623',
          criminalAppealOfficeReference: 'G35461',
          appearanceDate: '2023-12-15',
          warrantType: 'APPEAL',
          nextCourtAppearance: null,
          documents: [],
          charges: [
            {
              chargeUuid: '71bb9f7e-971c-4c34-9a33-43478baee74f',
              offenceCode: 'PS90037',
              offenceStartDate: '2025-12-15',
              outcome: {
                outcomeUuid: '42a30fcd-51c0-4c18-95f9-e3a364eb9176',
                outcomeName: 'Sentence varied',
                nomisCode: '6677',
                outcomeType: 'APPEAL',
                displayOrder: 20,
                dispositionCode: 'FINAL',
                status: 'ACTIVE',
              },
            },
            {
              chargeUuid: '9b622879-8191-4a7f-9fe8-71b680417220',
              offenceCode: 'PS90037',
              outcome: {
                outcomeUuid: 'd50a4db1-47f8-4fbd-9f7f-be7a4f0eb267',
                outcomeName: 'Sentence quashed',
                nomisCode: '6677',
                outcomeType: 'APPEAL',
                displayOrder: 20,
                dispositionCode: 'INTERIM',
                status: 'ACTIVE',
              },
            },
          ],
        },
      },
    })
  },

  stubGetLegacyAppealAppearanceDetails: (): SuperAgentRequest => {
    return stubFor({
      request: {
        method: 'GET',
        urlPath: '/remand-and-sentencing-api/court-appearance/94608b2e-c532-4cea-bae7-57bfff4566cb',
      },
      response: {
        status: 200,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: {
          appearanceUuid: '94608b2e-c532-4cea-bae7-57bfff4566cb',
          outcome: {
            outcomeUuid: 'cd8c02aa-0599-4eb3-9e73-c88836258be2',
            outcomeName: 'Sentence varied',
            nomisCode: '6677',
            outcomeType: 'APPEAL',
            displayOrder: 20,
          },
          courtCode: 'ACCRYC',
          courtCaseReference: 'C894623',
          criminalAppealOfficeReference: 'G35461',
          appearanceDate: '2023-12-15',
          warrantType: 'APPEAL',
          nextCourtAppearance: null,
          documents: [],
          charges: [
            {
              chargeUuid: '71bb9f7e-971c-4c34-9a33-43478baee74f',
              offenceCode: 'PS90037',
              offenceStartDate: '2023-06-15',
              outcome: {
                outcomeUuid: '42a30fcd-51c0-4c18-95f9-e3a364eb9176',
                outcomeName: 'Sentence varied',
                nomisCode: '6677',
                outcomeType: 'APPEAL',
                displayOrder: 20,
                dispositionCode: 'FINAL',
                status: 'ACTIVE',
              },
              sentence: {
                sentenceUuid: '5499443b-becd-4733-bdea-f8f2f33e9b56',
                periodLengths: [
                  {
                    years: 4,
                    periodOrder: 'years',
                    periodLengthType: 'SENTENCE_LENGTH',
                  },
                ],
                sentenceServeType: 'CONCURRENT',
                sentenceType: {
                  sentenceTypeUuid: '467e2fa8-fce1-41a4-8110-b378c727eed3',
                  description: 'SDS (Standard Determinate Sentence)',
                  classification: 'STANDARD',
                },
                legacyData: {
                  nomisLineReference: '1',
                },
              },
            },
            {
              chargeUuid: 'ba557056-9f57-4d7b-a19d-99e02428065e',
              offenceCode: 'PS90037',
              offenceStartDate: '2023-06-20',
              outcome: {
                outcomeUuid: '42a30fcd-51c0-4c18-95f9-e3a364eb9176',
                outcomeName: 'Sentence varied',
                nomisCode: '6677',
                outcomeType: 'APPEAL',
                displayOrder: 20,
                dispositionCode: 'FINAL',
                status: 'ACTIVE',
              },
              sentence: {
                sentenceUuid: '775cd689-565c-4540-b573-4eb555c5ec60',
                periodLengths: [
                  {
                    years: 1,
                    periodOrder: 'years',
                    periodLengthType: 'SENTENCE_LENGTH',
                  },
                ],
                sentenceServeType: 'CONSECUTIVE',
                consecutiveToSentenceUuid: '5499443b-becd-4733-bdea-f8f2f33e9b56',
                sentenceType: {
                  sentenceTypeUuid: '467e2fa8-fce1-41a4-8110-b378c727eed3',
                  description: 'SDS (Standard Determinate Sentence)',
                  classification: 'STANDARD',
                },
                legacyData: {
                  nomisLineReference: '2',
                },
              },
            },
            {
              chargeUuid: '9b622879-8191-4a7f-9fe8-71b680417220',
              offenceCode: 'PS90037',
              offenceStartDate: '2023-06-15',
              outcome: {
                outcomeUuid: 'd50a4db1-47f8-4fbd-9f7f-be7a4f0eb267',
                outcomeName: 'Sentence quashed',
                nomisCode: '6677',
                outcomeType: 'APPEAL',
                displayOrder: 20,
                dispositionCode: 'INTERIM',
                status: 'ACTIVE',
              },
            },
          ],
          periodLengths: [],
        },
      },
    })
  },

  stubHmctsRemandCourtData: (): SuperAgentRequest => {
    return stubFor({
      request: {
        method: 'GET',
        urlPath:
          '/remand-and-sentencing-api/hmcts-court-data/abf395c2-8e3c-419c-bd9c-71d544e5d811/prisoner/A1234AB/appearance',
      },
      response: {
        status: 200,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: {
          appearanceUuid: '7f026c9c-db6f-40f1-a317-b199dfff0d29',
          hmctsCourtHearingId: '2f29211a-3938-46ad-8a22-53d1b5819bbf',
          outcome: null,
          courtCode: 'ACCRYC',
          courtCaseReference: 'C894623',
          criminalAppealOfficeReference: null,
          appearanceDate: '2023-12-15',
          warrantType: 'NON_SENTENCING',
          nextCourtAppearance: null,
          documents: [
            {
              documentUUID: 'doc-uuid-1',
              fileName: 'court-document.pdf',
              documentType: 'HMCTS_WARRANT',
              uploadedAt: '2024-06-01T10:00:00Z',
              uploadedBy: 'user1',
              courtDataIngested: false,
            },
          ],
          charges: [],
          overallConvictionDate: null,
          legacyData: null,
          periodLengths: [],
          source: 'DPS',
          deleteStatus: 'SUPPORTED',
        },
      },
    })
  },

  stubHmctsRemandOffenceCourtData({ nextAppearanceDate = '2000-01-01' }: { nextAppearanceDate: string }) {
    return stubFor({
      request: {
        method: 'GET',
        urlPath:
          '/remand-and-sentencing-api/hmcts-court-data/abf395c2-8e3c-419c-bd9c-71d544e5d811/prisoner/A1234AB/appearance',
      },
      response: {
        status: 200,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: {
          appearanceUuid: '7f026c9c-db6f-40f1-a317-b199dfff0d29',
          hmctsCourtHearingId: '2f29211a-3938-46ad-8a22-53d1b5819bbf',
          outcome: {
            outcomeUuid: '6da892fa-d85e-44de-95d4-a7f06c3a2dcb',
            relatedChargeOutcomeUuid: '85ffc6bf-6a2c-4f2b-8db8-5b466b602537',
            outcomeName: 'Remanded in custody',
            nomisCode: '3452',
            outcomeType: 'REMAND',
            displayOrder: 10,
          },
          courtCode: 'ACCRYC',
          courtCaseReference: 'C894623',
          criminalAppealOfficeReference: null,
          appearanceDate: '2026-07-05',
          warrantType: 'NON_SENTENCING',
          nextCourtAppearance: {
            appearanceDate: nextAppearanceDate,
            appearanceTime: '10:00:00',
            courtCode: 'STHHPM',
            appearanceType: {
              appearanceTypeUuid: '00000000-0000-0000-0000-000000000000',
              description: 'Unknown appearance type',
              displayOrder: 1,
              hasSubtypes: false,
            },
            futureSkeletonAppearanceUuid: '00000000-0000-0000-0000-000000000000',
            courtAppearanceSubType: null,
            hmctsCourtHearingId: 'effc137e-7f66-441d-99ee-6bec9551eb0c',
          },
          charges: [
            {
              chargeUuid: 'a2451348-37ec-4684-b063-95e529bbca0c',
              hmctsChargeId: 'd8d6a30e-d923-42fe-b661-0a7afa42291d',
              offenceCode: 'FS13012',
              offenceStartDate: '2026-06-06',
              offenceEndDate: null,
              outcome: {
                outcomeUuid: '6d2eb21d-ec02-48fa-9fcd-02e73b8e45ca',
                outcomeName: 'Withdrawn',
                nomisCode: '2051',
                outcomeType: 'NON_CUSTODIAL',
                displayOrder: 150,
                dispositionCode: 'FINAL',
                status: 'ACTIVE',
              },
              aggravatingFactors: [],
              sentence: null,
              legacyData: null,
              mergedFromCase: null,
              createdAt: '2026-09-04T14:44:35.884615502+01:00',
            },
            {
              chargeUuid: 'f47c6d18-3c56-402f-a18d-9bf5415a4c3e',
              hmctsChargeId: 'f6807f7d-cd92-4e13-937e-2ce14cc156da',
              offenceCode: 'BC90005',
              offenceStartDate: '2026-06-06',
              offenceEndDate: null,
              outcome: {
                outcomeUuid: '315280e5-d53e-43b3-8ba6-44da25676ce2',
                outcomeName: 'Remand in custody',
                nomisCode: '4531',
                outcomeType: 'REMAND',
                displayOrder: 570,
                dispositionCode: 'INTERIM',
                status: 'ACTIVE',
              },
              aggravatingFactors: [],
              sentence: null,
              legacyData: null,
              mergedFromCase: null,
              createdAt: '2026-09-04T14:44:35.886682554+01:00',
            },
            {
              chargeUuid: '3f0dd738-91e4-4557-bb33-0abd317b940f',
              hmctsChargeId: '58f3bc60-e9a3-4700-a272-4b34350ceccb',
              offenceCode: 'PS90037',
              offenceStartDate: '2026-06-06',
              offenceEndDate: null,
              outcome: null,
              aggravatingFactors: [],
              sentence: null,
              legacyData: null,
              mergedFromCase: null,
              createdAt: '2026-09-04T14:44:35.886682554+01:00',
            },
          ],
          documents: [
            {
              documentUUID: 'doc-uuid-1',
              fileName: 'court-document.pdf',
              documentType: 'HMCTS_WARRANT',
              uploadedAt: '2024-06-01T10:00:00Z',
              uploadedBy: 'user1',
              courtDataIngested: false,
            },
          ],
          overallConvictionDate: null,
          legacyData: null,
          periodLengths: [],
          source: 'DPS',
          deleteStatus: 'SUPPORTED',
        },
      },
    })
  },

  stubHmctsRemandMinimalCourtData() {
    return stubFor({
      request: {
        method: 'GET',
        urlPath:
          '/remand-and-sentencing-api/hmcts-court-data/abf395c2-8e3c-419c-bd9c-71d544e5d811/prisoner/A1234AB/appearance',
      },
      response: {
        status: 200,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: {
          appearanceUuid: '7f026c9c-db6f-40f1-a317-b199dfff0d29',
          hmctsCourtHearingId: '2f29211a-3938-46ad-8a22-53d1b5819bbf',
          outcome: null,
          courtCode: null,
          courtCaseReference: 'C894623',
          criminalAppealOfficeReference: null,
          appearanceDate: '2026-07-05',
          warrantType: 'NON_SENTENCING',
          nextCourtAppearance: null,
          charges: [
            {
              chargeUuid: '3f0dd738-91e4-4557-bb33-0abd317b940f',
              hmctsChargeId: '58f3bc60-e9a3-4700-a272-4b34350ceccb',
              offenceCode: 'PS90037',
              offenceStartDate: null,
              offenceEndDate: null,
              outcome: null,
              aggravatingFactors: [],
              sentence: null,
              legacyData: null,
              mergedFromCase: null,
              createdAt: '2026-09-04T14:44:35.886682554+01:00',
            },
          ],
          documents: [
            {
              documentUUID: 'doc-uuid-1',
              fileName: 'court-document.pdf',
              documentType: 'HMCTS_WARRANT',
              uploadedAt: '2024-06-01T10:00:00Z',
              uploadedBy: 'user1',
              courtDataIngested: false,
            },
          ],
          overallConvictionDate: null,
          legacyData: null,
          periodLengths: [],
          source: 'DPS',
          deleteStatus: 'SUPPORTED',
        },
      },
    })
  },

  stubHmctsSentencingCourtData: (): SuperAgentRequest => {
    return stubFor({
      request: {
        method: 'GET',
        urlPath:
          '/remand-and-sentencing-api/hmcts-court-data/abf395c2-8e3c-419c-bd9c-71d544e5d811/prisoner/A1234AB/appearance',
      },
      response: {
        status: 200,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: {
          appearanceUuid: '7f026c9c-db6f-40f1-a317-b199dfff0d29',
          hmctsCourtHearingId: '2f29211a-3938-46ad-8a22-53d1b5819bbf',
          outcome: {
            outcomeUuid: '62412083-9892-48c9-bf01-7864af4a8b3c',
            outcomeName: 'Imprisonment',
            nomisCode: '1002',
            outcomeType: 'SENTENCING',
            displayOrder: 10,
            relatedChargeOutcomeUuid: 'f17328cf-ceaa-43c2-930a-26cf74480e18',
            isSubList: false,
            dispositionCode: 'FINAL',
            status: 'ACTIVE',
            warrantType: 'SENTENCING',
          },
          courtCode: 'ACCRYC',
          courtCaseReference: 'C894623',
          criminalAppealOfficeReference: null,
          appearanceDate: '2023-12-15',
          warrantType: 'SENTENCING',
          nextCourtAppearance: null,
          documents: [
            {
              documentUUID: 'doc-uuid-1',
              fileName: 'court-document.pdf',
              documentType: 'HMCTS_WARRANT',
              uploadedAt: '2024-06-01T10:00:00Z',
              uploadedBy: 'user1',
              courtDataIngested: false,
            },
          ],
          charges: [
            {
              chargeUuid: '1dd5a6cf-0594-44b8-bc99-7e45ccf1d1c0',
              offenceCode: 'PS90037',
              offenceStartDate: '2022-07-04',
              offenceEndDate: null,
              outcome: {
                outcomeUuid: '63920fee-e43a-45ff-a92d-4679f1af2527',
                outcomeName: 'Imprisonment',
                nomisCode: '1002',
                outcomeType: 'SENTENCING',
                displayOrder: 10,
                dispositionCode: 'FINAL',
                hmctsCode: 'IMP',
                status: 'ACTIVE',
              },
              aggravatingFactors: [],
              sentence: {
                sentenceUuid: 'f092b4ee-80dc-4acf-9813-43f45665119e',
                chargeNumber: '-1',
                periodLengths: [
                  {
                    years: null,
                    months: 2,
                    weeks: null,
                    days: null,
                    periodOrder: 'years,months,weeks,days',
                    periodLengthType: 'SENTENCE_LENGTH',
                    legacyData: null,
                    periodLengthUuid: 'ee0083d8-4e1e-4339-9ede-6c67acc7709b',
                  },
                ],
                sentenceServeType: 'FORTHWITH',
                sentenceType: {
                  sentenceTypeUuid: '467e2fa8-fce1-41a4-8110-b378c727eed3',
                  description: 'SDS (Standard Determinate Sentence)',
                  classification: 'STANDARD',
                  hintText: null,
                  displayOrder: 10,
                },
                convictionDate: '2023-12-15',
                fineAmount: null,
                legacyData: null,
                consecutiveToSentenceUuid: null,
                hasRecall: false,
                status: 'ACTIVE',
              },
            },
            {
              chargeUuid: 'e15b62d4-1ae9-417d-b442-5c7b768d4d6d',
              offenceCode: 'PS90037',
              offenceStartDate: '2022-07-04',
              offenceEndDate: null,
              outcome: {
                outcomeUuid: '63920fee-e43a-45ff-a92d-4679f1af2527',
                outcomeName: 'Imprisonment',
                nomisCode: '1002',
                outcomeType: 'SENTENCING',
                displayOrder: 10,
                dispositionCode: 'FINAL',
                hmctsCode: 'IMP',
                status: 'ACTIVE',
              },
              aggravatingFactors: [],
              sentence: {
                sentenceUuid: 'c7099dc3-67e2-4adc-bc50-eb38a9a75f31',
                chargeNumber: '-1',
                periodLengths: [],
                sentenceServeType: 'CONSECUTIVE',
                sentenceType: null,
                convictionDate: null,
                fineAmount: null,
                legacyData: null,
                consecutiveToSentenceUuid: null,
                hasRecall: false,
                status: 'ACTIVE',
              },
            },
            {
              chargeUuid: 'afa047e8-cbcd-4f57-ae7f-88cffca94fae',
              offenceCode: 'PS90037',
              offenceStartDate: '2022-07-04',
              offenceEndDate: null,
              outcome: null,
              aggravatingFactors: [],
              sentence: null,
            },
          ],
          overallConvictionDate: '2023-12-15',
          legacyData: null,
          periodLengths: [
            {
              years: null,
              months: 2,
              weeks: null,
              days: null,
              periodOrder: 'years,months,weeks,days',
              periodLengthType: 'OVERALL_SENTENCE_LENGTH',
              legacyData: null,
              periodLengthUuid: 'f09a291c-f906-4417-9b77-8b1e10d0d5c9',
            },
          ],
          source: 'DPS',
          deleteStatus: 'SUPPORTED',
        },
      },
    })
  },


  stubHmctsSentencingDTOCourtData: (): SuperAgentRequest => {
    return stubFor({
      request: {
        method: 'GET',
        urlPath:
          '/remand-and-sentencing-api/hmcts-court-data/abf395c2-8e3c-419c-bd9c-71d544e5d811/prisoner/A1234AB/appearance',
      },
      response: {
        status: 200,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: {
          appearanceUuid: '7f026c9c-db6f-40f1-a317-b199dfff0d29',
          hmctsCourtHearingId: '2f29211a-3938-46ad-8a22-53d1b5819bbf',
          outcome: {
            outcomeUuid: '62412083-9892-48c9-bf01-7864af4a8b3c',
            outcomeName: 'Imprisonment',
            nomisCode: '1002',
            outcomeType: 'SENTENCING',
            displayOrder: 10,
            relatedChargeOutcomeUuid: 'f17328cf-ceaa-43c2-930a-26cf74480e18',
            isSubList: false,
            dispositionCode: 'FINAL',
            status: 'ACTIVE',
            warrantType: 'SENTENCING',
          },
          courtCode: 'ACCRYC',
          courtCaseReference: 'C894623',
          criminalAppealOfficeReference: null,
          appearanceDate: '2023-12-15',
          warrantType: 'SENTENCING',
          nextCourtAppearance: null,
          documents: [
            {
              documentUUID: 'doc-uuid-1',
              fileName: 'court-document.pdf',
              documentType: 'HMCTS_WARRANT',
              uploadedAt: '2024-06-01T10:00:00Z',
              uploadedBy: 'user1',
              courtDataIngested: false,
            },
          ],
          charges: [
            {
              chargeUuid: '1dd5a6cf-0594-44b8-bc99-7e45ccf1d1c0',
              offenceCode: 'PS90037',
              offenceStartDate: '2022-07-04',
              offenceEndDate: null,
              outcome: {
                outcomeUuid: '63920fee-e43a-45ff-a92d-4679f1af2527',
                outcomeName: 'Imprisonment',
                nomisCode: '1002',
                outcomeType: 'SENTENCING',
                displayOrder: 10,
                dispositionCode: 'FINAL',
                hmctsCode: 'IMP',
                status: 'ACTIVE',
              },
              aggravatingFactors: [],
              sentence: {
                sentenceUuid: 'f092b4ee-80dc-4acf-9813-43f45665119e',
                chargeNumber: '-1',
                periodLengths: [
                  {
                    periodLengthUuid: 'd3747803-8f12-4a02-af2a-3f7de462a808',
                    years: null,
                    months: 6,
                    weeks: null,
                    days: null,
                    periodOrder: 'years,months,weeks,days',
                    periodLengthType: 'TERM_LENGTH',
                    legacyData: null,
                  },
                ],
                sentenceServeType: 'FORTHWITH',
                sentenceType: {
                  sentenceTypeUuid: '42d31e0d-35f8-4e6d-ac3d-9f2ccf72e449',
                  description: 'DTO',
                  classification: 'DTO',
                },
                convictionDate: '2023-12-15',
                fineAmount: null,
                legacyData: null,
                consecutiveToSentenceUuid: null,
                hasRecall: false,
                status: 'ACTIVE',
              },
            },
          ],
          overallConvictionDate: '2023-12-15',
          legacyData: null,
          periodLengths: [],
          source: 'DPS',
          deleteStatus: 'SUPPORTED',
        },
      },
    })
  },
  stubHmctsSentencingMinimalCourtData: (): SuperAgentRequest => {
    return stubFor({
      request: {
        method: 'GET',
        urlPath:
          '/remand-and-sentencing-api/hmcts-court-data/abf395c2-8e3c-419c-bd9c-71d544e5d811/prisoner/A1234AB/appearance',
      },
      response: {
        status: 200,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: {
          appearanceUuid: '7f026c9c-db6f-40f1-a317-b199dfff0d29',
          hmctsCourtHearingId: '2f29211a-3938-46ad-8a22-53d1b5819bbf',
          outcome: null,
          courtCode: null,
          courtCaseReference: 'C894623',
          criminalAppealOfficeReference: null,
          appearanceDate: '2023-12-15',
          warrantType: 'SENTENCING',
          nextCourtAppearance: null,
          documents: [
            {
              documentUUID: 'doc-uuid-1',
              fileName: 'court-document.pdf',
              documentType: 'HMCTS_WARRANT',
              uploadedAt: '2024-06-01T10:00:00Z',
              uploadedBy: 'user1',
              courtDataIngested: false,
            },
          ],
          charges: [
            {
              chargeUuid: '1dd5a6cf-0594-44b8-bc99-7e45ccf1d1c0',
              offenceCode: 'PS90037',
              offenceStartDate: '2022-07-04',
              offenceEndDate: null,
              outcome: {
                outcomeUuid: '63920fee-e43a-45ff-a92d-4679f1af2527',
                outcomeName: 'Imprisonment',
                nomisCode: '1002',
                outcomeType: 'SENTENCING',
                displayOrder: 10,
                dispositionCode: 'FINAL',
                hmctsCode: 'IMP',
                status: 'ACTIVE',
              },
              aggravatingFactors: [],
              sentence: {
                sentenceUuid: 'f092b4ee-80dc-4acf-9813-43f45665119e',
                chargeNumber: '-1',
                periodLengths: [],
                sentenceServeType: 'FORTHWITH',
                sentenceType: {
                  sentenceTypeUuid: '467e2fa8-fce1-41a4-8110-b378c727eed3',
                  description: 'SDS (Standard Determinate Sentence)',
                  classification: 'STANDARD',
                  hintText: null,
                  displayOrder: 10,
                },
                convictionDate: '2023-12-15',
                fineAmount: null,
                legacyData: null,
                consecutiveToSentenceUuid: null,
                hasRecall: false,
                status: 'ACTIVE',
              },
            },
          ],
          overallConvictionDate: '2023-12-15',
          legacyData: null,
          periodLengths: [],
          source: 'DPS',
          deleteStatus: 'SUPPORTED',
        },
      },
    })
  },

  verifyCreateDocumentForCommonPlatformDocuments: ({ documentId = '' }: { documentId: string }): Promise<number> => {
    return verifyRequest({
      requestUrlPattern: '/remand-and-sentencing-api/uploaded-documents',
      method: 'POST',
      body: {
        documents: [
          {
            documentUUID: documentId,
            fileName: 'court-document.pdf',
            documentType: 'HMCTS_WARRANT',
            uploadedAt: '2024-06-01T10:00:00Z',
            uploadedBy: 'user1',
            courtDataIngested: true,
          },
        ],
      },
    })
  },

  verifyCreateBreachHearingRequest: (): Promise<number> => {
    return verifyRequest({
      requestUrlPattern: '/remand-and-sentencing-api/court-appearance/([a-zA-Z0-9-]*)',
      method: 'PUT',
      body: {
        courtCaseUuid: '261911e2-6346-42e0-b025-a806048f4d04',
        // eslint-disable-next-line no-template-curly-in-string
        appearanceUuid: '${json-unit.any-string}',
        outcomeUuid: 'bcc438da-b3b4-4ca8-a870-9d17543e4317',
        courtCode: 'ACCRYC',
        courtCaseReference: 'C894623',
        appearanceDate: '2023-05-13',
        charges: [
          {
            // eslint-disable-next-line no-template-curly-in-string
            appearanceUuid: '${json-unit.any-string}',
            offenceCode: 'PS90037',
            outcomeUuid: 'e022f78a-016a-4e11-905b-66a1fee27584',
            prisonId: 'MDI',
            createChargeOrder: 0,
            offenceStartDate: '2025-05-20',
            chargeUuid: '95530239-a337-4fa3-b37b-8f8a1b3e1f21',
          },
        ],
        warrantType: 'BREACH_OF_SUPERVISION_REQUIREMENTS',
        documents: [
          {
            // eslint-disable-next-line no-template-curly-in-string
            documentUUID: '${json-unit.any-string}',
            documentType: 'BREACH_ORDER',
            fileName: 'testfile.doc',
            courtDataIngested: false,
          },
        ],
        prisonId: 'MDI',
        periodLengths: [
          {
            // eslint-disable-next-line no-template-curly-in-string
            periodLengthUuid: '${json-unit.any-string}',
            days: 41,
            periodOrder: 'years,months,weeks,days',
            type: 'BREACH_OF_SUPERVISION_REQUIREMENTS',
            prisonId: 'MDI',
          },
        ],
      },
    })
  },

  stubGetDtoSentencedCharges: ({
    courtCaseUuid = '261911e2-6346-42e0-b025-a806048f4d04',
  }: {
    courtCaseUuid: string
  }): SuperAgentRequest => {
    return stubFor({
      request: {
        method: 'GET',
        urlPath: `/remand-and-sentencing-api/court-case/${courtCaseUuid}/sentenced-charges`,
        queryParameters: {
          sentenceStatuses: {
            equalTo: 'ACTIVE,INACTIVE',
          },
        },
      },
      response: {
        status: 200,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: {
          charges: [
            {
              chargeUuid: '95530239-a337-4fa3-b37b-8f8a1b3e1f21',
              offenceCode: 'PS90037',
              offenceStartDate: '2025-05-20',
              outcome: {
                outcomeUuid: 'e022f78a-016a-4e11-905b-66a1fee27584',
                outcomeName: 'DTO',
              },
              legacyData: null,
              createdAt: '2023-10-12T14:00:00Z',
              sentence: {
                sentenceUuid: '6d9e9064-94b7-4302-bb82-3ab46c4ca054',
                chargeNumber: '2',
                sentenceServeType: 'CONCURRENT',
                consecutiveToSentenceUuid: null,
                convictionDate: '2023-10-12',
                sentenceType: {
                  sentenceTypeUuid: '42d31e0d-35f8-4e6d-ac3d-9f2ccf72e449',
                  description: 'DTO',
                  classification: 'DTO',
                },
                legacyData: null,
                fineAmount: null,
                periodLengths: [
                  {
                    periodLengthUuid: 'd3747803-8f12-4a02-af2a-3f7de462a808',
                    years: null,
                    months: 6,
                    weeks: null,
                    days: null,
                    periodOrder: 'years,months,weeks,days',
                    periodLengthType: 'TERM_LENGTH',
                    legacyData: null,
                  },
                ],
              },
            },
          ],
        },
      },
    })
  },

  stubGetCourtCaseBreachLatest: ({
    firstChargeHasRecall = false,
  }: { firstChargeHasRecall?: boolean } = {}): SuperAgentRequest => {
    return stubFor({
      request: {
        method: 'GET',
        urlPath: '/remand-and-sentencing-api/court-case/fa078b3d-7c29-4f61-8120-b40b16ed9633',
      },
      response: {
        status: 200,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: {
          prisonerId: 'A1234AB',
          courtCaseUuid: 'fa078b3d-7c29-4f61-8120-b40b16ed9633',
          status: 'ACTIVE',
          latestAppearance: {
            appearanceUuid: '94608b2e-c532-4cea-bae7-57bfff4566cb',
            outcome: {
              outcomeUuid: 'bcc438da-b3b4-4ca8-a870-9d17543e4317',
              outcomeName: 'DTO (Detention and Training Order)',
              nomisCode: '3576',
              outcomeType: 'SENTENCING',
              displayOrder: 30,
            },
            courtCode: 'ACCRYC',
            courtCaseReference: 'C894623',
            criminalAppealOfficeReference: null,
            appearanceDate: '2023-12-15',
            warrantType: 'BREACH_OF_SUPERVISION_REQUIREMENTS',
            nextCourtAppearance: null,
            documents: [
              {
                documentUUID: 'd6139c95-ef3e-4693-8bd0-96c07bb9f7e6',
                documentType: 'BREACH_ORDER',
                fileName: 'breachOrder001.doc',
              },
            ],
            charges: [
              {
                chargeUuid: '71bb9f7e-971c-4c34-9a33-43478baee74f',
                ...(firstChargeHasRecall && {
                  sentence: {
                    sentenceUuid: '317d1108-6b2a-4aa2-8091-79f0e190542c',
                    chargeNumber: '1',
                    periodLengths: [],
                    sentenceServeType: 'FORTHWITH',
                    hasRecall: true,
                  },
                }),
                offenceCode: 'PS90037',
                offenceStartDate: '2025-12-15',
                outcome: {
                  outcomeUuid: 'e022f78a-016a-4e11-905b-66a1fee27584',
                  outcomeName: 'DTO',
                  nomisCode: '8855',
                  outcomeType: 'SENTENCING',
                  displayOrder: 20,
                  dispositionCode: 'FINAL',
                  status: 'ACTIVE',
                },
              },
              {
                chargeUuid: '9b622879-8191-4a7f-9fe8-71b680417220',
                offenceCode: 'PS90037',
                outcome: {
                  outcomeUuid: 'e022f78a-016a-4e11-905b-66a1fee27584',
                  outcomeName: 'DTO',
                  nomisCode: '8855',
                  outcomeType: 'SENTENCING',
                  displayOrder: 20,
                  dispositionCode: 'FINAL',
                  status: 'ACTIVE',
                },
              },
            ],
            deleteStatus: 'SUPPORTED',
            periodLengths: [
              {
                years: null,
                months: null,
                weeks: null,
                days: 41,
                periodOrder: 'years,months,weeks,days',
                periodLengthType: 'BREACH_OF_SUPERVISION_REQUIREMENTS',
                legacyData: null,
                periodLengthUuid: '04398455-d6f9-41e3-9b89-e8f5577886d2',
              },
            ],
          },
          appearances: [
            {
              appearanceUuid: '94608b2e-c532-4cea-bae7-57bfff4566cb',
              outcome: {
                outcomeUuid: 'bcc438da-b3b4-4ca8-a870-9d17543e4317',
                outcomeName: 'DTO (Detention and Training Order)',
                nomisCode: '3576',
                outcomeType: 'SENTENCING',
                displayOrder: 30,
              },
              courtCode: 'ACCRYC',
              courtCaseReference: 'C894623',
              criminalAppealOfficeReference: null,
              appearanceDate: '2023-12-15',
              warrantType: 'BREACH_OF_SUPERVISION_REQUIREMENTS',
              nextCourtAppearance: null,
              documents: [
                {
                  documentUUID: 'd6139c95-ef3e-4693-8bd0-96c07bb9f7e6',
                  documentType: 'BREACH_ORDER',
                  fileName: 'breachOrder001.doc',
                },
              ],
              charges: [
                {
                  chargeUuid: '71bb9f7e-971c-4c34-9a33-43478baee74f',
                  ...(firstChargeHasRecall && {
                    sentence: {
                      sentenceUuid: '317d1108-6b2a-4aa2-8091-79f0e190542c',
                      chargeNumber: '1',
                      periodLengths: [],
                      sentenceServeType: 'FORTHWITH',
                      hasRecall: true,
                    },
                  }),
                  offenceCode: 'PS90037',
                  offenceStartDate: '2025-12-15',
                  outcome: {
                    outcomeUuid: 'e022f78a-016a-4e11-905b-66a1fee27584',
                    outcomeName: 'DTO (Detention and Training Order)',
                    nomisCode: '8855',
                    outcomeType: 'SENTENCING',
                    displayOrder: 20,
                    dispositionCode: 'FINAL',
                    status: 'ACTIVE',
                  },
                },
                {
                  chargeUuid: '9b622879-8191-4a7f-9fe8-71b680417220',
                  offenceCode: 'PS90037',
                  outcome: {
                    outcomeUuid: 'e022f78a-016a-4e11-905b-66a1fee27584',
                    outcomeName: 'DTO (Detention and Training Order)',
                    nomisCode: '8855',
                    outcomeType: 'SENTENCING',
                    displayOrder: 20,
                    dispositionCode: 'FINAL',
                    status: 'ACTIVE',
                  },
                },
              ],
              deleteStatus: 'SUPPORTED',
              periodLengths: [
                {
                  years: null,
                  months: null,
                  weeks: null,
                  days: 41,
                  periodOrder: 'years,months,weeks,days',
                  periodLengthType: 'BREACH_OF_SUPERVISION_REQUIREMENTS',
                  legacyData: null,
                  periodLengthUuid: '04398455-d6f9-41e3-9b89-e8f5577886d2',
                },
              ],
            },
            {
              appearanceUuid: 'df9aadb7-22a4-4d1c-acf3-b619b78066f8',
              outcome: {
                outcomeUuid: 'bcc438da-b3b4-4ca8-a870-9d17543e4317',
                outcomeName: 'DTO (Detention and Training Order)',
                nomisCode: '3576',
                outcomeType: 'SENTENCING',
                displayOrder: 30,
              },
              courtCode: 'ACCRYC',
              courtCaseReference: 'C894623',
              criminalAppealOfficeReference: null,
              appearanceDate: '2023-10-15',
              warrantType: 'BREACH_OF_IMPRISONABLE_OFFENCE',
              nextCourtAppearance: null,
              documents: [],
              charges: [
                {
                  chargeUuid: '789da6d6-91fc-4e6f-b50d-53f377adb4be',
                  offenceCode: 'PS90037',
                  offenceStartDate: '2023-10-15',
                  outcome: {
                    outcomeUuid: 'e022f78a-016a-4e11-905b-66a1fee27584',
                    outcomeName: 'DTO (Detention and Training Order)',
                    nomisCode: '8855',
                    outcomeType: 'SENTENCING',
                    displayOrder: 20,
                    dispositionCode: 'FINAL',
                    status: 'ACTIVE',
                  },
                  sentence: {
                    sentenceUuid: '2565a194-3a48-48fa-8726-285bdc042e05',
                    chargeNumber: '-1',
                    periodLengths: [
                      {
                        years: null,
                        months: 3,
                        weeks: null,
                        days: null,
                        periodOrder: 'years,months,weeks,days',
                        periodLengthType: 'BREACH_OF_IMPRISONABLE_OFFENCE',
                        legacyData: null,
                        periodLengthUuid: '1ca98966-c6e0-4af4-85ad-a8e9ed86689b',
                      },
                    ],
                    sentenceServeType: 'CONCURRENT',
                    sentenceType: {
                      sentenceTypeUuid: 'cab9e914-e0de-48d0-9e72-0e1fc9a19cf4',
                      description: 'DTO',
                      classification: 'DTO',
                      displayOrder: 10,
                    },
                    hasRecall: false,
                  },
                },
              ],
              deleteStatus: 'NOT_SUPPORTED',
              periodLengths: [
                {
                  years: null,
                  months: 3,
                  weeks: null,
                  days: null,
                  periodOrder: 'years,months,weeks,days',
                  periodLengthType: 'BREACH_OF_IMPRISONABLE_OFFENCE',
                  legacyData: null,
                  periodLengthUuid: '1ca98966-c6e0-4af4-85ad-a8e9ed86689b',
                },
              ],
            },
          ],
        },
      },
    })
  },

  stubGetBreachAppearanceDetails: ({
    firstChargeHasRecall = false,
    firstChargeSentenceStatus,
  }: { firstChargeHasRecall?: boolean; firstChargeSentenceStatus?: 'ACTIVE' | 'INACTIVE' } = {}): SuperAgentRequest => {
    return stubFor({
      request: {
        method: 'GET',
        urlPath: '/remand-and-sentencing-api/court-appearance/94608b2e-c532-4cea-bae7-57bfff4566cb',
      },
      response: {
        status: 200,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: {
          appearanceUuid: '94608b2e-c532-4cea-bae7-57bfff4566cb',
          outcome: {
            outcomeUuid: 'bcc438da-b3b4-4ca8-a870-9d17543e4317',
            outcomeName: 'DTO (Detention and Training Order)',
            nomisCode: '3576',
            outcomeType: 'SENTENCING',
            displayOrder: 30,
          },
          courtCode: 'ACCRYC',
          courtCaseReference: 'C894623',
          criminalAppealOfficeReference: null,
          appearanceDate: '2023-12-15',
          warrantType: 'BREACH_OF_SUPERVISION_REQUIREMENTS',
          nextCourtAppearance: null,
          documents: [],
          charges: [
            {
              chargeUuid: '71bb9f7e-971c-4c34-9a33-43478baee74f',
              offenceCode: 'PS90037',
              offenceStartDate: '2025-12-15',
              outcome: {
                outcomeUuid: 'e022f78a-016a-4e11-905b-66a1fee27584',
                outcomeName: 'DTO',
                nomisCode: '8855',
                outcomeType: 'SENTENCING',
                displayOrder: 20,
                dispositionCode: 'FINAL',
                status: 'ACTIVE',
              },
              ...(firstChargeHasRecall && {
                sentence: {
                  sentenceUuid: '317d1108-6b2a-4aa2-8091-79f0e190542c',
                  countNumber: '1',
                  periodLengths: [],
                  sentenceServeType: 'FORTHWITH',
                  hasRecall: true,
                  sentenceType: {
                    sentenceTypeUuid: '467e2fa8-fce1-41a4-8110-b378c727eed3',
                    description: 'SDS (Standard Determinate Sentence)',
                    classification: 'STANDARD',
                  },
                  ...(firstChargeSentenceStatus && { status: firstChargeSentenceStatus }),
                },
              }),
            },
            {
              chargeUuid: '9b622879-8191-4a7f-9fe8-71b680417220',
              offenceCode: 'PS90037',
              offenceStartDate: '2025-12-15',
              outcome: {
                outcomeUuid: 'e022f78a-016a-4e11-905b-66a1fee27584',
                outcomeName: 'DTO',
                nomisCode: '8855',
                outcomeType: 'SENTENCING',
                displayOrder: 20,
                dispositionCode: 'FINAL',
                status: 'ACTIVE',
              },
            },
          ],
          deleteStatus: 'SUPPORTED',
          periodLengths: [
            {
              years: null,
              months: null,
              weeks: null,
              days: 41,
              periodOrder: 'years,months,weeks,days',
              periodLengthType: 'BREACH_OF_SUPERVISION_REQUIREMENTS',
              legacyData: null,
              periodLengthUuid: '04398455-d6f9-41e3-9b89-e8f5577886d2',
            },
          ],
        },
      },
    })
  },
  verifyUpdateBreachCourtAppearanceRequest: (): Promise<number> => {
    return verifyRequest({
      requestUrlPattern: '/remand-and-sentencing-api/court-appearance/94608b2e-c532-4cea-bae7-57bfff4566cb',
      method: 'PUT',
      body: {
        courtCaseUuid: 'fa078b3d-7c29-4f61-8120-b40b16ed9633',
        appearanceUuid: '94608b2e-c532-4cea-bae7-57bfff4566cb',
        outcomeUuid: 'bcc438da-b3b4-4ca8-a870-9d17543e4317',
        courtCode: 'ACCRYC',
        courtCaseReference: 'T12345678',
        appearanceDate: '2023-12-15',
        charges: [
          {
            appearanceUuid: '94608b2e-c532-4cea-bae7-57bfff4566cb',
            offenceCode: 'PS90037',
            outcomeUuid: 'e022f78a-016a-4e11-905b-66a1fee27584',
            prisonId: 'MDI',
            createChargeOrder: 0,
            offenceStartDate: '2025-12-15',
            chargeUuid: '9b622879-8191-4a7f-9fe8-71b680417220',
          },
          {
            appearanceUuid: '94608b2e-c532-4cea-bae7-57bfff4566cb',
            offenceCode: 'PS90037',
            outcomeUuid: 'e022f78a-016a-4e11-905b-66a1fee27584',
            prisonId: 'MDI',
            createChargeOrder: 1,
            offenceStartDate: '2025-12-15',
            chargeUuid: '71bb9f7e-971c-4c34-9a33-43478baee74f',
          },
        ],
        warrantType: 'BREACH_OF_SUPERVISION_REQUIREMENTS',
        documents: [],
        prisonId: 'MDI',
        periodLengths: [
          {
            days: 41,
            periodOrder: 'years,months,weeks,days',
            type: 'BREACH_OF_SUPERVISION_REQUIREMENTS',
            prisonId: 'MDI',
            legacyData: null,
            periodLengthUuid: '04398455-d6f9-41e3-9b89-e8f5577886d2',
          },
        ],
      },
    })
  },
  stubGetSentenceDeleteStatus: ({
    sentenceUuid = 'b0f83d31-efbe-462c-970d-5293975acb17',
    sentenceUuidsInChain = 'b0f83d31-efbe-462c-970d-5293975acb17',
    status = 'SUPPORTED',
    reasons = [],
  }: {
    sentenceUuid: string
    sentenceUuidsInChain: string
    status: 'SUPPORTED' | 'NOT_SUPPORTED'
    reasons: {
      reason: 'HAS_SENTENCES_AFTER_ON_OTHER_COURT_APPEARANCE' | 'HAS_APPEARANCE_PERIOD_LENGTH'
      metadata?: {
        [key: string]: unknown
      }
    }[]
  }): SuperAgentRequest => {
    return stubFor({
      request: {
        method: 'GET',
        urlPathTemplate: `/remand-and-sentencing-api/sentence/${sentenceUuid}/delete-status`,
        queryParameters: {
          sentenceUuidsInChain: {
            matches: sentenceUuidsInChain,
          },
        },
      },
      response: {
        status: 200,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: {
          status,
          reasons,
        },
      },
    })
  },

  verifyCreateBreachImprisonableOffenceHearingRequest: (): Promise<number> => {
    return verifyRequest({
      requestUrlPattern: '/remand-and-sentencing-api/court-appearance/([a-zA-Z0-9-]*)',
      method: 'PUT',
      body: {
        courtCaseUuid: '261911e2-6346-42e0-b025-a806048f4d04',
        // eslint-disable-next-line no-template-curly-in-string
        appearanceUuid: '${json-unit.any-string}',
        outcomeUuid: 'bcc438da-b3b4-4ca8-a870-9d17543e4317',
        courtCode: 'ACCRYC',
        courtCaseReference: 'C894623',
        appearanceDate: '2023-05-13',
        charges: [
          {
            // eslint-disable-next-line no-template-curly-in-string
            appearanceUuid: '${json-unit.any-string}',
            offenceCode: 'PS90037',
            outcomeUuid: 'e022f78a-016a-4e11-905b-66a1fee27584',
            prisonId: 'MDI',
            createChargeOrder: 0,
            offenceStartDate: '2025-05-20',
            chargeUuid: '95530239-a337-4fa3-b37b-8f8a1b3e1f21',
          },
          {
            // eslint-disable-next-line no-template-curly-in-string
            appearanceUuid: '${json-unit.any-string}',
            offenceCode: 'SE20538',
            outcomeUuid: '0460ad51-04ea-402a-a249-b152b052a385',
            prisonId: 'MDI',
            createChargeOrder: 1,
            offenceStartDate: '2023-05-10',
            // eslint-disable-next-line no-template-curly-in-string
            chargeUuid: '${json-unit.any-string}',
            sentence: {
              // eslint-disable-next-line no-template-curly-in-string
              sentenceUuid: '${json-unit.any-string}',
              chargeNumber: '-1',
              periodLengths: [
                {
                  // eslint-disable-next-line no-template-curly-in-string
                  periodLengthUuid: '${json-unit.any-string}',
                  days: 41,
                  periodOrder: 'years,months,weeks,days',
                  type: 'BREACH_OF_IMPRISONABLE_OFFENCE',
                  prisonId: 'MDI',
                },
              ],
              sentenceServeType: 'CONCURRENT',
              sentenceTypeId: 'cab9e914-e0de-48d0-9e72-0e1fc9a19cf4',
              prisonId: 'MDI',
            },
          },
        ],
        warrantType: 'BREACH_OF_IMPRISONABLE_OFFENCE',
        documents: [
          {
            // eslint-disable-next-line no-template-curly-in-string
            documentUUID: '${json-unit.any-string}',
            documentType: 'BREACH_ORDER',
            fileName: 'testfile.doc',
            courtDataIngested: false,
          },
        ],
        prisonId: 'MDI',
        periodLengths: [
          {
            // eslint-disable-next-line no-template-curly-in-string
            periodLengthUuid: '${json-unit.any-string}',
            days: 41,
            periodOrder: 'years,months,weeks,days',
            type: 'BREACH_OF_IMPRISONABLE_OFFENCE',
            prisonId: 'MDI',
          },
        ],
      },
    })
  },

  stubGetBreachImprisonableOffenceAppearanceDetails: (): SuperAgentRequest => {
    return stubFor({
      request: {
        method: 'GET',
        urlPath: '/remand-and-sentencing-api/court-appearance/bff8834a-bb17-4e2b-8336-32505be88c3a',
      },
      response: {
        status: 200,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: {
          appearanceUuid: 'bff8834a-bb17-4e2b-8336-32505be88c3a',
          outcome: {
            outcomeUuid: 'bcc438da-b3b4-4ca8-a870-9d17543e4317',
            outcomeName: 'DTO (Detention and Training Order)',
            nomisCode: '3576',
            outcomeType: 'SENTENCING',
            displayOrder: 30,
          },
          courtCode: 'ACCRYC',
          courtCaseReference: 'C894623',
          criminalAppealOfficeReference: null,
          appearanceDate: '2023-12-15',
          warrantType: 'BREACH_OF_IMPRISONABLE_OFFENCE',
          nextCourtAppearance: null,
          documents: [],
          charges: [
            {
              chargeUuid: '71bb9f7e-971c-4c34-9a33-43478baee74f',
              offenceCode: 'PS90037',
              offenceStartDate: '2025-12-15',
              outcome: {
                outcomeUuid: 'e022f78a-016a-4e11-905b-66a1fee27584',
                outcomeName: 'DTO',
                nomisCode: '8855',
                outcomeType: 'SENTENCING',
                displayOrder: 20,
                dispositionCode: 'FINAL',
                status: 'ACTIVE',
              },
            },
            {
              chargeUuid: '7752d0c5-38bf-4528-b5cb-5bf23dfdc350',
              offenceCode: 'SE20538',
              offenceStartDate: '2023-10-10',
              outcome: {
                outcomeUuid: 'e022f78a-016a-4e11-905b-66a1fee27584',
                outcomeName: 'DTO',
                nomisCode: '8855',
                outcomeType: 'SENTENCING',
                displayOrder: 20,
                dispositionCode: 'FINAL',
                status: 'ACTIVE',
              },
              sentence: {
                sentenceUuid: 'a3902e94-a098-446a-a16e-7946044c57e0',
                chargeNumber: '-1',
                periodLengths: [
                  {
                    years: null,
                    months: 3,
                    weeks: null,
                    days: null,
                    periodOrder: 'years,months,weeks,days',
                    periodLengthType: 'BREACH_OF_IMPRISONABLE_OFFENCE',
                    legacyData: null,
                    periodLengthUuid: '04398455-d6f9-41e3-9b89-e8f5577886d2',
                  },
                ],
                sentenceServeType: 'CONCURRENT',
                sentenceType: {
                  sentenceTypeUuid: 'cab9e914-e0de-48d0-9e72-0e1fc9a19cf4',
                  description: 'DTO',
                  classification: 'DTO',
                  displayOrder: 20,
                },
                hasRecall: false,
              },
            },
          ],
          deleteStatus: 'SUPPORTED',
          periodLengths: [
            {
              years: null,
              months: 3,
              weeks: null,
              days: null,
              periodOrder: 'years,months,weeks,days',
              periodLengthType: 'BREACH_OF_IMPRISONABLE_OFFENCE',
              legacyData: null,
              periodLengthUuid: '04398455-d6f9-41e3-9b89-e8f5577886d2',
            },
          ],
        },
      },
    })
  },

  stubGetF986EligibleAppearances: ({
    prisonerId = 'A1234AB',
    appearances = [
      {
        appearanceUuid: '09E8CB82-BDB4-4CFD-9603-53A45EC748E1',
        warrantDate: '2026-10-15',
        courtCode: 'ACCRYC',
        caseReference: 'C894623',
        offences: [{ offenceCode: 'PS90037', offenceStartDate: '2025-10-15' }],
      },
    ],
  }: {
    prisonerId?: string
    appearances?: {
      appearanceUuid: string
      warrantDate: string
      courtCode: string
      caseReference?: string | null
      offences: {
        offenceCode: string
        offenceStartDate?: string | null
        offenceEndDate?: string | null
      }[]
    }[]
  }): SuperAgentRequest =>
    stubFor({
      request: {
        method: 'GET',
        urlPath: `/remand-and-sentencing-api/document-generator/f986/person/${prisonerId}/eligible-appearances`,
      },
      response: {
        status: 200,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: appearances,
      },
    }),

  stubHasF986EligibleAppearances: ({
    prisonerId = 'A1234AB',
    exists = true,
  }: {
    prisonerId?: string
    exists?: boolean
  }): SuperAgentRequest =>
    stubFor({
      request: {
        method: 'GET',
        urlPath: `/remand-and-sentencing-api/document-generator/f986/person/${prisonerId}/eligible-appearances/exists`,
      },
      response: {
        status: 200,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: exists,
      },
    }),

  stubGetCourtAppearanceForF986: (): SuperAgentRequest =>
    stubFor({
      request: {
        method: 'GET',
        urlPathPattern: '/remand-and-sentencing-api/court-appearance/[a-fA-F0-9-]{36}',
      },
      response: {
        status: 200,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: { courtCode: 'ACCRYC', charges: [] },
      },
    }),

  stubGenerateF986Document: (): SuperAgentRequest =>
    stubFor({
      request: {
        method: 'POST',
        urlPathPattern: '/remand-and-sentencing-api/document-generator/f986/person/[a-zA-Z0-9-]+',
      },
      response: {
        status: 200,
        headers: { 'Content-Type': 'application/pdf', 'Content-Length': '8' },
        base64Body: Buffer.from('%PDF-1.4').toString('base64'),
      },
    }),

  stubGetAllHmctsResultCodes: (customResponseBody?): SuperAgentRequest => {
    return stubFor({
      request: {
        method: 'GET',
        urlPath: '/remand-and-sentencing-api/hmcts-result-code/status',
        queryParameters: {
          statuses: {
            or: [
              {
                equalTo: 'ACTIVE',
              },
              {
                equalTo: 'ACTIVE,INACTIVE',
              },
            ],
          },
        },
      },
      response: {
        status: 200,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: customResponseBody ?? [
          {
            resultUuid: 'bff8834a-bb17-4e2b-8336-32505be88c3a',
            resultName: 'Remanded in custody',
            resultCode: '3452',
            outcome: {
              outcomeUuid: '85ffc6bf-6a2c-4f2b-8db8-5b466b602537',
              outcomeName: 'Remanded in custody',
              nomisCode: '3452',
              outcomeType: 'REMAND',
              displayOrder: 10,
              dispositionCode: 'INTERIM',
              status: 'ACTIVE',
            },
            status: 'ACTIVE',
            sentenceTypeClassification: 'STANDARD',
          },
          {
            resultUuid: 'd50a4db1-47f8-4fbd-9f7f-be7a4f0eb267',
            resultName: 'Lie on file',
            resultCode: '7863',
            outcome: {
              outcomeUuid: '66032e17-977a-40f9-b634-1bc2b45e874d',
              outcomeName: 'Lie on file',
              nomisCode: '7863',
              outcomeType: 'NON_CUSTODIAL',
              displayOrder: 20,
              dispositionCode: 'INTERIM',
              status: 'ACTIVE',
            },
            status: 'ACTIVE',
          },
          {
            resultUuid: '42a30fcd-51c0-4c18-95f9-e3a364eb9176',
            resultName: 'Imprisonment',
            resultCode: '09753',
            outcome: {
              outcomeUuid: '63920fee-e43a-45ff-a92d-4679f1af2527',
              outcomeName: 'Imprisonment',
              nomisCode: '09753',
              outcomeType: 'SENTENCING',
              displayOrder: 10,
              dispositionCode: 'FINAL',
              status: 'ACTIVE',
            },
            status: 'ACTIVE',
          },
        ],
      },
    })
  },

  stubBadRequestCreateHmctsResultCode: (): SuperAgentRequest => {
    return stubFor({
      request: {
        method: 'POST',
        urlPath: '/remand-and-sentencing-api/hmcts-result-code',
      },
      response: {
        status: 400,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: {
          status: 400,
          userMessage: 'Failed validation',
          fieldErrors: [
            {
              field: 'resultCode',
              message: 'resultCode HMCTS result code is already mapped',
            },
          ],
        },
      },
    })
  },

  stubBadRequestUpdateHmctsResultCode: (): SuperAgentRequest => {
    return stubFor({
      request: {
        method: 'PUT',
        urlPath: '/remand-and-sentencing-api/hmcts-result-code/bff8834a-bb17-4e2b-8336-32505be88c3a',
      },
      response: {
        status: 400,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: {
          status: 400,
          userMessage: 'Failed validation',
          fieldErrors: [
            {
              field: 'resultCode',
              message: 'resultCode HMCTS result code is already mapped',
            },
          ],
        },
      },
    })
  },
}
