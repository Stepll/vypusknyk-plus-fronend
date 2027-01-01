import { useState, useEffect, useRef } from 'react'
import { Input } from 'antd'
import { observer } from 'mobx-react-lite'
import Choice, { Choices } from '../../components/form/Choice'
import ConstructorHead from '../../components/constructor/ConstructorHead'
import ConstructorTotal from '../../components/constructor/ConstructorTotal'
import ConstructorWork from '../../components/constructor/ConstructorWork'
import Field from '../../components/form/Field'
import Section from '../../components/ui/Section'
import BuyBar from '../../components/ui/BuyBar'
import CertificateEditorPreview from '../../components/ui/CertificateEditorPreview'
import NamesTextarea from '../../components/ui/NamesTextarea'
import PeakSeasonBanner from '../../components/ui/PeakSeasonBanner'
import { useRootStore } from '../../stores/RootStore'
import {
  CertificateState,
  DEFAULT_CERTIFICATE_STATE,
  CERTIFICATE_TITLES,
  CERTIFICATE_BASE_PRICE,
} from '../../constants/certificateData'
import { getCertificateTemplates } from '../../api/certificate-templates'
import { getCertificatePaperTypes } from '../../api/certificate-paper-types'
import { getCertificateFonts } from '../../api/certificate-fonts'
import type {
  CertificateTemplateResponse,
  CertificatePaperTypeResponse,
  CertificateFontResponse,
} from '../../api/types'
import { GRADUATION_YEAR } from '../../constants/graduation'
import { splitNames } from '../../utils/names'
import { plural } from '../../utils/plural'
import { countStep } from '../../utils/channel'
import './CertificateConstructor.css'

