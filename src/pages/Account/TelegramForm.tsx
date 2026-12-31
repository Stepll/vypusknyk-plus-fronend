import { useEffect, useState } from 'react'
import { Button } from 'antd'
import { createTelegramLink, disconnectTelegram, getTelegram, type TelegramConnection } from '../../api/account'
import { useRootStore } from '../../stores/RootStore'

/** Connects the shop's bot: news about orders, receipts and the chat in Telegram */
export default function TelegramForm() {
  const { toast } = useRootStore()
  const [connection, setConnection] = useState<TelegramConnection>()
  const [url, setUrl] = useState<string>()
  const [busy, setBusy] = useState(false)

  // The connection is finished in Telegram, so its result is seen on the way back
  useEffect(() => {
    const load = () => { getTelegram().then(setConnection).catch(() => {}) }
    load()
    window.addEventListener('focus', load)
    return () => window.removeEventListener('focus', load)
  }, [])

  async function run(action: () => Promise<void>) {
    setBusy(true)
    try {
      await action()
    } catch (err) {
      toast.show(err instanceof Error ? err.message : 'Не вдалося. Спробуйте ще раз')
    } finally {
      setBusy(false)
    }
  }

  const connect = () => run(async () => setUrl((await createTelegramLink()).url))
  const disconnect = () => run(async () => {
    await disconnectTelegram()
    setConnection({ isAvailable: true, isConnected: false })
    setUrl(undefined)
    toast.show('Telegram від\'єднано')
  })

  if (!connection?.isAvailable) return null

  return (
    <section>
      <h2>Telegram</h2>
      {connection.isConnected ? (
        <>
          <p>Під'єднано: {connection.name}{connection.username && ` (@${connection.username})`}. Пишемо туди про оплату й відправлення.</p>
          <Button className="main-btn" loading={busy} onClick={disconnect}>Від'єднати</Button>
        </>
      ) : url ? (
        <>
          <p>Відкрийте бота й підтвердьте, що це ваш акаунт. Посилання діє 10 хвилин.</p>
          <Button type="primary" className="main-btn" href={url} target="_blank" rel="noopener noreferrer">Відкрити Telegram</Button>
        </>
      ) : (
        <>
          <p>У боті видно ваші замовлення, туди ж можна надіслати квитанцію або написати менеджеру.</p>
          <Button type="primary" className="main-btn" loading={busy} onClick={connect}>Під'єднати Telegram</Button>
        </>
      )}
    </section>
  )
}
