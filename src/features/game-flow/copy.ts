import { MAX_ATTEMPTS_PER_LEVEL } from './store/level-config'

export const LOADING_TITLE = 'תפוס את הקקי'
export const INFO_CTA = 'התחל'
export const LEVELS_MARKER = 'אתה כאן'
export const PRE_GAME_COPY = 'יאלה מתחילים'
export const SUCCESS_TITLE = 'הצלחת'
export const FAILURE_TITLE = 'נפסלת'
export const LOSS_TITLE = 'הפסדת'
export const WIN_TITLE = 'ניצחת!'
export const RESTART_LABEL = 'התחל מחדש'
export const EXIT_LABEL = 'סיים'

export function buildRetryCopy(limit: number = MAX_ATTEMPTS_PER_LEVEL): string {
  return `אסוף כמה שיותר חתיכות קקי במסגרת הזמן שניתנה לך על מנת לסיים כמה שיותר שלבים. לכל שלב יש עד ${limit} ניסיונות בסך הכול.`
}
