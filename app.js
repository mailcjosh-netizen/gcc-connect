/* ============================================================
 *  GCC CONNECT — front-end app
 *  Grace Covenant Church, Shillong
 *  Plain JavaScript, no build step. Talks to the Apps Script API.
 * ============================================================ */
(() => {
'use strict';

const CFG = window.GCC_CONFIG || {};
const API = String(CFG.API_URL || '').trim();
const DEMO = !API;
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));
const app = $('#app');
const store = {
  get(k, d) { try { const v = localStorage.getItem('gcc.' + k); return v == null ? d : JSON.parse(v); } catch (_) { return d; } },
  set(k, v) { try { localStorage.setItem('gcc.' + k, JSON.stringify(v)); } catch (_) {} }
};

// Language switch (English / हिंदी). Set to true to bring the button back.
const ENABLE_LANG_SWITCH = false;
let LANG = ENABLE_LANG_SWITCH ? store.get('lang', 'en') : 'en';
let SETTINGS = store.get('settings', {});
let timers = [];

/* ============================================================
 *  TRANSLATIONS (UI labels — content comes from the Sheet)
 * ============================================================ */
const T = {
  en: {
    home: 'Home', watch: 'Watch', connect: 'Connect', care: 'Pray', give: 'Give',
    langBtn: 'हिंदी', loading: 'Loading…', retry: 'Try again', seeAll: 'See all', back: 'Back',
    error: 'Something went wrong. Please try again.', empty: 'Nothing here yet.',
    offline: 'You are offline — showing saved content.', demo: 'Demo mode — sample content. Add your API URL in config.js.',
    nextService: 'Next service', liveNow: 'Live now', watchLive: 'Watch live', directions: 'Directions',
    days: 'days', hrs: 'hrs', min: 'min', todaysWord: "Today's word", devotionals: 'Devotionals',
    latestSermon: 'Latest sermon', moreSermons: 'More sermons', series: 'Series', sermons: 'Sermons',
    announcements: 'Announcements', upcoming: 'Upcoming events', events: 'Events',
    notes: 'Sermon notes', prayer: 'Prayer', groups: 'House groups', resources: 'Resources', newHere: 'New here?',
    search: 'Search sermons, speakers, scripture…', all: 'All', parts: 'parts',
    listen: 'Listen', share: 'Share', watchOnYT: 'Watch on YouTube', openPdf: 'Open PDF',
    showAnswers: 'Show answers', hideAnswers: 'Hide answers', myNotes: 'My notes',
    myNotesPh: 'Write your own thoughts here — saved on this phone.', inThisSeries: 'In this series', related: 'More to watch',
    videoDemo: 'The YouTube video plays here.',
    connectTitle: 'Get connected', connectIntro: 'Bulletin, events, house groups and resources.',
    bulletin: 'Bulletin', leader: 'Leader', meets: 'Meets', call: 'Call', joinGroup: 'I want to join',
    connectCard: 'Connect card', connectCardIntro: "We'd love to get to know you. Fill this in and someone from GCC will reach out.",
    name: 'Your name', phone: 'Phone (WhatsApp)', email: 'Email (optional)', area: 'Locality', message: 'Anything else? (optional)',
    interests: 'I would like to…', i_new: "I'm new to GCC", i_group: 'Join a house group', i_baptism: 'Learn about baptism',
    i_serve: 'Serve in a ministry', i_visit: 'Request a pastoral visit', i_follow: 'Follow Jesus / know more',
    send: 'Send', sending: 'Sending…', thanksConnect: 'Thank you! Someone from GCC will contact you soon.',
    rsvp: 'Register', rsvpTitle: 'Register for this event', people: 'Number of people', going: 'registered',
    thanksRsvp: "You're registered. See you there!", full: 'This event is full.', addCal: 'Add to calendar',
    prayTitle: 'How can we pray for you?', prayIntro: 'Our pastors and prayer team pray over every request.',
    yourRequest: 'Your prayer request', p_private: 'Pastors only', p_privateD: 'Kept confidential',
    p_public: 'Prayer wall', p_publicD: 'Shared with first name after review',
    thanksPrayer: 'Thank you. We are praying with you.', prayerWall: 'Prayer wall', prayerWallIntro: 'Stand with your church family in prayer.',
    iPrayed: '🙏 I prayed', prayedN: 'prayed', answered: 'Answered',
    giveTitle: 'Give', giveIntro: 'Your giving supports the ministry and mission of Grace Covenant Church.',
    fund: 'Fund', amount: 'Amount (₹)', payUpi: 'Pay with UPI app', scanQr: 'Or scan with any UPI app',
    copy: 'Copy', copied: 'Copied', upiNotSet: 'The church UPI ID has not been set yet.',
    logGift: 'Need a receipt?', logGiftIntro: 'After paying, share your UPI reference so the treasurer can verify and issue a receipt.',
    upiRef: 'UPI reference / UTR no.', thanksGift: 'Thank you for your generosity! The treasurer will verify your gift.',
    install: 'Install the GCC app', installBtn: 'Install', iosInstall: 'Tap Share ⬆︎ then "Add to Home Screen"',
    shared: 'Link copied', contact: 'Contact us',
    serviceTimings: 'Service timings', ourChannels: 'Our YouTube channels', videos: 'videos', subscribe: 'Subscribe', latest: 'Latest', showMore: 'Show more', allVideos: 'All videos', devotions: 'Morning Devotions', bibleStudy: 'Bible Study', noResults: 'No videos match. Try another filter or word.', location: 'Location', prayerCounselling: 'Prayer & counselling', callUs: 'Call for prayer'
  },
  hi: {
    home: 'होम', watch: 'देखें', connect: 'जुड़ें', care: 'प्रार्थना', give: 'भेंट',
    langBtn: 'English', loading: 'लोड हो रहा है…', retry: 'फिर से प्रयास करें', seeAll: 'सभी देखें', back: 'वापस',
    error: 'कुछ गड़बड़ हो गई। कृपया फिर से प्रयास करें।', empty: 'अभी यहाँ कुछ नहीं है।',
    offline: 'आप ऑफ़लाइन हैं — सहेजी गई सामग्री दिखाई जा रही है।', demo: 'डेमो मोड — नमूना सामग्री।',
    nextService: 'अगली आराधना', liveNow: 'अभी लाइव', watchLive: 'लाइव देखें', directions: 'रास्ता देखें',
    days: 'दिन', hrs: 'घंटे', min: 'मिनट', todaysWord: 'आज का वचन', devotionals: 'मनन',
    latestSermon: 'नवीनतम संदेश', moreSermons: 'और संदेश', series: 'श्रृंखला', sermons: 'संदेश',
    announcements: 'घोषणाएँ', upcoming: 'आगामी कार्यक्रम', events: 'कार्यक्रम',
    notes: 'संदेश नोट्स', prayer: 'प्रार्थना', groups: 'गृह संगति', resources: 'संसाधन', newHere: 'यहाँ नए हैं?',
    search: 'संदेश, वक्ता, वचन खोजें…', all: 'सभी', parts: 'भाग',
    listen: 'सुनें', share: 'साझा करें', watchOnYT: 'YouTube पर देखें', openPdf: 'PDF खोलें',
    showAnswers: 'उत्तर दिखाएँ', hideAnswers: 'उत्तर छिपाएँ', myNotes: 'मेरे नोट्स',
    myNotesPh: 'अपने विचार यहाँ लिखें — इसी फ़ोन पर सहेजे जाएँगे।', inThisSeries: 'इस श्रृंखला में', related: 'और देखें',
    videoDemo: 'YouTube वीडियो यहाँ चलेगा।',
    connectTitle: 'जुड़िए', connectIntro: 'बुलेटिन, कार्यक्रम, गृह संगति और संसाधन।',
    bulletin: 'बुलेटिन', leader: 'अगुवा', meets: 'संगति', call: 'कॉल करें', joinGroup: 'मैं जुड़ना चाहता/चाहती हूँ',
    connectCard: 'संपर्क कार्ड', connectCardIntro: 'हम आपको जानना चाहेंगे। यह भरें, GCC से कोई आपसे संपर्क करेगा।',
    name: 'आपका नाम', phone: 'फ़ोन (व्हाट्सऐप)', email: 'ईमेल (वैकल्पिक)', area: 'इलाका', message: 'और कुछ? (वैकल्पिक)',
    interests: 'मैं चाहता/चाहती हूँ…', i_new: 'मैं GCC में नया/नई हूँ', i_group: 'गृह संगति से जुड़ना', i_baptism: 'बपतिस्मा के बारे में जानना',
    i_serve: 'किसी सेवकाई में सेवा करना', i_visit: 'पास्टर से भेंट का निवेदन', i_follow: 'यीशु के बारे में और जानना',
    send: 'भेजें', sending: 'भेजा जा रहा है…', thanksConnect: 'धन्यवाद! GCC से कोई जल्द ही आपसे संपर्क करेगा।',
    rsvp: 'पंजीकरण करें', rsvpTitle: 'इस कार्यक्रम के लिए पंजीकरण', people: 'लोगों की संख्या', going: 'पंजीकृत',
    thanksRsvp: 'आपका पंजीकरण हो गया। वहाँ मिलते हैं!', full: 'यह कार्यक्रम भर चुका है।', addCal: 'कैलेंडर में जोड़ें',
    prayTitle: 'हम आपके लिए किस बात के लिए प्रार्थना करें?', prayIntro: 'हमारे पास्टर और प्रार्थना दल हर निवेदन के लिए प्रार्थना करते हैं।',
    yourRequest: 'आपका प्रार्थना निवेदन', p_private: 'केवल पास्टर', p_privateD: 'गोपनीय रखा जाएगा',
    p_public: 'प्रार्थना दीवार', p_publicD: 'समीक्षा के बाद पहले नाम के साथ',
    thanksPrayer: 'धन्यवाद। हम आपके साथ प्रार्थना कर रहे हैं।', prayerWall: 'प्रार्थना दीवार', prayerWallIntro: 'प्रार्थना में अपने कलीसियाई परिवार के साथ खड़े हों।',
    iPrayed: '🙏 मैंने प्रार्थना की', prayedN: 'ने प्रार्थना की', answered: 'उत्तर मिला',
    giveTitle: 'भेंट', giveIntro: 'आपकी भेंट ग्रेस कोवेनेंट चर्च की सेवकाई और मिशन को आगे बढ़ाती है।',
    fund: 'निधि', amount: 'राशि (₹)', payUpi: 'UPI ऐप से भेंट दें', scanQr: 'या किसी भी UPI ऐप से स्कैन करें',
    copy: 'कॉपी', copied: 'कॉपी हो गया', upiNotSet: 'चर्च का UPI ID अभी सेट नहीं किया गया है।',
    logGift: 'रसीद चाहिए?', logGiftIntro: 'भुगतान के बाद अपना UPI संदर्भ नंबर भेजें ताकि कोषाध्यक्ष जाँच कर रसीद दे सकें।',
    upiRef: 'UPI संदर्भ / UTR नंबर', thanksGift: 'आपकी उदारता के लिए धन्यवाद! कोषाध्यक्ष आपकी भेंट की पुष्टि करेंगे।',
    install: 'GCC ऐप इंस्टॉल करें', installBtn: 'इंस्टॉल', iosInstall: 'Share ⬆︎ दबाएँ, फिर "Add to Home Screen"',
    shared: 'लिंक कॉपी हो गया', contact: 'संपर्क करें',
    serviceTimings: 'आराधना का समय', ourChannels: 'हमारे YouTube चैनल', videos: 'वीडियो', subscribe: 'सब्सक्राइब करें', latest: 'नवीनतम', showMore: 'और दिखाएँ', allVideos: 'सभी वीडियो', devotions: 'प्रातः मनन', bibleStudy: 'बाइबल अध्ययन', noResults: 'कोई वीडियो नहीं मिला। कोई और फ़िल्टर या शब्द आज़माएँ।', location: 'पता', prayerCounselling: 'प्रार्थना एवं परामर्श', callUs: 'प्रार्थना के लिए कॉल करें'
  }
};
const t = k => (T[LANG] && T[LANG][k]) || T.en[k] || k;

