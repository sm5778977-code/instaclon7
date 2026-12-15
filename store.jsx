import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';

export const G = ['linear-gradient(135deg,#f09433,#dc2743)','linear-gradient(135deg,#4facfe,#00c6a7)','linear-gradient(135deg,#7f5af0,#2cb1bc)','linear-gradient(135deg,#ff6a88,#ff99ac)','linear-gradient(135deg,#232526,#5c6b73)','linear-gradient(135deg,#f6d365,#fda085)'];
const C = [['#f09433','#bc1888'],['#4facfe','#00c6a7'],['#7f5af0','#2cb1bc'],['#ff6a88','#dc2743'],['#f6d365','#fda085'],['#43e97b','#38f9d7']];
export const hue = n => [...n].reduce((a, c) => a + c.charCodeAt(0), 0) % 6;
export const avatarColors = n => C[hue(n)];
export const USERS = ['travel.nina','chef_arjun','mountain.mike','pixel.priya','daily.sketch','run.with.sam'];
export const SUGGESTED = ['sky.photo','coffee.club','lena.codes','art.daily'];
export const CATS = ['All','Photos','Videos','Travel','Food','Art','Sports'];

export const fmtDate = t => new Date(t).toLocaleString(undefined, { day:'numeric', month:'short', year:'numeric', hour:'numeric', minute:'2-digit' });
export const rel = t => { const m = Math.floor((Date.now() - t) / 6e4), n = Math.floor(m / 60), d = Math.floor(m / 1440); return m < 1 ? 'Just now' : m < 60 ? m + ' min ago' : m < 1440 ? n + (n === 1 ? ' hour' : ' hours') + ' ago' : d + (d === 1 ? ' day' : ' days') + ' ago'; };

const H = 36e5;
export const BASE = [
  { id:1, user:'travel.nina', text:'Golden hour somewhere over the hills', caption:'Found the best sunset spot of the trip. #travel #sunset', likes:1284, ts:Date.now()-2*H, g:0, cat:'Travel', c:[['mountain.mike','Wow, stunning!']] },
  { id:2, user:'chef_arjun', text:'Fresh pasta from scratch', caption:'Sunday kitchen project. #food #homemade', likes:932, ts:Date.now()-5*H, g:5, cat:'Food', c:[] },
  { id:3, user:'mountain.mike', text:'Summit at 6am', caption:'Worth every step of the climb. #hiking #travel', likes:2310, ts:Date.now()-24*H, g:1, cat:'Travel', c:[] },
  { id:4, user:'pixel.priya', text:'New illustration drop', caption:'Spent the weekend on this one. #art #illustration', likes:640, ts:Date.now()-48*H, g:2, cat:'Art', c:[['daily.sketch','Love the colors!']] },
  { id:5, user:'daily.sketch', text:'Quiet morning', caption:'Coffee and a sketchbook. #art #sketch', likes:418, ts:Date.now()-72*H, g:3, cat:'Art', c:[] },
  { id:6, user:'run.with.sam', text:'10K done', caption:'New personal best today. #running #fitness', likes:759, ts:Date.now()-96*H, g:4, cat:'Sports', c:[] }
];
export const DEMO_REELS = [['travel.nina','Sunrise over the ridge',0],['chef_arjun','30-second pasta',5],['run.with.sam','Morning 5K',4]].map(([user, caption, g], i) => ({ id:200+i, user, caption, text:caption, g, likes:900+i*311, c:[], ts:Date.now()-(i+1)*3*H }));

/* ---------- storage: localStorage for data, IndexedDB for photos and videos ---------- */
const read = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch { return d; } };
function useLocal(k, d) {
  const [v, setV] = useState(() => read(k, d));
  useEffect(() => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} }, [k, v]);
  return [v, setV];
}
const db = new Promise(res => { try { const r = indexedDB.open('igreact', 1); r.onupgradeneeded = () => r.result.createObjectStore('m'); r.onsuccess = () => res(r.result); r.onerror = () => res(null); } catch { res(null); } });
const idb = (mode, fn) => db.then(d => d ? new Promise((ok, no) => { const t = d.transaction('m', mode), q = fn(t.objectStore('m')); t.oncomplete = () => ok(q.result); t.onerror = () => no(t.error); }) : null);
const putMedia = (k, b) => idb('readwrite', s => s.put(b, k));
const getMedia = k => idb('readonly', s => s.get(k));
const delMedia = k => idb('readwrite', s => s.delete(k));
const urls = {};
export function useMediaUrl(mid) {
  const [u, setU] = useState(mid ? urls[mid] || null : null);
  useEffect(() => {
    if (!mid) { setU(null); return; }
    if (urls[mid]) { setU(urls[mid]); return; }
    let ok = true;
    getMedia(mid).then(b => { if (b && ok) { urls[mid] = URL.createObjectURL(b); setU(urls[mid]); } }).catch(() => {});
    return () => { ok = false; };
  }, [mid]);
  return u;
}

