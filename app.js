/* data.json = site eke okkoma content. Owner login welaa save karama GitHub ekata commit wenawa. */
const CATS = { projects:'Projects', competitions:'Competitions', awards:'Certifications', research:'Research and articles', brand:'Business' };
const SECTIONS = [['projects','Projects',['projects']], ['achievements','Certifications and competitions',['awards','competitions']], ['research','Research and articles',['research']], ['business','Business profile',['brand']]];
const $ = s => document.querySelector(s);
const esc = s => String(s || '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const safe = u => /^(https?:|mailto:)/i.test(u) || !/^[a-z]+:/i.test(u) ? esc(u) : '#';
const a = (u, label, cls='') => u ? `<a class="${cls}" href="${safe(u)}" target="_blank" rel="noopener">${label}</a>` : '';
const btn = (act, label, id='', cls='') => `<button type="button" class="${cls}" data-act="${act}" data-id="${esc(id)}">${label}</button>`;
const isImg = u => /\.(jpe?g|png|gif|webp)$/i.test(u);
let data, sha, auth = null, view = 'home', query = '', filter = '';
try { auth = JSON.parse(localStorage.getItem('owner')); } catch {}

// ---------- GitHub ----------
async function gh(path, options = {}) {
  const r = await fetch(`https://api.github.com/repos/${auth.repo}${path}`, { ...options, cache:'no-store',
    headers:{ Authorization:`Bearer ${auth.token}`, Accept:'application/vnd.github+json' } });
  if (!r.ok) throw new Error(`GitHub error ${r.status}`);
  return r.json();
}
const toB64 = blob => new Promise(done => { const f = new FileReader(); f.onload = () => done(f.result.split(',')[1]); f.readAsDataURL(blob); });
async function upload(file) {
  if (file.size > 20e6) throw new Error(`${file.name} is over 20MB. Use a YouTube link for large videos.`);
  const path = `uploads/${Date.now()}-${file.name.replace(/[^\w.-]/g, '-')}`;
  await gh(`/contents/${path}`, { method:'PUT', body:JSON.stringify({ message:`Upload ${file.name}`, content:await toB64(file) }) });
  return path;
}
async function save(next) {
  const content = await toB64(new Blob([JSON.stringify(next, null, 1)]));
  const r = await gh('/contents/data.json', { method:'PUT', body:JSON.stringify({ message:'Update content', content, sha }) });
  sha = r.content.sha; data = next; render();
}
async function load() {
  if (auth) try {
    const f = await gh('/contents/data.json');
    sha = f.sha;
    data = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(f.content.replace(/\n/g, '')), c => c.charCodeAt(0))));
    return render();
  } catch (e) { alert(`Owner login failed. ${e.message}`); auth = null; }
  try { data = await (await fetch('data.json', { cache:'no-store' })).json(); render(); }
  catch { $('#main').textContent = 'data.json could not load. Open the site from Vercel, not by double-clicking the file.'; }
}