/* ============================================================
 *  HELPERS
 * ============================================================ */
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const sleep = ms => new Promise(r => setTimeout(r, ms));
const locale = () => (LANG === 'hi' ? 'hi-IN' : 'en-IN');
const toDate = v => { if (!v) return null; const d = new Date(String(v).length <= 10 ? v + 'T00:00:00' : v); return isNaN(d) ? null : d; };
const fmtDate = (v, o = { day: 'numeric', month: 'short', year: 'numeric' }) => { const d = toDate(v); return d ? d.toLocaleDateString(locale(), o) : ''; };
const fmtTime = v => { const d = toDate(v); return d ? d.toLocaleTimeString(locale(), { hour: 'numeric', minute: '2-digit' }) : ''; };
const safeUrl = u => /^(https?:|#\/|mailto:|tel:)/i.test(String(u || '').trim()) ? String(u).trim() : '';
const langBadge = l => { const L = String(l || '').toUpperCase(); return L && L !== 'BOTH' && L !== 'EN' ? `<span class="badge">${esc(L === 'HI' ? 'हिंदी' : L === 'KH' ? 'Khasi' : L)}</span>` : ''; };
const S = k => (LANG === 'hi' && SETTINGS[k + 'Hi']) || SETTINGS[k] || '';
const deviceId = (() => { let id = store.get('device'); if (!id) { id = Math.random().toString(36).slice(2, 12); store.set('device', id); } return id; })();

function toast(msg) {
  const el = $('#toast'); el.textContent = msg; el.classList.add('show');
  clearTimeout(toast._t); toast._t = setTimeout(() => el.classList.remove('show'), 2600);
}
function setOffline(on) { const el = $('#offline'); el.hidden = !on; if (on) el.textContent = t('offline'); }

/* ============================================================
 *  API
 * ============================================================ */
async function api(action, params = {}) {
  const qs = new URLSearchParams(Object.assign({ action, lang: LANG }, params)).toString();
  if (DEMO) { await sleep(150); return demoApi(action, params); }
  const key = 'api.' + qs;
  try {
    const ctrl = new AbortController(); const tm = setTimeout(() => ctrl.abort(), 20000);
    const res = await fetch(API + '?' + qs, { signal: ctrl.signal });
    clearTimeout(tm);
    const j = await res.json();
    if (!j.ok) throw new Error(j.error || 'API error');
    store.set(key, j.data); setOffline(false);
    return j.data;
  } catch (e) {
    const cached = store.get(key);
    if (cached) { setOffline(true); return cached; }
    throw e;
  }
}

async function post(action, body) {
  if (DEMO) { await sleep(600); return { ok: true, demo: true, prayed: 1 }; }
  const res = await fetch(API, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(Object.assign({ action }, body)) });
  const j = await res.json();
  if (!j.ok) throw new Error(j.error || t('error'));
  return j;
}

/* ============================================================
 *  SHARED UI PIECES
 * ============================================================ */
/* opts.small → 320px YouTube thumbnail (≈15 KB instead of ≈150 KB) for lists */
function thumbSrc(s, small) {
  if (s.youtube && s.id) return `https://i.ytimg.com/vi/${encodeURIComponent(s.id)}/${small ? 'mqdefault' : 'hqdefault'}.jpg`;
  return s.thumb || '';
}
const fmtDur = sec => { sec = Number(sec) || 0; if (!sec) return ''; const h = Math.floor(sec / 3600), m = Math.floor(sec / 60) % 60, x = String(sec % 60).padStart(2, '0'); return h ? `${h}:${String(m).padStart(2, '0')}:${x}` : `${m}:${x}`; };
function thumbHtml(s, opts = {}) {
  const src = opts.player ? (s.thumb || thumbSrc(s)) : thumbSrc(s, opts.small);
  const img = src ? `<img src="${esc(src)}" alt="" loading="lazy" decoding="async" onerror="this.remove()"><div class="ph ph-under">${esc(s.title)}</div>` : `<div class="ph">${esc(s.title)}</div>`;
  const badge = !opts.player && (s.short || s.duration) ? `<span class="dur">${s.short && !s.duration ? 'Short' : esc(fmtDur(s.duration))}</span>` : '';
  return `<div class="thumb" ${opts.player ? `data-vid="${esc(s.youtube ? s.id : '')}"` : ''}>${img}${badge}${opts.player ? '<button class="play" aria-label="Play"></button>' : ''}</div>`;
}
function sermonMeta(s) { return [fmtDate(s.date), s.speaker, s.scripture].filter(Boolean).map(esc).join(' · '); }
function sermonRow(s) {
  return `<a class="list-item" href="#/sermon/${encodeURIComponent(s.id)}">${thumbHtml(s, { small: true })}<div><h3>${esc(s.title)}</h3><div class="meta">${sermonMeta(s)} ${langBadge(s.language)}</div></div></a>`;
}
function seriesTile(x) {
  const bg = x.image ? `style="--img:url('${esc(x.image)}')"` : '';
  return `<a class="series-tile" href="#/series/${encodeURIComponent(x.id)}" ${bg}><h3>${esc(x.title)}</h3><small>${esc(x.subtitle || '')}${x.count ? ' · ' + x.count + ' ' + t('parts') : ''}</small></a>`;
}
function eventRow(e) {
  const d = toDate(e.start);
  return `<a class="card event card-link" href="#/event/${encodeURIComponent(e.id)}">
    <div class="datebox"><b>${d ? d.getDate() : ''}</b><span>${d ? d.toLocaleDateString('en-IN', { month: 'short' }) : ''}</span></div>
    <div><h3>${esc(e.title)} ${langBadge(e.language)}</h3><div class="meta">${esc(fmtDate(e.start, { weekday: 'short', day: 'numeric', month: 'short' }))} · ${esc(fmtTime(e.start))}${e.location ? ' · ' + esc(e.location) : ''}</div></div></a>`;
}
function bulletinCard(b) {
  const link = safeUrl(b.link);
  return `<div class="card bulletin ${b.pinned ? 'pinned' : ''}"><div class="row"><h3>${b.pinned ? '📌 ' : ''}${esc(b.title)}</h3></div>
    <p class="small">${esc(b.body)}</p>${link ? `<a class="btn btn-sm btn-ghost" href="${esc(link)}" ${link.startsWith('#') ? '' : 'target="_blank" rel="noopener"'}>${esc(b.linkLabel || 'Open')}</a>` : ''}</div>`;
}
function sectionHead(title, href) { return `<div class="section"><h2>${esc(title)}</h2>${href ? `<a href="${href}">${t('seeAll')} →</a>` : ''}</div>`; }
function backLink(href) { return `<a class="back" href="${href || 'javascript:history.back()'}">← ${t('back')}</a>`; }
function skeleton() { return `<div class="skel" style="height:170px"></div><div class="skel" style="height:90px;margin-top:14px"></div><div class="skel" style="height:90px;margin-top:14px"></div>`; }
function errorView() { return `<div class="empty"><p>${t('error')}</p><button class="btn" onclick="location.reload()">${t('retry')}</button></div>`; }
const emptyView = () => `<div class="empty">${t('empty')}</div>`;

/* Lite YouTube: load the iframe only when tapped (saves mobile data) */
function wirePlayers(root = app) {
  // The whole picture is the play button (not just the circle)
  $$('.thumb[data-vid]', root).forEach(box => {
    box.classList.add('playable');
    box.setAttribute('role', 'button'); box.setAttribute('tabindex', '0'); box.setAttribute('aria-label', 'Play video');
    const play = () => {
      if (box.querySelector('iframe')) return;
      const id = box.dataset.vid;
      if (!id) { toast(t('videoDemo')); return; }
      box.innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}?autoplay=1&playsinline=1&rel=0&modestbranding=1" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen title="Sermon video"></iframe>`;
    };
    box.addEventListener('click', play);
    box.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); play(); } });
  });
}

/* ---------- Service timings ----------
 * Settings ▸ services   (one service per line, or separated by ;)
 *   Sunday Worship | 10:00 AM | English
 *   Hindi Service | 12:00 PM | Khasi & Hindi
 *   Youth Service | 3:00 PM
 * Optional Hindi version in "servicesHi". Day comes from serviceDay (0 = Sunday).
 * If "services" is blank, the single serviceLabel + serviceTime is used. */
function parseTime(txt) {
  const m = String(txt || '').match(/(\d{1,2})(?:[:.](\d{2}))?\s*([ap])\.?\s*m?/i) || String(txt || '').match(/(\d{1,2})[:.](\d{2})/);
  if (!m) return null;
  let h = Number(m[1]); const min = Number(m[2] || 0), ap = (m[3] || '').toLowerCase();
  if (ap === 'p' && h < 12) h += 12;
  if (ap === 'a' && h === 12) h = 0;
  return h < 24 && min < 60 ? { h, m: min } : null;
}
function serviceList() {
  const day = Number(SETTINGS.serviceDay || 0);
  const raw = String(S('services') || '').trim();
  let list = raw.split(/\r?\n|;/).map(l => l.trim()).filter(Boolean).map(l => {
    const [name, time, note] = l.split('|').map(x => (x || '').trim());
    const tm = parseTime(time);
    return tm ? { name, note, day, h: tm.h, m: tm.m } : null;
  }).filter(Boolean);
  if (!list.length) {
    const tm = parseTime(SETTINGS.serviceTime) || { h: 11, m: 0 };
    list = [{ name: S('serviceLabel') || 'Sunday Worship', note: '', day, h: tm.h, m: tm.m }];
  }
  return list.sort((a, b) => (a.h * 60 + a.m) - (b.h * 60 + b.m));
}
const fmtHM = (h, m) => { const d = new Date(); d.setHours(h, m, 0, 0); return d.toLocaleTimeString(locale(), { hour: 'numeric', minute: '2-digit' }); };

/* Which service is live now, or which one is next */
function nextService() {
  const now = new Date(), list = serviceList();
  const occ = list.map((s, i) => {
    const d = new Date(now); d.setHours(s.h, s.m, 0, 0);
    let add = (s.day - now.getDay() + 7) % 7;
    const nextStart = list[i + 1] ? (list[i + 1].h * 60 + list[i + 1].m) - (s.h * 60 + s.m) : 120;
    const window = Math.min(120, Math.max(30, nextStart)) * 6e4;      // live until the next service starts (max 2 h)
    if (add === 0 && now - d > window) add = 7;
    d.setDate(d.getDate() + add);
    return { svc: s, at: d, live: now >= d && now - d <= window };
  });
  return occ.find(o => o.live) || occ.sort((a, b) => a.at - b.at)[0];
}
/* ---------- Home banner: church photo + welcome (no live/countdown) ----------
 * Photo: upload your own picture to GitHub as  images/church.jpg
 * (or put any image link in Settings ▸ heroImage). Without a photo, a branded banner shows. */
function heroHtml(d) {
  const photo = safeUrl(SETTINGS.heroImage) || 'images/church.jpg';
  const nx = nextService();
  const when = nx ? `${nx.at.toLocaleDateString(locale(), { weekday: 'long' })} · ${fmtHM(nx.svc.h, nx.svc.m)}` : '';
  const latest = d && d.latest;
  return `<section class="hero2">
    <div class="hero2-media">
      <img src="${esc(photo)}" alt="Grace Covenant Church, Shillong" decoding="async" onerror="this.closest('.hero2').classList.add('no-photo');this.remove()">
      <img class="hero2-emblem" src="icons/icon-512.png" alt="" aria-hidden="true">
    </div>
    <div class="hero2-body">
      <div class="eyebrow">${esc(S('tagline') || 'Welcome home')}</div>
      <h1>Grace Covenant Church</h1>
      <p class="hero2-tag">Reaching the world through the Five Fold Ministry</p>
      ${nx ? `<a class="hero2-next" href="#/connect"><span class="dot"></span><span><strong>${esc(nx.svc.name)}</strong> · ${esc(when)}</span><span aria-hidden="true">›</span></a>` : ''}
      <div class="hero2-actions">
        ${latest ? `<a class="btn btn-gold" href="#/sermon/${encodeURIComponent(latest.id)}">▶ ${t('latestSermon')}</a>` : `<a class="btn btn-gold" href="#/watch">▶ ${t('sermons')}</a>`}
        ${safeUrl(SETTINGS.mapUrl) ? `<a class="btn btn-glass" href="${esc(SETTINGS.mapUrl)}" target="_blank" rel="noopener">📍 ${t('directions')}</a>` : `<a class="btn btn-glass" href="#/newhere">👋 ${t('newHere')}</a>`}
      </div>
    </div>
  </section>`;
}