const DEFAULT_CHATS = USERS.slice(0, 4).map((u, i) => ({ user:u, msgs:[{ me:false, t:['Hey! Loved your last post','Are you free this weekend?','Sent you the photos','Thanks for the follow!'][i] }] }));
const REPLIES = ['Haha nice!','Sounds good to me','Tell me more','Okay, talk later!'];

const Ctx = createContext(null);
export const useApp = () => useContext(Ctx);

export function AppProvider({ children }) {
  const [me, setMe] = useLocal('user', null);
  const [mine, setMine] = useLocal('mine', []);
  const [liked, setLiked] = useLocal('liked', []);
  const [saved, setSaved] = useLocal('saved', []);
  const [following, setFollowing] = useLocal('following', []);
  const [cmts, setCmts] = useLocal('cmts', {});
  const [chats, setChats] = useLocal('chats', DEFAULT_CHATS);
  const [stories, setStories] = useLocal('stories', []);
  const [dark, setDark] = useLocal('dark', false);
  const [bio, setBio] = useLocal('bio', '');
  const [avatarMid, setAvatarMid] = useLocal('avatarMid', null);
  const [typing, setTyping] = useState(null);
  const [creating, setCreating] = useState(null);
  const [toastMsg, setToast] = useState('');
  const tRef = useRef(0);

  useEffect(() => { document.body.classList.toggle('dark', dark); }, [dark]);
  useEffect(() => { // stories vanish after 24 hours
    const gone = stories.filter(s => Date.now() - s.ts >= 864e5);
    if (gone.length) { gone.forEach(s => delMedia(s.mid)); setStories(stories.filter(s => !gone.includes(s))); }
  }, []); // eslint-disable-line

  const toast = useCallback(m => { setToast(m); clearTimeout(tRef.current); tRef.current = setTimeout(() => setToast(''), 2200); }, []);
  const flip = (set, id) => set(a => a.includes(id) ? a.filter(x => x !== id) : [...a, id]);
  const posts = useMemo(() => [...mine, ...BASE], [mine]);

  const addPost = async (fields, file) => {
    const id = Date.now(), p = { id, user:me, text:fields.caption, caption:fields.caption, likes:0, ts:id, g:fields.g, c:[], kind:fields.kind };
    if (file) { p.mt = file.type.startsWith('video') ? 'video' : 'image'; p.mid = 'm' + id; try { await putMedia(p.mid, file); } catch { toast('Could not save the file'); } urls[p.mid] = URL.createObjectURL(file); }
    setMine(m => [p, ...m]);
  };
  const deletePost = p => { setMine(m => m.filter(x => x.id !== p.id)); if (p.mid) delMedia(p.mid); };
  const editCaption = (p, t) => setMine(m => m.map(x => x.id === p.id ? { ...x, caption:t } : x));
  const addComment = (p, t) => setCmts(m => ({ ...m, [p.id]: [...(m[p.id] || []), [me, t]] }));

  const addStory = async file => {
    const t = Date.now(), s = { sid:'s' + t, mid:'st' + t, mt:file.type.startsWith('video') ? 'video' : 'image', ts:t };
    try { await putMedia(s.mid, file); } catch {}
    urls[s.mid] = URL.createObjectURL(file); setStories(a => [...a, s]);
  };
  const deleteStory = s => { setStories(a => a.filter(x => x.sid !== s.sid)); delMedia(s.mid); };
  const setAvatar = async file => {
    const mid = 'av' + Date.now(); try { await putMedia(mid, file); } catch {}
    urls[mid] = URL.createObjectURL(file); if (avatarMid) delMedia(avatarMid); setAvatarMid(mid);
  };

  const ensureChat = u => setChats(c => c.some(x => x.user === u) ? c : [{ user:u, msgs:[{ me:false, t:'Say hi!' }] }, ...c]);
  const sendMsg = (u, t) => {
    setChats(c => c.map(x => x.user === u ? { ...x, msgs:[...x.msgs, { me:true, t }] } : x));
    setTyping(u);
    setTimeout(() => {
      setTyping(null);
      setChats(c => c.map(x => x.user === u ? { ...x, msgs:[...x.msgs, { me:false, t:REPLIES[Math.floor(Math.random() * 4)] }] } : x));
    }, 1400);
  };

  const value = {
    me, login:setMe, logout:() => setMe(null), mine, posts, liked, saved, following, cmts, chats, stories, dark, setDark, bio, setBio, avatarMid, typing,
    creating, setCreating, toastMsg, toast,
    toggleLike:p => flip(setLiked, p.id), toggleSave:p => flip(setSaved, p.id), toggleFollow:u => flip(setFollowing, u),
    addPost, deletePost, editCaption, addComment, addStory, deleteStory, setAvatar, ensureChat, sendMsg
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
