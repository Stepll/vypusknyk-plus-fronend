import { useState, useEffect, useEffectEvent, useRef } from 'react'
import { useLocation } from 'react-router-dom'
import { Input, Tooltip, Select } from 'antd'
import { observer } from 'mobx-react-lite'
import Choice, { Choices, type OptionStatus } from '../../components/form/Choice'
import ConstructorHead from '../../components/constructor/ConstructorHead'
import ConstructorTotal from '../../components/constructor/ConstructorTotal'
import Field from '../../components/form/Field'
import Section from '../../components/ui/Section'
import BuyBar from '../../components/ui/BuyBar'
import CuttingMat from '../../components/ui/CuttingMat'
import MeasuringTape from '../../components/ui/MeasuringTape'
import PeakSeasonBanner from '../../components/ui/PeakSeasonBanner'
import NamesFields from '../../components/ui/NamesFields'
import { countNames, splitNames, type NamesData } from '../../utils/names'
import { plural } from '../../utils/plural'
import { countStep } from '../../utils/channel'
import { isDeliveryFree } from '../../utils/shopTerms'
import { fabricHex, fabricSample } from '../../constants/fabric'
import { designedRibbonTiers, nextTierHint, tierFor, tiersAfter, togetherNote } from '../../constants/ribbonPrice'
import { ribbonsOf } from '../../stores/CartStore'
import { useRootStore } from '../../stores/RootStore'
import RibbonEditorPreview, { EmblemIcon } from '../../components/ui/RibbonEditorPreview'
import {
  RibbonState,
  DEFAULT_RIBBON_STATE,
  RIBBON_COLORS as FALLBACK_COLORS,
  PRINT_TYPES,
  MATERIALS,
  FONTS,
} from '../../constants/ribbonRules'
import { getRibbonColors } from '../../api/ribbon-colors'
import { getRibbonMaterials } from '../../api/ribbon-materials'
import { getRibbonPrintColors } from '../../api/ribbon-print-colors'
import { getRibbonFonts } from '../../api/ribbon-fonts'
import { loadFonts } from '../../utils/loadFonts'
import { getRibbonPrintTypes } from '../../api/ribbon-print-types'
import { getRibbonEmblems } from '../../api/ribbon-emblems'
import { getConstructorRules } from '../../api/constructor-rules'
import type { RibbonColorResponse, RibbonMaterialResponse, RibbonPrintColorResponse, RibbonFontResponse, RibbonPrintTypeResponse, RibbonEmblemResponse, ConstructorRulesResponse } from '../../api/types'
import { GRADUATION_YEAR } from '../../constants/graduation'

const STATIC_COLORS: RibbonColorResponse[] = FALLBACK_COLORS.map((c, i) => ({
  id: i,
  name: c.label,
  slug: c.value,
  hex: c.hex,
  secondaryHex: (c as { flagStyle?: boolean }).flagStyle ? '#FFD700' : null,
  priceModifier: 0,
  isActive: true,
  sortOrder: i,
}))

const STATIC_MATERIALS: RibbonMaterialResponse[] = MATERIALS.map((m, i) => ({
  id: i,
  name: m.label,
  slug: m.value,
  priceModifier: 0,
  isActive: true,
  sortOrder: i,
}))

const STATIC_FONTS: RibbonFontResponse[] = FONTS.map((f, i) => ({
  id: i,
  name: f.label,
  slug: f.value,
  fontFamily: f.fontFamily,
  importUrl: null,
  isActive: true,
  sortOrder: i,
}))

const STATIC_PRINT_TYPES: RibbonPrintTypeResponse[] = PRINT_TYPES.map((p, i) => ({
  id: i,
  name: p.label,
  slug: p.value,
  priceModifier: 0,
  isActive: true,
  sortOrder: i,
}))

