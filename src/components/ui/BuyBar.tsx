import { useEffect, useState, type RefObject } from 'react'
import { Button } from 'antd'
import './BuyBar.css'

interface BuyBarProps {
  /** The real button on the page. While it is on the screen the bar hides */
  button: RefObject<HTMLElement | null>
  sum: number
  note: string
  onBuy: () => void
}

/** The sum and the main button at the bottom of the screen, so a long page needs no scrolling back */
export default function BuyBar({ button, sum, note, onBuy }: BuyBarProps) {
  const [shown, setShown] = useState(false)

  useEffect(() => {
    if (!button.current) return
    const observer = new IntersectionObserver(([entry]) => setShown(!entry.isIntersecting))
    observer.observe(button.current)
    return () => observer.disconnect()
  }, [button])

  return (
    <div className={`buy-bar ${shown ? 'buy-bar--shown' : ''}`} inert={!shown}>
      <div className="container buy-bar__inner">
        <p className="buy-bar__total">
          <span className="buy-bar__sum">{sum} грн</span>
          <span className="buy-bar__note">{note}</span>
        </p>
        <Button type="primary" className="main-btn" onClick={onBuy}>До кошика</Button>
      </div>
    </div>
  )
}