function serviceCardHtml() {
  const handle = String(SETTINGS.youtubeHandle || '@gracecovenantchurchshillong').replace(/^@?/, '@');
  const liveUrl = `https://www.youtube.com/${handle}/live`;
  return `<section class="hero" id="serviceCard">
    <div class="eyebrow">${esc(S('tagline') || 'Welcome home')}</div>
    <h1 id="svcName">${esc(S('serviceLabel') || 'Sunday Worship')}</h1>
    <div id="svcBody"></div>
    <div class="row wrap">
      <a class="btn btn-gold" href="${liveUrl}" target="_blank" rel="noopener">▶ ${t('watchLive')}</a>
      ${safeUrl(SETTINGS.mapUrl) ? `<a class="btn btn-ghost" href="${esc(SETTINGS.mapUrl)}" target="_blank" rel="noopener">📍 ${t('directions')}</a>` : ''}
    </div></section>`;
}
function tickService() {
  const el = $('#svcBody'); if (!el) return;
  const { at, live, svc } = nextService();
  $('#svcName').textContent = svc.name;
  const note = svc.note ? `<div class="small" style="opacity:.85;margin-top:-4px">${esc(svc.note)}</div>` : '';
  if (live) { el.innerHTML = `${note}<p style="margin:6px 0 14px;font-weight:700"><span class="live-dot"></span>${t('liveNow')}</p>`; return; }
  const ms = at - new Date(), d = Math.floor(ms / 864e5), h = Math.floor(ms / 36e5) % 24, m = Math.floor(ms / 6e4) % 60;
  el.innerHTML = `${note}<div class="small" style="opacity:.85;margin-top:4px">${t('nextService')} · ${esc(at.toLocaleDateString(locale(), { weekday: 'long', day: 'numeric', month: 'short' }))}, ${esc(fmtHM(svc.h, svc.m))}</div>
    <div class="countdown"><div><b>${d}</b><span>${t('days')}</span></div><div><b>${h}</b><span>${t('hrs')}</span></div><div><b>${m}</b><span>${t('min')}</span></div></div>`;
}

/* "Service timings" + "Visit us" card (Home, Connect) */
function visitCardHtml() {
  const list = serviceList();
  const dayName = (() => { const d = new Date(); d.setDate(d.getDate() + ((Number(SETTINGS.serviceDay || 0) - d.getDay() + 7) % 7)); return d.toLocaleDateString(locale(), { weekday: 'long' }); })();
  const phones = String(SETTINGS.prayerPhones || '').split(/[,;\/]/).map(x => x.trim()).filter(Boolean);
  const addr = SETTINGS.address ? esc(SETTINGS.address) : '';
  return `<div class="section"><h2>⛪ ${t('serviceTimings')}</h2><span class="small muted">${esc(dayName)}</span></div>
    <div class="card tight">
      ${list.map(s => `<div class="svc-row"><div class="svc-time">${esc(fmtHM(s.h, s.m))}</div><div><strong>${esc(s.name)}</strong>${s.note ? `<div class="small muted">${esc(s.note)}</div>` : ''}</div></div>`).join('')}
    </div>
    ${addr || phones.length ? `<div class="card" style="margin-top:12px">
      ${addr ? `<div class="row" style="align-items:flex-start"><span>📍</span><div class="spacer"><strong>${t('location')}</strong><div class="small">${addr}</div></div>
        ${safeUrl(SETTINGS.mapUrl) ? `<a class="btn btn-sm btn-ghost" href="${esc(SETTINGS.mapUrl)}" target="_blank" rel="noopener">${t('directions')}</a>` : ''}</div>` : ''}
      ${phones.length ? `<div class="row" style="align-items:flex-start;margin-top:${addr ? 14 : 0}px"><span>📞</span><div class="spacer"><strong>${t('prayerCounselling')}</strong>
        <div class="row wrap" style="margin-top:6px">${phones.map(ph => `<a class="btn btn-sm btn-ghost" href="tel:${esc(ph.replace(/[^\d+]/g, ''))}">${esc(ph)}</a>`).join('')}</div></div></div>` : ''}
    </div>` : ''}`;
}

async function shareThis(title) {
  const url = location.href;
  try {
    if (navigator.share) await navigator.share({ title, url });
    else { await navigator.clipboard.writeText(url); toast(t('shared')); }
  } catch (_) {}
}

/* Forms: prefill name/phone, send, show success */
function prefill(form) {
  const me = store.get('me', {});
  ['name', 'phone', 'email', 'area'].forEach(k => { if (form.elements[k] && me[k]) form.elements[k].value = me[k]; });
}
function wireForm(form, action, okMsg, extra) {
  prefill(form);
  form.addEventListener('submit', async ev => {
    ev.preventDefault();
    const btn = $('button[type=submit]', form), label = btn.textContent;
    const fd = new FormData(form), body = {};
    fd.forEach((v, k) => { if (body[k] !== undefined) body[k] = [].concat(body[k], v); else body[k] = v; });
    if (form.querySelector('[name=interests]')) body.interests = fd.getAll('interests');
    Object.assign(body, extra || {});
    btn.disabled = true; btn.textContent = t('sending');
    try {
      await post(action, body);
      const me = store.get('me', {});
      ['name', 'phone', 'email', 'area'].forEach(k => { if (body[k]) me[k] = body[k]; });
      store.set('me', me);
      form.outerHTML = `<div class="card success"><div class="big">✓</div><p><strong>${esc(okMsg)}</strong></p>${DEMO ? `<p class="small muted">${t('demo')}</p>` : ''}</div>`;
    } catch (e) {
      toast(e.message || t('error')); btn.disabled = false; btn.textContent = label;
    }
  });
}
const hp = '<div class="hp" aria-hidden="true"><input name="website" tabindex="-1" autocomplete="off"></div>';
const field = (name, label, type = 'text', req = false, extra = '') =>
  `<div class="field"><label class="lbl" for="f_${name}">${esc(label)}</label><input class="input" id="f_${name}" name="${name}" type="${type}" ${req ? 'required' : ''} ${extra}></div>`;

/* ============================================================
 *  PAGES
 * ============================================================ */
async function pageHome() {
  const d = await api('home');
  applySettings(d.settings);
  const dev = d.devotional;
  app.innerHTML = `
    ${heroHtml(d)}
    ${dev ? `<div class="section"><h2>${t('todaysWord')}</h2><a href="#/devotionals">${t('devotionals')} →</a></div>
      <div class="card verse-card" id="devCard"><div id="devLangs"></div><div id="devBody">${devCardInner(dev)}</div></div>` : ''}

    <div class="section" style="margin-top:18px"><div class="quick" style="width:100%">
      <a href="#/watch"><span class="ico">🎬</span>${t('sermons')}</a>
      <a href="${d.latest && d.latest.notesId ? '#/sermon/' + encodeURIComponent(d.latest.id) + '?notes' : '#/watch'}"><span class="ico">📝</span>${t('notes')}</a>
      <a href="#/care"><span class="ico">🙏</span>${t('prayer')}</a>
      <a href="#/groups"><span class="ico">🏠</span>${t('groups')}</a>
      <a href="#/events"><span class="ico">📅</span>${t('events')}</a>
      <a href="#/resources"><span class="ico">📚</span>${t('resources')}</a>
    </div></div>

    ${d.latest ? `${sectionHead(t('latestSermon'), '#/watch')}
      <a class="card card-link sermon-big" href="#/sermon/${encodeURIComponent(d.latest.id)}">${thumbHtml(d.latest)}
      <h2>${esc(d.latest.title)}</h2><div class="meta">${sermonMeta(d.latest)} ${langBadge(d.latest.language)}</div></a>` : ''}

    ${channelsHtml(d.channels)}

    ${d.series && d.series.length ? `${sectionHead(t('series'), '#/watch')}<div class="hscroll">${d.series.map(seriesTile).join('')}</div>` : ''}

    ${d.bulletin && d.bulletin.length ? `${sectionHead(t('announcements'), '#/bulletin')}<div class="stack">${d.bulletin.slice(0, 3).map(bulletinCard).join('')}</div>` : ''}

    ${d.events && d.events.length ? `${sectionHead(t('upcoming'), '#/events')}<div class="stack">${d.events.map(eventRow).join('')}</div>` : ''}

    ${d.sermons && d.sermons.length ? `${sectionHead(t('moreSermons'), '#/watch')}<div class="card tight">${d.sermons.slice(0, 4).map(sermonRow).join('')}</div>` : ''}

    ${visitCardHtml()}

    <div class="card" style="margin-top:22px"><div class="newhere row"><div class="spacer"><h3>${t('newHere')}</h3><p class="small muted">${t('connectCardIntro')}</p></div></div>
      <a class="btn btn-block" href="#/newhere">${t('connectCard')} →</a></div>
    ${contactFooter()}`;
  loadDevLanguages(dev);
}

function contactFooter() {
  const bits = [];
  if (SETTINGS.address) bits.push(`📍 ${esc(SETTINGS.address)}`);
  if (SETTINGS.phone) bits.push(`<a href="tel:${esc(SETTINGS.phone)}">📞 ${esc(SETTINGS.phone)}</a>`);
  if (SETTINGS.whatsapp) bits.push(`<a href="https://wa.me/${esc(String(SETTINGS.whatsapp).replace(/\D/g, ''))}" target="_blank" rel="noopener">💬 WhatsApp</a>`);
  if (SETTINGS.email) bits.push(`<a href="mailto:${esc(SETTINGS.email)}">✉️ ${esc(SETTINGS.email)}</a>`);
  return bits.length ? `<p class="center small muted" style="margin-top:26px">${bits.join(' &nbsp;·&nbsp; ')}</p>` : '';
}

const chName = c => (LANG === 'hi' && c.nameHi) || c.name;

/* Channel tabs: Sermons · Children's Ministry · Hindi Section … (from Settings ▸ channels) */
/* ---------- Watch: which videos belong where ----------
 * Edit these word lists to fine-tune the Hindi and Children filters (matched in video titles). */
const HINDI_WORDS = /hindi|हिंदी|हिन्दी|translat|combined/i;
const KIDS_WORDS  = /child|kids|sunday\s*school|vbs|combined/i;
const KHASI_WORDS = /khasi/i;
const COMBINED    = /combined/i;   // combined services show under every language
const isHindi = v => v.channel === 'hindi' || String(v.language).toUpperCase() === 'HI' || HINDI_WORDS.test(v.title || '');
const isKids  = v => v.channel === 'kids' || KIDS_WORDS.test(v.title || '');
// English / Khasi = church sermons only (main channel), never Children's or Hindi Section uploads
const isKhasi = v => v.channel === 'main' && (String(v.language).toUpperCase() === 'KH' || KHASI_WORDS.test(v.title || '') || COMBINED.test(v.title || ''));
// English = English-language church sermons only. Combined services are left out (not all have English translation),
// and so is anything marked Khasi/Hindi or with Khasi/Hindi in the title.
const isEnglish = v => v.channel === 'main' && String(v.language || 'EN').toUpperCase() === 'EN'
  && !COMBINED.test(v.title || '') && !KHASI_WORDS.test(v.title || '') && !HINDI_WORDS.test(v.title || '') && !/[\u0900-\u097F]/.test(v.title || '');
