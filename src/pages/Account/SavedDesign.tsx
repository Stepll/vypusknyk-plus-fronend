import type { ReactNode } from 'react'
import { Button, Popconfirm } from 'antd'
import './SavedDesign.css'

interface SavedDesignProps {
  name: string
  savedAt: string
  /** What was chosen, in a few words */
  facts: (string | undefined)[]
  picture: ReactNode
  onOpen: () => void
  onAddToCart?: () => void
  onRemove: () => void
}

/** A saved design in a row: the picture on the mat and what can be done with it */
export default function SavedDesign({ name, savedAt, facts, picture, onOpen, onAddToCart, onRemove }: SavedDesignProps) {
  return (
    <li className="saved-design">
      {picture}
      <div className="saved-design__text">
        <h2>{name}</h2>
        <p>{[...new Set(facts.filter(Boolean))].join(', ')}</p>
        <p>Збережено {savedAt}</p>
        <div className="saved-design__actions">
          <Button type="primary" size="large" onClick={onOpen}>Відкрити</Button>
          {onAddToCart && <Button size="large" onClick={onAddToCart}>Додати в кошик</Button>}
          <Popconfirm title={`Видалити «${name}»?`} okText="Видалити" cancelText="Залишити" onConfirm={onRemove}>
            <Button size="large" type="text">Видалити</Button>
          </Popconfirm>
        </div>
      </div>
    </li>
  )
}
