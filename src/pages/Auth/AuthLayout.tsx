import type { ReactNode } from 'react'
import RibbonEditorPreview from '../../components/ui/RibbonEditorPreview'
import { GRADUATION_YEAR } from '../../constants/graduation'
import './AuthLayout.css'

const RIBBONS = [
  { color: 'blue', names: ['Марія Іваненко'] },
  { color: 'red', names: ['Андрій Коваленко'] },
  { color: 'blue-yellow', names: ['Олена Петренко'] },
] as const

interface AuthLayoutProps {
  title: string
  children: ReactNode
}

/** Signing in and everything around it: a short form, and ribbons on the mat where there is room for them */
export default function AuthLayout({ title, children }: AuthLayoutProps) {
  return (
    <div className="auth page">
      <div className="container">
        <div className="auth__form">
          <h1 className="page-title page-title--large">{title}</h1>
          {children}
        </div>
      </div>
      <div className="auth__mat mat" aria-hidden="true">
        {RIBBONS.map(({ color, names }) => (
          <RibbonEditorPreview key={color} mainText={`Випускник ${GRADUATION_YEAR}`} color={color} names={[...names]} whole />
        ))}
      </div>
    </div>
  )
}