// Video types (second button row, on every tab). Edit the word lists to fine-tune.
const DEVOTION_WORDS = /devotion|मनन/i;
const BIBLE_WORDS    = /bible\s*study|बाइबल\s*अध्ययन|बाइबिल\s*अध्ययन/i;
const isShort    = v => !!v.short || /#\w*shorts?\b/i.test(v.title || '');   // #shorts, #ytshorts, #youtubeshorts, #christianshorts…
const isDevotion = v => DEVOTION_WORDS.test(v.title || '');
const isBible    = v => BIBLE_WORDS.test(v.title || '');
const TYPE_FILTERS = { SHORTS: isShort, DEV: isDevotion, BIBLE: isBible };

// Each tab shows ONLY its own YouTube channel. The filter buttons on the Sermons tab
// (English / Khasi / Hindi / Children) then pick from the church's own sermons.
function videosFor(key, all) {
  return all.filter(v => (v.channel || 'main') === key);
}

/* Short tab labels so all channels fit side by side */
const chShort = c => c.key === 'main' ? (LANG === 'hi' ? 'संदेश' : 'Sermons')
  : c.key === 'kids' ? (LANG === 'hi' ? 'बच्चे' : 'Children')
  : c.key === 'hindi' ? (LANG === 'hi' ? 'हिंदी' : 'Hindi') : chName(c);
const avatarHtml = (c, cls) => c.thumb
  ? `<img class="${cls}" src="${esc(c.thumb)}" alt="" loading="lazy" onerror="this.replaceWith(Object.assign(document.createElement('span'),{className:'${cls} ch-ph',textContent:'${esc(chShort(c).charAt(0))}'}))">`
  : `<span class="${cls} ch-ph">${esc(chShort(c).charAt(0))}</span>`;

/* Remembers filter / search / scroll per tab, so "Back" from a video returns to the same spot */
const WATCH_STATE = {};
const PAGE_SIZE = 24;

async function pageWatch(chKey) {
  const d = await api('sermons');
  const allV = d.sermons || [];
  const channels = (d.channels && d.channels.length) ? d.channels : [{ key: 'main', name: t('sermons') }];
  const cur = channels.find(c => c.key === chKey) || channels[0];
  const list = videosFor(cur.key, allV).slice().sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));   // newest first
  const series = cur.key === 'main' ? (d.series || []).filter(x => x.count) : [];
  const st = WATCH_STATE[cur.key] || (WATCH_STATE[cur.key] = { sel: 'all', type: 'all', q: '', shown: PAGE_SIZE, y: 0 });
  const filters = { EN: isEnglish, KH: isKhasi, HI: isHindi, KIDS: isKids };
  const FILTERS = [['all', t('all')], ['EN', 'English'], ['KH', 'Khasi'], ['HI', 'Hindi'], ['KIDS', 'Children']];
  const TYPES = [['all', t('all')], ['SHORTS', 'Shorts'], ['DEV', t('devotions')], ['BIBLE', t('bibleStudy')]];

  app.innerHTML = `
    <div class="watch-top">
      ${channels.length > 1 ? `<div class="seg" role="tablist" style="--n:${channels.length}">${channels.map(c => `
        <a role="tab" class="seg-btn ${c.key === cur.key ? 'on' : ''}" aria-selected="${c.key === cur.key}" href="#/watch/${encodeURIComponent(c.key)}">
          ${avatarHtml(c, 'seg-av')}<span class="seg-lbl">${esc(chShort(c))}</span></a>`).join('')}</div>` : ''}
      ${cur.key === 'main' ? `<div class="fchips" role="group" aria-label="Filter">${FILTERS.map(([k, l]) =>
        `<button class="fchip ${st.sel === k ? 'on' : ''}" data-l="${k}" aria-pressed="${st.sel === k}">${esc(l)}</button>`).join('')}</div>` : ''}
      <div class="tchips" role="group" aria-label="Video type">${TYPES.map(([k, l]) =>
        `<button class="tchip ${st.type === k ? 'on' : ''}" data-t="${k}" aria-pressed="${st.type === k}">${k === 'SHORTS' ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 15.5v-7l6 3.5z"/></svg>' : ''}${esc(l)}</button>`).join('')}</div>
      <label class="wsearch"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>
        <input id="q" type="search" value="${esc(st.q)}" placeholder="${esc(t('search'))}" aria-label="${esc(t('search'))}" autocomplete="off">
      </label>
    </div>

    <div class="ch-strip">
      ${avatarHtml(cur, 'ch-strip-av')}
      <div class="spacer" style="min-width:0"><div class="ch-strip-name">${esc(chName(cur))}</div><div class="small muted" id="count"></div></div>
      ${cur.url ? `<a class="yt-sub" href="${esc(cur.url)}?sub_confirmation=1" target="_blank" rel="noopener"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M23 12s0-3.6-.5-5.3a2.8 2.8 0 00-2-2C18.9 4.2 12 4.2 12 4.2s-6.9 0-8.5.5a2.8 2.8 0 00-2 2C1 8.4 1 12 1 12s0 3.6.5 5.3a2.8 2.8 0 002 2c1.6.5 8.5.5 8.5.5s6.9 0 8.5-.5a2.8 2.8 0 002-2c.5-1.7.5-5.3.5-5.3zM9.8 15.5v-7l6 3.5z"/></svg>${t('subscribe')}</a>` : ''}
    </div>

    <div id="feat"></div>
    <div id="seriesBox"></div>
    <div id="list"></div>
    <div class="center" style="margin:16px 0 6px"><button class="btn btn-ghost" id="more" hidden></button></div>`;

  const monthKey = v => { const x = toDate(v.date); return x ? x.getFullYear() * 12 + x.getMonth() : -1; };
  const monthLabel = v => fmtDate(v.date, { month: 'long', year: 'numeric' });

  const draw = (keepShown) => {
    if (!keepShown) st.shown = PAGE_SIZE;
    const words = st.q.toLowerCase().split(/\s+/).filter(Boolean);
    const out = list.filter(v => {
      if (st.sel !== 'all' && filters[st.sel] && !filters[st.sel](v)) return false;
      if (st.type !== 'all' && TYPE_FILTERS[st.type] && !TYPE_FILTERS[st.type](v)) return false;
      if (!words.length) return true;
      const hay = [v.title, v.speaker, v.series, v.scripture, v.summary].join(' ').toLowerCase();
      return words.every(w => hay.includes(w));
    });
    $('#count').textContent = out.length + ' ' + t('videos');
    const browsing = !words.length;

    // Featured = newest video in the current view (not while searching)
    const feat = browsing ? out[0] : null;
    $('#feat').innerHTML = feat ? `
      <a class="feat" href="#/sermon/${encodeURIComponent(feat.id)}">
        <div class="thumb">${(() => { const src = thumbSrc(feat); return src ? `<img src="${esc(src)}" alt="" decoding="async" onerror="this.remove()">` : ''; })()}<div class="ph ph-under">${esc(feat.title)}</div>
          <span class="feat-play" aria-hidden="true"></span><span class="feat-tag">${t('latest')}</span></div>
        <div class="feat-body"><h2>${esc(feat.title)}</h2><div class="meta">${sermonMeta(feat)} ${langBadge(feat.language)}</div></div>
      </a>` : '';

    // Series only on the Sermons tab, when not filtering/searching
    $('#seriesBox').innerHTML = (series.length && browsing && st.sel === 'all' && st.type === 'all')
      ? `<div class="section"><h2>${t('series')}</h2></div><div class="hscroll series-row">${series.map(seriesTile).join('')}</div>` : '';

    // Remaining videos, grouped by month, paged
    const rest = feat ? out.slice(1) : out;
    const page = rest.slice(0, st.shown);
    let html = '', lastM = null;
    page.forEach(v => {
      const m = monthKey(v);
      if (browsing && m !== lastM) { html += `${lastM !== null ? '</div>' : ''}<div class="month-h">${esc(monthLabel(v))}</div><div class="card tight vlist">`; lastM = m; }
      else if (!browsing && lastM === null) { html += '<div class="card tight vlist">'; lastM = 0; }
      html += sermonRow(v);
    });
    if (lastM !== null) html += '</div>';
    $('#list').innerHTML = out.length ? html : `<div class="empty"><div style="font-size:2rem">🔍</div>${t('noResults')}</div>`;
    const left = rest.length - page.length;
    const more = $('#more');
    more.hidden = left <= 0;
    more.textContent = `${t('showMore')} (${left})`;
  };

  $('#q').addEventListener('input', e => { st.q = e.target.value; draw(); });
  $$('.fchip').forEach(b => b.addEventListener('click', () => {
    st.sel = b.dataset.l;
    $$('.fchip').forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b); });
    draw();
  }));
  $$('.tchip').forEach(b => b.addEventListener('click', () => {
    st.type = b.dataset.t;
    $$('.tchip').forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b); });
    draw();
  }));
  $('#more').addEventListener('click', () => { st.shown += PAGE_SIZE * 2; draw(true); });
  // remember scroll position for "Back"
  const saveY = () => { st.y = window.scrollY; };
  window.addEventListener('scroll', saveY, { passive: true });
  timers.push({ clear: () => window.removeEventListener('scroll', saveY) });

  draw(true);
  requestAnimationFrame(() => window.scrollTo(0, st.y || 0));
}

/* Home: "Our YouTube channels" cards */
function channelsHtml(channels) {
  if (!channels || channels.length < 2) return '';
  return `${sectionHead(t('ourChannels'))}<div class="hscroll ch-cards">${channels.map(c => `
    <a class="card card-link ch-card" href="#/watch/${encodeURIComponent(c.key)}">
      ${c.latest ? thumbHtml(c.latest) : `<div class="thumb"><div class="ph">${esc(chName(c))}</div></div>`}
      <div class="row" style="margin-top:10px">${c.thumb ? `<img class="ch-avatar" src="${esc(c.thumb)}" alt="" loading="lazy">` : `<span class="ch-ph">${esc(chName(c).charAt(0))}</span>`}
        <div class="spacer" style="min-width:0"><h3>${esc(chName(c))}</h3><div class="meta">${c.count} ${t('videos')}</div></div></div></a>`).join('')}</div>`;
}

async function pageSermon(id, query) {
  const d = await api('sermon', { id });
  const s = d.sermon;
  app.innerHTML = `${backLink('#/watch/' + encodeURIComponent(s.channel || 'main'))}
    ${thumbHtml(s, { player: true })}
    <div style="margin-top:12px">${langBadge(s.language)} ${d.series ? `<a class="badge" href="#/series/${encodeURIComponent(d.series.id)}">${esc(d.series.title)}</a>` : ''}</div>
    <h1 style="margin-top:6px;font-size:1.45rem">${esc(s.title)}</h1>
    <div class="meta">${sermonMeta(s)}</div>
    <div class="row wrap" style="margin-top:12px">
      <button class="btn btn-sm btn-ghost" id="shareBtn">↗ ${t('share')}</button>
      ${s.youtube ? `<a class="btn btn-sm btn-ghost" href="https://youtu.be/${encodeURIComponent(s.id)}" target="_blank" rel="noopener">${t('watchOnYT')}</a>` : ''}
    </div>
    ${s.audio && safeUrl(s.audio) ? `<audio controls preload="none" src="${esc(s.audio)}"></audio>` : ''}
    ${s.summary ? `<p class="small muted" style="margin-top:12px;white-space:pre-line">${esc(s.summary)}</p>` : ''}
    ${d.notes ? notesHtml(d.notes) : ''}
    ${d.related && d.related.length ? `${sectionHead(d.series ? t('inThisSeries') : t('related'))}<div class="card tight">${d.related.map(sermonRow).join('')}</div>` : ''}`;
  wirePlayers();
  $('#shareBtn').addEventListener('click', () => shareThis(s.title));
  if (d.notes) wireNotes(d.notes);
  if (query === 'notes' && $('#notes')) $('#notes').scrollIntoView({ behavior: 'smooth' });
}

/* Notes outline syntax (typed in the Notes sheet):
 *   # Heading       - bullet       > quote / reflection       [[answer]] = fill-in blank   */
function notesHtml(n) {
  let blank = 0, inList = false;
  const lines = String(n.outline || '').split(/\r?\n/);
  const inline = s => esc(s).replace(/\[\[(.+?)\]\]/g, (_, a) => `<input class="blank" data-i="${blank++}" data-a="${esc(a)}" size="${Math.max(6, a.length + 1)}" autocomplete="off" aria-label="blank">`);
  let html = '';
  lines.forEach(raw => {
    const l = raw.trim();
    if (!l) return;
    if (l.startsWith('- ')) { if (!inList) { html += '<ul>'; inList = true; } html += `<li>${inline(l.slice(2))}</li>`; return; }
    if (inList) { html += '</ul>'; inList = false; }
    if (l.startsWith('# ')) html += `<h3>${inline(l.slice(2))}</h3>`;
    else if (l.startsWith('> ')) html += `<blockquote>${inline(l.slice(2))}</blockquote>`;
    else html += `<p>${inline(l)}</p>`;
  });
  if (inList) html += '</ul>';
  return `<div class="section" id="notes"><h2>📝 ${t('notes')}</h2>${blank ? `<button class="btn btn-sm btn-ghost" id="revealBtn">${t('showAnswers')}</button>` : ''}</div>
    <div class="card notes">${n.scripture ? `<div class="ref">${esc(n.scripture)}</div>` : ''}${html}
      <label class="lbl" style="margin-top:16px" for="pad">${t('myNotes')}</label>
      <textarea class="notes-pad" id="pad" placeholder="${esc(t('myNotesPh'))}"></textarea>
      ${safeUrl(n.pdf) ? `<a class="btn btn-sm btn-ghost" style="margin-top:10px" href="${esc(n.pdf)}" target="_blank" rel="noopener">📄 ${t('openPdf')}</a>` : ''}
    </div>`;
}
function wireNotes(n) {
  const key = 'notes.' + n.id, saved = store.get(key, { b: {}, pad: '' });
  const check = inp => inp.classList.toggle('right', inp.value.trim().toLowerCase() === inp.dataset.a.toLowerCase());
  $$('.blank').forEach(inp => {
    inp.value = saved.b[inp.dataset.i] || ''; check(inp);
    inp.addEventListener('input', () => { saved.b[inp.dataset.i] = inp.value; store.set(key, saved); check(inp); });
  });
  const pad = $('#pad'); pad.value = saved.pad || '';
  pad.addEventListener('input', () => { saved.pad = pad.value; store.set(key, saved); });
  const rb = $('#revealBtn');
  if (rb) {
    let shown = false, backup = {};
    rb.addEventListener('click', () => {
      shown = !shown;
      $$('.blank').forEach(inp => {
        if (shown) { backup[inp.dataset.i] = inp.value; inp.value = inp.dataset.a; }
        else inp.value = backup[inp.dataset.i] || '';
        check(inp);
      });
      rb.textContent = shown ? t('hideAnswers') : t('showAnswers');
    });
  }
}

async function pageSeries(id) {
  const d = await api('series', { id });
  const x = d.series;
  app.innerHTML = `${backLink('#/watch')}
    <div class="series-tile" style="aspect-ratio:16/8;${x.image ? `--img:url('${esc(x.image)}')` : ''}"><div class="eyebrow" style="color:var(--gold)">${t('series')}</div><h1 style="color:#fff">${esc(x.title)}</h1><small>${esc(x.subtitle || '')}</small></div>
    ${x.description ? `<p style="margin-top:14px">${esc(x.description)}</p>` : ''}
    <div class="card tight" style="margin-top:14px">${d.sermons.length ? d.sermons.map(sermonRow).join('') : emptyView()}</div>`;
}

/* ---------- Today's Word in English / हिंदी / Khasi ----------
 * Each language is its own row in the Devotionals sheet (Language = EN, HI or KH).
 * The buttons appear on any day that has more than one language filled in. */
const DEV_LANGS = [['EN', 'English'], ['HI', 'हिंदी'], ['KH', 'Khasi']];
const devHas = v => !!(String(v.title || '').trim() || String(v.body || '').trim() || String(v.verse || '').trim() || String(v.image || '').trim());   // skip rows not yet translated
const devLangOf = v => { const L = String(v.language || 'EN').toUpperCase(); return (L === 'BOTH' || !L) ? 'EN' : L; };
/* Picture links: Google Drive share links are turned into a direct image; other https image links are used as they are.
 * A picture link pasted into VideoUrl by mistake is shown as a picture too. */
function imageSrc(u) {
  u = String(u || '').trim(); if (!u) return '';
  const m = u.match(/drive\.google\.com\/(?:file\/d\/|open\?id=|uc\?(?:export=\w+&)?id=)([\w-]{20,})/) || u.match(/[?&]id=([\w-]{20,})/);
  if (/drive\.google\.com/.test(u) && m) return `https://drive.google.com/thumbnail?id=${m[1]}&sz=w1600`;
  if (/^(images|icons)\/[\w.\-\/]+\.(jpe?g|png|webp|gif)$/i.test(u)) return u;   // a picture uploaded to the GitHub images folder
  return safeUrl(u);
}
// A link in VideoUrl counts as a picture only if it ends in .jpg/.png/.webp/.gif (Drive links there are treated as videos).
const looksLikeImage = u => /\.(jpe?g|png|webp|gif)(\?|$)/i.test(u || '');

