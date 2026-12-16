import assert from 'node:assert/strict'
import test from 'node:test'
import { MOCK_AUDIT_LOG } from '../src/pages/audit/data/mockAuditLog.js'
import {
  actionInfo,
  categoryActionPrefixes,
  dateBoundsManila,
  detailEntries,
  filterAuditEntries,
  fmtManilaFull,
  formatEntity,
  isClientReported,
  mapAuditRow,
  summarizeDetail,
  SYSTEM_USER_ID,
} from '../src/pages/audit/utils/auditLog.js'

test('mapAuditRow handles active, disabled, missing, and system actors', () => {
  const active = mapAuditRow({
    id: 'e-1',
    user_id: 'u-1',
    action: 'document.upload',
    entity: 'document',
    entity_id: 'd-1',
    detail: { code: 'DOC-100', title: 'Test Memo' },
    ip: '10.0.0.5',
    created_at: '2026-12-10T04:00:00.000Z',
    profiles: {
      rank: 'PSSg',
      first_name: 'Maria',
      last_name: 'Santos',
      username: 'm.santos',
      is_active: true,
      departments: { name: 'Admin Dept' },
    },
  })
  assert.equal(active.actor.name, 'PSSg Maria Santos')
  assert.equal(active.actor.department, 'Admin Dept')
  assert.equal(active.actor.isActive, true)
  assert.equal(active.actor.isSystem, false)

  const disabled = mapAuditRow({
    id: 'e-2',
    user_id: 'u-2',
    action: 'auth.login',
    entity: 'session',
    detail: null,
    created_at: '2026-12-10T04:00:00.000Z',
    profiles: { rank: 'Pat', first_name: 'Former', last_name: 'Clerk', username: 'f.clerk', is_active: false },
  })
  assert.equal(disabled.actor.isActive, false)
  assert.deepEqual(disabled.detail, {})

  const system = mapAuditRow({
    id: 'e-3',
    user_id: null,
    action: 'system.cleanup',
    entity: 'audit_log',
    detail: {},
    created_at: '2026-12-10T04:00:00.000Z',
    profiles: null,
  })
  assert.equal(system.actor.id, SYSTEM_USER_ID)
  assert.equal(system.actor.isSystem, true)
  assert.equal(system.actor.name, 'System')

  const orphan = mapAuditRow({
    id: 'e-4',
    user_id: 'u-gone',
    action: 'document.view',
    entity: 'document',
    detail: {},
    created_at: '2026-12-10T04:00:00.000Z',
    profiles: null,
  })
  assert.equal(orphan.actor.name, 'Removed account')
  assert.equal(orphan.actor.isActive, false)
})

test('actionInfo maps known actions and gracefully formats unknown future actions', () => {
  assert.equal(actionInfo('request.release').label, 'Released request')
  assert.equal(actionInfo('request.release').category, 'request')
  assert.equal(actionInfo('account.disabled').tone, 'danger')

  const unknown = actionInfo('document.archive_batch')
  assert.equal(unknown.label, 'Archive batch')
  assert.equal(unknown.category, 'document')
  assert.equal(unknown.tone, 'neutral')
})

test('categoryActionPrefixes includes cross-prefix actions for live audit queries', () => {
  assert.deepEqual(categoryActionPrefixes('all'), [])
  assert.deepEqual(categoryActionPrefixes(''), [])
  const ops = categoryActionPrefixes('operations')
  assert.ok(ops.includes('operations.'))
  assert.ok(ops.includes('sector.'))
  assert.ok(ops.includes('intervention.'))
  const acct = categoryActionPrefixes('account')
  assert.ok(acct.includes('account.'))
  assert.ok(acct.includes('profile.'))
  assert.deepEqual(categoryActionPrefixes('document'), ['document.'])
})

