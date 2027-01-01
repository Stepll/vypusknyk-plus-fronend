import { useState } from 'react'
import { Input } from 'antd'
import type { DeliveryMethodResponse } from '../../api/types'
import { useRootStore } from '../../stores/RootStore'
import Choice, { Choices } from '../form/Choice'
import Field from '../form/Field'
import { PICKUP } from '../../utils/delivery'
import { activeFields, emptyDelivery, type DeliveryValue } from './deliveryValue'
import NovaPoshtaField from './NovaPoshtaFields'

interface DeliveryFieldsProps {
  /** Start of the ids of the inputs */
  id: string
  methods: DeliveryMethodResponse[]
  value: DeliveryValue
  errors: Partial<Record<string, string>>
  onChange: (value: DeliveryValue) => void
}

/** Delivery service and its fields, as they are set in the admin panel */
export default function DeliveryFields({ id, methods, value, errors, onChange }: DeliveryFieldsProps) {
  const { toast } = useRootStore()
  const [manual, setManual] = useState(false)
  const isNovaPoshta = value.method === 'nova-poshta'

  function switchToManual() {
    if (!manual) toast.show('Пошук Нової Пошти зараз недоступний. Впишіть адресу вручну')
    setManual(true)
  }

  return (
    <>
      <Field
        label="Спосіб доставки"
        note={value.method === PICKUP ? 'За доставку платити не потрібно. Адресу й години покажемо в замовленні, а коли воно буде готове, повідомимо вас.' : undefined}
      >
        <Choices>
          {methods.map(m => (
            <Choice key={m.slug} kind="chip" active={value.method === m.slug} onClick={() => { if (m.slug !== value.method) onChange(emptyDelivery(m.slug)) }}>
              {m.name}
            </Choice>
          ))}
        </Choices>
      </Field>
      {activeFields(methods, value.method).map(field => {
        const fieldId = `${id}-${field.key}`
        return (
          <Field key={field.key} htmlFor={fieldId} label={field.required ? field.label : `${field.label}, якщо є`} error={errors[field.key]}>
            {isNovaPoshta && (field.key === 'city' || field.key === 'warehouse') ? (
              <NovaPoshtaField
                id={fieldId}
                field={field.key}
                point={value.point}
                manual={manual}
                hasError={!!errors[field.key]}
                onChange={point => onChange({ ...value, point, fields: { ...value.fields, city: point.city, warehouse: point.warehouse } })}
                onUnavailable={switchToManual}
              />
            ) : (
              <Input
                id={fieldId}
                value={value.fields[field.key] ?? ''}
                onChange={e => onChange({ ...value, fields: { ...value.fields, [field.key]: e.target.value } })}
                size="large"
                status={errors[field.key] ? 'error' : undefined}
              />
            )}
          </Field>
        )
      })}
    </>
  )
}
