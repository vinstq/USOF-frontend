import React from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { me } from './store/auth';
import { useRoute } from './router';
import { routes } from './routes';

import Header from './components/Header';
import MainPage from './pages/MainPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import ProfilePage from './pages/ProfilePage';
import SettingsPage from './pages/SettingsPage';
import PostDetails from './pages/PostDetails';
import ForgotPasswordPage from './pages/ForgotPasswordPage';
import ResetPasswordPage from './pages/ResetPasswordPage';
import AdminUsersPage from './pages/AdminUsersPage';
import ConfirmEmailPage from './pages/ConfirmEmailPage';
import CategoriesPage from './pages/CategoriesPage';

function NotFound() {
  return <div style={{ padding: 16 }}>404 — Not Found</div>;
}

export default function App() {
  const dispatch = useDispatch();
  const auth = useSelector((s) => s.auth);

  React.useEffect(() => {
    if (localStorage.getItem('token')) {
      dispatch(me());
    }
  }, [dispatch]);

  const route = useRoute(routes);
  const key = route.match?.key;
  const isAuthed = !!auth.user;
  const isAdmin = auth.user?.role === 'admin';
  const requiresAuth = !!route.match?.private;

  let page = <MainPage />;

  if (key === 'login')                 page = <LoginPage />;
  else if (key === 'register')         page = <RegisterPage />;
  else if (key === 'profile')          page = requiresAuth && !isAuthed ? <LoginPage /> : <ProfilePage />;
  else if (key === 'post')             page = <PostDetails id={route.params.id} />;
  else if (key === 'settings')         page = isAuthed ? <SettingsPage /> : <LoginPage />;
  else if (key === 'forgot')           page = <ForgotPasswordPage />;
  else if (key === 'reset')            page = <ResetPasswordPage />;
  else if (key === 'confirmEmail')     page = <ConfirmEmailPage />;
  else if (key === 'categories')       page = <CategoriesPage category={route.params?.category} />;

  else if (key === 'adminUsers') {
    if (!isAuthed)       page = <LoginPage />;
    else if (!isAdmin)   page = <NotFound />;
    else                 page = <AdminUsersPage />;
  }

  else if (!route.match)               page = <NotFound />;

  return (
    <div>
      <Header />
      {page}
    </div>
  );
}
