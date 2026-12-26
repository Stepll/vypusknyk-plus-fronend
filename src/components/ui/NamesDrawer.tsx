import { Drawer, Input } from 'antd'
import NamesFields from './NamesFields'
import type { NamesData } from '../../utils/names'
import './NamesDrawer.css'

interface NamesDrawerProps {
  open: boolean
  onClose: () => void
  data: NamesData
  onChange: (data: NamesData) => void
}

export default function NamesDrawer({ open, onClose, data, onChange }: NamesDrawerProps) {
  return (
    <Drawer title="Список для іменних стрічок" placement="right" open={open} onClose={onClose} size={440}>
      <div className="names-drawer">
        <div>
          <label className="names-drawer__label" htmlFor="names-drawer-school">Навчальний заклад</label>
          <Input
            id="names-drawer-school"
            value={data.school}
            onChange={e => onChange({ ...data, school: e.target.value })}
            placeholder="необов'язково"
            size="large"
          />
        </div>
        <NamesFields groups={data.groups} onChange={groups => onChange({ ...data, groups })} />
      </div>
    </Drawer>
  )
}
