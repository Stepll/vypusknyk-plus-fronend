import { useState, useEffect } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { UserOutlined } from '@ant-design/icons'
import { observer } from 'mobx-react-lite'
import { useRootStore } from '../../stores/RootStore'
import { NAV_LINKS } from '../../constants/nav'
import './Navbar.css'

const Navbar = observer(function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false)
  const [hasGuestOrders, setHasGuestOrders] = useState(false)
  const location = useLocation()
  const navigate = useNavigate()
  const { cart, auth } = useRootStore()

  useEffect(() => {
    setMenuOpen(false)
  }, [location])

  useEffect(() => {
    setHasGuestOrders(!auth.isLoggedIn && !!localStorage.getItem('guestToken'))
  }, [location, auth.isLoggedIn])

  const isActive = (href: string) =>
    location.pathname === href || (href !== '/' && location.pathname.startsWith(href + '/'))

  return (
    <header className="navbar">
      <div className="navbar__inner">
        <Link to="/" className="navbar__logo">Випускник+</Link>

        <nav className="navbar__nav">
          {NAV_LINKS.map(link => (
            <Link
              key={link.href}
              to={link.href}
              className={`navbar__link ${isActive(link.href) ? 'navbar__link--active' : ''}`}
            >
              {link.label}
            </Link>
          ))}
          {hasGuestOrders && (
            <Link
              to="/orders/guest"
              className={`navbar__link ${isActive('/orders/guest') ? 'navbar__link--active' : ''}`}
            >
              Замовлення
              <span className="navbar__guest-dot" />
            </Link>
          )}
        </nav>

        <div className="navbar__actions">
          <Link to="/cart" className="navbar__cart">
            {cart.totalQty > 0 ? `Кошик, ${cart.totalQty}` : 'Кошик'}
          </Link>
          {auth.isLoggedIn ? (
            <button className="navbar__user" onClick={() => navigate('/account')} aria-label="Особистий кабінет">
              <UserOutlined />
              <span className="navbar__user-name">{auth.user!.name}</span>
            </button>
          ) : (
            <button className="navbar__user" onClick={() => navigate('/auth')} aria-label="Увійти">
              <UserOutlined />
            </button>
          )}
        </div>

        <button
          className="navbar__burger"
          onClick={() => setMenuOpen(o => !o)}
          aria-label={menuOpen ? 'Закрити меню' : 'Відкрити меню'}
          aria-expanded={menuOpen}
        >
          <span
            className="navbar__burger-line"
            style={{ transform: menuOpen ? 'rotate(45deg) translate(5px, 5px)' : 'none' }}
          />
          <span className="navbar__burger-line" style={{ opacity: menuOpen ? 0 : 1 }} />
          <span
            className="navbar__burger-line"
            style={{ transform: menuOpen ? 'rotate(-45deg) translate(5px, -5px)' : 'none' }}
          />
        </button>
      </div>

      <AnimatePresence>
        {menuOpen && (
          <motion.div
            className="navbar__mobile-menu"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2 }}
          >
            <nav className="navbar__mobile-nav">
              {NAV_LINKS.map(link => (
                <Link
                  key={link.href}
                  to={link.href}
                  className={`navbar__mobile-link ${isActive(link.href) ? 'navbar__mobile-link--active' : ''}`}
                >
                  {link.label}
                </Link>
              ))}
              {hasGuestOrders && (
                <Link
                  to="/orders/guest"
                  className={`navbar__mobile-link ${isActive('/orders/guest') ? 'navbar__mobile-link--active' : ''}`}
                >
                  Мої замовлення
                </Link>
              )}
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  )
})

export default Navbar
