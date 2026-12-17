import { RequestHandler } from 'express'

export default interface TaskRoutesHandler {
  newJourney: RequestHandler
  taskList: RequestHandler
  submitTaskList: RequestHandler
  getConfirmation: RequestHandler
}