const STATIC_PRINT_COLORS: RibbonPrintColorResponse[] = [
  { id: 0, name: 'Білий',   slug: 'white',  hex: '#e8e8e8', priceModifier: 0, isForMainText: true,  isForExtraText: true,  isActive: true, sortOrder: 0 },
  { id: 1, name: 'Чорний',  slug: 'black',  hex: '#1a1a2e', priceModifier: 0, isForMainText: true,  isForExtraText: false, isActive: true, sortOrder: 1 },
  { id: 2, name: 'Золотий', slug: 'gold',   hex: '#c9a84c', priceModifier: 0, isForMainText: true,  isForExtraText: false, isActive: true, sortOrder: 2 },
  { id: 3, name: 'Жовтий',  slug: 'yellow', hex: '#FFD700', priceModifier: 0, isForMainText: false, isForExtraText: true,  isActive: true, sortOrder: 3 },
]
import './RibbonConstructor.css'

/** Names of emblems have «3Д» and «України» in them */
const lowerFirst = (name: string) => name.charAt(0).toLowerCase() + name.slice(1)

/** What the rules of the constructor are about */
const FIELD_NAMES = { printType: 'тип напису', material: 'матеріал', color: 'колір стрічки', textColor: 'колір напису', font: 'шрифт', emblem: 'емблема' }

const EMPTY_NAMES: NamesData = { school: '', groups: [{ className: '', names: '' }] }

