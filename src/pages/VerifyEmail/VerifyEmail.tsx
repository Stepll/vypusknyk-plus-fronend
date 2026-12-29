import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Button } from 'antd'
import AuthLayout from '../Auth/AuthLayout'

const BASE_URL = import.meta.env.VITE_API_URL ?? ''

type Status = 'loading' | 'success' | 'error'

export default function VerifyEmail() {
  const [searchParams] = useSearchParams()
  const [status, setStatus] = useState<Status>('loading')

  useEffect(() => {
    const token = searchParams.get('token')
    if (!token) { setStatus('error'); return }

    fetch(`${BASE_URL}/api/v1/auth/verify-email?token=${encodeURIComponent(token)}`)
      .then(res => {
        if (res.ok) setStatus('success')
        else setStatus('error')
      })
      .catch(() => setStatus('error'))
  }, [searchParams])

  if (status === 'loading') return <AuthLayout title="Перевіряємо посилання"><p>Зачекайте кілька секунд.</p></AuthLayout>

  if (status === 'error') {
    return (
      <AuthLayout title="Посилання недійсне">
        <p>Воно застаріло або вже було використане. Новий лист можна надіслати в особистому кабінеті.</p>
        <Link to="/account"><Button type="primary" className="main-btn">Відкрити кабінет</Button></Link>
        <Link to="/contacts" className="main-link">Написати нам</Link>
      </AuthLayout>
    )
  }

  return (
    <AuthLayout title="Email підтверджено">
      <p>Ваш акаунт активовано.</p>
      <Link to="/account"><Button type="primary" className="main-btn">Відкрити кабінет</Button></Link>
      <Link to="/catalog" className="main-link">Перейти до каталогу</Link>
    </AuthLayout>
  )
}
