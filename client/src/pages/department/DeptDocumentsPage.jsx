import DocumentsModule from '../../components/records/DocumentsModule.jsx'

// Documents for every department role (Operations, PCR, the six others) and, `stationWide`, for
// the Chief: the Concept B Documents page. Requests have their own page next to it; old
// ?view=requests / ?view=asked links redirect there, and Operations and PCR layouts send legacy
// `?layout=workspace` links to this page without it.
export default function DeptDocumentsPage({ stationWide = false }) {
  return <DocumentsModule kind={stationWide ? 'chief' : 'department'} />
}
