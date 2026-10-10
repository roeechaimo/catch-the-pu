import { STRIKE_LIMIT } from './store/level-config'

export const LOADING_TITLE = 'תפוס את הקקי'
export const INFO_CTA = 'התחל'
export const LEVELS_MARKER = 'אתה כאן'
export const PRE_GAME_COPY = 'יאלה מתחילים'
export const SUCCESS_TITLE = 'הצלחה'
export const FAILURE_TITLE = 'נפסלת'
export const LOSS_TITLE = 'הפסדת'
export const WIN_TITLE = 'ניצחת!'
export const RESTART_LABEL = 'התחל מחדש'
export const EXIT_LABEL = 'סיים'

export function buildRetryCopy(limit: number = STRIKE_LIMIT): string {
  return `אסוף כמה שיותר חתיכות קקי במסגרת הזמן שניתנה לך על מנת לסיים כמה שיותר שלבים. אם לא הצלחת לסיים שלב, תוכל להמשיך לנסות עד ${limit} פעמים`
}
