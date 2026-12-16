import { useId, useState } from 'react'
import { X } from 'lucide-react'
import { displayName, initials } from '../utils/account.js'
import { useEscapeKey } from '../utils/useEscapeKey.js'
import { useModalFocus } from '../utils/useModalFocus.js'
import AccountPasswordForm from './AccountPasswordForm.jsx'
import AccountProfileForm from './AccountProfileForm.jsx'
import AppearanceSettings from './AppearanceSettings.jsx'
import WorkspaceDialog from './WorkspaceDialog.jsx'
import './AccountModal.css'

export default function AccountModal({ account, initialTab = 'profile', onSave, onChangePassword, onClose, workspace = false }) {
  const [tab, setTab] = useState(initialTab)
  const titleId = useId()
  // The workspace dialog handles Escape itself (its cancel event).
  useEscapeKey(onClose, !workspace)
  // The plain modal traps Tab and gives focus back on close; the workspace dialog is native and does both.
  const dialogRef = useModalFocus(!workspace)
  const card = (
    <div ref={workspace ? undefined : dialogRef} className={`modal__card account-modal${workspace ? ' account-settings' : ''}`}
      onMouseDown={(event) => event.stopPropagation()} role={workspace ? undefined : 'dialog'}
      aria-modal={workspace ? undefined : 'true'} aria-labelledby={workspace ? undefined : titleId}>
      <header className="modal__head">
        <div className="account__head">
          <span className="avatar avatar--lg" aria-hidden="true">{initials(account)}</span>
          <div>
            <h2 id={titleId}>Account settings</h2>
            <p>{workspace ? displayName(account) : `${account.department} · ${account.role}`}</p>
          </div>
        </div>
        <button type="button" className="modal__close" onClick={onClose} aria-label="Close account settings"><X size={20} aria-hidden="true" /></button>
      </header>

      <div className="account__tabs">
        <div className="segmented" role="group" aria-label="Account sections">
          <button type="button" className={tab === 'profile' ? 'is-active' : ''} aria-pressed={tab === 'profile'} onClick={() => setTab('profile')}>Profile</button>
          <button type="button" className={tab === 'password' ? 'is-active' : ''} aria-pressed={tab === 'password'} onClick={() => setTab('password')}>Password</button>
          <button type="button" className={tab === 'appearance' ? 'is-active' : ''} aria-pressed={tab === 'appearance'} onClick={() => setTab('appearance')}>Appearance</button>
        </div>
      </div>

      {tab === 'profile' && <AccountProfileForm account={account} onSave={onSave} onClose={onClose} workspace={workspace} />}
      {tab === 'password' && <AccountPasswordForm onChangePassword={onChangePassword} onClose={onClose} workspace={workspace} />}
      {tab === 'appearance' && <AppearanceSettings onClose={onClose} workspace={workspace} />}
    </div>
  )

  return workspace ? (
    <WorkspaceDialog labelledBy={titleId} onClose={onClose}>{card}</WorkspaceDialog>
  ) : <div className="modal" onMouseDown={onClose}>{card}</div>
}
