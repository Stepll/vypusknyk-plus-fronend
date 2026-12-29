import { useState } from 'react'
import { Button, Input, Tooltip } from 'antd'
import { EditOutlined } from '@ant-design/icons'
import { observer } from 'mobx-react-lite'
import { useRootStore } from '../../stores/RootStore'
import Breadcrumbs from '../ui/Breadcrumbs'
import './ConstructorHead.css'

interface ConstructorHeadProps {
  title: string
  /** Last part of the path to the page */
  current: string
  designName: string
  onRename: (name: string) => void
  onSave: () => void
  /** The heading continues the mat that lies under it */
  onMat?: boolean
}

/** Title of a constructor with the name of the design and the button that saves it */
const ConstructorHead = observer(function ConstructorHead({ title, current, designName, onRename, onSave, onMat }: ConstructorHeadProps) {
  const { auth } = useRootStore()
  const [editing, setEditing] = useState(false)

  return (
    <div className={onMat ? 'cons-head cons-head--mat' : 'cons-head'}>
      <div className="container">
        <Breadcrumbs path={[{ label: 'Головна', to: '/' }, { label: 'Конструктори', to: '/constructor' }]} current={current} />
        <div className="cons-head__row">
          <h1 className="page-title">{title}</h1>
          <div className="cons-design">
            {editing ? (
              <Input
                autoFocus
                value={designName}
                aria-label="Назва дизайну"
                onChange={e => onRename(e.target.value)}
                onBlur={() => setEditing(false)}
                onPressEnter={() => setEditing(false)}
              />
            ) : (
              <button type="button" className="cons-design__name" aria-label="Змінити назву дизайну" onClick={() => setEditing(true)}>
                {designName}
                <EditOutlined aria-hidden="true" />
              </button>
            )}
            <Tooltip title={auth.isLoggedIn ? undefined : 'Увійдіть, щоб зберегти'}>
              <Button size="large" className="cons-design__save" disabled={!auth.isLoggedIn} onClick={onSave}>
                Зберегти дизайн
              </Button>
            </Tooltip>
          </div>
        </div>
      </div>
    </div>
  )
})

export default ConstructorHead
