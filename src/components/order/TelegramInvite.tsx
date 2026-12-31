import { useEffect, useState } from 'react'
import { Button } from 'antd'
import { observer } from 'mobx-react-lite'
import { createTelegramLink, getTelegram } from '../../api/account'
import { inviteToTelegram } from '../../api/guest'
import { useRootStore } from '../../stores/RootStore'
import './TelegramInvite.css'

/** The link works for 10 minutes, and people may read the page longer */
const RENEW_MS = 9 * 60 * 1000

interface Props {
  orderId: number
  /** The secret the order was made with. Without it the whole account is connected */
  token?: string
}

async function invite(orderId: number, token?: string): Promise<{ isConnected: boolean; url?: string }> {
  if (token) return inviteToTelegram(token, orderId)
  const { isAvailable, isConnected } = await getTelegram()
  return { isConnected, url: isAvailable && !isConnected ? (await createTelegramLink()).url : undefined }
}

/** News about a new order in the shop's bot. Shows nothing while the bot is off */
const TelegramInvite = observer(function TelegramInvite({ orderId, token }: Props) {
  const { settings } = useRootStore()
  const isOn = Boolean(settings.get('telegram_bot'))
  const [state, setState] = useState<{ isConnected: boolean; url?: string }>()

  useEffect(() => {
    if (!isOn) return
    // The connection is finished in Telegram, so its result is seen on the way back
    const load = () => { invite(orderId, token).then(setState).catch(() => {}) }
    load()
    const timer = setInterval(load, RENEW_MS)
    window.addEventListener('focus', load)
    return () => {
      clearInterval(timer)
      window.removeEventListener('focus', load)
    }
  }, [isOn, orderId, token])

  if (!state || (!state.isConnected && !state.url)) return null

  return (
    <div className="tg-invite">
      {state.isConnected ? (
        <p role="status">Telegram під'єднано. Напишемо туди, коли надійде оплата й коли відправимо замовлення.</p>
      ) : (
        <>
          <p>Напишемо в Telegram, коли надійде оплата й коли відправимо замовлення. Туди ж можна надіслати квитанцію.</p>
          <Button className="main-btn" href={state.url} target="_blank" rel="noopener noreferrer">Стежити в Telegram</Button>
        </>
      )}
    </div>
  )
})

export default TelegramInvite
