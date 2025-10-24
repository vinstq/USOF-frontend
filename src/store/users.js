import api from '../api/axios';

const START = 'users/START';
const ERROR = 'users/ERROR';
const SET   = 'users/SET';

const initial = {
  byId: {},
  loading: {},
  error: {}        
};

export default function reducer(state = initial, action) {
  switch (action.type) {
    case START:
      return {
        ...state,
        loading: { ...state.loading, [action.id]: true },
        error:   { ...state.error,   [action.id]: null }
      };
    case ERROR:
      return {
        ...state,
        loading: { ...state.loading, [action.id]: false },
        error:   { ...state.error,   [action.id]: action.error || 'Error' }
      };
    case SET:
      return {
        ...state,
        loading: { ...state.loading, [action.user.id]: false },
        error:   { ...state.error,   [action.user.id]: null },
        byId:    { ...state.byId,    [action.user.id]: action.user }
      };
    default:
      return state;
  }
}

export const fetchUserById = (id) => async (dispatch, getState) => {
  if (!id) return;
  const { users } = getState();
  if (users.byId[id] || users.loading[id]) return;

  dispatch({ type: START, id });
  try {
    const { data } = await api.get(`/users/${id}`);
    dispatch({ type: SET, user: data });
  } catch (e) {
    dispatch({ type: ERROR, id, error: e.response?.data?.message || e.message });
  }
};
