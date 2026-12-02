// Pure state updates for the PCR store. When the API exists, the provider calls it first
// and dispatches the server's response through these actions.
export function pcrReducer(state, action) {
  switch (action.type) {
    case 'report/add':
      return { ...state, reports: [action.report, ...state.reports] }

    default:
      return state
  }
}
