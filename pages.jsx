import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate, useParams } from 'react-router-dom';
import { useApp, useMediaUrl, BASE, DEMO_REELS, G, SUGGESTED, USERS, CATS, hue, rel } from './store.jsx';
import { Avatar, Modal, Post, Stories, StoryViewer, Tile } from './components.jsx';

function FollowBtn({ u, cls = 'follow' }) {
  const { following, toggleFollow } = useApp(), on = following.includes(u);
  return <button className={`${cls} ${on ? 'on' : ''}`} onClick={() => toggleFollow(u)}>{on ? 'Following' : 'Follow'}</button>;
}

export function Home() {
  const { me, posts } = useApp();
  return (
    <div className="home">
      <div><Stories />{posts.map(p => <Post key={p.id} p={p} />)}</div>
      <aside className="side">
        <div className="me"><Avatar name={me} /><div><b>{me}</b><br /><small className="muted">Your account</small></div></div>
        <p className="muted" style={{ marginBottom:10 }}><b>Suggested for you</b></p>
        {SUGGESTED.map(u => (
          <div className="sug" key={u}>
            <Link to={`/u/${u}`}><Avatar name={u} cls="sm" /></Link>
            <div><Link className="uname" to={`/u/${u}`}><b>{u}</b></Link><br /><small className="muted">Suggested for you</small></div>
            <FollowBtn u={u} />
          </div>
        ))}
      </aside>
    </div>
  );
}

export function Explore() {
  const { posts } = useApp(), loc = useLocation();
  const [cat, setCat] = useState('All'), [q, setQ] = useState(loc.state?.q || ''), [open, setOpen] = useState(null);
  const items = useMemo(() => [...posts, ...BASE.map(p => ({ ...p, id:p.id + 100, g:(p.g + 2) % 6, text:p.text + ' II', likes:Math.round(p.likes * .6) }))], [posts]);
  const list = items.filter(p => (cat === 'All' || (cat === 'Photos' ? p.mt !== 'video' : cat === 'Videos' ? p.mt === 'video' : p.cat === cat)) && `${p.text} ${p.user} ${p.caption}`.toLowerCase().includes(q.toLowerCase().trim()));
  return (
    <div className="ex">
      <input className="ex-search" type="search" value={q} onChange={e => setQ(e.target.value)} placeholder="Search posts, people and topics" aria-label="Search" />
      <div className="chips">{CATS.map(c => <button key={c} className={`chip ${c === cat ? 'on' : ''}`} onClick={() => setCat(c)}>{c}</button>)}</div>
      <div className="grid">
        {list.map((p, i) => <Tile key={p.id} p={p} big={i % 7 === 0 && list.length > 6} onClick={() => setOpen(p)} />)}
        {!list.length && <div className="empty" style={{ gridColumn:'1/-1' }}>Nothing found. Try another topic.</div>}
      </div>
      {open && <Modal onClose={() => setOpen(null)}><div className="detail"><Post p={open} /></div></Modal>}
    </div>
  );
}

