// Just enough of a DOM for react-dom/client to mount components that render nothing, so a test can
// run a provider's real effects and state updates without a browser or a DOM library. Import this
// before react-dom/client. Each test file runs in its own process, so the globals stay here.
const noop = () => {}

const document = {
  nodeType: 9,
  activeElement: null,
  documentElement: { style: {} },
  addEventListener: noop,
  removeEventListener: noop,
  createElement: () => ({ style: {}, setAttribute: noop }),
}

globalThis.window = globalThis
globalThis.document = document
globalThis.HTMLIFrameElement = class {}
globalThis.IS_REACT_ACT_ENVIRONMENT = true

// A container element for createRoot. Nothing is ever added to it.
export function headlessContainer() {
  return {
    nodeType: 1,
    nodeName: 'DIV',
    tagName: 'DIV',
    namespaceURI: 'http://www.w3.org/1999/xhtml',
    ownerDocument: document,
    childNodes: [],
    firstChild: null,
    textContent: '',
    addEventListener: noop,
    removeEventListener: noop,
    appendChild: noop,
    removeChild: noop,
  }
}
