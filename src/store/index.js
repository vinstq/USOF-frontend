import {
  legacy_createStore as createStore,
  applyMiddleware,
  compose,
  combineReducers,
} from 'redux';
import { thunk } from 'redux-thunk';

import auth from './auth';
import posts from './posts';
import comments from './comments';
import users from './users';
import categories from './categories';
import ui from './ui';
import adminUsers from './adminUsers';

const appReducer = combineReducers({
  auth,
  posts,
  comments,
  users,
  categories,
  ui,
  adminUsers,
});

function rootReducer(state, action = { type: '@@INIT' }) {
  if (!action || typeof action.type === 'undefined') {
    if (process.env.NODE_ENV !== 'production') {
      console.warn('⚠️ dispatch(undefined) перехоплено rootReducer', action);
      console.trace();
    }
    return state ?? appReducer(undefined, { type: '@@INIT' });
  }
  return appReducer(state, action);
}

const guard = () => next => action => {
  if (typeof action === 'undefined') {
    console.error('❌ Dispatch of undefined action! Ось стек:');
    console.trace();
    return;
  }
  return next(action);
};

const composeEnhancers = window.__REDUX_DEVTOOLS_EXTENSION_COMPOSE__ || compose;

const store = createStore(rootReducer, composeEnhancers(applyMiddleware(thunk, guard)));
export default store;