const RibbonConstructor = observer(function RibbonConstructor() {
  useEffect(() => countStep('product'), [])
  const { cart, toast, auth, settings } = useRootStore()

  const [designName, setDesignName]   = useState('Мій дизайн стрічки')
  // The home page sends the number of pupils and the design its ribbon had
  const fromHome = useLocation().state as { qty?: number; design?: Partial<RibbonState> } | null
  const [form, setForm]               = useState<RibbonState>({ ...DEFAULT_RIBBON_STATE, ...fromHome?.design })
  const [namesData, setNamesData]     = useState<NamesData>(EMPTY_NAMES)
  const [manualQty, setManualQty]     = useState(fromHome?.qty ?? 1)
  const orderBtnRef = useRef<HTMLButtonElement>(null)
  const isSavedDesign = useRef(false)
  const [apiColors, setApiColors]           = useState<RibbonColorResponse[]>(STATIC_COLORS)
  const [apiMaterials, setApiMaterials]     = useState<RibbonMaterialResponse[]>(STATIC_MATERIALS)
  const [apiPrintTypes, setApiPrintTypes]   = useState<RibbonPrintTypeResponse[]>(STATIC_PRINT_TYPES)
  const [apiPrintColors, setApiPrintColors] = useState<RibbonPrintColorResponse[]>(STATIC_PRINT_COLORS)
  const [apiFonts, setApiFonts]             = useState<RibbonFontResponse[]>(STATIC_FONTS)
  const [apiEmblems, setApiEmblems]         = useState<RibbonEmblemResponse[]>([])
  const [rules, setRules]                   = useState<ConstructorRulesResponse>({ incompatibilities: [], forcedTexts: [] })
  const [loaded, setLoaded]                 = useState(false)

  useEffect(() => {
    Promise.allSettled([
      getRibbonColors().then(colors => { if (colors.length) setApiColors(colors) }),
      getRibbonMaterials().then(mats => { if (mats.length) setApiMaterials(mats) }),
      getRibbonPrintTypes().then(pts => { if (pts.length) setApiPrintTypes(pts) }),
      getRibbonEmblems().then(embs => { if (embs.length) setApiEmblems(embs) }),
      getConstructorRules().then(r => setRules(r)),
      getRibbonPrintColors().then(pcs => { if (pcs.length) setApiPrintColors(pcs) }),
      getRibbonFonts().then(fts => {
        if (!fts.length) return
        loadFonts(fts)
        setApiFonts(fts)
      }),
    ]).then(() => setLoaded(true))
  }, [])

  useEffect(() => {
    const pending = auth.consumePendingDesign()
    if (pending) {
      isSavedDesign.current = true
      setDesignName(pending.designName)
      setForm(pending.state)
      if (pending.state.classes?.length) {
        setNamesData({
          school: pending.state.school,
          groups: pending.state.classes.map(c => ({ className: c.className, names: c.names })),
        })
      }
    }
  }, [])

  const namedCount = countNames(namesData.groups)
  const allNames   = namesData.groups.flatMap(g => splitNames(g.names))
  const firstClass = namesData.groups[0]?.className?.trim() || undefined

  // ── Price calculation ──
  const tiers = designedRibbonTiers(settings, {
    material: form.material,
    printType: form.printType,
    extraText: Boolean(form.school.trim()) || Boolean(firstClass),
    modifiers: (apiMaterials.find(m => m.slug === form.material)?.priceModifier ?? 0)
      + (apiColors.find(c => c.slug === form.color)?.priceModifier ?? 0),
  })
  const inCart = ribbonsOf(form.material, cart.items)
  const minQty = Math.max(namedCount, 1)
  const qty = Math.max(manualQty, minQty)
  const price = tierFor(tiers, qty + inCart)
  const total = price.named * namedCount + price.plain * (qty - namedCount)
  const hint = nextTierHint(tiers, qty + inCart, namedCount > 0 ? 'named' : 'plain')

  function getFieldValue(state: RibbonState, fieldType: string): string | null {
    switch (fieldType) {
      case 'printType': return state.printType
      case 'material':  return state.material
      case 'font':      return state.font
      case 'textColor': return state.textColor
      case 'color':     return state.color
      case 'emblem':    return apiEmblems.find(e => e.sortOrder === state.emblemKey)?.slug ?? null
      default:          return null
    }
  }

  function getOptionsForType(type: string): string[] {
    switch (type) {
      case 'printType': return apiPrintTypes.map(x => x.slug)
      case 'material':  return apiMaterials.map(x => x.slug)
      case 'font':      return apiFonts.map(x => x.slug)
      case 'textColor': return apiPrintColors.filter(c => c.isForMainText).map(x => x.slug)
      case 'color':     return apiColors.map(x => x.slug)
      case 'emblem':    return apiEmblems.map(x => x.slug)
      default:          return []
    }
  }

  function applyField(state: RibbonState, type: string, slug: string): RibbonState {
    switch (type) {
      case 'printType': return { ...state, printType: slug as RibbonState['printType'] }
      case 'material':  return { ...state, material: slug as RibbonState['material'] }
      case 'font':      return { ...state, font: slug as RibbonState['font'] }
      case 'textColor': return { ...state, textColor: slug as RibbonState['textColor'] }
      case 'color':     return { ...state, color: slug as RibbonState['color'] }
      case 'emblem': {
        const e = apiEmblems.find(em => em.slug === slug)
        return e ? { ...state, emblemKey: e.sortOrder } : state
      }
      default: return state
    }
  }

  function getOptionStatus(type: string, slug: string): OptionStatus {
    // What cannot be made matters more than what will look bad
    for (const rule of [...rules.incompatibilities].sort((a, b) => Number(a.isWarning) - Number(b.isWarning))) {
      let matched = false
      if (rule.typeA === type && rule.slugA === slug) {
        const cur = getFieldValue(form, rule.typeB)
        if (cur !== null && rule.slugsB.includes(cur)) matched = true
      }
      if (rule.typeB === type && rule.slugsB.includes(slug)) {
        const cur = getFieldValue(form, rule.typeA)
        if (cur !== null && cur === rule.slugA) matched = true
      }
      if (matched) return { disabled: !rule.isWarning, warning: rule.isWarning, message: rule.message }
    }
    return { disabled: false, warning: false, message: null }
  }

  function applyForcedTexts(state: RibbonState): RibbonState {
    const ftRule = rules.forcedTexts.find(r =>
      r.targetField === 'mainText' && getFieldValue(state, r.triggerType) === r.triggerSlug
    )
    if (ftRule && ftRule.values.length > 0 && !ftRule.values.includes(state.mainText)) {
      return { ...state, mainText: ftRule.values[0] }
    }
    return state
  }

  function inConflict(state: RibbonState, rule: ConstructorRulesResponse['incompatibilities'][number]) {
    const b = getFieldValue(state, rule.typeB)
    return !rule.isWarning && getFieldValue(state, rule.typeA) === rule.slugA && b !== null && rule.slugsB.includes(b)
  }

  /** What the buyer has just chosen stays, the rest gives way. A change may break another rule, so it goes on until all are kept */
  function resolveConflicts(state: RibbonState, chosen?: string): RibbonState {
    const settled = new Set(chosen ? [chosen] : [])
    let next = state
    for (;;) {
      const rule = rules.incompatibilities.find(r => inConflict(next, r))
      if (!rule) return next
      const type = settled.has(rule.typeB) ? rule.typeA : rule.typeB
      if (settled.has(type)) return next
      settled.add(type)
      const broken = (slug: string, all: boolean) => rules.incompatibilities.some(r => {
        if (r.typeA !== type && r.typeB !== type) return false
        const other = r.typeA === type ? r.typeB : r.typeA
        return (all || settled.has(other)) && inConflict(applyField(next, type, slug), r)
      })
      const options = getOptionsForType(type)
      const fitting = options.find(o => !broken(o, true)) ?? options.find(o => !broken(o, false))
      if (!fitting) return next
      next = applyField(next, type, fitting)
    }
  }

  // A design made earlier may have what is no longer offered: a print type hidden for the season, a colour that 3D print does not have
  const repair = useEffectEvent(() => {
    const offered = Object.keys(FIELD_NAMES).reduce((state, type) => {
      const options = getOptionsForType(type)
      const now = getFieldValue(state, type)
      return !options.length || (now !== null && options.includes(now)) ? state : applyField(state, type, options[0])
    }, form)
    const repaired = applyForcedTexts(resolveConflicts(offered))
    setForm(repaired)
    const changed = Object.entries(FIELD_NAMES).filter(([type]) => getFieldValue(repaired, type) !== getFieldValue(form, type)).map(([, name]) => name)
    if (repaired.mainText !== form.mainText) changed.push('основний напис')
    if (isSavedDesign.current && changed.length) toast.show(`Такої стрічки вже немає, тому змінено: ${changed.join(', ')}`)
  })
  useEffect(() => { if (loaded) repair() }, [loaded])

  function update(patch: Partial<RibbonState>) {
    setForm(prev => applyForcedTexts({ ...prev, ...patch }))
  }

  function forceSelect(type: string, slug: string) {
    setForm(prev => applyForcedTexts(resolveConflicts(applyField({ ...prev }, type, slug), type)))
  }

  function handleSave() {
    const stateWithClasses = {
      ...form,
      classes: namesData.groups
        .filter(g => g.className.trim() !== '' || g.names.trim() !== '')
        .map(g => ({ className: g.className, names: g.names })),
    }
    auth.saveDesign(designName, stateWithClasses)
    toast.show(`Дизайн "${designName}" збережено`)
  }

  function handleAddToCart() {
    cart.addItem({
      productId: null,
      productName: `Стрічка: ${designName}`,
      productCategory: 'ribbon',
      productColor: undefined,
      basePrice: price.plain,
      tiers,
      qty,
      namesData: namedCount > 0 || firstClass ? namesData : null,
      ribbonCustomization: {
        mainText: form.mainText,
        school: form.school,
        comment: form.comment,
        printType: form.printType,
        color: form.color,
        material: form.material,
        textColor: form.textColor,
        extraTextColor: form.extraTextColor,
        font: form.font,
        emblemKey: form.emblemKey,
        designName,
      },
    })
    toast.show(`${qty} ${plural(qty, ['стрічку', 'стрічки', 'стрічок'])} додано до кошика`)
  }

  const color = apiColors.find(c => c.slug === form.color)
  const mainTextRule = rules.forcedTexts.find(r =>
    r.targetField === 'mainText' && getFieldValue(form, r.triggerType) === r.triggerSlug
  )
  const unnamed = qty - namedCount

  return (
    <div className="rc-page">
      <PeakSeasonBanner />

      <ConstructorHead
        onMat
        title="Дизайн стрічки"
        current="Стрічка"
        designName={designName}
        onRename={setDesignName}
        onSave={handleSave}
      />

      {/* Stays on the screen while the form scrolls */}
      <div className="rc-preview">
        <CuttingMat showHeight>
          <RibbonEditorPreview
            whole
            mainText={form.mainText}
            school={form.school || undefined}
            className={firstClass}
            names={allNames}
            color={form.color}
            fill={form.color === 'blue-yellow' ? undefined : fabricHex(form.color, color?.hex)}
            textColor={form.textColor}
            extraTextColor={form.extraTextColor}
            font={form.font}
            fontFamily={apiFonts.find(f => f.slug === form.font)?.fontFamily}
            emblemKey={form.emblemKey}
            emblems={apiEmblems.map(e => ({ sortOrder: e.sortOrder, svgUrlLeft: e.svgUrlLeft, svgUrlRight: e.svgUrlRight }))}
          />
        </CuttingMat>
      </div>

      <div className="rc-tape">
        <MeasuringTape
          value={qty}
          onChange={setManualQty}
          tiers={tiersAfter(tiers, inCart)}
          kind={namedCount > 0 ? 'named' : 'plain'}
        />
      </div>

      <div className="container">
        <ConstructorTotal
          qtyLabel="Кількість стрічок"
          qty={qty}
          minQty={minQty}
          onQty={setManualQty}
          total={total}
          onBuy={handleAddToCart}
          buttonRef={orderBtnRef}
        >
          <p>
            {namedCount > 0 && `З іменем: ${namedCount} по ${price.named} грн. `}
            {unnamed > 0 && `Без імені: ${unnamed} по ${price.plain} грн. `}
            {hint && `${hint}. `}
            {isDeliveryFree(total, settings) && 'Доставка безкоштовна.'}
          </p>
          {namedCount === 0 && <p>З іменем по {price.named} грн: впишіть імена у список класу.</p>}
          {inCart > 0 && <p>{togetherNote(inCart)}</p>}
        </ConstructorTotal>
      </div>

      <div className="container rc-layout">

        <Section title="Список класу">
          <NamesFields
            groups={namesData.groups}
            onChange={groups => setNamesData(prev => ({ ...prev, groups }))}
          />

          <Field label="Школа" htmlFor="rc-school">
            <Input
              id="rc-school"
              value={form.school}
              onChange={e => update({ school: e.target.value })}
              placeholder="Назва навчального закладу"
              size="large"
              maxLength={settings.getNumber('ribbon_max_school_length', 50)}
              showCount
            />
          </Field>

          <Field label="Колір імені, класу і школи">
            <Choices colors>
              {apiPrintColors.filter(c => c.isForExtraText).map(opt => (
                <Choice
                  key={opt.slug}
                  kind="color"
                  label={opt.name}
                  active={form.extraTextColor === opt.slug}
                  onClick={() => update({ extraTextColor: opt.slug as RibbonState['extraTextColor'] })}
                >
                  <span style={{ background: opt.hex }} />
                </Choice>
              ))}
            </Choices>
          </Field>

          <Field label="Коментар" htmlFor="rc-comment">
            <Input.TextArea
              id="rc-comment"
              value={form.comment}
              onChange={e => update({ comment: e.target.value })}
              placeholder="Наприклад: Саша, Женя, жіночого роду"
              autoSize={{ minRows: 2, maxRows: 4 }}
            />
          </Field>
          <p className="form-note">Випускник чи Випускниця визначимо за іменем під час виготовлення.</p>
        </Section>

        <Section title="Вигляд">

          <Field label="Основний напис" htmlFor="rc-main-text">
            {mainTextRule ? (
              <Tooltip title={mainTextRule.message ?? 'Доступні значення обмежені правилами'}>
                <Select
                  id="rc-main-text"
                  value={form.mainText}
                  options={mainTextRule.values.map(v => ({ value: v, label: v }))}
                  onChange={v => update({ mainText: v })}
                  size="large"
                  style={{ width: '100%' }}
                />
              </Tooltip>
            ) : (
              <Input
                id="rc-main-text"
                value={form.mainText}
                onChange={e => update({ mainText: e.target.value })}
                placeholder={`Випускник ${GRADUATION_YEAR}`}
                size="large"
                maxLength={settings.getNumber('ribbon_max_text_length', 30)}
                showCount
              />
            )}
          </Field>

          <Field label={`Колір стрічки: ${color?.name.toLowerCase() ?? ''}`}>
            <Choices colors>
              {apiColors.map(c => {
                const status = getOptionStatus('color', c.slug)
                return (
                  <Choice
                    key={c.slug}
                    kind="color"
                    label={c.name}
                    status={status}
                    active={form.color === c.slug}
                    onClick={() => status.disabled ? forceSelect('color', c.slug) : update({ color: c.slug as RibbonState['color'] })}
                  >
                    <span style={{ background: fabricSample(c.slug, c.hex, c.secondaryHex) }} />
                  </Choice>
                )
              })}
            </Choices>
          </Field>

          <Field label="Колір напису" half>
            <Choices colors>
              {apiPrintColors.filter(c => c.isForMainText).map(opt => {
                const status = getOptionStatus('textColor', opt.slug)
                return (
                  <Choice
                    key={opt.slug}
                    kind="color"
                    label={opt.name}
                    status={status}
                    active={form.textColor === opt.slug}
                    onClick={() => status.disabled ? forceSelect('textColor', opt.slug) : update({ textColor: opt.slug as RibbonState['textColor'] })}
                  >
                    <span style={{ background: opt.hex }} />
                  </Choice>
                )
              })}
            </Choices>
          </Field>

          <Field label="Шрифт" half>
            <Choices>
              {apiFonts.map(f => {
                const status = getOptionStatus('font', f.slug)
                return (
                  <Choice
                    key={f.slug}
                    kind="chip"
                    status={status}
                    active={form.font === f.slug}
                    style={{ fontFamily: f.fontFamily, fontStyle: 'italic', fontSynthesis: 'none' }}
                    onClick={() => status.disabled ? forceSelect('font', f.slug) : update({ font: f.slug as RibbonState['font'] })}
                  >
                    {f.name}
                  </Choice>
                )
              })}
            </Choices>
          </Field>

          <Field label={`Емблема: ${lowerFirst(apiEmblems.find(e => e.sortOrder === form.emblemKey)?.name ?? '')}`}>
            <Choices>
              {apiEmblems.map(e => {
                const status = getOptionStatus('emblem', e.slug)
                return (
                  <Choice
                    key={e.sortOrder}
                    kind="emblem"
                    label={e.name}
                    status={status}
                    active={form.emblemKey === e.sortOrder}
                    onClick={() => status.disabled ? forceSelect('emblem', e.slug) : update({ emblemKey: e.sortOrder })}
                  >
                    <EmblemIcon emblemKey={e.sortOrder} svgUrl={e.svgUrlLeft} />
                  </Choice>
                )
              })}
            </Choices>
          </Field>

          <Field label="Матеріал" half>
            <Choices>
              {apiMaterials.map(m => {
                const status = getOptionStatus('material', m.slug)
                return (
                  <Choice
                    key={m.slug}
                    kind="chip"
                    status={status}
                    active={form.material === m.slug}
                    onClick={() => status.disabled ? forceSelect('material', m.slug) : update({ material: m.slug as RibbonState['material'] })}
                  >
                    {m.name}
                  </Choice>
                )
              })}
            </Choices>
          </Field>

          <Field label="Тип напису" half>
            <Choices>
              {apiPrintTypes.map(opt => {
                const status = getOptionStatus('printType', opt.slug)
                return (
                  <Choice
                    key={opt.slug}
                    kind="chip"
                    status={status}
                    active={form.printType === opt.slug}
                    onClick={() => status.disabled ? forceSelect('printType', opt.slug) : update({ printType: opt.slug as RibbonState['printType'] })}
                  >
                    {opt.name}
                  </Choice>
                )
              })}
            </Choices>
          </Field>
          <p className="form-note">Справжня стрічка може трохи відрізнятися від малюнка.</p>
        </Section>

      </div>

      <BuyBar
        button={orderBtnRef}
        sum={total}
        note={`${qty} ${plural(qty, ['стрічка', 'стрічки', 'стрічок'])}`}
        onBuy={handleAddToCart}
      />
    </div>
  )
})

export default RibbonConstructor
