import { useEffect, useState, type ReactNode } from 'react'
import { Button, Input, InputNumber, Select } from 'antd'
import { observer } from 'mobx-react-lite'
import type { CreateOrderPayload, OrderItemPayload } from '../../api/orders'
import type { ConstructorRulesResponse, DeliveryMethodResponse, PaymentMethodResponse, RibbonEmblemResponse } from '../../api/types'
import { getConstructorRules } from '../../api/constructor-rules'
import { getDeliveryMethods } from '../../api/delivery-methods'
import { getPaymentMethods } from '../../api/payment-methods'
import LinedTextarea from '../../components/ui/LinedTextarea'
import NamesFields from '../../components/ui/NamesFields'
import { itemNamesCount, quantityFor, readyTexts, tidyItem } from '../../utils/draft'
import { deliveryAddress } from '../../utils/delivery'
import { splitNames } from '../../utils/names'
import { formatPhone, phoneDigits } from '../../utils/phone'
import NovaPoshtaField, { type NovaPoshtaPoint } from '../Checkout/NovaPoshtaFields'

interface Props {
  content: CreateOrderPayload
  emblems: RibbonEmblemResponse[]
  saving: boolean
  error: string
  onSave: (content: CreateOrderPayload) => void
  onCancel: () => void
}

const EMPTY_POINT: NovaPoshtaPoint = { city: '', warehouse: '' }

function Field({ id, label, error, children }: { id: string; label: string; error?: string; children: ReactNode }) {
  return (
    <div className="draft-field">
      <label htmlFor={id}>{label}</label>
      {children}
      {error && <span className="draft-error">{error}</span>}
    </div>
  )
}

function ItemFields({ id, item, rules, emblems, onChange }: {
  id: string
  item: OrderItemPayload
  rules: ConstructorRulesResponse
  emblems: RibbonEmblemResponse[]
  onChange: (item: OrderItemPayload) => void
}) {
  const { ribbonCustomization: ribbon, badgeCustomization: badge, certificateCustomization: certificate, namesData } = item
  const texts = readyTexts(item, rules, emblems)
  const hasClasses = Boolean(ribbon || namesData)

  // The number of things follows the list of names
  const changeNames = (next: OrderItemPayload) => onChange({ ...next, qty: quantityFor(next, itemNamesCount(item)) })

  function changeSchool(school: string) {
    onChange({
      ...item,
      namesData: namesData && { ...namesData, school },
      ribbonCustomization: ribbon && { ...ribbon, school },
    })
  }

  // The text of the list lives here: an array of names would swallow every new empty line
  const [list, setList] = useState((badge?.names ?? certificate?.names ?? []).join('\n'))
  function changeList(text: string) {
    setList(text)
    const names = splitNames(text)
    const patch = { names, namesCount: names.length }
    changeNames({
      ...item,
      badgeCustomization: badge && { ...badge, ...patch },
      certificateCustomization: certificate && { ...certificate, ...patch },
    })
  }

  return (
    <section className="od-section">
      <h2 className="draft-item__name">{item.name}</h2>

      {ribbon && (
        <Field id={`${id}-text`} label="Напис на стрічці">
          {texts
            ? <Select id={`${id}-text`} size="large" value={ribbon.mainText} options={texts.map(value => ({ value, label: value }))}
                onChange={mainText => onChange({ ...item, ribbonCustomization: { ...ribbon, mainText } })} />
            : <Input id={`${id}-text`} size="large" value={ribbon.mainText}
                onChange={e => onChange({ ...item, ribbonCustomization: { ...ribbon, mainText: e.target.value } })} />}
        </Field>
      )}

      {hasClasses && (
        <>
          <Field id={`${id}-school`} label="Навчальний заклад">
            <Input id={`${id}-school`} size="large" value={ribbon?.school || namesData?.school} onChange={e => changeSchool(e.target.value)} />
          </Field>
          <NamesFields
            groups={namesData?.groups ?? [{ className: '', names: '' }]}
            onChange={groups => changeNames({ ...item, namesData: { school: namesData?.school ?? ribbon?.school ?? '', groups } })}
          />
        </>
      )}

      {(badge || certificate) && (
        <Field id={`${id}-names`} label="Кожне ім'я з нового рядка">
          <LinedTextarea id={`${id}-names`} value={list} onChange={changeList} />
        </Field>
      )}

      <Field id={`${id}-qty`} label="Кількість, шт">
        <InputNumber id={`${id}-qty`} size="large" min={Math.max(itemNamesCount(item), 1)} max={100_000} precision={0} value={item.qty}
          onChange={qty => { if (qty) onChange({ ...item, qty }) }} />
      </Field>

      {(ribbon || badge || certificate) && (
        <p className="draft-hint">Потрібен інший колір, матеріал чи дизайн? Напишіть про це в коментарі внизу, менеджер уточнить.</p>
      )}
    </section>
  )
}