/* Video in VideoUrl → a player at the top of the card (in place of the picture).
 * YouTube (watch, youtu.be, shorts, live) and Google Drive play inside the card; a direct .mp4 plays in a
 * built-in player; any other link falls back to a "▶ Video" button. ImageUrl, if filled, becomes the cover. */
function videoInfo(u) {
  u = String(u || '').trim(); if (!u) return null;
  let m = u.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|live\/|embed\/))([\w-]{11})/);
  if (m) return { kind: 'youtube', embed: `https://www.youtube-nocookie.com/embed/${m[1]}?autoplay=1&playsinline=1&rel=0&modestbranding=1`, poster: `https://i.ytimg.com/vi/${m[1]}/hqdefault.jpg` };
  m = u.match(/drive\.google\.com\/(?:file\/d\/|open\?id=|uc\?(?:export=\w+&)?id=)([\w-]{20,})/);
  if (m) return { kind: 'drive', embed: `https://drive.google.com/file/d/${m[1]}/preview`, poster: `https://drive.google.com/thumbnail?id=${m[1]}&sz=w1280` };
  if (/^https:\/\/.+\.(mp4|webm|m4v)(\?|$)/i.test(u)) return { kind: 'file', src: u };
  return safeUrl(u) ? { kind: 'link', href: u } : null;
}
function devMediaHtml(v) {
  const vi = looksLikeImage(v.video) ? null : videoInfo(v.video);
  const picLink = v.image || (looksLikeImage(v.video) ? v.video : '');
  const pic = imageSrc(picLink);
  const alt = esc(v.title || 'Today’s Word');
  if (vi && (vi.kind === 'youtube' || vi.kind === 'drive')) {
    const poster = pic || vi.poster;
    return { top: `<div class="thumb dev-video" data-embed="${esc(vi.embed)}" role="button" tabindex="0" aria-label="Play video">
        <img src="${esc(poster)}" alt="${alt}" loading="lazy" onerror="this.remove()"><div class="ph ph-under">▶</div><span class="play" aria-hidden="true"></span></div>`, bottom: '' };
  }
  if (vi && vi.kind === 'file') {
    return { top: `<video class="dev-video-file" src="${esc(vi.src)}" ${pic ? `poster="${esc(pic)}"` : ''} controls playsinline preload="metadata"></video>`, bottom: '' };
  }
  const top = pic ? `<a class="dev-img" href="${esc(pic)}" target="_blank" rel="noopener" aria-label="Open picture"><img src="${esc(pic)}" alt="${alt}" loading="lazy" onerror="this.parentNode.remove()"></a>` : '';
  const bottom = vi && vi.kind === 'link' ? `<a class="btn btn-sm btn-ghost" style="margin-top:6px" href="${esc(vi.href)}" target="_blank" rel="noopener">▶ Video</a>` : '';
  return { top, bottom };
}
function devCardInner(v) {
  const media = devMediaHtml(v);
  return `${media.top}<div class="eyebrow">${esc(v.theme || '')}</div><h3>${esc(v.title)}</h3>
    ${v.verse ? `<p class="verse">“${esc(v.verse)}”</p>` : ''}${v.verseRef ? `<div class="ref">${esc(v.verseRef)}</div>` : ''}
    ${v.body ? `<p class="small muted" style="margin-top:8px;white-space:pre-line">${esc(v.body)}</p>` : ''}
    ${media.bottom}`;
}
// Tap (or Enter) on a Today's Word video cover → play it in place. One listener for the whole app.
function playDevVideo(box) {
  if (!box || box.querySelector('iframe')) return;
  box.innerHTML = `<iframe src="${esc(box.dataset.embed)}" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen title="Video"></iframe>`;
}
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('.dev-video[data-embed]'); if (b) playDevVideo(b); });
document.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.classList && e.target.classList.contains('dev-video')) { e.preventDefault(); playDevVideo(e.target); } });

function langButtons(langs, cur, attr) {
  return `<div class="dev-langs" role="group" aria-label="Language">${DEV_LANGS.filter(([k]) => langs.includes(k)).map(([k, l]) =>
    `<button class="dev-lang ${k === cur ? 'on' : ''}" ${attr}="${k}" aria-pressed="${k === cur}">${esc(l)}</button>`).join('')}</div>`;
}
async function loadDevLanguages(dev) {
  if (!dev || !$('#devCard')) return;
  let all;
  try { all = (await api('devotionals', { lang: 'all' })).devotionals || []; } catch (_) { return; }
  const day = String(dev.date || '').slice(0, 10);
  const byLang = {};
  all.filter(v => devHas(v) && String(v.date || '').slice(0, 10) === day).forEach(v => { const L = devLangOf(v); if (!byLang[L]) byLang[L] = v; });
  const langs = Object.keys(byLang);
  if (langs.length < 2 || !$('#devCard')) return;
  let cur = store.get('devLang', 'EN'); if (!byLang[cur]) cur = byLang.EN ? 'EN' : langs[0];
  const draw = () => {
    $('#devLangs').innerHTML = langButtons(langs, cur, 'data-dl');
    $('#devBody').innerHTML = devCardInner(byLang[cur]);
    $$('#devLangs .dev-lang').forEach(b => b.addEventListener('click', () => { cur = b.dataset.dl; store.set('devLang', cur); draw(); }));
  };
  draw();
}

async function pageDevotionals() {
  const d = await api('devotionals', { lang: 'all' });
  const list = (d.devotionals || []).filter(devHas);
  const langs = DEV_LANGS.map(([k]) => k).filter(k => list.some(v => devLangOf(v) === k));
  let cur = store.get('devLang', 'EN'); if (!langs.includes(cur)) cur = langs.includes('EN') ? 'EN' : (langs[0] || 'EN');
  app.innerHTML = `${backLink('#/home')}<h1>${t('devotionals')}</h1>
    ${langs.length > 1 ? `<div id="dlBar" style="margin-top:12px"></div>` : ''}<div class="stack" id="dlList" style="margin-top:14px"></div>`;
  const draw = () => {
    if ($('#dlBar')) {
      $('#dlBar').innerHTML = langButtons(langs, cur, 'data-dl');
      $$('#dlBar .dev-lang').forEach(b => b.addEventListener('click', () => { cur = b.dataset.dl; store.set('devLang', cur); draw(); }));
    }
    const rows = list.filter(v => langs.length < 2 || devLangOf(v) === cur);
    $('#dlList').innerHTML = rows.map(v => `<div class="card verse-card"><div class="eyebrow">${esc(fmtDate(v.date, { weekday: 'long', day: 'numeric', month: 'short' }))}${v.theme ? ' · ' + esc(v.theme) : ''}</div>
      ${devCardInner(Object.assign({}, v, { theme: '' })).replace('<div class="eyebrow"></div>', '')}</div>`).join('') || emptyView();
  };
  draw();
}

