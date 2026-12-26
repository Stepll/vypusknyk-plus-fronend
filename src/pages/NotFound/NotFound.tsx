import { Link } from 'react-router-dom'
import { Button } from 'antd'
import RibbonEditorPreview from '../../components/ui/RibbonEditorPreview'
import './NotFound.css'

export default function NotFound() {
  return (
    <div className="nf-page">
      <div className="nf-card">

        <div className="nf-ribbon-wrap">
          <RibbonEditorPreview mainText="Помилка 404" color="blue" tight />
        </div>

        <h1 className="nf-title">Ця сторінка пішла на випускний</h1>
        <p className="nf-subtitle">
          Схоже, ця сторінка отримала атестат і покинула школу
        </p>

        <Link to="/catalog">
          <Button type="primary" className="nf-btn">
            Повернутись до каталогу
          </Button>
        </Link>

      </div>
    </div>
  )
}