// ---------- Pages ----------
const card = e => {
  const cover = e.media.find(isImg);
  return `<article class="card">${cover ? `<img src="${safe(cover)}" alt="">` : ''}
    <h3>${esc(e.title)}</h3><p class="muted">${esc(e.short)}</p>
    <div class="bar"><span class="muted">${esc(e.year)}</span>${btn('open','Details',e.id)}
    ${auth ? btn('edit','Edit',e.id) + btn('delete','Delete',e.id) : ''}</div></article>`;
};
function list() {
  const found = data.entries.filter(e => (!filter || e.category === filter) && `${e.title} ${e.short}`.toLowerCase().includes(query.toLowerCase()));
  $('#list').innerHTML = found.map(card).join('') || '<p>No entries found.</p>';
}
function render() {
  const p = data.profile;
  view = location.hash === '#all' ? 'all' : 'home';
  $('#header').innerHTML = `<a class="logo" href="#home">${esc(p.name.split(' ')[0])}<b>.</b></a>
    <nav>${SECTIONS.map(([id,t]) => `<a href="#${id}">${t.split(' ')[0]}</a>`).join('')}<a href="#contact">Contact</a><a href="#all">All</a></nav>
    <div>${auth ? btn('new','+ Add entry','','primary') + btn('profile','Edit profile') + btn('logout','Log out') : btn('cv','Download CV','','primary')}</div>`;
  $('#footer').innerHTML = `<h2>Contact</h2><div class="contact">${p.phone ? `<a href="tel:${esc(p.phone.replace(/[^+\d]/g,''))}">${esc(p.phone)}</a>` : ''}
    ${a(p.email && 'mailto:' + p.email, esc(p.email))}${a(p.linkedin,'LinkedIn')}${a(p.github,'GitHub')}</div>${auth ? '' : btn('login','Owner login')}`;
  if (view === 'all') {
    $('#main').innerHTML = `<section><h2>All entries</h2><label>Search <input id="search" value="${esc(query)}"></label>
      <label>Category <select id="filter"><option value="">All categories</option>${Object.entries(CATS).map(([k,v]) => `<option value="${k}" ${k===filter?'selected':''}>${v}</option>`).join('')}</select></label>
      <div class="cards" id="list"></div></section>`;
    $('#search').oninput = e => { query = e.target.value; list(); };
    $('#filter').onchange = e => { filter = e.target.value; list(); };
    return list();
  }
  const lines = p.headline.split(/(?<=[.!?])\s+/);
  $('#main').innerHTML = `<div class="hero"><div><p><strong>${esc(p.name)}</strong> <span class="muted">${esc(p.role)}</span></p>
    <h1>${lines.map((l,i) => `<span style="--i:${i}">${esc(l)}</span>`).join('')}</h1><p class="muted">${esc(p.intro)}</p><p>${btn('cv','Download CV (PDF)','','primary')}</p></div>
    <div class="art">${p.photo ? `<img src="${safe(p.photo)}" alt="${esc(p.name)}">` : ''}<i></i><i></i><i></i></div></div>` +
    SECTIONS.map(([id,title,cats]) => {
      const items = data.entries.filter(e => cats.includes(e.category));
      if (!items.length && !auth) return '';
      let body = `<div class="cards">${items.map(card).join('')}</div>`;
      if (id === 'projects' && !auth && items.length >= 3) {
        const half = Array(Math.ceil(5 / items.length)).fill(items).flat().map(card).join('');
        body = `<div class="marquee"><div>${half}${half}</div></div>`;
      }
      return `<section id="${id}" class="reveal"><div class="bar"><h2>${title}</h2>${auth ? cats.map(c => btn('new',`+ Add ${CATS[c]}`,c)).join('') : ''}</div>${body}</section>`;
    }).join('');
  const seen = new IntersectionObserver(all => all.forEach(x => x.isIntersecting && x.target.classList.add('in')), { threshold:.05 });
  document.querySelectorAll('.reveal').forEach(x => seen.observe(x));
}

// Upload karapu CV ekak thiyenawa nam eka download wenawa. Nathnam site eke data walin CV ekak hadanawa (Save as PDF).
function downloadCV() {
  const p = data.profile;
  if (p.cv) { const l = document.createElement('a'); l.href = p.cv; l.download = 'CV.pdf'; l.click(); return; }
  $('#cv').innerHTML = `<h1>${esc(p.name)}</h1><p>${esc(p.role)}</p><p>${[p.phone,p.email,p.linkedin,p.github].filter(Boolean).map(esc).join(' | ')}</p><p>${esc(p.intro)}</p>` +
    SECTIONS.map(([,title,cats]) => {
      const items = data.entries.filter(e => cats.includes(e.category));
      return items.length ? `<h2>${title}</h2>` + items.map(e => `<p><strong>${esc(e.title)}</strong> ${esc(e.year)}<br>${esc(e.short)}</p>`).join('') : '';
    }).join('');
  window.print();
}

// ---------- Popup and forms ----------
function popup(html) { $('#popup').innerHTML = btn('close','Close') + html; $('#popup').showModal(); }
function media(u) {
  const yt = u.match(/(?:youtu\.be\/|v=|shorts\/)([\w-]{11})/);
  if (yt) return `<iframe src="https://www.youtube.com/embed/${yt[1]}" title="Video" allowfullscreen></iframe>`;
  if (isImg(u)) return `<img src="${safe(u)}" alt="">`;
  if (/\.(mp4|webm|mov)$/i.test(u)) return `<video src="${safe(u)}" controls></video>`;
  return `<p>${a(u, /\.pdf$/i.test(u) ? 'Open PDF' : 'Open file')}</p>`;
}
const field = (name, label, value, area) => `<label>${label}${area ? `<textarea name="${name}" rows="${area}">${esc(value)}</textarea>` : `<input name="${name}" value="${esc(value)}">`}</label>`;
const fileInput = (name, label, multi='') => `<label>${label}<input type="file" name="${name}" ${multi}></label>`;