async function pageConnect() {
  const d = await api('home');
  app.innerHTML = `<h1>${t('connectTitle')}</h1><p class="muted">${t('connectIntro')}</p>
    <div class="quick" style="margin-top:14px">
      <a href="#/bulletin"><span class="ico">📰</span>${t('bulletin')}</a>
      <a href="#/events"><span class="ico">📅</span>${t('events')}</a>
      <a href="#/groups"><span class="ico">🏠</span>${t('groups')}</a>
      <a href="#/resources"><span class="ico">📚</span>${t('resources')}</a>
      <a href="#/newhere"><span class="ico">👋</span>${t('newHere')}</a>
      <a href="#/devotionals"><span class="ico">📖</span>${t('devotionals')}</a>
    </div>
    ${visitCardHtml()}
    ${d.bulletin && d.bulletin.length ? `${sectionHead(t('announcements'), '#/bulletin')}<div class="stack">${d.bulletin.map(bulletinCard).join('')}</div>` : ''}
    ${d.events && d.events.length ? `${sectionHead(t('upcoming'), '#/events')}<div class="stack">${d.events.map(eventRow).join('')}</div>` : ''}
    ${contactFooter()}`;
}

async function pageBulletin() {
  const d = await api('bulletin');
  app.innerHTML = `${backLink('#/connect')}<h1>${t('bulletin')}</h1><div class="stack" style="margin-top:14px">${(d.bulletin || []).map(bulletinCard).join('') || emptyView()}</div>`;
}

async function pageEvents() {
  const d = await api('events');
  app.innerHTML = `${backLink('#/connect')}<h1>${t('events')}</h1><div class="stack" style="margin-top:14px">${(d.events || []).map(eventRow).join('') || emptyView()}</div>`;
}

async function pageEvent(id) {
  const d = await api('events');
  const e = (d.events || []).find(x => x.id === id);
  if (!e) { app.innerHTML = backLink('#/events') + emptyView(); return; }
  const full = e.capacity && e.going >= e.capacity;
  const gcal = (() => {
    const f = v => { const x = toDate(v); return x ? x.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '') : ''; };
    const p = new URLSearchParams({ action: 'TEMPLATE', text: e.title, dates: f(e.start) + '/' + f(e.end || e.start), details: e.description || '', location: e.location || '' });
    return 'https://calendar.google.com/calendar/render?' + p.toString();
  })();
  app.innerHTML = `${backLink('#/events')}
    ${e.image ? `<img src="${esc(e.image)}" alt="" style="border-radius:14px;margin-bottom:12px">` : ''}
    <h1>${esc(e.title)}</h1>
    <p class="muted" style="margin-top:6px">📅 ${esc(fmtDate(e.start, { weekday: 'long', day: 'numeric', month: 'long' }))} · ${esc(fmtTime(e.start))}${e.end ? '–' + esc(fmtTime(e.end)) : ''}<br>${e.location ? '📍 ' + esc(e.location) : ''}</p>
    <p style="white-space:pre-line">${esc(e.description || '')}</p>
    <div class="row wrap"><a class="btn btn-sm btn-ghost" href="${gcal}" target="_blank" rel="noopener">＋ ${t('addCal')}</a><button class="btn btn-sm btn-ghost" id="shareBtn">↗ ${t('share')}</button></div>
    ${e.rsvpOpen ? (full ? `<div class="card" style="margin-top:16px">${t('full')}</div>` : `
      <form class="card" id="rsvpForm" style="margin-top:16px"><h2 style="margin-bottom:10px">${t('rsvpTitle')}</h2>${hp}
        ${field('name', t('name'), 'text', true, 'autocomplete="name"')}
        ${field('phone', t('phone'), 'tel', true, 'autocomplete="tel" inputmode="tel"')}
        ${field('count', t('people'), 'number', true, 'min="1" max="20" value="1"')}
        <button class="btn btn-block" type="submit">${t('rsvp')}</button>
        ${e.going ? `<p class="small muted center" style="margin-top:8px">${e.going} ${t('going')}</p>` : ''}
      </form>`) : ''}`;
  $('#shareBtn').addEventListener('click', () => shareThis(e.title));
  if ($('#rsvpForm')) wireForm($('#rsvpForm'), 'rsvp', t('thanksRsvp'), { eventId: e.id });
}

async function pageGroups() {
  const d = await api('groups');
  app.innerHTML = `${backLink('#/connect')}<h1>${t('groups')}</h1><div class="stack" style="margin-top:14px">
    ${(d.groups || []).map(g => `<div class="card"><div class="row"><h3 class="spacer">🏠 ${esc(g.name)}</h3>${langBadge(g.language)}</div>
      <p class="small muted">${g.leader ? `${t('leader')}: ${esc(g.leader)}<br>` : ''}${g.area ? '📍 ' + esc(g.area) + '<br>' : ''}${g.day ? `${t('meets')}: ${esc(g.day)}${g.time ? ', ' + esc(g.time) : ''}` : ''}</p>
      <div class="row wrap">${g.phone ? `<a class="btn btn-sm btn-ghost" href="tel:${esc(g.phone)}">📞 ${t('call')}</a>` : ''}<a class="btn btn-sm" href="#/newhere?group=${encodeURIComponent(g.name)}">${t('joinGroup')}</a></div></div>`).join('') || emptyView()}</div>`;
}

async function pageResources() {
  const d = await api('resources');
  const list = d.resources || [];
  const topics = [...new Set(list.map(r => r.topic).filter(Boolean))];
  app.innerHTML = `${backLink('#/connect')}<h1>${t('resources')}</h1>
    ${topics.length > 1 ? `<div class="chips" id="topics" style="margin-top:12px"><button class="chip on" data-t="">${t('all')}</button>${topics.map(x => `<button class="chip" data-t="${esc(x)}">${esc(x)}</button>`).join('')}</div>` : ''}
    <div class="stack" id="rlist" style="margin-top:12px"></div>`;
  const draw = topic => {
    const out = list.filter(r => !topic || r.topic === topic);
    $('#rlist').innerHTML = out.map(r => `<a class="card card-link row" href="${esc(safeUrl(r.url))}" target="_blank" rel="noopener">
      <div class="quick" style="display:block"><span class="ico" style="width:44px;height:44px;border-radius:12px;display:grid;place-items:center;background:var(--gold-soft)">${/pdf|book/i.test(r.type) ? '📘' : /video/i.test(r.type) ? '🎬' : /audio/i.test(r.type) ? '🎧' : '📄'}</span></div>
      <div class="spacer"><h3>${esc(r.title)} ${langBadge(r.language)}</h3><p class="small muted">${esc(r.description || r.type || '')}</p></div><span class="muted">↗</span></a>`).join('') || emptyView();
  };
  $$('#topics .chip').forEach(c => c.addEventListener('click', () => { $$('#topics .chip').forEach(x => x.classList.remove('on')); c.classList.add('on'); draw(c.dataset.t); }));
  draw('');
}

function pageNewHere(query) {
  const group = new URLSearchParams(query || '').get('group');
  const opts = ['i_new', 'i_group', 'i_follow', 'i_baptism', 'i_serve', 'i_visit'];
  app.innerHTML = `${backLink()}<h1>${t('newHere')}</h1><p class="muted">${t('connectCardIntro')}</p>
    <form class="card" id="ccForm" style="margin-top:14px">${hp}
      ${field('name', t('name'), 'text', true, 'autocomplete="name"')}
      ${field('phone', t('phone'), 'tel', true, 'autocomplete="tel" inputmode="tel"')}
      ${field('email', t('email'), 'email', false, 'autocomplete="email"')}
      ${field('area', t('area'), 'text', false)}
      <div class="field"><span class="lbl">${t('interests')}</span>
        ${opts.map(o => `<label class="check"><input type="checkbox" name="interests" value="${esc(T.en[o])}" ${(o === 'i_group' && group) ? 'checked' : ''}> ${t(o)}</label>`).join('')}</div>
      <div class="field"><label class="lbl" for="f_msg">${t('message')}</label><textarea class="input" id="f_msg" name="message">${group ? esc(group) : ''}</textarea></div>
      <button class="btn btn-block" type="submit">${t('send')}</button>
    </form>`;
  wireForm($('#ccForm'), 'connect', t('thanksConnect'));
}

async function pageCare() {
  const phones = String(SETTINGS.prayerPhones || '').split(/[,;\/]/).map(x => x.trim()).filter(Boolean);
  app.innerHTML = `<h1>${t('prayTitle')}</h1><p class="muted">${t('prayIntro')}</p>
    ${phones.length ? `<div class="row wrap" style="margin-top:10px"><span class="small"><strong>📞 ${t('callUs')}:</strong></span>${phones.map(ph => `<a class="btn btn-sm btn-ghost" href="tel:${esc(ph.replace(/[^\d+]/g, ''))}">${esc(ph)}</a>`).join('')}</div>` : ''}
    <form class="card" id="prForm" style="margin-top:14px">${hp}
      <div class="field"><label class="lbl" for="f_req">${t('yourRequest')}</label><textarea class="input" id="f_req" name="request" required minlength="5" maxlength="1500"></textarea></div>
      <div class="field seg">
        <label><input type="radio" name="privacy" value="private" checked><span><strong>${t('p_private')}</strong><br><span class="small muted">${t('p_privateD')}</span></span></label>
        <label><input type="radio" name="privacy" value="public"><span><strong>${t('p_public')}</strong><br><span class="small muted">${t('p_publicD')}</span></span></label>
      </div>
      ${field('name', t('name'), 'text', false, 'autocomplete="name"')}
      ${field('phone', t('phone'), 'tel', false, 'autocomplete="tel" inputmode="tel"')}
      <button class="btn btn-block" type="submit">🙏 ${t('send')}</button>
    </form>
    <div id="wall"></div>`;
  wireForm($('#prForm'), 'prayer', t('thanksPrayer'));
  if (SETTINGS.prayerWallEnabled === false) return;
  try {
    const d = await api('prayerwall');
    const list = d.prayers || [];
    if (!list.length) return;
    const done = store.get('prayed', {});
    $('#wall').innerHTML = `<div class="section"><h2>${t('prayerWall')}</h2></div><p class="small muted" style="margin-top:-4px">${t('prayerWallIntro')}</p>
      <div class="stack">${list.map(p => `<div class="card prayer"><div class="row"><strong class="spacer">${esc(p.name)}</strong>${p.answered ? `<span class="badge">✓ ${t('answered')}</span>` : ''}<span class="small muted">${esc(fmtDate(p.date, { day: 'numeric', month: 'short' }))}</span></div>
        <p class="small">${esc(p.request)}</p>
        <div class="row"><button class="prayed-btn ${done[p.id] ? 'done' : ''}" data-id="${esc(p.id)}">${t('iPrayed')}</button><span class="small muted" data-count="${esc(p.id)}">${p.prayed ? p.prayed + ' ' + t('prayedN') : ''}</span></div></div>`).join('')}</div>`;
    $$('.prayed-btn').forEach(b => b.addEventListener('click', async () => {
      if (b.classList.contains('done')) return;
      b.classList.add('done'); done[b.dataset.id] = 1; store.set('prayed', done);
      try {
        const r = await post('prayed', { id: b.dataset.id, device: deviceId });
        const c = $(`[data-count="${CSS.escape(b.dataset.id)}"]`); if (c && r.prayed) c.textContent = r.prayed + ' ' + t('prayedN');
      } catch (_) {}
    }));
  } catch (_) {}
}

