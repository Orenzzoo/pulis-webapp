import DocumentsModule from '../../components/records/DocumentsModule.jsx'
import { useAdminStore } from './store/useAdminStore.js'

// /admin/documents: the Concept B Documents page (all documents, for our approval, forms).
// Requests moved to /admin/requests; DocumentsModule redirects old ?view=requests links there.
export default function DocumentsPage() {
  return <DocumentsModule kind="admin" admin={useAdminStore()} />
}
