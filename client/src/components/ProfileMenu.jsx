import { lazy, useContext, useEffect, useId, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useNavigate } from 'react-router-dom'
import { ChevronDown, CircleHelp, KeyRound, LogOut, Palette, UserPen } from 'lucide-react'
import LazyModal from './LazyModal.jsx'
import WorkspaceViewLink from './WorkspaceViewLink.jsx'
import { WorkspaceShellContext } from './workspaceShellContext.js'
import { useSession } from '../session/useSession.js'
import { displayName, initials } from '../utils/account.js'
import { workspaceDestination } from '../utils/workspaceNavigation.js'

// Loaded on first open so pages never download the account forms up front.
const AccountModal = lazy(() => import('./AccountModal.jsx'))

export default function ProfileMenu({ embedded = false, compactAppearance }) {
  const navigate = useNavigate()
  const { account, updateAccount, changePassword, signOut: endSession } = useSession()
  const shell = useContext(WorkspaceShellContext)
  const [open, setOpen] = useState(false)
  const [modalTab, setModalTab] = useState(null) // null | 'profile' | 'password' | 'appearance'
  const ref = useRef(null)
  const trigger = useRef(null)
  const menu = useRef(null)
  const openAtEnd = useRef(false)
  const menuId = useId()
  const compact = Boolean(compactAppearance)

  // Close on outside click or Escape.
  useEffect(() => {
    if (!open) return
    if (compact) menu.current?.querySelector('input:checked')?.focus()
    else {
      const items = menu.current?.querySelectorAll('[role="menuitem"]:not(:disabled)')
      items?.[openAtEnd.current ? items.length - 1 : 0]?.focus()
    }
    openAtEnd.current = false
    const onDown = (e) => ref.current && !ref.current.contains(e.target) && setOpen(false)
    const onKey = (e) => {
      if (e.key !== 'Escape') return
      setOpen(false)
      trigger.current?.focus()
    }
    const downEvent = embedded ? 'pointerdown' : 'mousedown'
    document.addEventListener(downEvent, onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener(downEvent, onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open, compact, embedded])

  function openModal(tab) {
    setOpen(false)
    if (embedded) shell.openAccountSettings(tab, trigger.current)
    else setModalTab(tab)
  }

  function signOut() {
    setOpen(false)
    endSession()
    navigate(workspaceDestination('/', embedded))
  }

  function navigateMenu(event) {
    if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return
    const items = [...event.currentTarget.querySelectorAll('button:not(:disabled)')]
    const current = items.indexOf(event.target)
    const last = items.length - 1
    const next = {
      ArrowDown: current === last ? 0 : current + 1,
      ArrowUp: current <= 0 ? last : current - 1,
      Home: 0,
      End: last,
    }
    event.preventDefault()
    items[next[event.key]]?.focus()
  }

  function closeSettings() {
    setModalTab(null)
    requestAnimationFrame(() => trigger.current?.focus())
  }
  const settings = modalTab && (
    <LazyModal onClose={closeSettings}>
      <AccountModal account={account} initialTab={modalTab} onSave={updateAccount} onChangePassword={changePassword}
        onClose={closeSettings} />
    </LazyModal>
  )

  return (
    <div className={`profile${compact ? ' profile--compact' : ''}`} ref={ref} onBlur={(event) => {
      if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false)
    }}>
      <button
        className="profile__trigger"
        type="button"
        ref={trigger}
        onClick={() => setOpen((v) => !v)}
        onKeyDown={(event) => {
          if (event.key !== 'ArrowDown' && !(embedded && !compact && event.key === 'ArrowUp')) return
          event.preventDefault()
          if (open) {
            if (compact) menu.current?.querySelector('input:checked')?.focus()
            else {
              const items = menu.current?.querySelectorAll('[role="menuitem"]:not(:disabled)')
              items?.[event.key === 'ArrowUp' ? items.length - 1 : 0]?.focus()
            }
          } else {
            openAtEnd.current = event.key === 'ArrowUp'
            setOpen(true)
          }
        }}
        aria-haspopup={compact ? 'dialog' : 'menu'}
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        aria-label="Account menu"
      >
        <span className="avatar" aria-hidden="true">{initials(account)}</span>
        {embedded && !compact && (
          <span className="profile__identity">
            <strong>{displayName(account)}</strong>
            <small>{account.role} account</small>
          </span>
        )}
        {!compact && <ChevronDown size={14} className="profile__chevron" aria-hidden="true" />}
      </button>

      {open && (
        <div className={`menu${embedded ? ' workspace-account-menu' : ''}`} ref={menu} id={menuId}
          role={compact ? 'dialog' : 'menu'} aria-label="Account actions" onKeyDown={compact ? undefined : navigateMenu}>
          <div className="menu__header">
            <span className="avatar avatar--lg" aria-hidden="true">{initials(account)}</span>
            <div>
              <strong>{displayName(account)}</strong>
              <small>@{account.username}</small>
              <small>{embedded && account.department === account.role ? account.role : `${account.department} · ${account.role}`}</small>
            </div>
          </div>
          {compact && <div className="workspace-account-appearance">{compactAppearance}</div>}
          <button type="button" role={compact ? undefined : 'menuitem'} tabIndex={compact ? undefined : -1} className="menu__item" onClick={() => openModal('profile')}>
            <UserPen size={16} aria-hidden="true" /> {embedded ? 'Account settings' : 'Edit account'}
          </button>
          <button type="button" role={compact ? undefined : 'menuitem'} tabIndex={compact ? undefined : -1} className="menu__item" onClick={() => openModal('password')}>
            <KeyRound size={16} aria-hidden="true" /> Change password
          </button>
          {!compact && (
            <button type="button" role="menuitem" tabIndex={-1} className="menu__item" onClick={() => openModal('appearance')}>
              <Palette size={16} aria-hidden="true" /> Appearance
            </button>
          )}
          {!embedded && (
            <button role="menuitem" className="menu__item" disabled title="Coming soon">
              <CircleHelp size={16} /> Help &amp; support
            </button>
          )}
          {compact && <WorkspaceViewLink />}
          <div className="menu__sep" />
          <button type="button" role={compact ? undefined : 'menuitem'} tabIndex={compact ? undefined : -1} className="menu__item menu__item--danger" onClick={signOut}>
            <LogOut size={16} aria-hidden="true" /> Sign out
          </button>
        </div>
      )}

      {settings && createPortal(settings, document.body)}
    </div>
  )
}
