import { initializeApp } from 'firebase-admin/app';

initializeApp();

// Every function the app or the database can call. Old app versions keep using
// these names, so renaming or removing one breaks phones that did not update.
export {
  createQuiz,
  evaluateScoreProxy,
  generateContentProxy,
  gradeExplanation,
  planFocusSessions,
  reportAiAnswer,
} from './ai/functions';
export { deleteMyAccountAndData } from './deleteAccount';
export { createPomodoroInvite, sendInviteNotification } from './invitations';
