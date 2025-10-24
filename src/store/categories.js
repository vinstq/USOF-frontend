import api from '../api/axios';

const initial = {
  list: [],          
  byId: {},        
  loading: false,
  error: null,
  postsByCategory: {},
};

const SET_LOADING = 'categories/setLoading';
const SET_ERROR   = 'categories/setError';
const SET_LIST    = 'categories/setList';
const UPSERT_ONE  = 'categories/upsertOne';
const REMOVE_ONE  = 'categories/removeOne';

const SET_CAT_POSTS_LOADING = 'categories/setCatPostsLoading';
const SET_CAT_POSTS_ERROR   = 'categories/setCatPostsError';
const SET_CAT_POSTS         = 'categories/setCatPosts';

export default function reducer(state = initial, action) {
  switch (action.type) {
    case SET_LOADING: return { ...state, loading: action.payload, error: null };
    case SET_ERROR:   return { ...state, error: action.payload, loading: false };
    case SET_LIST: {
      const byId = { ...state.byId };
      action.payload.forEach(c => { byId[c.id ?? c._id] = c; });
      return { ...state, list: action.payload, byId, loading: false, error: null };
    }
    case UPSERT_ONE: {
      const id = action.payload.id ?? action.payload._id;
      const list = [...state.list];
      const idx = list.findIndex(x => String(x.id ?? x._id) === String(id));
      if (idx >= 0) list[idx] = action.payload;
      else list.unshift(action.payload);
      return {
        ...state,
        list,
        byId: { ...state.byId, [id]: action.payload },
      };
    }
    case REMOVE_ONE: {
      const id = action.payload;
      const list = state.list.filter(x => String(x.id ?? x._id) !== String(id));
      const byId = { ...state.byId };
      delete byId[id];
      const postsByCategory = { ...state.postsByCategory };
      delete postsByCategory[id];
      return { ...state, list, byId, postsByCategory };
    }
    case SET_CAT_POSTS_LOADING: {
      const { categoryId, loading } = action.payload;
      return {
        ...state,
        postsByCategory: {
          ...state.postsByCategory,
          [categoryId]: { ...(state.postsByCategory[categoryId] || {}), loading, error: null }
        }
      };
    }
    case SET_CAT_POSTS_ERROR: {
      const { categoryId, error } = action.payload;
      return {
        ...state,
        postsByCategory: {
          ...state.postsByCategory,
          [categoryId]: { ...(state.postsByCategory[categoryId] || {}), loading:false, error }
        }
      };
    }
    case SET_CAT_POSTS: {
      const { categoryId, list } = action.payload;
      return {
        ...state,
        postsByCategory: {
          ...state.postsByCategory,
          [categoryId]: { loading:false, error:null, list }
        }
      };
    }
    default: return state;
  }
}

const setLoading = (v) => ({ type: SET_LOADING, payload: v });
const setError   = (e) => ({ type: SET_ERROR, payload: e });
const setList    = (arr) => ({ type: SET_LIST, payload: arr });
const upsertOne  = (obj) => ({ type: UPSERT_ONE, payload: obj });
const removeOne  = (id)  => ({ type: REMOVE_ONE, payload: id });

const setCatPostsLoading = (categoryId, loading) => ({ type: SET_CAT_POSTS_LOADING, payload: { categoryId, loading }});
const setCatPostsError   = (categoryId, error)   => ({ type: SET_CAT_POSTS_ERROR,   payload: { categoryId, error }});
const setCatPosts        = (categoryId, list)    => ({ type: SET_CAT_POSTS,        payload: { categoryId, list }});

export const fetchCategories = () => async (dispatch) => {
  dispatch(setLoading(true));
  try {
    const { data } = await api.get('/categories'); 
    dispatch(setList(Array.isArray(data) ? data : data?.items || []));
  } catch (e) {
    dispatch(setError(e?.response?.data?.message || e.message));
  }
};

export const fetchCategory = (id) => async (dispatch) => {
  try {
    const { data } = await api.get(`/categories/${encodeURIComponent(id)}`);
    dispatch(upsertOne(data));
  } catch (e) {
  }
};

export const fetchCategoryPosts = (categoryId) => async (dispatch) => {
  dispatch(setCatPostsLoading(categoryId, true));
  try {
    const { data } = await api.get(`/categories/${encodeURIComponent(categoryId)}/posts`);
    dispatch(setCatPosts(categoryId, Array.isArray(data) ? data : data?.items || []));
  } catch (e) {
    dispatch(setCatPostsError(categoryId, e?.response?.data?.message || e.message));
  }
};

export const createCategory = (payload) => async (dispatch) => {
  const { data } = await api.post('/categories', payload);
  dispatch(upsertOne(data));
  return data;
};

export const updateCategory = (id, payload) => async (dispatch) => {
  const { data } = await api.patch(`/categories/${encodeURIComponent(id)}`, payload);
  dispatch(upsertOne(data));
  return data;
};

export const deleteCategory = (id) => async (dispatch) => {
  await api.delete(`/categories/${encodeURIComponent(id)}`);
  dispatch(removeOne(id));
};
