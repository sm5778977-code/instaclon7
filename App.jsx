import { useState } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { useApp } from './store.jsx';
import { CreateModal, Sidebar } from './components.jsx';
import { Explore, Home, Messages, Notifications, Profile, Reels, UserPage } from './pages.jsx';

function Login() {
  const { login } = useApp(), [name, setName] = useState('');
  const submit = e => { e.preventDefault(); const n = name.trim().replace(/\s+/g, '_'); if (n) login(n); };
  return (
    <div className="login">
      <form className="login-box" onSubmit={submit}>
        <h1 className="logo">Instagram</h1>
        <p className="muted">Sign up to see photos and videos from your friends.</p>
        <input value={name} onChange={e => setName(e.target.value)} placeholder="Username" maxLength={20} required autoComplete="off" />
        <input type="password" placeholder="Password (demo, any text)" required />
        <button className="primary" type="submit">Log in</button>
      </form>
    </div>
  );
}

export default function App() {
  const { me, creating, toastMsg } = useApp();
  if (!me) return <Login />;
  return (
    <>
      <Sidebar />
      <main>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/explore" element={<Explore />} />
          <Route path="/reels" element={<Reels />} />
          <Route path="/messages" element={<Messages />} />
          <Route path="/notifications" element={<Notifications />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/u/:name" element={<UserPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      {creating && <CreateModal key={creating} />}
      {toastMsg && <div className="toast">{toastMsg}</div>}
    </>
  );
}
