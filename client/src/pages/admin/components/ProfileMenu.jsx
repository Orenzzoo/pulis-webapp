import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useNavigate } from 'react-router-dom'
import { ChevronDown, CircleHelp, KeyRound, LogOut, UserPen } from 'lucide-react'
import AccountModal from './AccountModal.jsx'
import { useAdminStore } from '../store/useAdminStore.js'
import { displayName, initials } from '../utils/account.js'

export default function ProfileMenu() {
  const navigate = useNavigate()
  const { account, updateAccount } = useAdminStore()
  const [open, setOpen] = useState(false)
  const [modalTab, setModalTab] = useState(null) // null | 'profile' | 'password'
  const ref = useRef(null)

  // Close on outside click or Escape.
  useEffect(() => {
    if (!open) return
    const onDown = (e) => ref.current && !ref.current.contains(e.target) && setOpen(false)
    const onKey = (e) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  function openModal(tab) {
    setOpen(false)
    setModalTab(tab)
  }

  // No auth yet: signing out just returns to the login page.
  function signOut() {
    setOpen(false)
    navigate('/')
  }

  return (
    <div className="profile" ref={ref}>
      <button
        className="profile__trigger"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Account menu"
      >
        <span className="avatar">{initials(account)}</span>
        <ChevronDown size={15} className="profile__chevron" />
      </button>

      {open && (
        <div className="menu" role="menu">
          <div className="menu__header">
            <span className="avatar avatar--lg">{initials(account)}</span>
            <div>
              <strong>{displayName(account)}</strong>
              <small>@{account.username}</small>
              <small>{account.department} · {account.role}</small>
            </div>
          </div>
          <button role="menuitem" className="menu__item" onClick={() => openModal('profile')}>
            <UserPen size={16} /> Edit account
          </button>
          <button role="menuitem" className="menu__item" onClick={() => openModal('password')}>
            <KeyRound size={16} /> Change password
          </button>
          <button role="menuitem" className="menu__item" disabled title="Coming soon">
            <CircleHelp size={16} /> Help &amp; support
          </button>
          <div className="menu__sep" />
          <button role="menuitem" className="menu__item menu__item--danger" onClick={signOut}>
            <LogOut size={16} /> Sign out
          </button>
        </div>
      )}

      {/* Portal so the modal doesn't inherit the top bar's white text */}
      {modalTab &&
        createPortal(
          <AccountModal
            account={account}
            initialTab={modalTab}
            onSave={updateAccount}
            onClose={() => setModalTab(null)}
          />,
          document.body,
        )}
    </div>
  )
}
