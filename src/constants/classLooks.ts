import { fabricHex } from './fabric'
import { GRADUATION_YEAR } from './graduation'
import { EMBLEM_3D } from './ribbonLayout'
import type { RibbonState } from './ribbonRules'

export interface ClassLook {
  label: string
  /** Name on the sample, so it is seen that every ribbon has its own */
  name: string
  /** Colours of the small sample */
  ribbon: string
  inscription: string
  design: Partial<RibbonState>
}

const mainText = `Випуск ${GRADUATION_YEAR}`
const WHITE = '#ffffff'
const GOLD = '#dcc283'

/** Ready designs for a whole class. The constructor can open every one of them. An emblem is its number in the admin panel */
export const CLASS_LOOKS: ClassLook[] = [
  {
    // The rules of the constructor for 3D print: this inscription, gold letters, its own emblem
    label: 'Синя стрічка, золотий 3Д напис',
    name: 'Марія Іваненко',
    ribbon: fabricHex('blue'),
    inscription: GOLD,
    design: { mainText: `Випускник ${GRADUATION_YEAR}`, printType: '3d', color: 'blue', textColor: 'gold', extraTextColor: 'white', font: 'classic', emblemKey: EMBLEM_3D },
  },
  {
    label: 'Бордова стрічка, золотий напис',
    name: 'Максим Коваленко',
    ribbon: fabricHex('burgundy'),
    inscription: GOLD,
    design: { mainText, color: 'burgundy', textColor: 'gold', extraTextColor: 'yellow', font: 'italic', emblemKey: 12 },
  },
  {
    label: 'Червона стрічка, білий напис',
    name: 'Вікторія Шевченко',
    ribbon: fabricHex('red'),
    inscription: WHITE,
    design: { mainText, color: 'red', textColor: 'white', extraTextColor: 'white', font: 'print', emblemKey: 7 },
  },
  {
    label: 'Синя стрічка, білий напис',
    name: 'Андрій Мельник',
    ribbon: fabricHex('blue'),
    inscription: WHITE,
    design: { mainText, color: 'blue', textColor: 'white', extraTextColor: 'white', font: 'classic', emblemKey: 11 },
  },
]