function Reel({ p }) {
  const { liked, toggleLike, toast } = useApp();
  const ref = useRef(), url = useMediaUrl(p.mid), [muted, setMuted] = useState(false), on = liked.includes(p.id);
  useEffect(() => {
    const v = ref.current.querySelector('video'); if (!v) return;
    const io = new IntersectionObserver(([e]) => e.isIntersecting ? v.play().catch(() => { v.muted = true; v.play().catch(() => {}); }) : v.pause(), { threshold:.7 });
    io.observe(ref.current); return () => io.disconnect();
  }, [url]);
  return (
    <section className="reel" ref={ref}>
      <div className="rv" style={{ background:G[p.g] }}>
        {p.mid ? url && <video src={url} loop playsInline muted={muted} onClick={e => e.target.paused ? e.target.play() : e.target.pause()} />
          : <div className="demo">{p.caption}<small>Sample reel. Upload your own video to see it here.</small></div>}
      </div>
      <div className="rside">
        <button style={{ color:on ? 'var(--red)' : '#fff' }} aria-label="Like" onClick={() => toggleLike(p)}>{on ? '♥' : '♡'}<small>{(p.likes + (on ? 1 : 0)).toLocaleString()}</small></button>
        <button aria-label="Comments">💬<small>{p.c.length}</small></button>
        <button aria-label="Share" onClick={() => { navigator.clipboard?.writeText(location.href); toast('Link copied'); }}>➤</button>
        {p.mid && <button aria-label="Mute" onClick={() => setMuted(!muted)}>{muted ? '🔇' : '🔊'}</button>}
      </div>
      <div className="rinfo"><b>{p.user}</b><p>{p.caption}</p><small>{rel(p.ts)}</small></div>
    </section>
  );
}
export function Reels() {
  const { mine, setCreating } = useApp();
  return <><div className="reels">{[...mine.filter(p => p.mt === 'video'), ...DEMO_REELS].map(p => <Reel key={p.id} p={p} />)}</div><button className="primary reel-up" onClick={() => setCreating('reel')}>+ Upload reel</button></>;
}

function Grid({ list, empty }) {
  const [open, setOpen] = useState(null);
  return <>
    <div className="grid">{list.map(p => <Tile key={p.id} p={p} onClick={() => setOpen(p)} />)}{!list.length && <div className="empty" style={{ gridColumn:'1/-1' }}>{empty}</div>}</div>
    {open && <Modal onClose={() => setOpen(null)}><div className="detail"><Post p={open} /></div></Modal>}
  </>;
}

