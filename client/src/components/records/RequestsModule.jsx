import { useCallback, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { FilePlus2, Inbox, Plus } from 'lucide-react'
import MyRequestDetail from '../MyRequestDetail.jsx'
import RequestDetail from '../RequestDetail.jsx'
import RequestDocumentModal from '../RequestDocumentModal.jsx'
import NewRequestModal from '../../pages/admin/components/NewRequestModal.jsx'
import RecordLayout from './RecordLayout.jsx'
import { EmptyList, NewSinceBanner, PageHead, RecordToolbar, SectionTabs } from './RecordParts.jsx'
import { RequestRows } from './RecordRows.jsx'
import { useActivity, useSeenWhileOpen } from '../../records/useActivity.js'
import { useRecords } from '../../records/useRecords.js'
import { useSession } from '../../session/useSession.js'
import { displayName } from '../../utils/account.js'
import { filterRequests, openCount, requestBox, requestBoxes } from '../../utils/recordViews.js'
import { REQUEST_TABS } from '../../utils/requests.js'
// .detail, .status, .tracker and the release forms are styled with the Classic pages for now.
import '../../pages/admin/Requests.css'
import '../../pages/admin/Documents.css'

// Concept B Requests for every role. "Asked of us": what other departments ask this one for
// (Admin also logs walk-ins there), handled from the inspector. "Sent by us": what this one
// asked for, tracked until it is released or declined. The Chief sees every request, read-only.
// URL: ?box=sent, ?id=<request>, ?new=1 (Admin's walk-in) or ?new=ask (request a document).
export default function RequestsModule() {
  const records = useRecords()
  const { requests, documents, departments } = records
  const { account } = useSession()
  const mine = account.department
  const isAdmin = account.role === 'Admin'
  const stationWide = account.role === 'Chief'
  const us = isAdmin ? 'Admin' : 'us'
  const [params, setParams] = useSearchParams()
  const [status, setStatus] = useState('all')
  const [query, setQuery] = useState('')
  const [feedback, setFeedback] = useState('')
  const { fresh, newFor, markSeen } = useActivity()

  const boxes = useMemo(() => requestBoxes(requests, mine, stationWide), [requests, mine, stationWide])
  const selectedId = params.get('id')
  const box = requestBox(boxes, selectedId, params.get('box'))
  const list = boxes[box]
  const selected = list.find((r) => r.id === selectedId) ?? null
  useSeenWhileOpen(selected)
  const { counts, shown } = useMemo(() => filterRequests(list, { status, query }), [list, status, query])
  const freshRequests = fresh.filter((f) => f.kind === 'request')
  const freshIn = (items) => items.filter(newFor).length
  const creating = params.get('new')

  // Keeps the box in the URL so Back and a reload land in the same list.
  const go = useCallback((next = {}, nextBox = box) => {
    setParams({ ...(nextBox === 'sent' && { box: 'sent' }), ...next })
  }, [box, setParams])
  const close = useCallback(() => go(), [go])

  function openBox(next) {
    setStatus('all')
    setFeedback('')
    go({}, next)
  }

  async function create(fields, sent) {
    const request = await records.createRequest(fields, { note: sent ? 'Sent request' : 'Logged walk-in request' })
    setStatus('all')
    setQuery('')
    setFeedback(sent ? `Request sent to ${fields.to}.` : 'Request logged.')
    go(request?.id ? { id: request.id } : {}, sent ? 'sent' : 'asked')
  }

  const inspector = selected && (box === 'asked'
    ? <RequestDetail key={selected.id} request={selected} documents={documents} store={records} mine={mine} onClose={close} />
    : <MyRequestDetail key={selected.id} request={selected} documents={documents} onClose={close} />)

  const head = (
    <PageHead
      title="Requests"
      intro={stationWide
        ? 'Every request between departments and where each one stands.'
        : `Handle what other departments ask ${us === 'us' ? 'you' : 'Admin'} for, and track the documents ${us === 'us' ? 'you' : 'Admin'} asked for.`}
    >
      {!stationWide && (
        <button type="button" className={`btn ${isAdmin ? 'btn--ghost' : 'btn--primary'}`} onClick={() => go({ new: 'ask' }, 'sent')}>
          <FilePlus2 size={16} aria-hidden="true" /> Request a document
        </button>
      )}
      {isAdmin && (
        <button type="button" className="btn btn--primary" onClick={() => go({ new: '1' }, 'asked')}>
          <Plus size={16} aria-hidden="true" /> Log walk-in request
        </button>
      )}
    </PageHead>
  )

  const banner = (
    <>
      <NewSinceBanner count={freshRequests.length} onMarkAll={() => markSeen(freshRequests.map((f) => f.id))} />
      {feedback && <p className="recmod__feedback" role="status">{feedback}</p>}
    </>
  )

  const listLabel = stationWide ? 'All requests' : box === 'sent' ? `Sent by ${us}` : `Asked of ${us}`

  return (
    <>
      <RecordLayout
        head={head}
        banner={banner}
        inspector={inspector}
        selectedId={selected?.id ?? null}
        onClose={close}
        listLabel={listLabel}
        empty={<><strong>No request selected</strong>Pick one from the list to see its details{stationWide ? '' : ' and next step'}.</>}
      >
        {!stationWide && (
          <SectionTabs
            label="Which requests"
            active={box}
            onChange={openBox}
            tabs={[
              { id: 'asked', label: `Asked of ${us}`, count: `${openCount(boxes.asked)} open`, alert: boxes.asked.some((r) => r.status === 'pending'), fresh: freshIn(boxes.asked) },
              { id: 'sent', label: `Sent by ${us}`, count: `${openCount(boxes.sent)} open`, fresh: freshIn(boxes.sent) },
            ]}
          />
        )}
        <RecordToolbar
          filters={REQUEST_TABS}
          active={status}
          counts={counts}
          onFilter={setStatus}
          query={query}
          onQuery={setQuery}
          placeholder="Search ID, document, department or name"
          searchLabel="Search requests"
        />
        {shown.length === 0 ? (
          <EmptyList Icon={Inbox}>
            {list.length ? 'No requests match.' : box === 'sent' ? `${us === 'us' ? 'You have' : 'Admin has'} not asked any department yet.` : 'No requests yet.'}
          </EmptyList>
        ) : (
          <RequestRows
            requests={shown}
            selectedId={selected?.id}
            party={stationWide ? 'both' : box === 'sent' ? 'to' : 'from'}
            newFor={newFor}
            label={listLabel}
            onSelect={(r) => {
              setFeedback('')
              go({ id: r.id })
            }}
          />
        )}
      </RecordLayout>

      {isAdmin && creating === '1' && (
        <NewRequestModal departments={departments.filter((d) => d !== mine)} onCreate={(f) => create(f, false)} onClose={close} />
      )}
      {!stationWide && creating === 'ask' && (
        <RequestDocumentModal
          department={mine}
          requester={displayName(account)}
          choices={departments.filter((d) => d !== mine)}
          onCreate={(f) => create(f, true)}
          onClose={close}
        />
      )}
    </>
  )
}