/** Correcting what the assistant has collected. The new sum is counted by the server after saving. */
const DraftEdit = observer(function DraftEdit({ content, emblems, saving, error, onSave, onCancel }: Props) {
  const [form, setForm] = useState<CreateOrderPayload>({
    ...content,
    recipient: { ...content.recipient, phone: formatPhone(content.recipient.phone || '+380') },
  })
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [rules, setRules] = useState<ConstructorRulesResponse>({ incompatibilities: [], forcedTexts: [] })
  const [deliveryMethods, setDeliveryMethods] = useState<DeliveryMethodResponse[]>([])
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethodResponse[]>([])
  // Null while the address from the draft stays as it is
  const [point, setPoint] = useState<NovaPoshtaPoint | null>(null)
  const [manual, setManual] = useState(false)

  useEffect(() => {
    getConstructorRules().then(setRules).catch(() => {})
    getDeliveryMethods().then(setDeliveryMethods).catch(() => {})
    getPaymentMethods().then(setPaymentMethods).catch(() => {})
  }, [])

  const named = form.items.some(i => itemNamesCount(i) > 0)
  const payments = paymentMethods.filter(m => m.isEnabled && !(named && m.slug === 'cod'))
  const isNovaPoshta = form.delivery.method === 'nova-poshta'
  const { delivery, recipient } = form

  const patch = (next: Partial<CreateOrderPayload>) => setForm(prev => ({ ...prev, ...next }))

  function changeMethod(method: string) {
    if (method === delivery.method) return
    patch({ delivery: { method } })
    setPoint(method === 'nova-poshta' ? EMPTY_POINT : null)
  }

  function changePoint(next: NovaPoshtaPoint) {
    setPoint(next)
    patch({ delivery: { method: delivery.method, city: next.city, warehouse: next.warehouse, cityRef: next.cityRef, warehouseRef: next.warehouseRef } })
  }

  function save() {
    const e: Record<string, string> = {}
    const email = form.email?.trim()
    if (!recipient.fullName.trim()) e.fullName = 'Вкажіть ПІБ'
    if (phoneDigits(recipient.phone).length < 12) e.phone = 'Вкажіть повний номер телефону'
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) e.email = 'Перевірте адресу пошти'
    if (!delivery.city?.trim()) e.city = 'Вкажіть місто'
    if (isNovaPoshta && !delivery.warehouse?.trim()) e.warehouse = 'Вкажіть відділення або поштомат'
    if (!isNovaPoshta && !/^\d{5}$/.test(delivery.postalCode?.trim() ?? '')) e.postalCode = 'Індекс має 5 цифр'
    if (paymentMethods.length && !payments.some(m => m.slug === form.payment)) e.payment = 'Оберіть спосіб оплати'
    setErrors(e)
    if (Object.keys(e).length > 0) return

    onSave({
      ...form,
      items: form.items.map(tidyItem),
      delivery: { ...delivery, postalCode: delivery.postalCode?.trim() },
      recipient: { fullName: recipient.fullName.trim(), phone: '+' + phoneDigits(recipient.phone) },
      email: email || undefined,
    })
  }

  return (
    <>
      {form.items.map((item, i) => (
        <ItemFields
          key={i}
          id={`draft-${i}`}
          item={item}
          rules={rules}
          emblems={emblems}
          onChange={next => patch({ items: form.items.map((old, j) => j === i ? next : old) })}
        />
      ))}

      <section className="od-section">
        <h2 className="draft-item__name">Отримувач</h2>
        <Field id="draft-name" label="ПІБ" error={errors.fullName}>
          <Input id="draft-name" size="large" value={recipient.fullName} onChange={e => patch({ recipient: { ...recipient, fullName: e.target.value } })} />
        </Field>
        <Field id="draft-phone" label="Телефон" error={errors.phone}>
          <Input id="draft-phone" size="large" type="tel" value={recipient.phone} onChange={e => patch({ recipient: { ...recipient, phone: formatPhone(e.target.value) } })} />
        </Field>
        <Field id="draft-email" label="Email" error={errors.email}>
          <Input id="draft-email" size="large" type="email" value={form.email} onChange={e => patch({ email: e.target.value })} />
          <p className="draft-hint">Надішлемо реквізити, підтвердження оплати й номер посилки</p>
        </Field>
      </section>

      <section className="od-section">
        <h2 className="draft-item__name">Доставка й оплата</h2>
        <Field id="draft-delivery" label="Служба доставки">
          <Select id="draft-delivery" size="large" value={delivery.method} onChange={changeMethod}
            options={deliveryMethods.map(m => ({ value: m.slug, label: m.name }))} />
        </Field>

        {isNovaPoshta && !point && (
          <div className="draft-address">
            <span>{deliveryAddress(delivery)}</span>
            <Button onClick={() => changePoint(EMPTY_POINT)}>Змінити адресу</Button>
          </div>
        )}
        {isNovaPoshta && point && (['city', 'warehouse'] as const).map(field => (
          <Field key={field} id={`draft-${field}`} label={field === 'city' ? 'Місто' : 'Відділення або поштомат'} error={errors[field]}>
            <NovaPoshtaField id={`draft-${field}`} field={field} point={point} manual={manual} hasError={!!errors[field]}
              onChange={changePoint} onUnavailable={() => setManual(true)} />
          </Field>
        ))}
        {!isNovaPoshta && (
          <>
            <Field id="draft-city" label="Місто" error={errors.city}>
              <Input id="draft-city" size="large" value={delivery.city} onChange={e => patch({ delivery: { ...delivery, city: e.target.value } })} />
            </Field>
            <Field id="draft-postal" label="Поштовий індекс" error={errors.postalCode}>
              <Input id="draft-postal" size="large" inputMode="numeric" value={delivery.postalCode} onChange={e => patch({ delivery: { ...delivery, postalCode: e.target.value } })} />
            </Field>
          </>
        )}

        <Field id="draft-payment" label="Оплата" error={errors.payment}>
          <Select id="draft-payment" size="large" value={form.payment} onChange={payment => patch({ payment })}
            options={payments.map(m => ({ value: m.slug, label: m.name }))} />
        </Field>
        <Field id="draft-comment" label="Коментар">
          <Input.TextArea id="draft-comment" value={form.comment} maxLength={1000} autoSize={{ minRows: 3, maxRows: 8 }}
            onChange={e => patch({ comment: e.target.value })} />
        </Field>
      </section>

      <div className="od-section draft-actions">
        {Object.keys(errors).length > 0 && <p className="draft-error" role="alert">{Object.values(errors).join('. ')}</p>}
        {error && <p className="draft-error" role="alert">{error}</p>}
        <Button type="primary" size="large" loading={saving} onClick={save}>Зберегти й перевірити</Button>
        <Button size="large" disabled={saving} onClick={onCancel}>Скасувати зміни</Button>
      </div>
    </>
  )
})

export default DraftEdit
