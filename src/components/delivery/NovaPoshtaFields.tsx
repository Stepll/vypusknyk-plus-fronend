import { useEffect, useRef, useState } from 'react'
import { Input, Select } from 'antd'
import { searchCities, searchWarehouses } from '../../api/nova-poshta'

/** Stands for the code of a town known only by its name */
const BY_NAME = 'by-name'

export interface NovaPoshtaPoint {
  city: string
  settlementRef?: string
  warehouse: string
  // Codes for the waybill; missing when the customer typed the address by hand
  cityRef?: string
  warehouseRef?: string
}

interface Option { ref: string; name: string }

interface LookupProps<T extends Option> {
  id: string
  search: (text: string) => Promise<T[]>
  minLength: number
  selected?: Option
  disabled?: boolean
  placeholder: string
  hasError?: boolean
  onSelect: (item: T) => void
  onUnavailable: () => void
}

function Lookup<T extends Option>({
  id, search, minLength, selected, disabled, placeholder, hasError, onSelect, onUnavailable,
}: LookupProps<T>) {
  const [items, setItems] = useState<T[]>([])
  const [loading, setLoading] = useState(false)
  const [text, setText] = useState('')
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const lastRequest = useRef(0)

  useEffect(() => () => clearTimeout(timer.current), [])

  function load(value: string, delay: number) {
    clearTimeout(timer.current)
    setText(value)
    const request = ++lastRequest.current
    if (value.trim().length < minLength) { setItems([]); setLoading(false); return }
    setLoading(true)
    timer.current = setTimeout(async () => {
      try {
        const found = await search(value)
        // A slow answer to an older search must not replace a newer one
        if (request === lastRequest.current) setItems(found)
      } catch {
        if (request === lastRequest.current) onUnavailable()
      } finally {
        if (request === lastRequest.current) setLoading(false)
      }
    }, delay)
  }

  const options = items.map(i => ({ value: i.ref, label: i.name }))
  if (selected && !items.some(i => i.ref === selected.ref)) options.unshift({ value: selected.ref, label: selected.name })

  return (
    <Select
      id={id}
      showSearch
      filterOption={false}
      size="large"
      style={{ width: '100%' }}
      value={selected?.ref}
      options={options}
      disabled={disabled}
      loading={loading}
      placeholder={placeholder}
      status={hasError ? 'error' : undefined}
      notFoundContent={loading ? 'Завантаження...' : text.trim().length < minLength ? 'Почніть вводити назву' : minLength ? 'Нічого не знайдено. Пишіть назву українською' : 'Нічого не знайдено'}
      onSearch={value => load(value, 350)}
      onOpenChange={open => { if (open && minLength === 0) load('', 0) }}
      onChange={ref => {
        const item = items.find(i => i.ref === ref)
        if (item) onSelect(item)
      }}
    />
  )
}

interface FieldProps {
  id: string
  field: 'city' | 'warehouse'
  point: NovaPoshtaPoint
  manual: boolean
  hasError?: boolean
  onChange: (point: NovaPoshtaPoint) => void
  onUnavailable: () => void
}

// When Nova Poshta does not answer, both fields become plain inputs so the order can still be placed
export default function NovaPoshtaField({ id, field, point, manual, hasError, onChange, onUnavailable }: FieldProps) {
  if (manual) {
    return (
      <Input
        id={id}
        size="large"
        value={point[field]}
        placeholder={field === 'city' ? 'Місто, область' : 'Номер відділення або поштомату'}
        status={hasError ? 'error' : undefined}
        onChange={e => onChange(field === 'city'
          ? { city: e.target.value, warehouse: point.warehouse }
          : { city: point.city, warehouse: e.target.value })}
      />
    )
  }

  if (field === 'city') {
    return (
      <Lookup
        id={id}
        search={searchCities}
        minLength={2}
        selected={point.city ? { ref: point.settlementRef ?? BY_NAME, name: point.city } : undefined}
        placeholder="Почніть вводити назву міста"
        hasError={hasError}
        onSelect={c => onChange({ city: c.name, settlementRef: c.ref, warehouse: '' })}
        onUnavailable={onUnavailable}
      />
    )
  }

  const settlementRef = point.settlementRef
  return (
    <Lookup
      key={settlementRef}
      id={id}
      search={text => searchWarehouses(settlementRef!, text)}
      minLength={0}
      selected={point.warehouseRef ? { ref: point.warehouseRef, name: point.warehouse } : undefined}
      disabled={!settlementRef}
      placeholder={settlementRef ? 'Номер або адреса відділення чи поштомату' : 'Спочатку оберіть місто'}
      hasError={hasError}
      onSelect={w => onChange({ ...point, warehouse: w.name, cityRef: w.cityRef, warehouseRef: w.ref })}
      onUnavailable={onUnavailable}
    />
  )
}
