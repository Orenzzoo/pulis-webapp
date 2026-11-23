// Pure state updates for the Operations store. Same pattern as the admin store: when the API
// exists, the provider calls it first and dispatches the server's response through these actions.
export function opsReducer(state, action) {
  switch (action.type) {
    case 'sector/add':
      return state.sectors.includes(action.name) ? state : { ...state, sectors: [...state.sectors, action.name] }

    case 'intervention/add':
      return { ...state, interventions: [action.item, ...state.interventions] }

    case 'intervention/logout':
      return {
        ...state,
        interventions: state.interventions.map((i) =>
          i.id === action.id && !i.endAt ? { ...i, endAt: action.endAt, remarks: action.remarks } : i,
        ),
      }

    default:
      return state
  }
}
