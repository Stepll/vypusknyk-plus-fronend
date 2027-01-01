import type { RibbonColor } from '../types/product'
import type { OrderItemPayload } from './orders'

/** One characteristic, for example «Ширина»: «10 см» */
export interface ProductAttribute {
  name: string
  value: string
}

/** A part of a photo. All numbers are shares of the photo, from 0 to 1 */
export interface PreviewCrop {
  x: number
  y: number
  width: number
  height: number
}

/** How many products of one kind there are */
export interface ProductFacet {
  categoryId: number
  subcategoryId?: number
  color?: RibbonColor
  isNew: boolean
  count: number
}

/** «out_of_stock» keeps the page of the product, but it can't be ordered */
export type ProductAvailability = 'in_stock' | 'made_to_order' | 'out_of_stock'

/** A separate product that a buyer can switch to, for example the same ribbon in another colour */
export interface ProductVariant {
  id: number
  name: string
  color?: RibbonColor
  imageUrl?: string
  availability: ProductAvailability
  /** Only the characteristics that differ, for example «Напис» and «Колір» */
  values: Record<string, string>
}

/** What changes on a card when it shows another variant */
export type VariantPreview = Pick<ProductResponse, 'id' | 'name' | 'description' | 'color' | 'imageUrl' | 'previewWide' | 'previewCrop'>

export interface ProductResponse {
  id: number
  name: string
  categoryId: number
  categoryName: string
  subcategoryId?: number
  subcategoryName?: string
  color?: RibbonColor
  price: number
  minOrder: number
  popular: boolean
  isNew: boolean
  description: string
  tags: string[]
  attributes: ProductAttribute[]
  imageUrl?: string
  /** A card for the whole row of the catalog instead of a usual tile */
  previewWide?: boolean
  /** The part of the main photo to show in lists. Without it the whole photo */
  previewCrop?: PreviewCrop
  /** All photos, the main one first. Lists do not have them */
  images?: string[]
  /** The shop's own code */
  sku?: string
  /** An older server does not send it */
  availability?: ProductAvailability
  /** What to switch to, with this product among them. Lists do not have them */
  variants?: ProductVariant[]
  /** In lists one product stands for all its variants: how many there are, with this one */
  variantCount?: number
  /** Empty when a buyer chooses not the colour but a picture */
  variantColors?: RibbonColor[]
  /** The lowest price among them */
  variantPriceFrom?: number
  /** The other variants that the card shows in turn. They have a photo and fit the shape of the card */
  variantPreviews?: VariantPreview[]
  /** Whether names can be printed on it */
  takesNames: boolean
}

export interface ProductCategoryResponse {
  id: number
  name: string
  order: number
  subcategories: ProductSubcategoryResponse[]
}

export interface ProductSubcategoryResponse {
  id: number
  categoryId: number
  name: string
  order: number
}

export interface PagedResponse<T> {
  items: T[]
  total: number
  page: number
  pageSize: number
}

export interface OrderItemResponse {
  name: string
  qty: number
  price: number
}

export interface OrderDeliveryResponse {
  method: string
  city?: string
  warehouse?: string
  postalCode?: string
  trackingNumber?: string | null
  trackingStatus?: string | null
}

export interface OrderRecipientResponse {
  fullName: string
  phone: string
}

export interface OrderResponse {
  id: number
  orderNumber: string
  date: string
  status: string
  items: OrderItemResponse[]
  total: number
  delivery: OrderDeliveryResponse
  recipient: OrderRecipientResponse
  payment: string
  paymentName: string
  /** What must be paid before production; 0 for cash on delivery */
  requiredPrepayment: number
  paidAmount: number
  freeDelivery: boolean
  comment?: string
  /** The items as they will be made, with all names. Only in the answer about one order of an account */
  contents?: OrderItemPayload[]
}

export interface DeliveryCheckoutField {
  key: string
  label: string
  type: 'input' | 'select'
  required: boolean
  isEnabled: boolean
  optionsJson: string
}

export interface DeliveryMethodResponse {
  id: number
  name: string
  slug: string
  isEnabled: boolean
  settings: string
  checkoutFields: DeliveryCheckoutField[]
}

