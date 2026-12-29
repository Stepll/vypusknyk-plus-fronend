import DesignRibbon from '../../components/ui/DesignRibbon'
import type { OrderItemPayload } from '../../api/orders'
import { itemFacts } from '../../utils/itemFacts'
import { itemNamesCount, lineTotal, nameGroups, repeatedNames } from '../../utils/draft'
import { splitNames, type ClassGroup } from '../../utils/names'
import { plural } from '../../utils/plural'

/** One thing of the order as it will be made: how it looks and every name */
export default function DraftItem({ item }: { item: OrderItemPayload }) {
  const ribbon = item.ribbonCustomization
  const groups = nameGroups(item)
  const count = itemNamesCount(item)
  const repeated = repeatedNames(groups)
  const school = ribbon?.school || item.namesData?.school

  const facts = [...(school?.trim() ? [['Навчальний заклад', school]] : []), ...itemFacts(item)]

  const preview = (group?: ClassGroup) => ribbon && (
    <DesignRibbon design={ribbon} className={group?.className} names={group && splitNames(group.names)} whole />
  )

  return (
    <section className="od-section draft-item">
      <div className="draft-item__head">
        <h2 className="draft-item__name">{item.name}</h2>
        <span className="draft-item__sum">{item.qty} шт, {lineTotal(item)} грн</span>
      </div>

      {groups.length === 0 && preview()}

      {facts.length > 0 && (
        <dl className="draft-facts">
          {facts.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
        </dl>
      )}

      {groups.map((group, i) => {
        const names = splitNames(group.names)
        return (
          <div key={i} className="draft-class">
            {preview(group)}
            <h3 className="draft-class__title">
              {group.className ? `Клас ${group.className}` : 'Імена'}
              <span>{names.length} {plural(names.length, ["ім'я", 'імені', 'імен'])}</span>
            </h3>
            {names.length > 0 && <ol className="draft-names">{names.map((name, n) => <li key={n}>{name}</li>)}</ol>}
          </div>
        )
      })}

      {repeated.length > 0 && (
        <p className="draft-note">Повторюється в списку: {repeated.join(', ')}. Якщо це тезки, усе гаразд.</p>
      )}
      {count > 0 && count !== item.qty && (
        <p className="draft-note">
          {count < item.qty
            ? `Замовлено ${item.qty} шт, а імен ${count}: решта ${item.qty - count} шт буде без імені.`
            : `Імен ${count}, а замовлено лише ${item.qty} шт. Виправте кількість.`}
        </p>
      )}
      {count === 0 && ribbon && <p className="draft-note">Імен немає: стрічки будуть однакові.</p>}
    </section>
  )
}