async function pageGive() {
  if (!SETTINGS.upiId && !DEMO) { try { applySettings((await api('settings')).settings); } catch (_) {} }
  const funds = String(SETTINGS.funds || 'Tithe,Offering,Missions').split(',').map(s => s.trim()).filter(Boolean);
  const upi = String(SETTINGS.upiId || '').trim();
  let fund = funds[0], amount = '';
  app.innerHTML = `<h1>${t('giveTitle')}</h1><p class="muted">${t('giveIntro')}</p>
    <div class="card" style="margin-top:14px">
      <span class="lbl">${t('fund')}</span><div class="chips" id="funds">${funds.map((f, i) => `<button class="chip ${i ? '' : 'on'}" data-f="${esc(f)}">${esc(f)}</button>`).join('')}</div>
      <label class="lbl" for="amt" style="margin-top:10px">${t('amount')}</label>
      <div class="amounts" id="quickAmt">${[500, 1000, 2000, 5000].map(a => `<button data-a="${a}">₹${a.toLocaleString('en-IN')}</button>`).join('')}</div>
      <input class="input" id="amt" type="number" inputmode="numeric" min="1" placeholder="₹">
      ${upi ? `<a class="btn btn-gold btn-block" id="payBtn" style="margin-top:14px" href="#">${t('payUpi')}</a>
        <p class="center small muted" style="margin:14px 0 0">${t('scanQr')}</p><div class="qr" id="qr"></div>
        <p class="center small">UPI ID: <span class="upi-id">${esc(upi)}</span> <button class="btn btn-sm btn-ghost" id="copyUpi">${t('copy')}</button></p>`
        : `<p class="small muted" style="margin-top:14px">⚠️ ${t('upiNotSet')}</p>`}
      ${SETTINGS.givingNote ? `<p class="small muted center" style="margin-top:10px">${esc(SETTINGS.givingNote)}</p>` : ''}
    </div>
    ${SETTINGS.givingLogEnabled !== false ? `<div class="section"><h2>${t('logGift')}</h2></div><p class="small muted" style="margin-top:-4px">${t('logGiftIntro')}</p>
    <form class="card" id="gvForm">${hp}
      ${field('name', t('name'), 'text', true, 'autocomplete="name"')}
      ${field('phone', t('phone'), 'tel', false, 'autocomplete="tel" inputmode="tel"')}
      ${field('amount', t('amount'), 'number', true, 'min="1" inputmode="numeric"')}
      ${field('upiRef', t('upiRef'), 'text', false)}
      <input type="hidden" name="fund" value="${esc(fund)}">
      <button class="btn btn-block" type="submit">${t('send')}</button></form>` : ''}`;

  const upiLink = () => {
    const p = new URLSearchParams({ pa: upi, pn: SETTINGS.upiName || 'Grace Covenant Church', cu: 'INR', tn: 'GCC ' + fund });
    if (amount) p.set('am', Number(amount).toFixed(2));
    return 'upi://pay?' + p.toString().replace(/\+/g, '%20');
  };
  const refresh = () => {
    if (!upi || !$('#payBtn')) return;   // no UPI set, or user already left this page
    $('#payBtn').href = upiLink();
    const box = $('#qr');
    if (window.qrcode) { const qr = window.qrcode(0, 'M'); qr.addData(upiLink()); qr.make(); box.innerHTML = qr.createSvgTag({ cellSize: 4, margin: 2, scalable: true }); }
    else box.innerHTML = '';
    const gf = $('#gvForm'); if (gf) { gf.elements.fund.value = fund; if (amount && !gf.elements.amount.value) gf.elements.amount.value = amount; }
  };
  $$('#funds .chip').forEach(c => c.addEventListener('click', () => { $$('#funds .chip').forEach(x => x.classList.remove('on')); c.classList.add('on'); fund = c.dataset.f; refresh(); }));
  $$('#quickAmt button').forEach(b => b.addEventListener('click', () => { $$('#quickAmt button').forEach(x => x.classList.remove('on')); b.classList.add('on'); amount = b.dataset.a; $('#amt').value = amount; refresh(); }));
  $('#amt').addEventListener('input', e => { amount = e.target.value; $$('#quickAmt button').forEach(x => x.classList.toggle('on', x.dataset.a === amount)); refresh(); });
  if ($('#copyUpi')) $('#copyUpi').addEventListener('click', async () => { try { await navigator.clipboard.writeText(upi); toast(t('copied')); } catch (_) {} });
  if ($('#gvForm')) wireForm($('#gvForm'), 'giving', t('thanksGift'));
  refresh();
  if (!window.qrcode) setTimeout(refresh, 1200); // QR library loads deferred
}

/* ============================================================
 *  ROUTER
 * ============================================================ */
const routes = [
  [/^\/?(home)?$/, pageHome, 'home'],
  [/^\/watch\/?([^?\/]*)$/, pageWatch, 'watch'],
  [/^\/sermon\/([^?]+)\??(.*)$/, pageSermon, 'watch'],
  [/^\/series\/([^?]+)$/, pageSeries, 'watch'],
  [/^\/devotionals$/, pageDevotionals, 'home'],
  [/^\/connect$/, pageConnect, 'connect'],
  [/^\/bulletin$/, pageBulletin, 'connect'],
  [/^\/events$/, pageEvents, 'connect'],
  [/^\/event\/([^?]+)$/, pageEvent, 'connect'],
  [/^\/groups$/, pageGroups, 'connect'],
  [/^\/resources$/, pageResources, 'connect'],
  [/^\/newhere\??(.*)$/, pageNewHere, 'connect'],
  [/^\/care$/, pageCare, 'care'],
  [/^\/give$/, pageGive, 'give']
];

async function router() {
  timers.forEach(x => (x && x.clear) ? x.clear() : clearInterval(x)); timers = [];
  const path = (location.hash || '#/home').slice(1);
  for (const [re, fn, tab] of routes) {
    const m = path.match(re);
    if (!m) continue;
    $$('.tabbar a').forEach(a => a.classList.toggle('on', a.dataset.tab === tab));
    app.innerHTML = skeleton();
    if (!/^\/watch/.test(path)) window.scrollTo(0, 0);
    try { await fn(...m.slice(1).map(x => x && decodeURIComponent(x))); }
    catch (e) { console.error(e); app.innerHTML = errorView(); }
    app.focus({ preventScroll: true });
    return;
  }
  location.hash = '#/home';
}

/* ============================================================
 *  SETTINGS, LANGUAGE, INSTALL
 * ============================================================ */
function applySettings(s) {
  if (!s) return;
  SETTINGS = Object.assign({}, SETTINGS, s); store.set('settings', SETTINGS);
  const n = $('#notice');
  if (SETTINGS.notice) { n.textContent = SETTINGS.notice; n.hidden = false; } else if (!DEMO) n.hidden = true;
}

function applyLang() {
  document.documentElement.lang = LANG === 'hi' ? 'hi' : 'en';
  $('#langBtn').textContent = t('langBtn');
  $$('[data-t]').forEach(el => { el.textContent = t(el.dataset.t); });
  $('#installText').textContent = t('install');
  $('#installBtn').textContent = t('installBtn');
}
if (!ENABLE_LANG_SWITCH) $('#langBtn').hidden = true;
$('#langBtn').addEventListener('click', () => { LANG = LANG === 'en' ? 'hi' : 'en'; store.set('lang', LANG); applyLang(); router(); });

let deferredPrompt = null;
window.addEventListener('beforeinstallprompt', e => {
  e.preventDefault(); deferredPrompt = e;
  if (!store.get('installDismissed')) $('#installBar').hidden = false;
});
$('#installBtn').addEventListener('click', async () => {
  if (deferredPrompt) { deferredPrompt.prompt(); await deferredPrompt.userChoice; deferredPrompt = null; $('#installBar').hidden = true; }
  else showInstallGuide();
});

/* Step-by-step install guide (iPhone can't install from a button — Apple only allows Safari's menu) */
function showInstallGuide() {
  const ua = navigator.userAgent;
  const ios = /iphone|ipad|ipod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const inApp = /FBAN|FBAV|Instagram|WhatsApp|Line\/|; wv\)|GSA\//i.test(ua) || (ios && !/Safari/i.test(ua));
  const hi = LANG === 'hi';
  const steps = ios ? (hi ? [
    'यह लिंक <b>Safari</b> में खोलें। अगर आपने इसे WhatsApp से खोला है, तो <b>⋯</b> या कंपास 🧭 आइकन दबाकर <b>“Open in Safari”</b> चुनें।',
    'Safari में पता-पट्टी के पास <b>⋯</b> बटन दबाएँ (पुराने iPhone में नीचे <b>Share ⬆︎</b> बटन)।',
    '<b>Share</b> दबाएँ, नीचे स्क्रॉल करें और <b>“Add to Home Screen”</b> चुनें।',
    'ऊपर दाईं ओर <b>Add</b> दबाएँ। GCC आइकन आपकी होम स्क्रीन पर आ जाएगा।'
  ] : [
    'Open this link in <b>Safari</b>. If you opened it from WhatsApp, tap <b>⋯</b> or the compass 🧭 icon and choose <b>“Open in Safari”</b>.',
    'In Safari, tap the <b>⋯</b> button next to the address bar (on older iPhones, the <b>Share ⬆︎</b> button at the bottom).',
    'Tap <b>Share</b>, scroll down and choose <b>“Add to Home Screen”</b> (tap <b>View More</b> if you don’t see it).',
    'Tap <b>Add</b> at the top right. The GCC icon appears on your Home Screen.'
  ]) : (hi ? [
    'यह लिंक <b>Chrome</b> में खोलें। अगर आपने इसे WhatsApp से खोला है, तो <b>⋮</b> दबाकर <b>“Open in Chrome”</b> चुनें।',
    'ऊपर दाईं ओर <b>⋮</b> मेनू दबाएँ।',
    '<b>“Add to Home screen”</b> या <b>“Install app”</b> चुनें, फिर <b>Install</b> दबाएँ।'
  ] : [
    'Open this link in <b>Chrome</b>. If you opened it from WhatsApp, tap <b>⋮</b> and choose <b>“Open in Chrome”</b>.',
    'Tap the <b>⋮</b> menu at the top right.',
    'Choose <b>“Add to Home screen”</b> or <b>“Install app”</b>, then tap <b>Install</b>.'
  ]);
  const el = document.createElement('div');
  el.className = 'sheet-wrap';
  el.innerHTML = `<div class="sheet" role="dialog" aria-modal="true" aria-label="${esc(t('install'))}">
    <div class="row"><img src="icons/icon-192.png" alt="" width="44" height="44" style="border-radius:10px"><h2 class="spacer">${t('install')}</h2><button class="icon-btn" data-close aria-label="Close">✕</button></div>
    ${inApp ? `<p class="small" style="background:var(--gold-soft);padding:8px 12px;border-radius:10px;margin-top:12px">⚠️ ${hi ? 'आप किसी ऐप के अंदर के ब्राउज़र में हैं — पहले चरण 1 करें।' : 'You are in an app’s built-in browser — do step 1 first.'}</p>` : ''}
    <ol class="steps">${steps.map(s => `<li>${s}</li>`).join('')}</ol>
    <button class="btn btn-block" id="copyLink">🔗 ${hi ? 'लिंक कॉपी करें' : 'Copy app link'}</button>
    <button class="btn btn-block btn-ghost" data-close style="margin-top:8px">${hi ? 'ठीक है' : 'OK'}</button></div>`;
  document.body.appendChild(el);
  const close = () => el.remove();
  el.addEventListener('click', e => { if (e.target === el || e.target.hasAttribute('data-close')) close(); });
  $('#copyLink', el).addEventListener('click', async () => {
    const url = location.origin + location.pathname;
    try { await navigator.clipboard.writeText(url); toast(t('copied')); } catch (_) { prompt('Copy this link:', url); }
  });
}
$('#installClose').addEventListener('click', () => { $('#installBar').hidden = true; store.set('installDismissed', true); });
(() => { // iPhone: no install prompt, so show a hint once
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent), standalone = window.navigator.standalone || matchMedia('(display-mode: standalone)').matches;
  if (ios && !standalone && !store.get('installDismissed')) { $('#installBar').hidden = false; }
})();

