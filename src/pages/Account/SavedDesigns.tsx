import { Link, useNavigate } from 'react-router-dom'
import { Button } from 'antd'
import { observer } from 'mobx-react-lite'
import BadgeEditorPreview from '../../components/ui/BadgeEditorPreview'
import CertificateEditorPreview from '../../components/ui/CertificateEditorPreview'
import DesignRibbon from '../../components/ui/DesignRibbon'
import MatStrip from '../../components/ui/MatStrip'
import { COLOR_LABELS, MATERIAL_LABELS, PRINT_LABELS } from '../../constants/ribbonLabels'
import { designedRibbonTiers } from '../../constants/ribbonPrice'
import { getRibbonPrintTypes } from '../../api/ribbon-print-types'
import type { SavedDesign as RibbonDesign } from '../../stores/AuthStore'
import { useRootStore } from '../../stores/RootStore'
import SavedDesign from './SavedDesign'
import './SavedDesigns.css'

const SavedDesigns = observer(function SavedDesigns() {
  const { auth, cart, settings, toast } = useRootStore()
  const navigate = useNavigate()
  const { savedDesigns, savedBadgeDesigns, savedCertificateDesigns } = auth

  async function addRibbon(design: RibbonDesign) {
    const { designName, state } = design
    // A print type may be hidden for the season: the constructor offers another one and says so
    const printTypes = await getRibbonPrintTypes().catch(() => [])
    if (printTypes.length && !printTypes.some(t => t.slug === state.printType)) {
      auth.loadDesign(design)
      navigate('/constructor/ribbon')
      return
    }
    const { mainText, school, comment, printType, color, material, textColor, extraTextColor, font, emblemKey } = state
    cart.addItem({
      productId: null,
      productName: `Стрічка: ${designName}`,
      productCategory: 'ribbon',
      basePrice: 0, // the price is in the tiers
      tiers: designedRibbonTiers(settings, { material, printType, extraText: Boolean(school.trim()) }),
      qty: 1,
      namesData: null,
      ribbonCustomization: {
        mainText, school, comment, printType, color, material, textColor, extraTextColor, font, emblemKey, designName,
      },
    })
    toast.show(`«${designName}» додано до кошика`)
  }

  if (savedDesigns.length + savedBadgeDesigns.length + savedCertificateDesigns.length === 0) {
    return (
      <div className="page-empty">
        <p>Збережених дизайнів ще немає. У конструкторі є кнопка «Зберегти».</p>
        <Link to="/constructor"><Button type="primary" className="main-btn">Відкрити конструктор</Button></Link>
      </div>
    )
  }

  return (
    <ul className="saved-designs">
      {savedDesigns.map(design => (
        <SavedDesign
          key={design.id}
          name={design.designName}
          savedAt={design.savedAt}
          facts={[
            'Стрічка',
            COLOR_LABELS[design.state.color] ?? design.state.color,
            MATERIAL_LABELS[design.state.material] ?? design.state.material,
            PRINT_LABELS[design.state.printType] ?? design.state.printType,
          ]}
          picture={<MatStrip><DesignRibbon design={design.state} whole /></MatStrip>}
          onOpen={() => { auth.loadDesign(design); navigate('/constructor/ribbon') }}
          onAddToCart={() => addRibbon(design)}
          onRemove={() => auth.removeDesign(design.id)}
        />
      ))}

      {savedCertificateDesigns.map(({ state, ...design }) => (
        <SavedDesign
          key={`certificate-${design.id}`}
          name={design.designName}
          savedAt={design.savedAt}
          facts={['Грамота', state.title, state.orientation === 'landscape' ? 'альбомна' : 'книжкова']}
          picture={(
            <div className="saved-design__canvas mat">
              <CertificateEditorPreview
                templateUrl={null}
                nativeOrientation="portrait"
                orientation={state.orientation}
                layout={null}
                title={state.title}
                bodyText={state.bodyText}
                organization={state.organization}
                year={state.year}
                signerName={state.signerName}
                signerTitle={state.signerTitle}
                signer2Name={state.signer2Name || undefined}
                signer2Title={state.signer2Title || undefined}
                additionalText={state.additionalText || undefined}
                fontFamily="Georgia, serif"
                previewName="Ім'я отримувача"
              />
            </div>
          )}
          onOpen={() => { auth.loadCertificateDesign({ ...design, state }); navigate('/constructor/certificate') }}
          onRemove={() => auth.removeCertificateDesign(design.id)}
        />
      ))}

      {savedBadgeDesigns.map(({ state, ...design }) => (
        <SavedDesign
          key={`badge-${design.id}`}
          name={design.designName}
          savedAt={design.savedAt}
          facts={['Значок', state.topText, state.bottomText]}
          picture={(
            <div className="saved-design__canvas mat">
              <BadgeEditorPreview
                photoUrl={state.photoUrl}
                photoTransform={state.photoTransform}
                topText={state.topText}
                bottomText={state.bottomText}
                textColor="#23282d"
                fontSize={state.fontSize}
                fontFamily="Arial, sans-serif"
                onTransformChange={() => {}}
                previewName=""
                namePosition="top"
              />
            </div>
          )}
          onOpen={() => { auth.loadBadgeDesign({ ...design, state }); navigate('/constructor/badge') }}
          onRemove={() => auth.removeBadgeDesign(design.id)}
        />
      ))}
    </ul>
  )
})

export default SavedDesigns
