import { Link } from 'react-router-dom'
import { Button } from 'antd'
import CuttingMat from '../../components/ui/CuttingMat'
import RibbonEditorPreview from '../../components/ui/RibbonEditorPreview'
import './NotFound.css'

export default function NotFound() {
  return (
    <div className="not-found">
      <CuttingMat>
        <RibbonEditorPreview mainText="Помилка 404" color="blue" whole />
      </CuttingMat>
      <div className="container">
        <h1 className="page-title">Ця сторінка пішла на випускний</h1>
        <p className="page-lead">Перевірте адресу або оберіть стрічку в каталозі.</p>
        <Link to="/catalog"><Button type="primary" className="main-btn">Перейти до каталогу</Button></Link>
      </div>
    </div>
  )
}
