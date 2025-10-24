const initial = { notice: null };

export default function reducer(state = initial, action) {
  switch (action.type) {
    case 'ui/NOTICE': return { ...state, notice: action.message };
    default: return state;
  }
}

export const notify = (message) => ({ type: 'ui/NOTICE', message });
