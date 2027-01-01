import { useState, useEffect, useRef, type CSSProperties } from 'react'
import { Button, Input, Slider } from 'antd'
import { UploadOutlined } from '@ant-design/icons'
import { observer } from 'mobx-react-lite'
import Choice, { Choices } from '../../components/form/Choice'
import ConstructorHead from '../../components/constructor/ConstructorHead'
import ConstructorTotal from '../../components/constructor/ConstructorTotal'
import ConstructorWork from '../../components/constructor/ConstructorWork'
import Field from '../../components/form/Field'
import Section from '../../components/ui/Section'
import BadgeEditorPreview from '../../components/ui/BadgeEditorPreview'
import BuyBar from '../../components/ui/BuyBar'
import { MatRuler } from '../../components/ui/CuttingMat'
import NamesTextarea from '../../components/ui/NamesTextarea'
import PeakSeasonBanner from '../../components/ui/PeakSeasonBanner'
import { useRootStore } from '../../stores/RootStore'
import {
  BadgeState,
  DEFAULT_BADGE_STATE,
  BADGE_BASE_PRICE,
  BADGE_NAMED_EXTRA,
} from '../../constants/badgeData'
import { getBadgeSizes } from '../../api/badge-sizes'
import { getBadgeImages } from '../../api/badge-images'
import { getBadgeTextColors } from '../../api/badge-text-colors'
import { getBadgeFonts } from '../../api/badge-fonts'
import { getBadgeTextSizes } from '../../api/badge-text-sizes'
import type { BadgeSizeResponse, BadgeImageResponse, BadgeTextColorResponse, BadgeFontResponse, BadgeTextSizeResponse } from '../../api/types'
import { plural } from '../../utils/plural'
import { countStep } from '../../utils/channel'
import { GRADUATION_YEAR } from '../../constants/graduation'
import { preparePhoto } from '../../utils/photo'
import { splitNames } from '../../utils/names'
import './BadgeConstructor.css'

interface BadgeNames {
  names: string
  /** Which of the inscriptions a name replaces */
  textPosition: 'top' | 'bottom'
}