// fields form eka pennala, submit unama done() run karanawa
function form(title, html, done) {
  popup(`<h3>${title}</h3><form>${html}<p><button class="primary">Save</button></p><p role="status"></p></form>`);
  $('#popup form').onsubmit = async ev => {
    ev.preventDefault();
    const f = ev.target, button = f.querySelector('.primary'), status = f.querySelector('[role=status]');
    button.disabled = true; status.textContent = 'Saving...';
    try { await done(f, Object.fromEntries([...new FormData(f)].filter(([,v]) => typeof v === 'string'))); $('#popup').close(); }
    catch (e) { status.textContent = `Not saved. ${e.message}`; button.disabled = false; }
  };
}
function editEntry(entry) {
  const e = entry;
  form(e.id ? 'Edit entry' : 'Add entry',
    `<label>Category<select name="category">${Object.entries(CATS).map(([k,v]) => `<option value="${k}" ${k===e.category?'selected':''}>${v}</option>`).join('')}</select></label>` +
    field('title','Name',e.title) + field('year','Year',e.year) + field('short','Short description',e.short,2) + field('details','Full details',e.details,8) +
    field('link','Website link',e.link) + field('linkedin','LinkedIn post link',e.linkedin) +
    fileInput('files','Add photos, videos or PDF','multiple') + field('media','Attached files and YouTube links (one per line, delete a line to remove it)',(e.media||[]).join('\n'),4),
    async (f, v) => {
      if (!v.title.trim()) throw new Error('Enter a name.');
      const files = v.media.split('\n').map(s => s.trim()).filter(Boolean);
      for (const file of f.files.files) files.push(await upload(file));
      const item = { ...v, media:files, id:e.id || String(Date.now()) };
      await save({ ...data, entries: e.id ? data.entries.map(x => x.id === e.id ? item : x) : [...data.entries, item] });
    });
}
function editProfile() {
  const p = data.profile;
  form('Edit profile', ['name','role','headline','intro','phone','email','linkedin','github'].map(k => field(k, k[0].toUpperCase() + k.slice(1), p[k])).join('') +
    fileInput('photo','New photo') + fileInput('cv','New CV (PDF)'),
    async (f, v) => {
      const profile = { ...p, ...v };
      for (const k of ['photo','cv']) if (f.elements[k].files[0]) profile[k] = await upload(f.elements[k].files[0]);
      await save({ ...data, profile });
    });
}
function login() {
  form('Owner login', field('repo','Repository (username/portfolio)','') + '<label>GitHub token<input name="token" type="password"></label>',
    async (f, v) => {
      auth = { repo:v.repo.trim(), token:v.token.trim() };
      try {
        const info = await gh('');
        if (!info.permissions?.push) throw new Error('This token cannot write to that repository.');
        localStorage.setItem('owner', JSON.stringify(auth));
        await load();
      } catch (e) { auth = null; throw e; }
    });
}

document.onclick = async ev => {
  const { act, id } = ev.target.dataset;
  const e = data?.entries.find(x => x.id === id);
  if (act === 'cv') downloadCV();
  if (act === 'close') $('#popup').close();
  if (act === 'login') login();
  if (act === 'logout') { localStorage.removeItem('owner'); location.reload(); }
  if (act === 'profile') editProfile();
  if (act === 'new') editEntry({ category: id || 'projects' });
  if (act === 'edit') editEntry(e);
  if (act === 'open') popup(`<h2>${esc(e.title)}</h2><p>${esc(e.short)}</p><p class="long">${esc(e.details)}</p>${e.media.map(media).join('')}<p>${a(e.link,'Visit website','button')} ${a(e.linkedin,'LinkedIn post','button')}</p>`);
  if (act === 'delete' && confirm(`Delete "${e.title}"?`))
    try { await save({ ...data, entries:data.entries.filter(x => x.id !== id) }); } catch (err) { alert(`Not deleted. ${err.message}`); }
};
$('#popup').onclose = () => $('#popup').innerHTML = '';
window.onhashchange = () => { if (!data) return; const h = location.hash; if (view === 'all' || h === '#all') { render(); document.getElementById(h.slice(1))?.scrollIntoView(); } };
load();