export function Profile() {
  const { me, mine, posts, saved, stories, bio, setBio, following, setCreating, setAvatar, addStory, toast } = useApp();
  const [tab, setTab] = useState('posts'), [story, setStory] = useState(false), photo = useRef(), st = useRef();
  const list = tab === 'posts' ? mine : tab === 'reels' ? mine.filter(p => p.mt === 'video') : posts.filter(p => saved.includes(p.id));
  const pickPhoto = e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; if (!f.type.startsWith('image/')) return toast('Please choose a photo'); setAvatar(f); };
  const pickStory = e => { const f = e.target.files[0]; e.target.value = ''; if (f && /^(image|video)\//.test(f.type)) { addStory(f); toast('Story added for 24 hours'); } };
  return (
    <div className="profile">
      <div className="p-head">
        <button className={`p-av ${stories.length ? 'ring' : ''}`} aria-label="Profile photo" onClick={() => stories.length ? setStory(true) : photo.current.click()}><Avatar name={me} cls="xl" /></button>
        <div className="p-info">
          <h2>{me}</h2>
          <div className="pbtns">
            <button className="secondary" onClick={() => photo.current.click()}>Change photo</button>
            <button className="secondary" onClick={() => { const t = prompt('Your bio:', bio); if (t !== null) setBio(t.slice(0, 150)); }}>Edit bio</button>
            <button className="primary" onClick={() => setCreating('post')}>+ Upload</button>
            <button className="secondary" onClick={() => st.current.click()}>+ Story</button>
          </div>
          <div className="stats"><span><b>{mine.length}</b> posts</span><span><b>248</b> followers</span><span><b>{180 + following.length}</b> following</span></div>
          <p>{bio || 'Add a bio to tell people about you.'}</p>
        </div>
      </div>
      <input ref={photo} type="file" accept="image/*" hidden onChange={pickPhoto} />
      <input ref={st} type="file" accept="image/*,video/*" hidden onChange={pickStory} />
      <div className="tabs">{['posts', 'reels', 'saved'].map(t => <button key={t} className={tab === t ? 'on' : ''} onClick={() => setTab(t)}>{t.toUpperCase()}</button>)}</div>
      <Grid list={list} empty={{ posts:'No posts yet. Use Upload to share a photo or video.', reels:'No reels yet. Upload a video to create one.', saved:'Posts you save will appear here.' }[tab]} />
      {story && <StoryViewer user={me} items={stories} onClose={() => setStory(false)} />}
    </div>
  );
}

export function UserPage() {
  const { name } = useParams(), { me, posts, following } = useApp(), nav = useNavigate();
  if (name === me) return <Navigate to="/profile" replace />;
  const theirs = posts.filter(p => p.user === name), f = following.includes(name);
  return (
    <div className="profile">
      <div className="p-head">
        <Avatar name={name} cls="xl" />
        <div className="p-info">
          <h2>{name}</h2>
          <div className="pbtns"><FollowBtn u={name} cls={f ? 'secondary' : 'primary'} /><button className="secondary" onClick={() => nav('/messages', { state:{ chat:name } })}>Message</button></div>
          <div className="stats"><span><b>{theirs.length}</b> posts</span><span><b>{(800 + hue(name) * 410 + (f ? 1 : 0)).toLocaleString()}</b> followers</span><span><b>{120 + hue(name) * 37}</b> following</span></div>
          <p className="muted">Sharing moments on Instagram Clone.</p>
        </div>
      </div>
      <Grid list={theirs} empty="No posts yet." />
    </div>
  );
}

export function Messages() {
  const { me, chats, typing, sendMsg, ensureChat } = useApp(), loc = useLocation();
  const [cur, setCur] = useState(loc.state?.chat || chats[0]?.user), [text, setText] = useState(''), end = useRef();
  useEffect(() => { if (loc.state?.chat) ensureChat(loc.state.chat); }, []); // eslint-disable-line
  const chat = chats.find(c => c.user === cur);
  useEffect(() => { end.current?.scrollIntoView(); }, [chat?.msgs.length, typing]);
  const send = e => { e.preventDefault(); if (text.trim() && chat) { sendMsg(cur, text.trim()); setText(''); } };
  return (
    <div className="dm">
      <div className="chats"><h3>{me}</h3>
        {chats.map(c => <button key={c.user} className={`chat ${c.user === cur ? 'on' : ''}`} onClick={() => setCur(c.user)}><Avatar name={c.user} /><span><b>{c.user}</b><small>{c.msgs.at(-1).t}</small></span></button>)}
      </div>
      <div className="thread">
        {chat ? <>
          <header><Avatar name={chat.user} cls="sm" />{chat.user}</header>
          <div className="msgs">{chat.msgs.map((m, i) => <div key={i} className={`bubble ${m.me ? 'me' : ''}`}>{m.t}</div>)}{typing === cur && <div className="bubble typing">typing...</div>}<div ref={end} /></div>
          <form className="dm-form" onSubmit={send}><input value={text} onChange={e => setText(e.target.value)} placeholder="Message..." aria-label="Message" /><button>Send</button></form>
        </> : <div className="empty">Select a chat to start messaging.</div>}
      </div>
    </div>
  );
}

const NOTES = [['travel.nina','liked your post.',2],['chef_arjun','started following you.',60],['mountain.mike','commented: "Great shot!"',180],['pixel.priya','started following you.',1440],['run.with.sam','liked your post.',2880]];
export function Notifications() {
  const { following } = useApp();
  return (
    <>
      <h2 className="title" style={{ maxWidth:600 }}>Notifications</h2>
      <div className="notes">{NOTES.map(([u, t, m]) => (
        <div className="note" key={u + t}>
          <Link to={`/u/${u}`}><Avatar name={u} /></Link>
          <p><Link className="uname" to={`/u/${u}`}><b>{u}</b></Link> {t} <span className="muted">{rel(Date.now() - m * 6e4)}</span></p>
          {t.includes('following') && <FollowBtn u={u} cls={following.includes(u) ? 'secondary' : 'primary'} />}
        </div>
      ))}</div>
    </>
  );
}
