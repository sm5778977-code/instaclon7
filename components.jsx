import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useApp, useMediaUrl, G, hue, avatarColors, USERS, rel, fmtDate } from './store.jsx';

export function Avatar({ name, cls = '' }) {
  const { me, avatarMid } = useApp();
  const url = useMediaUrl(name === me ? avatarMid : null);
  const [a, b] = avatarColors(name);
  return url
    ? <span className={`avatar ${cls}`} style={{ background:`center/cover url("${url}")` }} />
    : <span className={`avatar ${cls}`} style={{ '--a':a, '--b':b }}>{name[0].toUpperCase()}</span>;
}

export function Modal({ onClose, children }) {
  useEffect(() => { const k = e => e.key === 'Escape' && onClose(); addEventListener('keydown', k); return () => removeEventListener('keydown', k); }, [onClose]);
  return <div className="modal" onClick={e => e.target === e.currentTarget && onClose()}>{children}</div>;
}

export function Caption({ text = '' }) {
  return text.split(/(#\w+|@\w[\w.]*)/g).map((t, i) =>
    t[0] === '#' ? <Link key={i} to="/explore" state={{ q:t.slice(1) }}>{t}</Link>
    : t[0] === '@' ? <Link key={i} to={`/u/${t.slice(1)}`}>{t}</Link> : t);
}

export function PostMedia({ p }) {
  const url = useMediaUrl(p.mid);
  if (!p.mid) return <span>{p.text}</span>;
  if (!url) return null;
  return p.mt === 'video' ? <video src={url} controls loop playsInline /> : <img src={url} alt="" />;
}

export function Post({ p }) {
  const { me, mine, liked, saved, following, cmts, toggleLike, toggleSave, toggleFollow, addComment, deletePost, editCaption, toast } = useApp();
  const [heart, setHeart] = useState(false), [text, setText] = useState(''), [opts, setOpts] = useState(false);
  const inp = useRef();
  const isL = liked.includes(p.id), own = mine.some(x => x.id === p.id);
  const comments = [...p.c, ...(cmts[p.id] || [])];
  const dbl = () => { if (!isL) toggleLike(p); setHeart(true); setTimeout(() => setHeart(false), 800); };
  const copy = () => { navigator.clipboard?.writeText(location.href); toast('Link copied'); };
  const submit = e => { e.preventDefault(); if (text.trim()) { addComment(p, text.trim()); setText(''); } };
  return (
    <article className="post">
      <div className="post-head">
        <Link className="uname" to={`/u/${p.user}`} style={{ display:'flex', alignItems:'center', gap:10 }}><Avatar name={p.user} cls="sm" /><b>{p.user}</b></Link>
        <button className="more" aria-label="More" onClick={() => setOpts(true)}>⋯</button>
      </div>
      <div className="post-img" style={{ background:G[p.g] }} onDoubleClick={dbl}>
        <PostMedia p={p} /><span className={`burst ${heart ? 'go' : ''}`}>❤</span>
      </div>
      <div className="actions">
        <button className={`like ${isL ? 'on' : ''}`} aria-label="Like" onClick={() => toggleLike(p)}>{isL ? '♥' : '♡'}</button>
        <button aria-label="Comment" onClick={() => inp.current.focus()}>💬</button>
        <button aria-label="Share" onClick={copy}>➤</button>
        <button className="save" aria-label="Save" style={{ color:saved.includes(p.id) ? 'var(--blue)' : '', fontWeight:saved.includes(p.id) ? 900 : 400 }} onClick={() => toggleSave(p)}>⚑</button>
      </div>
      <div className="meta">
        <p><b>{(p.likes + (isL ? 1 : 0)).toLocaleString()}</b> likes</p>
        <p><Link className="uname" to={`/u/${p.user}`}><b>{p.user}</b></Link> <Caption text={p.caption} /></p>
        <p className="muted"><small>{rel(p.ts)} · {fmtDate(p.ts)}</small></p>
      </div>
      <div className="comments">{comments.map(([u, t], i) => <p className="cm" key={i}><span><Link className="uname" to={`/u/${u}`}><b>{u}</b></Link> <Caption text={t} /></span></p>)}</div>
      <form className="add-comment" onSubmit={submit}>
        <input ref={inp} value={text} onChange={e => setText(e.target.value)} placeholder="Add a comment..." aria-label="Add a comment" />
        <button disabled={!text.trim()}>Post</button>
      </form>
      {opts && (
        <Modal onClose={() => setOpts(false)}>
          <div className="sheet">
            {own ? <>
              <button onClick={() => { setOpts(false); const t = prompt('Edit caption', p.caption); if (t !== null) editCaption(p, t.trim()); }}>Edit caption</button>
              <button className="red" onClick={() => { setOpts(false); if (confirm('Delete this post?')) deletePost(p); }}>Delete</button>
            </> : <>
              <button onClick={() => { toggleFollow(p.user); setOpts(false); }}>{following.includes(p.user) ? 'Unfollow' : 'Follow'}</button>
              <button className="red" onClick={() => { setOpts(false); toast('Thanks for letting us know'); }}>Report</button>
            </>}
            <button onClick={() => { setOpts(false); copy(); }}>Copy link</button>
            <button onClick={() => setOpts(false)}>Cancel</button>
          </div>
        </Modal>
      )}
    </article>
  );
}

export function Tile({ p, big, onClick }) {
  const { liked, cmts } = useApp();
  const url = useMediaUrl(p.mid), vid = p.mt === 'video';
  return (
    <div className={`tile ${big ? 'big' : ''}`} tabIndex={0} onClick={onClick} onKeyDown={e => e.key === 'Enter' && onClick()}
      style={{ background:url && !vid ? `center/cover url("${url}")` : G[p.g] }}>
      {vid && url ? <><video src={url + '#t=0.1'} muted preload="metadata" /><b className="badge">▶</b></> : !p.mid && <span>{p.text}</span>}
      <div className="ov">♥ {(p.likes + (liked.includes(p.id) ? 1 : 0)).toLocaleString()} &nbsp; 💬 {p.c.length + (cmts[p.id] || []).length}</div>
    </div>
  );
}

export function StoryViewer({ user, items, onClose }) {
  const { me, deleteStory } = useApp();
  const [i, setI] = useState(0);
  const it = items[i], url = useMediaUrl(it.mid);
  const next = () => i + 1 < items.length ? setI(i + 1) : onClose();
  useEffect(() => { const t = setTimeout(next, 5000); return () => clearTimeout(t); }, [i]); // eslint-disable-line
  const tap = e => { if (e.target.closest('button')) return; const r = e.currentTarget.getBoundingClientRect(); e.clientX - r.left < r.width / 3 ? setI(Math.max(0, i - 1)) : next(); };
  return (
    <Modal onClose={onClose}>
      <div className="story-card" style={{ background:G[it.g ?? hue(user)] }} onClick={tap}>
        <div className="progress">{items.map((_, k) => <b key={k}><i key={k === i ? 'run' + i : k} className={k === i ? 'run' : ''} style={k < i ? { width:'100%' } : undefined} /></b>)}</div>
        <div className="story-user"><Avatar name={user} cls="sm" /><div>{user}{it.ts && <span className="ago">{rel(it.ts)} · {fmtDate(it.ts)}</span>}</div></div>
        <button className="close" aria-label="Close" onClick={onClose}>×</button>
        {it.mid ? (url && (it.mt === 'video' ? <video src={url} autoPlay playsInline /> : <img src={url} alt="" />)) : <span>{it.text}</span>}
        {user === me && it.sid && <div className="s-act"><button onClick={() => { if (confirm('Delete this story?')) { deleteStory(it); onClose(); } }}>Delete</button></div>}
      </div>
    </Modal>
  );
}

export function Stories() {
  const { me, stories, addStory, toast } = useApp();
  const [view, setView] = useState(null), [seen, setSeen] = useState([]), file = useRef();
  const open = (user, items) => { setSeen(s => [...s, user]); setView({ user, items }); };
  const pick = e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; if (!/^(image|video)\//.test(f.type)) return toast('Please choose a photo or a video'); addStory(f); toast('Story added for 24 hours'); };
  return (
    <div className="stories">
      <button className={`story ${stories.length ? '' : 'none'}`} onClick={() => stories.length ? open(me, stories) : file.current.click()}>
        <span className="ring"><Avatar name={me} /><b className="plus" onClick={e => { e.stopPropagation(); file.current.click(); }}>+</b></span><small>Your story</small>
      </button>
      <input ref={file} type="file" accept="image/*,video/*" hidden onChange={pick} />
      {USERS.map(u => (
        <button key={u} className={`story ${seen.includes(u) ? 'seen' : ''}`} onClick={() => open(u, [{ g:hue(u), text:u }, { g:(hue(u) + 2) % 6, text:'Another day' }])}>
          <span className="ring"><Avatar name={u} /></span><small>{u}</small>
        </button>
      ))}
      {view && <StoryViewer {...view} onClose={() => setView(null)} />}
    </div>
  );
}

export function CreateModal() {
  const { creating, setCreating, addPost, toast } = useApp();
  const nav = useNavigate();
  const [file, setFile] = useState(null), [prev, setPrev] = useState(''), [cap, setCap] = useState(''), [kind, setKind] = useState(creating), [g, setG] = useState(0);
  const pick = e => {
    const f = e.target.files[0]; if (!f) return;
    if (!/^(image|video)\//.test(f.type)) return toast('Please choose a photo or a video');
    if (f.size > 300 * 1024 * 1024) return toast('File too large (max 300 MB)');
    setFile(f); setPrev(URL.createObjectURL(f));
  };
  const submit = async e => {
    e.preventDefault();
    if (!file && !cap.trim()) return toast('Add a photo, a video or a caption');
    if (kind === 'reel' && !(file && file.type.startsWith('video'))) return toast('A reel needs a video');
    await addPost({ caption:cap.trim(), g, kind }, file);
    setCreating(null); nav(kind === 'reel' ? '/reels' : '/profile');
  };
  const close = () => setCreating(null);
  return (
    <Modal onClose={close}>
      <form className="box" onSubmit={submit}>
        <h3>Create new post</h3>
        <label className="drop"><input type="file" accept="image/*,video/*" hidden onChange={pick} /><span>{file ? file.name : 'Choose a photo or video'}</span></label>
        {file && <div className="preview">{file.type.startsWith('video') ? <video src={prev} controls /> : <img src={prev} alt="Preview" />}</div>}
        <div className="kind">
          <label><input type="radio" checked={kind === 'post'} onChange={() => setKind('post')} /> Post</label>
          <label><input type="radio" checked={kind === 'reel'} onChange={() => setKind('reel')} /> Reel (video only)</label>
        </div>
        <textarea rows="3" value={cap} onChange={e => setCap(e.target.value)} placeholder="Write a caption... use #tags and @mentions" />
        {!file && <div className="swatches">{G.map((bg, i) => <button type="button" key={i} className={i === g ? 'on' : ''} style={{ background:bg }} aria-label={`Background ${i + 1}`} onClick={() => setG(i)} />)}</div>}
        <div className="row"><button type="button" className="link" onClick={close}>Cancel</button><button className="primary">Share</button></div>
      </form>
    </Modal>
  );
}

function NavItem({ to, icon, label }) {
  return <NavLink to={to} end={to === '/'} className={({ isActive }) => isActive ? 'on' : ''}><i>{icon}</i><span>{label}</span></NavLink>;
}
export function Sidebar() {
  const { setCreating, dark, setDark, logout } = useApp();
  return (
    <nav className="nav">
      <Link className="logo" to="/">Instagram</Link>
      <NavItem to="/" icon="⌂" label="Home" />
      <NavItem to="/explore" icon="🔍" label="Explore" />
      <NavItem to="/reels" icon="▶" label="Reels" />
      <NavItem to="/messages" icon="✉" label="Messages" />
      <NavItem to="/notifications" icon="♡" label="Notifications" />
      <button onClick={() => setCreating('post')}><i>+</i><span>Create</span></button>
      <NavItem to="/profile" icon="☺" label="Profile" />
      <button className="push" onClick={() => setDark(!dark)}><i>◐</i><span>Dark mode</span></button>
      <button onClick={logout}><i>↩</i><span>Log out</span></button>
    </nav>
  );
}