const CertificateConstructor = observer(function CertificateConstructor() {
  useEffect(() => countStep('product'), [])
  const { cart, toast, auth, settings } = useRootStore()

  const [designName, setDesignName]   = useState('Моя грамота')
  const [form, setForm]               = useState<CertificateState>(DEFAULT_CERTIFICATE_STATE)
  const [names, setNames]             = useState('')
  const [manualQty, setManualQty]     = useState(1)
  const [previewNameIdx, setPreviewNameIdx] = useState(0)

  const [templates, setTemplates]           = useState<CertificateTemplateResponse[]>([])
  const [paperTypes, setPaperTypes]         = useState<CertificatePaperTypeResponse[]>([])
  const [fonts, setFonts]                   = useState<CertificateFontResponse[]>([])

  const loadedFromDesign = useRef(false)
  const orderBtnRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    const pending = auth.consumePendingCertificateDesign()
    if (pending) {
      loadedFromDesign.current = true
      setDesignName(pending.designName)
      setForm(pending.state)
    }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    getCertificateTemplates().then(data => {
      setTemplates(data)
      if (data.length > 0 && !loadedFromDesign.current) {
        setForm(prev => ({ ...prev, templateId: data[0].id }))
      }
    })

    getCertificatePaperTypes().then(data => {
      setPaperTypes(data)
      if (data.length > 0 && !loadedFromDesign.current) {
        setForm(prev => ({ ...prev, paperTypeId: data[0].id }))
      }
    })

    getCertificateFonts().then(data => {
      setFonts(data)
      if (data.length > 0 && !loadedFromDesign.current) {
        setForm(prev => ({ ...prev, fontId: data[0].id }))
      }
    })
  }, [])

  function update(patch: Partial<CertificateState>) {
    setForm(prev => ({ ...prev, ...patch }))
  }

  // Cycle through names in preview
  const namesList = splitNames(names)
  useEffect(() => {
    if (namesList.length === 0) { setPreviewNameIdx(0); return }
    const t = setInterval(() => {
      setPreviewNameIdx(i => (i + 1) % namesList.length)
    }, 2000)
    return () => clearInterval(t)
  }, [namesList.length])

  const previewName = namesList.length > 0 ? namesList[previewNameIdx] : ''

  // Derived
  const namedCount    = namesList.length
  const templateOption = templates.find(t => t.id === form.templateId) ?? templates[0]
  const paperOption    = paperTypes.find(p => p.id === form.paperTypeId) ?? paperTypes[0]
  const fontOption     = fonts.find(f => f.id === form.fontId) ?? fonts[0]

  const parsedLayout = (() => {
    if (!templateOption?.layoutJson) return null
    try {
      return JSON.parse(templateOption.layoutJson)
    } catch { return null }
  })()
  const activeLayout = parsedLayout?.[form.orientation] ?? null

  const pricePerUnit = CERTIFICATE_BASE_PRICE
    + (templateOption?.priceModifier ?? 0)
    + (paperOption?.priceModifier ?? 0)
    + (fontOption?.priceModifier ?? 0)

  const minQty = Math.max(namedCount, 1)
  const qty    = Math.max(manualQty, minQty)
  const total  = pricePerUnit * qty

  function handleSave() {
    if (!auth.isLoggedIn) return
    auth.saveCertificateDesign(designName, form)
    toast.show(`Дизайн "${designName}" збережено`)
  }

  function handleAddToCart() {
    cart.addItem({
      productId: null,
      productName: `Грамота: ${designName}`,
      productCategory: 'certificate',
      basePrice: pricePerUnit,
      qty,
      namesData: null,
      certificateCustomization: {
        templateId: templateOption?.id ?? form.templateId,
        templateName: templateOption?.name ?? '',
        paperTypeId: paperOption?.id ?? form.paperTypeId,
        paperTypeName: paperOption?.name ?? '',
        orientation: form.orientation,
        title: form.title,
        bodyText: form.bodyText,
        organization: form.organization,
        year: form.year,
        signerName: form.signerName,
        signerTitle: form.signerTitle,
        signer2Name: form.signer2Name,
        signer2Title: form.signer2Title,
        additionalText: form.additionalText,
        fontId: fontOption?.id ?? form.fontId,
        fontFamily: fontOption?.fontFamily ?? 'serif',
        comment: form.comment,
        designName,
        namesCount: namedCount,
        names: namesList,
      },
    })
    toast.show(`${qty} ${plural(qty, ['грамоту', 'грамоти', 'грамот'])} додано до кошика`)
  }

  const text = (key: 'organization' | 'year' | 'signerName' | 'signerTitle' | 'signer2Name' | 'signer2Title' | 'additionalText', label: string, placeholder: string, maxLength: number, half = true) => (
    <Field label={label} htmlFor={`cc-${key}`} half={half}>
      <Input
        id={`cc-${key}`}
        size="large"
        value={form[key]}
        onChange={e => update({ [key]: e.target.value })}
        placeholder={placeholder}
        maxLength={maxLength}
      />
    </Field>
  )

  const preview = (
    <div className={`cc-mat cc-mat--${form.orientation} mat`}>
      <CertificateEditorPreview
        templateUrl={templateOption?.imageUrl ?? null}
        nativeOrientation={templateOption?.nativeOrientation ?? 'portrait'}
        orientation={form.orientation}
        layout={activeLayout}
        title={form.title}
        bodyText={form.bodyText}
        organization={form.organization}
        year={form.year}
        signerName={form.signerName}
        signerTitle={form.signerTitle}
        signer2Name={form.signer2Name}
        signer2Title={form.signer2Title}
        additionalText={form.additionalText}
        fontFamily={fontOption?.fontFamily ?? 'Georgia, serif'}
        previewName={previewName}
      />
    </div>
  )

  const totalRow = (
    <ConstructorTotal
      narrow
      qtyLabel="Кількість грамот"
      qty={qty}
      minQty={minQty}
      onQty={setManualQty}
      total={total}
      onBuy={handleAddToCart}
      buttonRef={orderBtnRef}
    >
      <p>{qty} по {pricePerUnit} грн. Імена друкуємо без доплати.</p>
    </ConstructorTotal>
  )

  return (
    <div className="cons-page">
      <PeakSeasonBanner />
      <ConstructorHead
        title="Дизайн грамоти"
        current="Грамота"
        designName={designName}
        onRename={setDesignName}
        onSave={handleSave}
      />

      <ConstructorWork preview={preview} total={totalRow}>
        <Section title="Вигляд">
          {templates.length > 0 && (
            <Field label="Шаблон">
              <Choices>
                {templates.map(t => (
                  <button
                    key={t.id}
                    type="button"
                    className="cc-template"
                    aria-pressed={form.templateId === t.id}
                    onClick={() => update({ templateId: t.id })}
                  >
                    {t.imageUrl ? <img src={t.imageUrl} alt="" /> : <span className="cc-template__empty" />}
                    <span>{t.name}{t.priceModifier > 0 && `, +${t.priceModifier} грн`}</span>
                  </button>
                ))}
              </Choices>
            </Field>
          )}

          <Field label="Орієнтація">
            <Choices>
              <Choice kind="chip" active={form.orientation === 'landscape'} onClick={() => update({ orientation: 'landscape' })}>Альбомна</Choice>
              <Choice kind="chip" active={form.orientation === 'portrait'} onClick={() => update({ orientation: 'portrait' })}>Книжкова</Choice>
            </Choices>
          </Field>

          {paperTypes.length > 0 && (
            <Field label="Папір" half>
              <Choices>
                {paperTypes.map(p => (
                  <Choice key={p.id} kind="chip" active={form.paperTypeId === p.id} onClick={() => update({ paperTypeId: p.id })}>
                    {p.name}{p.priceModifier > 0 && `, +${p.priceModifier} грн`}
                  </Choice>
                ))}
              </Choices>
            </Field>
          )}
          {fonts.length > 0 && (
            <Field label="Шрифт" half>
              <Choices>
                {fonts.map(f => (
                  <Choice
                    key={f.id}
                    kind="chip"
                    style={{ fontFamily: f.fontFamily }}
                    active={form.fontId === f.id}
                    onClick={() => update({ fontId: f.id })}
                  >
                    {f.name}{f.priceModifier > 0 && `, +${f.priceModifier} грн`}
                  </Choice>
                ))}
              </Choices>
            </Field>
          )}
        </Section>

        <Section title="Текст">
          <Field label="Заголовок">
            <Choices>
              {CERTIFICATE_TITLES.map(t => (
                <Choice key={t} kind="chip" active={form.title === t} onClick={() => update({ title: t })}>
                  {t[0] + t.slice(1).toLowerCase()}
                </Choice>
              ))}
            </Choices>
          </Field>
          <Field label="За що нагороджуєте" htmlFor="cc-body">
            <Input.TextArea
              id="cc-body"
              value={form.bodyText}
              onChange={e => update({ bodyText: e.target.value })}
              placeholder="за перемогу в олімпіаді…"
              autoSize={{ minRows: 2, maxRows: 5 }}
              maxLength={settings.getNumber('certificate_max_body_length', 300)}
              showCount
            />
          </Field>
          {text('organization', 'Навчальний заклад', 'ЗОШ №5 ім. Тараса Шевченка', 100, false)}
          {text('signerName', 'Хто підписує', 'Іванова О.П.', 80)}
          {text('signerTitle', 'Посада', 'Директор школи', 80)}
          {templateOption?.hasSecondSigner && (
            <>
              {text('signer2Name', 'Другий підпис', 'Петренко І.В.', 80)}
              {text('signer2Title', 'Посада', 'Голова методичної ради', 80)}
            </>
          )}
          {text('year', 'Рік', String(GRADUATION_YEAR), 10)}
          {templateOption?.hasAdditionalText && text('additionalText', 'Додатковий текст', 'Додаткова інформація', 150, false)}
        </Section>

        <Section title="Кого нагороджуєте">
          <Field label="Кожне ім'я з нового рядка" htmlFor="cc-names">
            <NamesTextarea
              id="cc-names"
              value={names}
              onChange={setNames}
              placeholder={'Іваненко Марія\nПетренко Олена\nКоваленко Андрій'}
            />
          </Field>
          <Field label="Коментар" htmlFor="cc-comment">
            <Input.TextArea
              id="cc-comment"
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
        note={`${qty} ${plural(qty, ['грамота', 'грамоти', 'грамот'])}`}
        onBuy={handleAddToCart}
      />
    </div>
  )
})

export default CertificateConstructor
