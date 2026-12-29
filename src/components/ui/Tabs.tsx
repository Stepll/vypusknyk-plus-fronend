import './Tabs.css'

interface TabsProps<T extends string> {
  /** What is chosen here, for a screen reader */
  label: string
  tabs: { key: T; label: string }[]
  current: T
  onChange: (key: T) => void
}

export default function Tabs<T extends string>({ label, tabs, current, onChange }: TabsProps<T>) {
  return (
    <div className="tabs" role="group" aria-label={label}>
      {tabs.map(tab => (
        <button key={tab.key} type="button" aria-pressed={tab.key === current} onClick={() => onChange(tab.key)}>
          {tab.label}
        </button>
      ))}
    </div>
  )
}
