import { GRADUATION_YEAR } from './graduation'
import type { RibbonState } from './ribbonRules'

const mainText = `Випуск ${GRADUATION_YEAR}`

/** Ready designs for a whole class. The constructor can open every one of them */
export const CLASS_LOOKS: { label: string; ribbon: string; inscription: string; design: Partial<RibbonState> }[] = [
  {
    label: 'Синя стрічка, білий напис',
    ribbon: '#1d4ed8',
    inscription: '#e8e8e8',
    design: { mainText, color: 'blue', textColor: 'white', extraTextColor: 'white', font: 'classic', emblemKey: 0 },
  },
  {
    label: 'Бордова стрічка, золотий напис',
    ribbon: '#7f1d1d',
    inscription: '#c9a84c',
    design: { mainText, color: 'burgundy', textColor: 'gold', extraTextColor: 'yellow', font: 'italic', emblemKey: 1 },
  },
  {
    label: 'Червона стрічка, білий напис',
    ribbon: '#dc2626',
    inscription: '#e8e8e8',
    design: { mainText, color: 'red', textColor: 'white', extraTextColor: 'white', font: 'print', emblemKey: 2 },
  },
  {
    label: 'Синя стрічка, золотий напис',
    ribbon: '#1d4ed8',
    inscription: '#c9a84c',
    design: { mainText, color: 'blue', textColor: 'gold', extraTextColor: 'yellow', font: 'classic', emblemKey: 4 },
  },
]
