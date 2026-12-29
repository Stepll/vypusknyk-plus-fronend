import { useId } from 'react'
import { Input, Button } from 'antd'
import NamesTextarea from './NamesTextarea'
import { splitNames, type ClassGroup } from '../../utils/names'
import { plural } from '../../utils/plural'
import './NamesFields.css'

interface NamesFieldsProps {
  groups: ClassGroup[]
  onChange: (groups: ClassGroup[]) => void
}

/** Class name and a list of names for every class */
export default function NamesFields({ groups, onChange }: NamesFieldsProps) {
  const id = useId()
  const canAddGroup = groups.every(g => g.className.trim() !== '' && g.names.trim() !== '')

  const updateGroup = (index: number, field: keyof ClassGroup, value: string) =>
    onChange(groups.map((g, i) => i === index ? { ...g, [field]: value } : g))

  return (
    <div className="names-fields">
      {groups.map((group, i) => {
        const count = splitNames(group.names).length
        return (
          <div key={i} className="names-fields__group">
            <div className="names-fields__class">
              <label className="names-fields__label" htmlFor={`${id}-class-${i}`}>Клас</label>
              <Input
                id={`${id}-class-${i}`}
                value={group.className}
                onChange={e => updateGroup(i, 'className', e.target.value)}
                placeholder="Наприклад, 11-А"
                size="large"
              />
              {groups.length > 1 && (
                <Button type="text" danger onClick={() => onChange(groups.filter((_, j) => j !== i))}>
                  Прибрати
                </Button>
              )}
            </div>

            <div className="names-fields__list-head">
              <label className="names-fields__label" htmlFor={`${id}-names-${i}`}>Кожне ім&apos;я з нового рядка</label>
              {count > 0 && (
                <span className="names-fields__count">{count} {plural(count, ["ім'я", 'імені', 'імен'])}</span>
              )}
            </div>
            <NamesTextarea
              id={`${id}-names-${i}`}
              value={group.names}
              onChange={v => updateGroup(i, 'names', v)}
              placeholder={'Іваненко Марія\nПетренко Олена\nКоваленко Андрій'}
            />
          </div>
        )
      })}

      <Button
        block
        size="large"
        disabled={!canAddGroup}
        onClick={() => onChange([...groups, { className: '', names: '' }])}
      >
        Додати ще один клас
      </Button>
    </div>
  )
}
