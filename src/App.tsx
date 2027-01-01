import { useEffect } from 'react'
import { Routes, Route, useLocation } from 'react-router-dom'
import { ConfigProvider } from 'antd'
import { observer } from 'mobx-react-lite'
import { RootStoreContext, useRootStore } from './stores/RootStore'
import rootStore from './stores/RootStore'
import { useRouteMeta } from './hooks/usePageMeta'
import { useScrollToTop } from './hooks/useScrollToTop'
import Navbar from './components/layout/Navbar'
import Footer from './components/layout/Footer'
import Home from './pages/Home/Home'
import Catalog from './pages/Catalog/Catalog'
import Events from './pages/Events/Events'
import About from './pages/About/About'
import Contacts from './pages/Contacts/Contacts'
import ProductPage from './pages/ProductPage/ProductPage'
import Landing from './pages/Landing/Landing'
import { LANDINGS, landingPath } from './constants/landings'
import Cart from './pages/Cart/Cart'
import RepeatOrder from './pages/RepeatOrder/RepeatOrder'
import CartLink from './pages/CartLink/CartLink'
import CartToast from './components/ui/CartToast'
import ChatWidget from './components/chat/ChatWidget'
import ConstructorHub from './pages/ConstructorHub/ConstructorHub'
import RibbonConstructor from './pages/RibbonConstructor/RibbonConstructor'
import BadgeConstructor from './pages/BadgeConstructor/BadgeConstructor'
import CertificateConstructor from './pages/CertificateConstructor/CertificateConstructor'
import Checkout from './pages/Checkout/Checkout'
import OrderSuccess from './pages/OrderSuccess/OrderSuccess'
import Auth from './pages/Auth/Auth'
import Account from './pages/Account/Account'
import NotFound from './pages/NotFound/NotFound'
import OrderDetail from './pages/OrderDetail/OrderDetail'
import Draft from './pages/Draft/Draft'
import GuestOrders from './pages/GuestOrders/GuestOrders'
import InfoPage from './pages/InfoPage/InfoPage'
import VerifyEmail from './pages/VerifyEmail/VerifyEmail'
import ForgotPassword from './pages/PasswordReset/ForgotPassword'
import ResetPassword from './pages/PasswordReset/ResetPassword'
import Promotions from './pages/Promotions/Promotions'

const antdTheme = {
  token: {
    colorPrimary: '#2f5649',
    colorLink: '#2f5649',
    colorLinkHover: '#1f3d33',
    colorSuccess: '#1f7a4d',
    colorWarning: '#8a5a00',
    colorError: '#a3302b',
    colorText: '#1f332c',
    colorTextPlaceholder: '#64786e',
    colorBorder: '#6f8a7e',
    borderRadius: 0,
    borderRadiusLG: 0,
    borderRadiusSM: 0,
    borderRadiusXS: 0,
    fontSize: 15,
    controlHeightLG: 48,
    fontFamily: "'Commissioner Variable', 'Segoe UI', system-ui, sans-serif",
  },
}

function AppInner() {
  const { settings } = useRootStore()
  const { pathname, search } = useLocation()
  useRouteMeta(pathname, search)
  useScrollToTop(pathname)

  useEffect(() => { settings.load() }, [])

  if (settings.loaded && settings.getBool('maintenance_mode', false)) {
    return (
      <main className="page container">
        <h1 className="page-title page-title--large">Технічні роботи</h1>
        <p className="page-lead">{settings.get('maintenance_text', 'Сайт тимчасово недоступний. Спробуйте пізніше.')}</p>
      </main>
    )
  }

  return (
    <>
      <Navbar />
      <CartToast />
      <ChatWidget />
      <main>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/catalog" element={<Catalog />} />
          <Route path="/catalog/:id" element={<ProductPage />} />
          {LANDINGS.map(l => <Route key={l.slug} path={landingPath(l)} element={<Landing key={l.slug} landing={l} />} />)}
          <Route path="/cart" element={<Cart />} />
          <Route path="/order" element={<CartLink />} />
          <Route path="/events" element={<Events />} />
          <Route path="/promotions" element={<Promotions />} />
          <Route path="/about" element={<About />} />
          <Route path="/contacts" element={<Contacts />} />
          <Route path="/constructor" element={<ConstructorHub />} />
          <Route path="/constructor/ribbon" element={<RibbonConstructor />} />
          <Route path="/constructor/badge" element={<BadgeConstructor />} />
          <Route path="/constructor/certificate" element={<CertificateConstructor />} />
          <Route path="/checkout" element={<Checkout />} />
          <Route path="/order-success" element={<OrderSuccess />} />
          <Route path="/auth" element={<Auth />} />
          <Route path="/account" element={<Account />} />
          <Route path="/orders/:id" element={<OrderDetail />} />
          <Route path="/orders/:id/repeat" element={<RepeatOrder />} />
          <Route path="/orders/guest" element={<GuestOrders />} />
          <Route path="/draft/:token" element={<Draft />} />
          <Route path="/verify-email" element={<VerifyEmail />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/reset-password" element={<ResetPassword />} />
          <Route path="/privacy" element={<InfoPage />} />
          <Route path="/terms" element={<InfoPage />} />
          <Route path="/returns" element={<InfoPage />} />
          <Route path="/delivery" element={<InfoPage />} />
          <Route path="/faq" element={<InfoPage />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
      <Footer />
    </>
  )
}

const AppInnerObserver = observer(AppInner)

function App() {
  return (
    <RootStoreContext.Provider value={rootStore}>
      <ConfigProvider theme={antdTheme}>
        <AppInnerObserver />
      </ConfigProvider>
    </RootStoreContext.Provider>
  )
}

export default App
