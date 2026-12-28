import RibbonEditorPreview from '../../components/ui/RibbonEditorPreview'
import type { OrderItemPayload } from '../../api/orders'
import type { RibbonEmblemResponse, RibbonFontResponse } from '../../api/types'
import type { RibbonState } from '../../constants/ribbonRules'
import { COLOR_LABELS, MATERIAL_LABELS, PRINT_LABELS } from '../../constants/ribbonLabels'
import { itemNamesCount, lineTotal, nameGroups, repeatedNames } from '../../utils/draft'
import { splitNames, type ClassGroup } from '../../utils/names'
import { plural } from '../../utils/plural'

interface Props {
  item: OrderItemPayload
  fonts: RibbonFontResponse[]
  emblems: RibbonEmblemResponse[]
}

/** One thing of the order as it will be made: how it looks and every name */
export default function DraftItem({ item, fonts, emblems }: Props) {
  const ribbon = item.ribbonCustomization
  const { badgeCustomization: badge, certificateCustomization: certificate } = item
  const groups = nameGroups(item)
  const count = itemNamesCount(item)
  const repeated = repeatedNames(groups)
  const school = ribbon?.school || item.namesData?.school

  const design = ribbon
    ? [['Напис', ribbon.mainText], ['Колір', COLOR_LABELS[ribbon.color] ?? ribbon.color],
       ['Матеріал', MATERIAL_LABELS[ribbon.material] ?? ribbon.material], ['Друк', PRINT_LABELS[ribbon.printType] ?? ribbon.printType],
       ['Побажання', ribbon.comment]]
    : badge
      ? [['Розмір', badge.sizeLabel], ['Напис зверху', badge.topText], ['Напис знизу', badge.bottomText], ['Побажання', badge.comment]]
      : certificate
        ? [['Шаблон', certificate.templateName], ['Папір', certificate.paperTypeName], ['Заголовок', certificate.title], ['Текст', certificate.bodyText],
           ['Організація', certificate.organization], ['Рік', certificate.year],
           ['Підпис', [certificate.signerTitle, certificate.signerName].filter(Boolean).join(' ')],
           ['Другий підпис', [certificate.signer2Title, certificate.signer2Name].filter(Boolean).join(' ')],
           ['Додатковий текст', certificate.additionalText], ['Побажання', certificate.comment]]
        : []

  const facts = [['Навчальний заклад', school], ...design].filter(([, value]) => value?.trim())

  const preview = (group?: ClassGroup) => ribbon && (
    <RibbonEditorPreview
      {...ribbon as unknown as RibbonState}
      className={group?.className}
      names={group && splitNames(group.names)}
      fontFamily={fonts.find(f => f.slug === ribbon.font)?.fontFamily}
      emblems={emblems}
      tight
    />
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
