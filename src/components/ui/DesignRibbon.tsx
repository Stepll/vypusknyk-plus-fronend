import { useEffect, useState } from 'react'
import { getRibbonColors } from '../../api/ribbon-colors'
import { getRibbonEmblems } from '../../api/ribbon-emblems'
import { getRibbonFonts } from '../../api/ribbon-fonts'
import type { RibbonColorResponse, RibbonEmblemResponse, RibbonFontResponse } from '../../api/types'
import { fabricHex } from '../../constants/fabric'
import { loadFonts } from '../../utils/loadFonts'
import RibbonEditorPreview, { type RibbonEditorPreviewProps } from './RibbonEditorPreview'

interface Parts {
  colors: RibbonColorResponse[]
  emblems: RibbonEmblemResponse[]
  fonts: RibbonFontResponse[]
}

/** One request for all ribbons of the site */
let loading: Promise<Parts> | undefined

const loadParts = () => loading ??= Promise.all([getRibbonColors(), getRibbonEmblems(true), getRibbonFonts()])
  .then(([colors, emblems, fonts]) => {
    loadFonts(fonts)
    return { colors, emblems, fonts }
  })
  .catch(error => {
    loading = undefined
    throw error
  })

interface DesignRibbonProps {
  design: { mainText: string; school?: string; color: string; textColor: string; extraTextColor: string; font: string; emblemKey: number }
  names?: string[]
  className?: string
  whole?: boolean
  tight?: boolean
}

/** A ribbon that was designed earlier, with colours, fonts and emblems from the admin panel */
export default function DesignRibbon({ design, names, className, whole, tight }: DesignRibbonProps) {
  const [parts, setParts] = useState<Parts>()

  useEffect(() => {
    loadParts().then(setParts).catch(() => {})
  }, [])

  return (
    <RibbonEditorPreview
      mainText={design.mainText}
      school={design.school || undefined}
      names={names}
      className={className}
      {...(design.color === 'blue-yellow'
        ? { color: design.color }
        : { fill: fabricHex(design.color, parts?.colors.find(c => c.slug === design.color)?.hex) })}
      textColor={design.textColor as RibbonEditorPreviewProps['textColor']}
      extraTextColor={design.extraTextColor as RibbonEditorPreviewProps['extraTextColor']}
      font={design.font as RibbonEditorPreviewProps['font']}
      fontFamily={parts?.fonts.find(f => f.slug === design.font)?.fontFamily}
      emblemKey={design.emblemKey}
      emblems={parts?.emblems}
      whole={whole}
      tight={tight}
    />
  )
}
