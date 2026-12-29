import type { OrderItemPayload } from '../api/orders'
import { COLOR_LABELS, MATERIAL_LABELS, PRINT_LABELS } from '../constants/ribbonLabels'

type Customized = Pick<OrderItemPayload, 'ribbonCustomization' | 'badgeCustomization' | 'certificateCustomization'>

/** What was chosen in a constructor: name of the choice and its value, only those that are filled in */
export function itemFacts(item: Customized): [string, string][] {
  const { ribbonCustomization: ribbon, badgeCustomization: badge, certificateCustomization: certificate } = item

  const facts = ribbon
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

  return facts.filter((fact): fact is [string, string] => Boolean(fact[1]?.trim()))
}
