import { useEffect, useState, type FormEvent } from 'react'
import { Button, Input } from 'antd'
import { getSavedDelivery, removeSavedDelivery, saveDelivery } from '../../api/account'
import { getDeliveryMethods } from '../../api/delivery-methods'
import type { DeliveryMethodResponse } from '../../api/types'
import DeliveryFields from '../../components/delivery/DeliveryFields'
import { deliveryErrors, deliveryPayload, emptyDelivery, fromSaved, type DeliveryValue } from '../../components/delivery/deliveryValue'
import Field from '../../components/form/Field'
import { useRootStore } from '../../stores/RootStore'
import { formatPhone, phoneDigits } from '../../utils/phone'

interface Loaded {
  methods: DeliveryMethodResponse[]
  fullName: string
  phone: string
  delivery: DeliveryValue
  saved: boolean
}

/** Delivery that the checkout fills in by itself. Until it is saved here, it is the one of the last order */
export default function DeliveryForm() {
  const { auth, toast } = useRootStore()
  const [form, setForm] = useState<Loaded>()
  const [failed, setFailed] = useState(false)
  const [errors, setErrors] = useState<Partial<Record<string, string>>>({})
  const [busy, setBusy] = useState(false)
  const { fullName, phone } = auth.user ?? { fullName: '', phone: '' }

  async function load(): Promise<Loaded> {
    const [methods, found] = await Promise.all([getDeliveryMethods(), getSavedDelivery()])
    const usable = found && methods.some(m => m.slug === found.delivery.method)
    return {
      methods,
      fullName: found?.delivery.fullName || fullName,
      phone: formatPhone(found?.delivery.phone || phone || '+380'),
      delivery: usable ? await fromSaved(found.delivery) : emptyDelivery(methods[0]?.slug ?? ''),
      saved: found?.saved ?? false,
    }
  }

  useEffect(() => {
    let left = false
    load().then(next => { if (!left) setForm(next) }).catch(() => { if (!left) setFailed(true) })
    return () => { left = true }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  if (!form) {
    return (
      <section aria-busy={!failed}>
        <h2>Доставка</h2>
        <p>{failed ? 'Не вдалося завантажити. Оновіть сторінку.' : 'Завантаження...'}</p>
      </section>
    )
  }

  function change(patch: Partial<Loaded>) {
    setForm(prev => prev && { ...prev, ...patch })
    setErrors({})
  }

  async function save(event: FormEvent) {
    event.preventDefault()
    if (!form) return
    const e = deliveryErrors(form.delivery, form.methods)
    if (!form.fullName.trim()) e.fullName = 'Вкажіть ПІБ'
    if (phoneDigits(form.phone).length < 12) e.phone = 'Вкажіть повний номер телефону'
    setErrors(e)
    if (Object.keys(e).length > 0) return
    setBusy(true)
    try {
      await saveDelivery({
        recipient: { fullName: form.fullName.trim(), phone: '+' + phoneDigits(form.phone) },
        delivery: deliveryPayload(form.delivery),
        settlementRef: form.delivery.point.settlementRef,
      })
      change({ saved: true })
      toast.show('Доставку збережено')
    } catch (err) {
      toast.show(err instanceof Error ? err.message : 'Не вдалося зберегти доставку')
    } finally {
      setBusy(false)
    }
  }

  async function remove() {
    setBusy(true)
    try {
      await removeSavedDelivery()
      setForm(await load())
      setErrors({})
      toast.show('Збережену доставку видалено')
    } catch (err) {
      toast.show(err instanceof Error ? err.message : 'Не вдалося видалити доставку')
    } finally {
      setBusy(false)
    }
  }

  return (
    <form onSubmit={save} noValidate>
      <h2>Доставка</h2>
      <p>
        {form.saved
          ? 'Ці дані підставляються, коли ви оформлюєте замовлення.'
          : 'Поки ви нічого не зберегли, підставляємо дані минулого замовлення.'}
      </p>
      <Field htmlFor="saved-name" label="ПІБ отримувача" error={errors.fullName}>
        <Input
          id="saved-name"
          value={form.fullName}
          onChange={e => change({ fullName: e.target.value })}
          size="large"
          status={errors.fullName ? 'error' : undefined}
        />
      </Field>
      <Field htmlFor="saved-phone" label="Телефон отримувача" error={errors.phone}>
        <Input
          id="saved-phone"
          type="tel"
          value={form.phone}
          onChange={e => change({ phone: formatPhone(e.target.value) })}
          size="large"
          status={errors.phone ? 'error' : undefined}
        />
      </Field>
      <DeliveryFields id="saved" methods={form.methods} value={form.delivery} errors={errors} onChange={delivery => change({ delivery })} />
      <div className="profile__buttons">
        <Button type="primary" htmlType="submit" className="main-btn" loading={busy}>Зберегти доставку</Button>
        {form.saved && <Button className="main-btn" disabled={busy} onClick={remove}>Видалити</Button>}
      </div>
    </form>
  )
}
