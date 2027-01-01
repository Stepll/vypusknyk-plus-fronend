/**
 * Proportions of a printed ribbon. Every ribbon on the site is drawn from these numbers, so the
 * main inscription always leads and the name, class and school stay about three times smaller.
 * Units: the ribbon is RIBBON_H high.
 */
export const RIBBON_H = 140
/** Font size of the main inscription */
export const MAIN_FONT = 78
/** Font size of the name, class and school */
export const SUB_FONT = 24
/** The emblem is drawn in a 48x52 field and scaled by this number */
export const EMBLEM_SCALE = 1.7
export const EMBLEM_GAP = 14
export const EMBLEM_FIELD = { w: 48, h: 52 }
/** Number of the bell with flowers: ribbons drawn without a design of their own have it, and the constructor begins with it */
export const DEFAULT_EMBLEM = 6
/** Number of the only emblem that 3D print has: rhombuses and a bell before the inscription, embroidery after it. Both are wider than other emblems */
export const EMBLEM_3D = 5
export const EMBLEM_3D_LEFT = { w: 94, h: 62 }
export const EMBLEM_3D_RIGHT = { w: 90.5, h: 65 }

/** Baselines from the top edge of the ribbon */
export const NAME_Y = 38
export const MAIN_Y = 96
export const MAIN_Y_WITH_NAME = 100
export const BOTTOM_Y = 126