if ('serviceWorker' in navigator && location.protocol === 'https:') {
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
}

/* ============================================================
 *  DEMO DATA (used only when API_URL is blank)
 * ============================================================ */
function demoApi(action, p) {
  const today = new Date(), iso = n => { const d = new Date(today); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
  const L = (r) => { const x = String(r.language || '').toUpperCase(); return !x || x === 'BOTH' || x === LANG.toUpperCase(); };
  const settings = {
    churchName: 'Grace Covenant Church', churchShort: 'GCC Shillong', tagline: 'Welcome home', taglineHi: 'आपका स्वागत है',
    youtubeHandle: '@gracecovenantchurchshillong', serviceDay: 0, serviceTime: '10:30', serviceLabel: 'Sunday Worship', serviceLabelHi: 'रविवार आराधना',
    address: 'Howell Road, Laban, Shillong – 793004', prayerPhones: '+91 9863191581, +91 9402588832', services: 'Sunday Worship | 10:00 AM | English; Hindi Service | 12:00 PM | Khasi & Hindi; Youth Service | 3:00 PM', upiId: 'gccshillong@upi', upiName: 'Grace Covenant Church', funds: 'Tithe,Offering,Missions,Building Fund',
    givingLogEnabled: true, prayerWallEnabled: true, givingNote: 'Contributions are accepted only from Indian bank accounts.', notice: ''
  };
  const sermons = [
    { id: 'demo1', title: 'Faithful With Little — The Parable of the Talents', date: iso(-0) + 'T10:30:00', speaker: 'Senior Pastor', series: 'stewardship', scripture: 'Matthew 25:14–30', language: 'EN', summary: 'Part 1 of the Stewardship Parables series.', notesId: 'stew-1' },
    { id: 'demo2', title: 'विश्वासयोग्य भण्डारी', date: iso(-7) + 'T10:30:00', speaker: 'Pastor', series: 'stewardship', scripture: 'लूका 16:1–13', language: 'HI', summary: '' },
    { id: 'demo3', title: 'The Unforgiving Servant', date: iso(-14) + 'T10:30:00', speaker: 'Senior Pastor', series: 'stewardship', scripture: 'Matthew 18:21–35', language: 'EN' },
    { id: 'demo4', title: 'Emmanuel — God With Us', date: iso(-21) + 'T10:30:00', speaker: 'Guest Speaker', series: '', scripture: 'Isaiah 7:14', language: 'EN' },
    { id: 'demo5', title: 'The Rich Fool', date: iso(-28) + 'T10:30:00', speaker: 'Pastor', series: 'stewardship', scripture: 'Luke 12:13–21', language: 'EN' }
    , { id: 'sh1', title: 'Christmas is about Jesus #shorts', date: iso(-1) + 'T18:00:00', language: 'EN', duration: 42, short: true },
    { id: 'dv1', title: 'Morning Devotion — Trust in the Lord', date: iso(-2) + 'T06:30:00', speaker: 'Pastor', language: 'EN', duration: 912 },
    { id: 'bs1', title: 'Bible Study — Book of Ruth (Part 2)', date: iso(-4) + 'T18:30:00', speaker: 'Senior Pastor', language: 'KH', duration: 3755 },
    { id: 'kh1', title: 'Ka Jingduwai', date: iso(-3) + 'T10:00:00', speaker: 'Elder L. Diengdoh', language: 'KH' },
    { id: 'comb1', title: 'Combined Service — Christmas Sunday', date: iso(-1) + 'T10:00:00', speaker: 'Senior Pastor', language: 'EN' },
    { id: 'kids1', title: 'Noah and the Big Boat — Sunday School', date: iso(-2) + 'T10:00:00', channel: 'kids', language: 'EN' },
    { id: 'kids2', title: 'Christmas Action Song 2026', date: iso(-9) + 'T10:00:00', channel: 'kids', language: 'EN' },
    { id: 'hin1', title: 'प्रभु की स्तुति हो — हिंदी आराधना', date: iso(-0) + 'T12:00:00', speaker: 'Pastor', channel: 'hindi', language: 'HI' },
    { id: 'hin2', title: 'क्रिसमस संदेश', date: iso(-7) + 'T12:00:00', channel: 'hindi', language: 'HI' }
  ].map(s => Object.assign({ thumb: '', youtube: false, audio: '', channel: 'main' }, s));
  function demoChannels() {
    return [['main', 'Sermons', 'संदेश', '@gracecovenantchurchshillong'], ['kids', "Children's Ministry", 'बच्चों की सेवकाई', '@ChildrensMinistry'], ['hindi', 'Hindi Section', 'हिंदी विभाग', '@hindisection']]
      .map(([key, name, nameHi, h]) => { const v = sermons.filter(x => x.channel === key); return { key, name, nameHi, url: 'https://www.youtube.com/' + h, thumb: '', count: v.length, latest: v[0] || null }; });
  }
  const series = [{ id: 'stewardship', title: 'Stewardship Parables', subtitle: 'Faithful with what He gives', description: 'A 4-part journey through the kingdom parables of stewardship.', count: 4 },
    { id: 'advent', title: 'Advent 2026', subtitle: 'Waiting for the King', count: 0 }];
  const notes = { 'stew-1': { id: 'stew-1', title: 'The Parable of the Talents', scripture: 'Matthew 25:14–30', outline: '# Everything we have is entrusted\n- The master gave to each according to his [[ability]].\n- We are not owners but [[stewards]].\n# Faithfulness, not size\n- The reward was the same for 5 and 2 talents: "Well done, good and [[faithful]] servant."\n# Fear buries potential\n- The third servant hid his talent because he was [[afraid]].\n> Reflect: What has God placed in my hands this week?' } };
  const devos = [
    { date: iso(0), language: 'EN', title: 'Steady in Every Season', verseRef: 'Psalm 46:1', verse: 'God is our refuge and strength, a very present help in trouble.', body: 'Whatever this week holds, God is not distant. He is present — right here, right now. Take a moment to hand Him the thing you are carrying.', theme: 'Trust', image: 'icons/gcc-logo-1400.jpg', video: 'https://youtu.be/5dV3QXzzwiQ' },
    { date: iso(0), language: 'HI', title: 'हर मौसम में स्थिर', verseRef: 'भजन संहिता 46:1', verse: '(यहाँ हिंदी बाइबिल से पद आएगा)', body: 'इस सप्ताह चाहे कुछ भी हो, परमेश्वर दूर नहीं है। वह अभी, यहीं आपके साथ है।', theme: 'भरोसा' },
    { date: iso(0), language: 'KH', title: '[Khasi title]', verseRef: 'Psalm 46:1', verse: '', body: '[Khasi devotional text]', theme: '' },
    { date: iso(-1), language: 'EN', title: 'Light in the Darkness', verseRef: 'John 1:5', verse: 'And the light shineth in darkness; and the darkness comprehended it not.', body: 'Advent reminds us that the darkest night is not the end of the story.', theme: 'Advent' }
  ];
  const bulletin = [
    { date: iso(0), title: 'Welcome to the GCC Connect app!', body: 'Sermons, notes, events, prayer and giving — all in one place. Tap "Add to Home Screen" to install.', pinned: true, language: 'Both' },
    { date: iso(-1), title: 'Christmas choir practice', body: 'Saturday 4 PM in the main hall. All voices welcome!', language: 'EN' },
    { date: iso(-1), title: 'क्रिसमस कार्यक्रम', body: 'हिंदी विभाग का क्रिसमस उत्सव — सभी आमंत्रित हैं।', language: 'HI' },
    { date: iso(-2), title: 'House groups meet this week', body: 'Find your nearest house group.', link: '#/groups', linkLabel: 'Find a group', language: 'EN' }
  ];
  const events = [
    { id: 'christmas-2026', title: 'Christmas Celebration Service', start: '2026-12-25T10:30:00', end: '2026-12-25T13:00:00', location: 'GCC Shillong', language: 'Both', description: 'Celebrate the birth of our Saviour with worship, carols and the Word. Bring your family and friends!', rsvpOpen: true, capacity: 0, going: 48 },
    { id: 'watchnight-2026', title: 'Watch Night Service', start: '2026-12-31T21:00:00', end: '2027-01-01T00:30:00', location: 'GCC Shillong', language: 'Both', description: 'Pray out the old year and welcome 2027 together.', rsvpOpen: false },
    { id: 'youth-jan', title: 'Youth Retreat 2027', start: '2027-01-16T09:00:00', end: '2027-01-17T16:00:00', location: 'Upper Shillong', language: 'EN', description: 'Two days of worship, teaching and fellowship.', rsvpOpen: true, capacity: 60, going: 22 }
  ];
  const groups = [
    { name: 'House Group 1', leader: '(Leader name)', area: 'Laitumkhrah', day: 'Wednesday', time: '6:30 PM', language: 'EN' },
    { name: 'House Group 2', leader: '(Leader name)', area: 'Mawlai', day: 'Thursday', time: '6:30 PM', language: 'EN' },
    { name: 'Hindi House Group', leader: '(Leader name)', area: 'Police Bazar', day: 'Friday', time: '7:00 PM', language: 'HI' }
  ];
  const resources = [
    { title: 'Stewardship Parables — Study Guide', type: 'PDF', language: 'EN', topic: 'Bible study', url: 'https://drive.google.com/', description: 'Workbook for house groups.' },
    { title: 'Foundations — New Believers Course', type: 'PDF', language: 'EN', topic: 'Discipleship', url: 'https://drive.google.com/', description: '8 lessons on the basics of faith.' },
    { title: 'प्रार्थना मार्गदर्शिका', type: 'PDF', language: 'HI', topic: 'Prayer', url: 'https://drive.google.com/', description: 'हिंदी प्रार्थना पुस्तिका।' }
  ];
  const prayers = [
    { id: 'p1', name: 'Anita', request: 'Please pray for my mother’s recovery after surgery.', date: iso(-1), prayed: 23 },
    { id: 'p2', name: 'Rahul', request: 'Thank God — I got the job! Praying for wisdom as I start.', date: iso(-3), prayed: 41, answered: true },
    { id: 'p3', name: 'Daniel', request: 'Pray for our house group outreach this Christmas.', date: iso(-4), prayed: 12 }
  ];
  switch (action) {
    case 'home': return { settings, devotional: devos.filter(L)[0], latest: sermons[0], sermons: sermons.slice(1).filter(x => x.channel === 'main'), bulletin: bulletin.filter(L), events: events.filter(L).slice(0, 3), series, channels: demoChannels() };
    case 'sermons': return { sermons, series, channels: demoChannels() };
    case 'sermon': { const s = sermons.find(x => x.id === p.id) || sermons[0]; const sr = series.find(x => x.id === s.series); return { sermon: s, notes: notes[s.notesId] || null, series: sr ? { id: sr.id, title: sr.title } : null, related: sermons.filter(x => x.id !== s.id && (!sr || x.series === sr.id)) }; }
    case 'series': { const sr = series.find(x => x.id === p.id) || series[0]; return { series: sr, sermons: sermons.filter(x => x.series === sr.id).reverse() }; }
    case 'devotionals': return { devotionals: p.lang === 'all' ? devos : devos.filter(L) };
    case 'bulletin': return { bulletin: bulletin.filter(L) };
    case 'events': return { events: events.filter(L) };
    case 'groups': return { groups };
    case 'resources': return { resources: resources.filter(L) };
    case 'prayerwall': return { prayers };
    case 'settings': return { settings };
  }
  return {};
}

/* ============================================================
 *  START
 * ============================================================ */
applyLang();
applySettings(SETTINGS);
// Keep sticky bars just below the header, whatever its height on this phone
const setTopH = () => document.documentElement.style.setProperty('--top-h', $('.topbar').offsetHeight + 'px');
setTopH(); window.addEventListener('resize', setTopH);
if (DEMO) { const n = $('#notice'); n.textContent = t('demo'); n.hidden = false; }
window.addEventListener('hashchange', router);
router();
})();
