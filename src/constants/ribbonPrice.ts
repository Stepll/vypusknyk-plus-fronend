import { NAMED_PRICE_EXTRA } from '../stores/CartStore'

/** Ribbon with the main inscription only, in hryvnias */
export const RIBBON_BASE_PRICE = 50
/** Name, class or school on the ribbon */
export const SECONDARY_TEXT_PRICE = 20

/** The cheapest ribbon with a name. Colour, material and 3D print can add to it */
export const NAMED_RIBBON_FROM = RIBBON_BASE_PRICE + SECONDARY_TEXT_PRICE + NAMED_PRICE_EXTRA