const BadgeConstructor = observer(function BadgeConstructor() {
  useEffect(() => countStep('product'), [])
  const { cart, toast, auth, settings } = useRootStore()

  const [designName, setDesignName]   = useState('Мій значок')
  const [form, setForm]               = useState<BadgeState>(DEFAULT_BADGE_STATE)
  const [namesData, setNamesData]     = useState<BadgeNames>({ names: '', textPosition: 'top' })
  const [manualQty, setManualQty]     = useState(1)
  const [previewNameIdx, setPreviewNameIdx] = useState(0)
  const [activePresetId, setActivePresetId] = useState<number | null>(null)

  const [sizes, setSizes]               = useState<BadgeSizeResponse[]>([])
  const [presetImages, setPresetImages] = useState<BadgeImageResponse[]>([])
  const [textColors, setTextColors]     = useState<BadgeTextColorResponse[]>([])
  const [fonts, setFonts]               = useState<BadgeFontResponse[]>([])
  const [textSizes, setTextSizes]       = useState<BadgeTextSizeResponse[]>([])

  const fileInputRef = useRef<HTMLInputElement>(null)
  const orderBtnRef = useRef<HTMLButtonElement>(null)
  const loadedFromDesign = useRef(false)

  useEffect(() => {
    const pending = auth.consumePendingBadgeDesign()
    if (pending) {
      loadedFromDesign.current = true
      setDesignName(pending.designName)
      setForm(pending.state)
    }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    getBadgeSizes().then(data => {
      setSizes(data)
      if (data.length > 0 && !loadedFromDesign.current) setForm(prev => ({ ...prev, sizeId: data[0].id }))
    })

    getBadgeImages().then(setPresetImages)

    getBadgeTextColors().then(data => {
      setTextColors(data)
      if (data.length > 0 && !loadedFromDesign.current) setForm(prev => ({ ...prev, textColorId: data[0].id }))
    })

    getBadgeFonts().then(data => {
      setFonts(data)
      if (data.length > 0 && !loadedFromDesign.current) setForm(prev => ({ ...prev, fontSlug: data[0].slug }))
    })

    getBadgeTextSizes().then(data => {
      setTextSizes(data)
      if (data.length > 0 && !loadedFromDesign.current) setForm(prev => ({ ...prev, fontSize: data[0].value }))
    })
  }, [])

  function update(patch: Partial<BadgeState>) {
    setForm(prev => ({ ...prev, ...patch }))
  }

  // Cycle through names in preview
  const namesList = splitNames(namesData.names)
  useEffect(() => {
    if (namesList.length === 0) { setPreviewNameIdx(0); return }
    const t = setInterval(() => {
      setPreviewNameIdx(i => (i + 1) % namesList.length)
    }, 2000)
    return () => clearInterval(t)
  }, [namesList.length])

  const previewName = namesList.length > 0 ? namesList[previewNameIdx] : ''

  // Derived
  const namedCount  = namesList.length
  const sizeOption  = sizes.find(s => s.id === form.sizeId) ?? sizes[0]
  const colorOption = textColors.find(c => c.id === form.textColorId) ?? textColors[0]
  const fontOption  = fonts.find(f => f.slug === form.fontSlug) ?? fonts[0]

  const pricePerUnit = BADGE_BASE_PRICE + (sizeOption?.priceModifier ?? 0) + (colorOption?.priceModifier ?? 0) + (namedCount > 0 ? BADGE_NAMED_EXTRA : 0)
  const minQty       = Math.max(namedCount, 1)
  const qty          = Math.max(manualQty, minQty)
  const total        = pricePerUnit * qty

  // Photo upload
  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    try {
      const photoUrl = await preparePhoto(file)
      setActivePresetId(null)
      update({ photoUrl, photoTransform: { scale: 1, x: 0, y: 0, rotation: 0 } })
    } catch {
      toast.show('Не вдалося відкрити фото. Оберіть файл JPG, PNG або WebP')
    }
  }

  function handleSelectPreset(img: BadgeImageResponse) {
    if (!img.imageUrl) return
    setActivePresetId(img.id)
    update({
      photoUrl: img.imageUrl,
      photoTransform: { scale: 1, x: 0, y: 0, rotation: 0 },
    })
  }

  function handleSave() {
    if (!auth.isLoggedIn) return
    auth.saveBadgeDesign(designName, form)
    toast.show(`Дизайн "${designName}" збережено`)
  }

  function handleAddToCart() {
    cart.addItem({
      productId: null,
      productName: `Значок: ${designName}`,
      productCategory: 'badge',
      basePrice: pricePerUnit,
      qty,
      namesData: null,
      badgeCustomization: {
        sizeId: sizeOption?.id ?? form.sizeId,
        sizeLabel: sizeOption?.name ?? '',
        topText: form.topText,
        bottomText: form.bottomText,
        photoUrl: form.photoUrl,
        photoTransform: form.photoTransform,
        textColorId: colorOption?.id ?? form.textColorId,
        textColorHex: colorOption?.hex ?? '#000000',
        fontSize: form.fontSize,
        fontSlug: form.fontSlug,
        comment: form.comment,
        designName,
        namesCount: namedCount,
        names: namesList,
        namesTextPosition: namesData.textPosition,
      },
    })
    toast.show(`${qty} ${plural(qty, ['значок', 'значки', 'значків'])} додано до кошика`)
  }

  const preview = (
    <div className="bc-mat mat" style={{ '--diameter': sizeOption?.diameter ?? 56 } as CSSProperties}>
      <MatRuler />
      <div className="bc-mat__field">
        <BadgeEditorPreview
          photoUrl={form.photoUrl}
          photoTransform={form.photoTransform}
          topText={form.topText}
          bottomText={form.bottomText}
          textColor={colorOption?.hex ?? '#1a1a2e'}
          fontSize={form.fontSize}
          fontFamily={fontOption?.fontFamily ?? 'Arial, sans-serif'}
          onTransformChange={t => update({ photoTransform: t })}
          previewName={previewName}
          namePosition={namesData.textPosition}
        />
      </div>
      <p>{form.photoUrl ? 'Перетягніть фото, щоб обрати потрібну частину' : 'Поділки в міліметрах'}</p>
    </div>
  )

  const totalRow = (
    <ConstructorTotal
      narrow
      qtyLabel="Кількість значків"
      qty={qty}
      minQty={minQty}
      onQty={setManualQty}
      total={total}
      onBuy={handleAddToCart}
      buttonRef={orderBtnRef}
    >
      <p>
        {qty} по {pricePerUnit} грн.{' '}
        {namedCount > 0
          ? `Ціна з іменами, їх вписано ${namedCount}.`
          : `З іменами по ${pricePerUnit + BADGE_NAMED_EXTRA} грн: впишіть їх у список.`}
      </p>
    </ConstructorTotal>
  )

  return (
    <div className="cons-page">
      <PeakSeasonBanner />
      <ConstructorHead
        title="Дизайн значка"
        current="Значок"
        designName={designName}
        onRename={setDesignName}
        onSave={handleSave}
      />

      <ConstructorWork preview={preview} total={totalRow}>
        <Section title="Фото і розмір">
          <Field label="Фото">
            <input ref={fileInputRef} type="file" accept="image/*" onChange={handleFileChange} hidden />
            <div className="form-choices">
              <Button size="large" icon={<UploadOutlined />} onClick={() => fileInputRef.current?.click()}>
                {form.photoUrl ? 'Замінити фото' : 'Завантажити фото'}
              </Button>
              {form.photoUrl && (
                <Button
                  size="large"
                  danger
                  onClick={() => { setActivePresetId(null); update({ photoUrl: null, photoTransform: { scale: 1, x: 0, y: 0, rotation: 0 } }) }}
                >
                  Видалити
                </Button>
              )}
            </div>
            {!form.photoUrl && <p className="form-note">JPG, PNG або WebP</p>}
          </Field>

          {presetImages.some(img => img.imageUrl) && (
            <Field label="Або готове фото">
              <Choices>
                {presetImages.filter(img => img.imageUrl).map(img => (
                  <button
                    key={img.id}
                    type="button"
                    className="bc-preset"
                    aria-pressed={activePresetId === img.id}
                    aria-label={img.name}
                    title={img.name}
                    onClick={() => handleSelectPreset(img)}
                  >
                    <img src={img.imageUrl!} alt="" />
                  </button>
                ))}
              </Choices>
            </Field>
          )}

          {form.photoUrl && (
            <>
              <Field label={`Масштаб ${Math.round(form.photoTransform.scale * 100)}%`} half>
                <Slider
                  ariaLabelForHandle="Масштаб фото"
                  min={0.3}
                  max={4}
                  step={0.05}
                  value={form.photoTransform.scale}
                  tooltip={{ formatter: null }}
                  onChange={v => update({ photoTransform: { ...form.photoTransform, scale: v } })}
                />
              </Field>
              <Field label={`Обертання ${form.photoTransform.rotation}°`} half>
                <Slider
                  ariaLabelForHandle="Обертання фото"
                  min={0}
                  max={360}
                  value={form.photoTransform.rotation}
                  tooltip={{ formatter: null }}
                  onChange={v => update({ photoTransform: { ...form.photoTransform, rotation: v } })}
                />
              </Field>
            </>
          )}

          <Field label="Розмір">
            <Choices>
              {sizes.map(s => (
                <Choice key={s.id} kind="chip" active={form.sizeId === s.id} onClick={() => update({ sizeId: s.id })}>
                  {s.name}{s.priceModifier > 0 && `, +${s.priceModifier} грн`}
                </Choice>
              ))}
            </Choices>
          </Field>
        </Section>

        <Section title="Написи">
          <Field label="Напис зверху" htmlFor="bc-top">
            <Input
              id="bc-top"
              size="large"
              value={form.topText}
              onChange={e => update({ topText: e.target.value })}
              placeholder={`Наприклад: Випускник ${GRADUATION_YEAR}`}
              maxLength={settings.getNumber('badge_max_top_text_length', 50)}
              showCount
            />
          </Field>
          <Field label="Напис знизу" htmlFor="bc-bottom">
            <Input
              id="bc-bottom"
              size="large"
              value={form.bottomText}
              onChange={e => update({ bottomText: e.target.value })}
              placeholder="Наприклад: ЗОШ №5"
              maxLength={settings.getNumber('badge_max_bottom_text_length', 50)}
              showCount
            />
          </Field>

          {textColors.length > 0 && (
            <Field label="Колір" half>
              <Choices colors>
                {textColors.map(c => (
                  <Choice
                    key={c.id}
                    kind="color"
                    label={`${c.name}${c.priceModifier > 0 ? `, +${c.priceModifier} грн` : ''}`}
                    active={form.textColorId === c.id}
                    onClick={() => update({ textColorId: c.id })}
                  >
                    <span style={{ background: c.hex }} />
                  </Choice>
                ))}
              </Choices>
            </Field>
          )}
          {textSizes.length > 0 && (
            <Field label="Розмір літер" half>
              <Choices>
                {textSizes.map(s => (
                  <Choice key={s.value} kind="chip" active={form.fontSize === s.value} onClick={() => update({ fontSize: s.value })}>
                    {s.label}
                  </Choice>
                ))}
              </Choices>
            </Field>
          )}
          {fonts.length > 0 && (
            <Field label="Шрифт">
              <Choices>
                {fonts.map(f => (
                  <Choice
                    key={f.slug}
                    kind="chip"
                    style={{ fontFamily: f.fontFamily }}
                    active={form.fontSlug === f.slug}
                    onClick={() => update({ fontSlug: f.slug })}
                  >
                    {f.name}
                  </Choice>
                ))}
              </Choices>
            </Field>
          )}
        </Section>

        <Section title="Іменні значки">
          <Field label="Кожне ім'я з нового рядка" htmlFor="bc-names">
            <NamesTextarea
              id="bc-names"
              value={namesData.names}
              onChange={names => setNamesData(prev => ({ ...prev, names }))}
              placeholder={'Іваненко Марія\nПетренко Олена\nКоваленко Андрій'}
            />
          </Field>
          <Field label="Ім'я на значку">
            <Choices>
              <Choice kind="chip" active={namesData.textPosition === 'top'} onClick={() => setNamesData(prev => ({ ...prev, textPosition: 'top' }))}>
                Замість напису зверху
              </Choice>
              <Choice kind="chip" active={namesData.textPosition === 'bottom'} onClick={() => setNamesData(prev => ({ ...prev, textPosition: 'bottom' }))}>
                Замість напису знизу
              </Choice>
            </Choices>
          </Field>
          <Field label="Коментар" htmlFor="bc-comment">
            <Input.TextArea
              id="bc-comment"
              value={form.comment}
              onChange={e => update({ comment: e.target.value })}
              placeholder="Уточнення до замовлення"
              autoSize={{ minRows: 2, maxRows: 4 }}
            />
          </Field>
        </Section>
      </ConstructorWork>

      <BuyBar
        button={orderBtnRef}
        sum={total}
        note={`${qty} ${plural(qty, ['значок', 'значки', 'значків'])}`}
        onBuy={handleAddToCart}
      />
    </div>
  )
})

export default BadgeConstructor