test('summarizeDetail and detailEntries produce readable summaries without raw JSON', () => {
  const entry = {
    action: 'document.download',
    entity: 'document',
    entityId: 'DOC-552',
    detail: { code: 'DOC-552', title: 'Memo 22-118', from: 'approved', to: 'released', source: 'client' },
  }
  assert.equal(summarizeDetail(entry), 'DOC-552 · Memo 22-118 · Approved → Released')
  assert.equal(isClientReported(entry), true)

  const rows = detailEntries(entry.detail)
  assert.equal(rows.find((r) => r.key === 'source')?.value, 'Web client (browser-reported)')
  assert.equal(formatEntity('document_request'), 'Request')
  assert.match(fmtManilaFull('2026-12-10T04:00:00.000Z'), /PHT$/)
})

test('dateBoundsManila uses +08:00 boundaries and ignores invalid dates', () => {
  assert.deepEqual(dateBoundsManila('2026-12-10', '2026-12-11'), {
    startIso: '2026-12-10T00:00:00.000+08:00',
    endIso: '2026-12-11T23:59:59.999+08:00',
  })
  assert.deepEqual(dateBoundsManila('bad', ''), { startIso: null, endIso: null })
})

test('filterAuditEntries filters by user, system actor, action, category, date range, and query', () => {
  const sample = [
    {
      id: '1',
      action: 'auth.login',
      entity: 'session',
      entityId: null,
      detail: { username: 'chief' },
      ip: '',
      createdAt: '2026-12-10T01:00:00.000+08:00',
      actor: { id: 'U-4', name: 'PCol Station Chief', username: 'chief', department: 'Office of the Chief', isActive: true, isSystem: false },
    },
    {
      id: '2',
      action: 'account.disabled',
      entity: 'profile',
      entityId: 'U-099',
      detail: { target_username: 'f.clerk', note: 'Transferred' },
      ip: '',
      createdAt: '2026-12-08T15:00:00.000+08:00',
      actor: { id: 'U-1', name: 'PSSg Admin Staff', username: 'admin.staff', department: 'Admin Dept', isActive: true, isSystem: false },
    },
    {
      id: '3',
      action: 'system.retention_check',
      entity: 'audit_log',
      entityId: null,
      detail: { note: 'Integrity verified' },
      ip: '',
      createdAt: '2026-12-05T02:00:00.000+08:00',
      actor: { id: SYSTEM_USER_ID, name: 'System', username: '', department: 'Automated', isActive: true, isSystem: true },
    },
  ]

  assert.deepEqual(filterAuditEntries(sample, { userId: 'U-4' }).map((e) => e.id), ['1'])
  assert.deepEqual(filterAuditEntries(sample, { userId: SYSTEM_USER_ID }).map((e) => e.id), ['3'])
  assert.deepEqual(filterAuditEntries(sample, { action: 'account.disabled' }).map((e) => e.id), ['2'])
  assert.deepEqual(filterAuditEntries(sample, { category: 'auth' }).map((e) => e.id), ['1'])
  assert.deepEqual(filterAuditEntries(sample, { fromDate: '2026-12-08', toDate: '2026-12-09' }).map((e) => e.id), ['2'])
  assert.deepEqual(filterAuditEntries(sample, { query: 'f.clerk' }).map((e) => e.id), ['2'])
})

test('MOCK_AUDIT_LOG is ordered newest first and includes active, disabled, and system entries', () => {
  assert.ok(MOCK_AUDIT_LOG.length > 20, 'should span more than one page')
  for (let i = 1; i < MOCK_AUDIT_LOG.length; i++) {
    assert.ok(Date.parse(MOCK_AUDIT_LOG[i - 1].createdAt) >= Date.parse(MOCK_AUDIT_LOG[i].createdAt))
  }
  assert.ok(MOCK_AUDIT_LOG.some((e) => e.actor.isSystem))
  assert.ok(MOCK_AUDIT_LOG.some((e) => !e.actor.isSystem && !e.actor.isActive))
})