export interface RibbonFontResponse {
  id: number
  name: string
  slug: string
  fontFamily: string
  importUrl: string | null
  isActive: boolean
  sortOrder: number
}

export interface RibbonPrintColorResponse {
  id: number
  name: string
  slug: string
  hex: string
  priceModifier: number
  isForMainText: boolean
  isForExtraText: boolean
  isActive: boolean
  sortOrder: number
}

export interface BadgeTextColorResponse {
  id: number
  name: string
  hex: string
  priceModifier: number
  isActive: boolean
  sortOrder: number
}

export interface BadgeFontResponse {
  id: number
  name: string
  slug: string
  fontFamily: string
  priceModifier: number
  isActive: boolean
  sortOrder: number
}

export interface BadgeTextSizeResponse {
  id: number
  label: string
  value: number
  isActive: boolean
  sortOrder: number
}

export interface BadgeImageResponse {
  id: number
  name: string
  imageUrl: string | null
  isActive: boolean
  sortOrder: number
}

export interface BadgeSizeResponse {
  id: number
  name: string
  diameter: number
  priceModifier: number
  isActive: boolean
  sortOrder: number
}

export interface RibbonMaterialResponse {
  id: number
  name: string
  slug: string
  priceModifier: number
  isActive: boolean
  sortOrder: number
}

export interface RibbonEmblemResponse {
  id: number
  name: string
  slug: string
  svgUrlLeft: string | null
  svgUrlRight: string | null
  isActive: boolean
  sortOrder: number
}

export interface RibbonPrintTypeResponse {
  id: number
  name: string
  slug: string
  priceModifier: number
  isActive: boolean
  sortOrder: number
}

export interface RibbonColorResponse {
  id: number
  name: string
  slug: string
  hex: string
  secondaryHex: string | null
  priceModifier: number
  isActive: boolean
  sortOrder: number
}

export interface OrderStatusResponse {
  id: number
  name: string
  color: string
  sortOrder: number
  isFinal: boolean
  isActive: boolean
}

export interface PaymentMethodResponse {
  id: number
  name: string
  slug: string
  isEnabled: boolean
}

export interface DesignResponse {
  id: number
  designName: string
  savedAt: string
  state: unknown
}

export interface BadgeDesignResponse {
  id: number
  designName: string
  savedAt: string
  state: unknown
}

export interface CertificateDesignResponse {
  id: number
  designName: string
  savedAt: string
  state: unknown
}

export interface CertificateZoneRect { x: number; y: number; width: number; height: number }

export type CertificateZoneKey =
  | 'title' | 'name' | 'bodyText' | 'organization' | 'year'
  | 'signerName' | 'signerTitle'
  | 'signer2Name' | 'signer2Title'
  | 'additionalText'

export type CertificateOrientationLayout = Record<CertificateZoneKey, CertificateZoneRect>

export interface CertificateLayoutConfig {
  portrait: CertificateOrientationLayout
  landscape: CertificateOrientationLayout
}

export interface CertificateTemplateResponse {
  id: number
  name: string
  slug: string
  imageUrl: string | null
  priceModifier: number
  isActive: boolean
  sortOrder: number
  nativeOrientation: 'portrait' | 'landscape'
  hasSecondSigner: boolean
  hasAdditionalText: boolean
  layoutJson: string | null
}

export interface CertificatePaperTypeResponse {
  id: number
  name: string
  slug: string
  priceModifier: number
  isActive: boolean
  sortOrder: number
}

export interface CertificateFontResponse {
  id: number
  name: string
  slug: string
  fontFamily: string
  priceModifier: number
  isActive: boolean
  sortOrder: number
}

export interface ConstructorIncompatibilityResponse {
  id: number
  typeA: string
  slugA: string
  typeB: string
  isWarning: boolean
  message: string | null
  slugsB: string[]
}

export interface ConstructorForcedTextResponse {
  id: number
  triggerType: string
  triggerSlug: string
  targetField: string
  message: string | null
  values: string[]
}

export interface ConstructorRulesResponse {
  incompatibilities: ConstructorIncompatibilityResponse[]
  forcedTexts: ConstructorForcedTextResponse[]
}
