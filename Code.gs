/**
 * ============================================================
 *  GCC CONNECT — Backend API (Google Apps Script)
 *  Grace Covenant Church, Shillong
 * ------------------------------------------------------------
 *  This script turns a Google Sheet into the "database + API"
 *  for the GCC Connect app (front end hosted on GitHub Pages).
 *
 *  GET  ?action=home|sermons|sermon|series|events|bulletin|
 *              resources|groups|prayerwall|devotionals|settings|rss
 *  POST {action: prayer|prayed|connect|rsvp|giving, ...}
 *
 *  First run:  menu  GCC Connect ▸ 1. Set up / repair sheets
 * ============================================================
 */

const SHEET_ID = '';          // Leave blank when this script is bound to the Sheet
const CACHE_SECONDS = 300;    // Public data is cached 5 min (edits clear it instantly)

const SCHEMA = {
  Settings:     ['Key', 'Value', 'Notes'],
  Sermons:      ['VideoId', 'Title', 'Date', 'Speaker', 'Series', 'Scripture', 'Language', 'Summary', 'Thumbnail', 'AudioUrl', 'NotesId', 'Featured', 'Visible'],
  Series:       ['SeriesId', 'Title', 'Subtitle', 'Image', 'Language', 'Description', 'Order', 'Visible'],
  Notes:        ['NotesId', 'Title', 'Scripture', 'Language', 'Outline', 'PdfUrl', 'Visible'],
  Devotionals:  ['Date', 'Language', 'Title', 'VerseRef', 'Verse', 'Body', 'VideoUrl', 'Theme'],
  Bulletin:     ['Date', 'Language', 'Title', 'Body', 'Link', 'LinkLabel', 'Pinned', 'Expires', 'Visible'],
  Events:       ['EventId', 'Title', 'Start', 'End', 'Location', 'Language', 'Description', 'Image', 'RsvpOpen', 'Capacity', 'Visible'],
  RSVPs:        ['Timestamp', 'EventId', 'Name', 'Phone', 'Count', 'Notes'],
  Resources:    ['Title', 'Type', 'Language', 'Topic', 'Url', 'Image', 'Description', 'Visible'],
  HouseGroups:  ['Name', 'Leader', 'Area', 'Day', 'Time', 'Phone', 'Language', 'Visible'],
  Prayer:       ['Id', 'Timestamp', 'Name', 'Phone', 'Request', 'Privacy', 'Status', 'PrayedCount', 'Approved'],
  ConnectCards: ['Timestamp', 'Name', 'Phone', 'Email', 'Area', 'Interests', 'Message', 'Status'],
  Giving:       ['Timestamp', 'Name', 'Phone', 'Fund', 'Amount', 'UpiRef', 'Notes', 'Verified'],
  Log:          ['Timestamp', 'Action', 'Detail']
};

const DEFAULT_SETTINGS = [
  ['churchName', 'Grace Covenant Church', 'App header'],
  ['churchShort', 'GCC Shillong', 'Short name'],
  ['tagline', 'Welcome home', 'Home screen greeting (English)'],
  ['taglineHi', 'आपका स्वागत है', 'Home screen greeting (Hindi)'],
  ['youtubeHandle', '@gracecovenantchurchshillong', 'Used by YouTube sync + Watch Live'],
  ['serviceDay', '0', '0=Sunday … 6=Saturday'],
  ['serviceTime', '11:00', '24-hour time, IST'],
  ['serviceLabel', 'Sunday Worship', ''],
  ['serviceLabelHi', 'रविवार आराधना', ''],
  ['services', 'Sunday Worship | 10:00 AM | English\nHindi Service | 12:00 PM | Khasi & Hindi\nYouth Service | 3:00 PM', 'One service per line (Alt+Enter for a new line): Name | Time | Note'],
  ['servicesHi', '', 'Optional Hindi version of "services", same format'],
  ['prayerPhones', '+91 9863191581, +91 9402588832', 'Prayer & counselling numbers, comma separated'],
  ['address', 'Howell Road, Laban, Shillong – 793004', ''],
  ['mapUrl', '', 'Google Maps link to the church'],
  ['phone', '', 'Church office phone'],
  ['email', '', 'Church email'],
  ['whatsapp', '', 'WhatsApp number with country code, e.g. 919XXXXXXXXX'],
  ['upiId', '', 'Church UPI ID, e.g. gccshillong@sbi'],
  ['upiName', 'Grace Covenant Church', 'Payee name shown in UPI apps'],
  ['funds', 'Tithe,Offering,Missions,Building Fund', 'Comma separated'],
  ['givingLogEnabled', 'TRUE', 'Show "log my gift for a receipt" form'],
  ['givingNote', 'Contributions are accepted only from Indian bank accounts.', 'Shown on Give page'],
  ['prayerWallEnabled', 'TRUE', 'Show approved public prayer requests'],
  ['showLeaderPhones', 'FALSE', 'Show house group leader phone numbers publicly'],
  ['notice', '', 'Banner at the top of the app (blank = none)'],
  ['syncPages', '2', 'YouTube sync: pages of 50 videos per run'],
  ['descriptionCutoff', 'For prayer and counselling', 'YouTube description text from this phrase onward is not shown as the sermon summary'],
  ['podcastAuthor', 'Grace Covenant Church Shillong', 'Podcast RSS'],
  ['podcastImage', '', 'Square image ≥1400px for podcast'],
  ['appUrl', '', 'Your GitHub Pages app URL'],
  ['_alertEmail', '', 'PRIVATE — emails for prayer/connect alerts (comma separated)'],
  ['_treasurerEmail', '', 'PRIVATE — email for giving log alerts']
];

/* ============================================================
 *  MENU & SETUP
 * ============================================================ */

function onOpen() {
  SpreadsheetApp.getUi().createMenu('GCC Connect')
    .addItem('1. Set up / repair sheets', 'setup')
    .addItem('2. Install triggers (daily sync + auto-refresh)', 'installTriggers')
    .addSeparator()
    .addItem('Sync YouTube now', 'syncYouTube')
    .addItem('Import full YouTube history (first time)', 'importYouTubeHistory')
    .addItem('Repair imported sermons (title / speaker / language)', 'repairSermons')
    .addItem('Publish changes now (clear cache)', 'publishNow')
    .addToUi();
}

function setup() {
  const ss = ss_();
  Object.keys(SCHEMA).forEach(name => {
    let sh = ss.getSheetByName(name);
    if (!sh) sh = ss.insertSheet(name);
    const headers = SCHEMA[name];
    const current = sh.getLastColumn() ? sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0] : [];
    // Add any missing headers at the end (never deletes your columns)
    const missing = headers.filter(h => current.indexOf(h) === -1);
    if (!current.filter(String).length) {
      sh.getRange(1, 1, 1, headers.length).setValues([headers]);
    } else if (missing.length) {
      sh.getRange(1, current.filter(String).length + 1, 1, missing.length).setValues([missing]);
    }
    sh.setFrozenRows(1);
    sh.getRange(1, 1, 1, sh.getLastColumn()).setFontWeight('bold').setBackground('#12304a').setFontColor('#ffffff');
  });

  // Settings: append any missing keys, never overwrite yours
  const st = ss.getSheetByName('Settings');
  const have = st.getLastRow() > 1 ? st.getRange(2, 1, st.getLastRow() - 1, 1).getValues().map(r => String(r[0])) : [];
  const add = DEFAULT_SETTINGS.filter(r => have.indexOf(r[0]) === -1);
  if (add.length) st.getRange(st.getLastRow() + 1, 1, add.length, 3).setValues(add);

  seedSamples_();
  const def = ss.getSheetByName('Sheet1');
  if (def && def.getLastRow() === 0 && ss.getSheets().length > 1) ss.deleteSheet(def);
  bumpCache();
  SpreadsheetApp.getActive() && SpreadsheetApp.getActive().toast('Sheets are ready. Next: fill in Settings, then run "Install triggers".', 'GCC Connect', 8);
}

function installTriggers() {
  ScriptApp.getProjectTriggers().forEach(t => {
    if (['syncYouTube', 'bumpCache'].indexOf(t.getHandlerFunction()) > -1) ScriptApp.deleteTrigger(t);
  });
  ScriptApp.newTrigger('syncYouTube').timeBased().everyDays(1).atHour(6).create();
  ScriptApp.newTrigger('syncYouTube').timeBased().onWeekDay(ScriptApp.WeekDay.SUNDAY).atHour(14).create();
  ScriptApp.newTrigger('bumpCache').forSpreadsheet(ss_()).onEdit().create();
  toast_('Triggers installed: YouTube sync daily 6 AM + Sunday 2 PM; edits refresh the app automatically.');
}

function publishNow() { bumpCache(); toast_('Done — the app will show your latest changes.'); }

/* ============================================================
 *  WEB API — GET
 * ============================================================ */

function doGet(e) {
  const p = (e && e.parameter) || {};
  const action = String(p.action || 'home');
  try {
    if (action === 'rss') return rss_();
    const lang = String(p.lang || 'all').toLowerCase();
    const cache = CacheService.getScriptCache();
    const key = ['v', cacheVer_(), action, lang, p.id || ''].join(':').slice(0, 240);
    const hit = cache.get(key);
    if (hit) return json_(hit);

    let data;
    switch (action) {
      case 'home':        data = home_(lang); break;
      case 'sermons':     data = { sermons: sermons_('all'), series: series_('all') }; break;
      case 'sermon':      data = sermonDetail_(p.id); break;
      case 'series':      data = seriesDetail_(p.id); break;
      case 'events':      data = { events: events_(lang) }; break;
      case 'bulletin':    data = { bulletin: bulletin_(lang) }; break;
      case 'resources':   data = { resources: resources_(lang) }; break;
      case 'groups':      data = { groups: groups_() }; break;
      case 'prayerwall':  data = { prayers: prayerWall_() }; break;
      case 'devotionals': data = { devotionals: devotionals_(lang, 21) }; break;
      case 'settings':    data = { settings: publicSettings_() }; break;
      default: throw new Error('Unknown action: ' + action);
    }
    const out = JSON.stringify({ ok: true, data: data, ts: Date.now() });
    if (out.length < 95000) cache.put(key, out, action === 'prayerwall' ? 60 : CACHE_SECONDS);
    return json_(out);
  } catch (err) {
    log_('GET error', action + ': ' + err);
    return json_(JSON.stringify({ ok: false, error: String(err.message || err) }));
  }
}

function home_(lang) {
  const sermons = sermons_('all');
  const featured = sermons.filter(s => s.featured);
  return {
    settings: publicSettings_(),
    devotional: devotionals_(lang, 1)[0] || null,
    latest: sermons[0] || null,
    sermons: (featured.length ? featured : sermons.slice(1)).slice(0, 6),
    bulletin: bulletin_(lang).slice(0, 4),
    events: events_(lang).slice(0, 3),
    series: series_('all').slice(0, 8)
  };
}

/* ---------- Sermons & series ---------- */

function sermons_(lang) {
  return rows_('Sermons')
    .filter(r => r.VideoId && visible_(r) && langOk_(r, lang))
    .map(publicSermon_)
    .sort(sortBy_('date', true));
}

function publicSermon_(r) {
  const id = String(r.VideoId).trim();
  const isYT = /^[\w-]{11}$/.test(id);
  // Clean "TITLE || SPEAKER || KHASI SERVICE" style titles on the fly, even if the
  // sheet row was never repaired. Values typed into the sheet always win.
  const raw = String(r.Title || '');
  const pt = /\|/.test(raw) ? parseTitle_(raw) : null;
  const tagged = pt && /\|\|?\s*(english|khasi|hindi)(\s+\w+)?\s*$/i.test(raw);
  return {
    id: id,
    title: pt ? pt.title : raw,
    date: r.Date,
    speaker: r.Speaker || (pt ? pt.speaker : ''),
    series: r.Series,
    scripture: r.Scripture,
    language: tagged ? pt.lang : r.Language,
    summary: cleanDescription_(r.Summary, CUTOFF_()),
    thumb: r.Thumbnail || (isYT ? 'https://i.ytimg.com/vi/' + id + '/hqdefault.jpg' : ''),
    youtube: isYT, audio: r.AudioUrl, notesId: r.NotesId, featured: truthy_(r.Featured)
  };
}

function series_(lang) {
  const all = rows_('Sermons').filter(r => visible_(r));
  return rows_('Series')
    .filter(r => r.SeriesId && visible_(r) && langOk_(r, lang))
    .map(r => ({
      id: String(r.SeriesId), title: r.Title, subtitle: r.Subtitle, image: r.Image,
      language: r.Language, description: r.Description, order: Number(r.Order) || 999,
      count: all.filter(s => matchSeries_(s.Series, r)).length
    }))
    .sort((a, b) => a.order - b.order);
}

function matchSeries_(val, seriesRow) {
  const v = String(val || '').trim().toLowerCase();
  return !!v && (v === String(seriesRow.SeriesId).toLowerCase() || v === String(seriesRow.Title).toLowerCase());
}

function sermonDetail_(id) {
  if (!id) throw new Error('Missing id');
  const all = sermons_('all');
  const s = all.filter(x => x.id === String(id))[0];
  if (!s) throw new Error('Sermon not found');
  const notes = s.notesId ? notes_(s.notesId) : null;
  const seriesRow = rows_('Series').filter(r => matchSeries_(s.series, r))[0];
  const related = seriesRow
    ? all.filter(x => x.id !== s.id && matchSeries_(x.series, seriesRow)).slice(0, 8)
    : all.filter(x => x.id !== s.id).slice(0, 4);
  return { sermon: s, notes: notes, series: seriesRow ? { id: String(seriesRow.SeriesId), title: seriesRow.Title } : null, related: related };
}

function seriesDetail_(id) {
  const row = rows_('Series').filter(r => String(r.SeriesId) === String(id))[0];
  if (!row) throw new Error('Series not found');
  const sermons = sermons_('all').filter(s => matchSeries_(s.series, row)).sort(sortBy_('date', false));
  return {
    series: { id: String(row.SeriesId), title: row.Title, subtitle: row.Subtitle, image: row.Image, description: row.Description, language: row.Language },
    sermons: sermons
  };
}

function notes_(notesId) {
  const r = rows_('Notes').filter(n => String(n.NotesId) === String(notesId) && visible_(n))[0];
  return r ? { id: String(r.NotesId), title: r.Title, scripture: r.Scripture, language: r.Language, outline: r.Outline, pdf: r.PdfUrl } : null;
}

/* ---------- Devotionals, bulletin, events ---------- */

function devotionals_(lang, limit) {
  const today = today_();
  return rows_('Devotionals')
    .filter(r => r.Date && d10_(r.Date) <= today && langOk_(r, lang))
    .sort(sortBy_('Date', true))
    .slice(0, limit)
    .map(r => ({ date: d10_(r.Date), language: r.Language, title: r.Title, verseRef: r.VerseRef, verse: r.Verse, body: r.Body, video: r.VideoUrl, theme: r.Theme }));
}

function bulletin_(lang) {
  const today = today_();
  return rows_('Bulletin')
    .filter(r => r.Title && visible_(r) && langOk_(r, lang) && (!r.Expires || d10_(r.Expires) >= today) && (!r.Date || d10_(r.Date) <= today))
    .sort((a, b) => (truthy_(b.Pinned) - truthy_(a.Pinned)) || String(b.Date).localeCompare(String(a.Date)))
    .map(r => ({ date: d10_(r.Date), title: r.Title, body: r.Body, link: r.Link, linkLabel: r.LinkLabel, pinned: truthy_(r.Pinned), language: r.Language }));
}

function events_(lang) {
  const now = nowStr_();
  const going = {};
  rows_('RSVPs').forEach(r => { going[r.EventId] = (going[r.EventId] || 0) + (Number(r.Count) || 1); });
  return rows_('Events')
    .filter(r => r.EventId && r.Start && visible_(r) && langOk_(r, lang) && String(r.End || r.Start) >= now.slice(0, 10))
    .sort(sortBy_('Start', false))
    .map(r => ({
      id: String(r.EventId), title: r.Title, start: r.Start, end: r.End, location: r.Location,
      language: r.Language, description: r.Description, image: r.Image,
      rsvpOpen: truthy_(r.RsvpOpen), capacity: Number(r.Capacity) || 0, going: going[r.EventId] || 0
    }));
}

/* ---------- Resources, groups, prayer wall ---------- */

function resources_(lang) {
  return rows_('Resources')
    .filter(r => r.Title && r.Url && visible_(r) && langOk_(r, lang))
    .map(r => ({ title: r.Title, type: r.Type, language: r.Language, topic: r.Topic, url: r.Url, image: r.Image, description: r.Description }));
}

function groups_() {
  const showPhone = truthy_(settings_().showLeaderPhones);
  return rows_('HouseGroups')
    .filter(r => r.Name && visible_(r))
    .map(r => ({ name: r.Name, leader: r.Leader, area: r.Area, day: r.Day, time: r.Time, language: r.Language, phone: showPhone ? String(r.Phone || '') : '' }));
}

function prayerWall_() {
  if (!truthy_(settings_().prayerWallEnabled)) return [];
  return rows_('Prayer')
    .filter(r => truthy_(r.Approved) && String(r.Privacy).toLowerCase() === 'public' && String(r.Status).toLowerCase() !== 'closed')
    .sort(sortBy_('Timestamp', true))
    .slice(0, 40)
    .map(r => ({ id: String(r.Id), name: String(r.Name || '').trim().split(/\s+/)[0] || 'Someone', request: r.Request, date: d10_(r.Timestamp), prayed: Number(r.PrayedCount) || 0, answered: String(r.Status).toLowerCase() === 'answered' }));
}

/* ============================================================
 *  WEB API — POST  (front end sends Content-Type: text/plain)
 * ============================================================ */

function doPost(e) {
  let b = {};
  try { b = JSON.parse((e && e.postData && e.postData.contents) || '{}'); } catch (_) {}
  if (b.website) return json_(JSON.stringify({ ok: true })); // honeypot: bots fill hidden field

  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(15000);
    let res;
    switch (b.action) {
      case 'prayer':  res = postPrayer_(b); break;
      case 'prayed':  res = postPrayed_(b); break;
      case 'connect': res = postConnect_(b); break;
      case 'rsvp':    res = postRsvp_(b); break;
      case 'giving':  res = postGiving_(b); break;
      default: throw new Error('Unknown action');
    }
    return json_(JSON.stringify(Object.assign({ ok: true }, res || {})));
  } catch (err) {
    log_('POST error', (b.action || '?') + ': ' + err);
    return json_(JSON.stringify({ ok: false, error: String(err.message || err) }));
  } finally {
    try { lock.releaseLock(); } catch (_) {}
  }
}

function postPrayer_(b) {
  const name = clean_(b.name, 60), phone = phone_(b.phone), request = clean_(b.request, 1500);
  if (!request || request.length < 5) throw new Error('Please write your prayer request.');
  rateLimit_('pr:' + (phone || name), 5);
  const privacy = b.privacy === 'public' ? 'public' : 'private';
  const id = Utilities.getUuid().slice(0, 8);
  append_('Prayer', { Id: id, Timestamp: new Date(), Name: name, Phone: phone, Request: request, Privacy: privacy, Status: 'New', PrayedCount: 0, Approved: false });
  alert_('🙏 New prayer request (' + privacy + ')', 'From: ' + (name || 'Anonymous') + ' ' + phone + '\n\n' + request +
    (privacy === 'public' ? '\n\nTo show it on the Prayer Wall, tick "Approved" in the Prayer sheet.' : ''));
  return { id: id };
}

function postPrayed_(b) {
  const id = clean_(b.id, 20);
  rateLimit_('pd:' + id + ':' + clean_(b.device, 40), 1, 21600);
  const sh = sheet_('Prayer'), v = sh.getDataRange().getValues(), h = v[0];
  const iId = h.indexOf('Id'), iC = h.indexOf('PrayedCount');
  for (let r = 1; r < v.length; r++) {
    if (String(v[r][iId]) === id) {
      const n = (Number(v[r][iC]) || 0) + 1;
      sh.getRange(r + 1, iC + 1).setValue(n);
      bumpCache();
      return { prayed: n };
    }
  }
  throw new Error('Not found');
}

function postConnect_(b) {
  const name = clean_(b.name, 60), phone = phone_(b.phone);
  if (!name || !phone) throw new Error('Name and phone are required.');
  rateLimit_('cc:' + phone, 3);
  const interests = (Array.isArray(b.interests) ? b.interests : [b.interests]).map(x => clean_(x, 40)).filter(String).join(', ');
  append_('ConnectCards', { Timestamp: new Date(), Name: name, Phone: phone, Email: clean_(b.email, 80), Area: clean_(b.area, 60), Interests: interests, Message: clean_(b.message, 1000), Status: 'New' });
  alert_('👋 New connect card: ' + name, 'Name: ' + name + '\nPhone: ' + phone + '\nArea: ' + clean_(b.area, 60) + '\nInterests: ' + interests + '\n\n' + clean_(b.message, 1000));
  return {};
}

function postRsvp_(b) {
  const id = clean_(b.eventId, 40), name = clean_(b.name, 60), phone = phone_(b.phone);
  const count = Math.max(1, Math.min(20, parseInt(b.count, 10) || 1));
  if (!id || !name || !phone) throw new Error('Name and phone are required.');
  const ev = events_('all').filter(x => x.id === id)[0];
  if (!ev || !ev.rsvpOpen) throw new Error('Registration is closed for this event.');
  if (ev.capacity && ev.going + count > ev.capacity) throw new Error('Sorry, this event is full.');
  const dup = rows_('RSVPs').some(r => String(r.EventId) === id && String(r.Phone) === phone);
  if (dup) throw new Error('You are already registered for this event.');
  append_('RSVPs', { Timestamp: new Date(), EventId: id, Name: name, Phone: phone, Count: count, Notes: clean_(b.notes, 300) });
  bumpCache();
  return { going: ev.going + count };
}

function postGiving_(b) {
  if (!truthy_(settings_().givingLogEnabled)) throw new Error('Giving log is disabled.');
  const name = clean_(b.name, 60), phone = phone_(b.phone), amount = Number(b.amount) || 0;
  if (!name || !amount) throw new Error('Name and amount are required.');
  rateLimit_('gv:' + (phone || name), 5);
  append_('Giving', { Timestamp: new Date(), Name: name, Phone: phone, Fund: clean_(b.fund, 40), Amount: amount, UpiRef: clean_(b.upiRef, 40), Notes: clean_(b.notes, 300), Verified: false });
  const to = settings_(true)._treasurerEmail;
  if (to) safeMail_(to, 'GCC giving log: ₹' + amount + ' — ' + name, 'Name: ' + name + '\nPhone: ' + phone + '\nFund: ' + clean_(b.fund, 40) + '\nAmount: ₹' + amount + '\nUPI ref: ' + clean_(b.upiRef, 40) + '\n\nPlease verify against the bank statement and tick "Verified".');
  return {};
}

/* ============================================================
 *  YOUTUBE SYNC  (needs Advanced Service: YouTube Data API v3)
 * ============================================================ */

function importYouTubeHistory() { syncYouTube(20); }

function syncYouTube(maxPages) {
  const s = settings_(true);
  const handle = String(s.youtubeHandle || '').replace(/^@/, '').trim();
  if (!handle) throw new Error('Set youtubeHandle in Settings');
  const pagesLimit = (typeof maxPages === 'number') ? maxPages : (Number(s.syncPages) || 2);

  const ch = YouTube.Channels.list('contentDetails', { forHandle: handle });
  if (!ch.items || !ch.items.length) throw new Error('YouTube channel not found: @' + handle);
  const uploads = ch.items[0].contentDetails.relatedPlaylists.uploads;

  const sh = sheet_('Sermons');
  const values = sh.getDataRange().getValues();
  const h = values[0];
  const existing = {};
  values.slice(1).forEach(r => { existing[String(r[h.indexOf('VideoId')])] = true; });

  let token = null, pages = 0, added = 0;
  do {
    const res = YouTube.PlaylistItems.list('snippet,contentDetails', { playlistId: uploads, maxResults: 50, pageToken: token || undefined });
    const fresh = [];
    (res.items || []).forEach(it => {
      const id = it.contentDetails.videoId, sn = it.snippet;
      if (existing[id] || /^(Private|Deleted) video$/.test(sn.title)) return;
      const th = sn.thumbnails || {};
      const thumb = (th.maxres || th.standard || th.high || th.medium || {}).url || '';
      const pt = parseTitle_(sn.title);
      const rec = {
        VideoId: id, Title: pt.title, Speaker: pt.speaker,
        Date: new Date(it.contentDetails.videoPublishedAt || sn.publishedAt),
        Summary: cleanDescription_(sn.description, CUTOFF_()),
        Thumbnail: thumb, Language: pt.lang,
        Featured: false, Visible: true
      };
      fresh.push(h.map(k => (k in rec) ? rec[k] : ''));
      existing[id] = true;
    });
    if (fresh.length) {
      sh.getRange(sh.getLastRow() + 1, 1, fresh.length, h.length).setValues(fresh);
      added += fresh.length;
    }
    token = res.nextPageToken;
    pages++;
  } while (token && pages < pagesLimit);

  if (added) {
    const dateCol = h.indexOf('Date') + 1;
    sh.getRange(2, 1, sh.getLastRow() - 1, h.length).sort({ column: dateCol, ascending: false });
  }
  log_('syncYouTube', 'Added ' + added + ' video(s)');
  bumpCache();
  toast_('YouTube sync: ' + added + ' new video(s). Fill in Speaker / Series / Notes in the Sermons sheet.');
  return added;
}

/**
 * GCC titles follow:  SERMON TITLE || SPEAKER || ENGLISH/KHASI/HINDI SERVICE
 * → { title: 'Sermon Title', speaker: 'Speaker', lang: 'EN' | 'KH' | 'HI' }
 * Language is read from the TITLE only (descriptions mention all three languages).
 */
function parseTitle_(raw) {
  const parts = String(raw || '').split(/\s*\|\|\s*|\s+\|\s+/).map(p => p.trim()).filter(String);
  let lang = '', speaker = '';
  const rest = [];
  parts.forEach(p => {
    const m = p.match(/^(english|khasi|hindi)(\s+(service|worship|sermon))?$/i);
    if (m) lang = { english: 'EN', khasi: 'KH', hindi: 'HI' }[m[1].toLowerCase()];
    else rest.push(p);
  });
  if (rest.length >= 2) speaker = rest.pop();
  let title = rest.join(' — ') || String(raw || '');
  if (!lang) lang = /[ऀ-ॿ]/.test(raw) ? 'HI' : /\bkhasi\b/i.test(raw) ? 'KH' : /\bhindi\b/i.test(raw) ? 'HI' : 'EN';
  return { title: smartCase_(title), speaker: smartCase_(speaker), lang: lang };
}

/** ALL-CAPS → Title Case (leaves mixed-case text alone). Keeps initials like "T." and "J." */
function smartCase_(s) {
  s = String(s || '').trim();
  if (!s || s !== s.toUpperCase() || !/[A-Z]/.test(s)) return s;
  const small = ['of', 'the', 'and', 'a', 'an', 'in', 'on', 'to', 'for', 'with', 'by', 'at'];
  return s.toLowerCase().split(/\s+/).map((w, i) => {
    if (i > 0 && small.indexOf(w) > -1) return w;
    return w.replace(/(^|[-'(])([a-zÀ-ɏ])/g, (_, p, c) => p + c.toUpperCase());
  }).join(' ');
}

/** Cutoff phrase from Settings, falling back to the GCC default if the key was never added */
let CUTOFF_CACHE_ = null;
function CUTOFF_() {
  if (CUTOFF_CACHE_ === null) {
    const v = settings_().descriptionCutoff;
    CUTOFF_CACHE_ = (v === undefined || v === null) ? 'For prayer and counselling' : String(v);
  }
  return CUTOFF_CACHE_;
}

/** Drop the standard contact/address text that every video description repeats */
function cleanDescription_(desc, cutoff) {
  let d = String(desc || '');
  const cut = String(cutoff || '').trim();
  if (cut) { const i = d.toLowerCase().indexOf(cut.toLowerCase()); if (i > -1) d = d.slice(0, i); }
  return d.trim().slice(0, 500);
}

/** Menu: re-read titles of sermons already imported → fix Title, Speaker, Language, Summary */
function repairSermons() {
  const s = settings_(true);
  const sh = sheet_('Sermons'), v = sh.getDataRange().getValues(), h = v[0];
  const c = k => h.indexOf(k);
  let fixed = 0;
  for (let r = 1; r < v.length; r++) {
    const row = v[r], title = String(row[c('Title')] || '');
    if (!row[c('VideoId')] || !title) continue;
    const pt = parseTitle_(title);
    if (/\|/.test(title)) row[c('Title')] = pt.title;                 // only rewrite "A || B || C" style titles
    if (!row[c('Speaker')] && pt.speaker) row[c('Speaker')] = pt.speaker; // never overwrite a speaker you typed
    row[c('Language')] = pt.lang;
    row[c('Summary')] = cleanDescription_(row[c('Summary')], CUTOFF_());
    fixed++;
  }
  if (v.length > 1) sh.getRange(2, 1, v.length - 1, h.length).setValues(v.slice(1));
  bumpCache();
  toast_('Repaired ' + fixed + ' sermon row(s).');
}

/* ============================================================
 *  PODCAST RSS  —  ?action=rss   (rows with a direct AudioUrl)
 * ============================================================ */

function rss_() {
  const s = settings_();
  const x = v => String(v == null ? '' : v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const rfc = d => Utilities.formatDate(new Date(d), tz_(), 'EEE, dd MMM yyyy HH:mm:ss Z');
  const items = sermons_('all').filter(r => r.audio).slice(0, 100).map(r =>
    '<item><title>' + x(r.title) + '</title>' +
    '<description>' + x([r.speaker, r.scripture, r.summary].filter(String).join(' — ')) + '</description>' +
    '<enclosure url="' + x(r.audio) + '" type="audio/mpeg" length="0"/>' +
    '<guid isPermaLink="false">' + x(r.id) + '</guid>' +
    '<pubDate>' + rfc(r.date) + '</pubDate>' +
    (r.speaker ? '<itunes:author>' + x(r.speaker) + '</itunes:author>' : '') +
    '</item>').join('');
  const xml = '<?xml version="1.0" encoding="UTF-8"?>' +
    '<rss version="2.0" xmlns:itunes="http://www.itunes.com/dtds/podcast-1.0.dtd"><channel>' +
    '<title>' + x(s.churchName + ' — Sermons') + '</title>' +
    '<link>' + x(s.appUrl || '') + '</link>' +
    '<language>en-in</language>' +
    '<description>' + x('Sermons from ' + s.churchName + ', ' + (s.address || 'Shillong')) + '</description>' +
    '<itunes:author>' + x(s.podcastAuthor || s.churchName) + '</itunes:author>' +
    (s.podcastImage ? '<itunes:image href="' + x(s.podcastImage) + '"/>' : '') +
    '<itunes:category text="Religion &amp; Spirituality"><itunes:category text="Christianity"/></itunes:category>' +
    '<itunes:explicit>false</itunes:explicit>' + items + '</channel></rss>';
  return ContentService.createTextOutput(xml).setMimeType(ContentService.MimeType.RSS);
}

/* ============================================================
 *  HELPERS
 * ============================================================ */

function ss_() { return SHEET_ID ? SpreadsheetApp.openById(SHEET_ID) : SpreadsheetApp.getActive(); }
function sheet_(name) { const sh = ss_().getSheetByName(name); if (!sh) throw new Error('Missing sheet "' + name + '" — run Setup'); return sh; }
function tz_() { return Session.getScriptTimeZone() || 'Asia/Kolkata'; }
function today_() { return Utilities.formatDate(new Date(), tz_(), 'yyyy-MM-dd'); }
function nowStr_() { return Utilities.formatDate(new Date(), tz_(), "yyyy-MM-dd'T'HH:mm:ss"); }
function d10_(v) { return String(v || '').slice(0, 10); }
function json_(s) { return ContentService.createTextOutput(s).setMimeType(ContentService.MimeType.JSON); }
function truthy_(v) { return v === true || /^(true|yes|y|1)$/i.test(String(v).trim()) ? 1 : 0; }
function visible_(r) { return !/^(false|no|n|0)$/i.test(String(r.Visible == null ? '' : r.Visible).trim()); }
function langOk_(r, lang) {
  if (!lang || lang === 'all') return true;
  const L = String(r.Language || '').trim().toUpperCase();
  return !L || L === 'BOTH' || L === 'ALL' || L.split(/[,\s/]+/).indexOf(lang.toUpperCase()) > -1;
}
function sortBy_(k, desc) { return (a, b) => desc ? String(b[k] || '').localeCompare(String(a[k] || '')) : String(a[k] || '').localeCompare(String(b[k] || '')); }

function rows_(name) {
  const sh = ss_().getSheetByName(name);
  if (!sh || sh.getLastRow() < 2) return [];
  const v = sh.getDataRange().getValues();
  const h = v[0].map(String);
  return v.slice(1)
    .filter(r => r.some(c => c !== '' && c !== null))
    .map(r => { const o = {}; h.forEach((k, i) => { if (k) o[k] = norm_(r[i]); }); return o; });
}

function norm_(v) {
  // Sheets stores a typed time like 11:00 as a date on 30 Dec 1899 — return just "HH:mm"
  if (v instanceof Date && v.getFullYear() < 1901) return Utilities.formatDate(v, tz_(), 'HH:mm');
  if (v instanceof Date) return Utilities.formatDate(v, tz_(), "yyyy-MM-dd'T'HH:mm:ss");
  return typeof v === 'string' ? v.trim() : v;
}

function append_(name, obj) {
  const sh = sheet_(name);
  const h = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0];
  sh.appendRow(h.map(k => (k in obj) ? obj[k] : ''));
}

/** Strip, trim, cap length, and block spreadsheet formula injection */
function clean_(s, max) {
  let v = String(s == null ? '' : s).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').trim().slice(0, max || 200);
  if (/^[=+\-@]/.test(v)) v = "'" + v;
  return v;
}
function phone_(s) { return String(s || '').replace(/[^\d+]/g, '').slice(0, 15); }

function rateLimit_(key, max, seconds) {
  const c = CacheService.getScriptCache(), k = 'rl:' + key;
  const n = Number(c.get(k) || 0);
  if (n >= max) throw new Error('Too many submissions. Please try again later.');
  c.put(k, String(n + 1), seconds || 3600);
}

function settings_(includePrivate) {
  const o = {};
  rows_('Settings').forEach(r => { if (r.Key) o[String(r.Key)] = r.Value; });
  if (!includePrivate) Object.keys(o).forEach(k => { if (k.charAt(0) === '_') delete o[k]; });
  return o;
}
function publicSettings_() {
  const s = settings_(false);
  Object.keys(s).forEach(k => { if (/^(true|false)$/i.test(String(s[k]))) s[k] = /^true$/i.test(String(s[k])); });
  return s;
}

function cacheVer_() { return PropertiesService.getScriptProperties().getProperty('CACHE_VER') || '1'; }
function bumpCache() { PropertiesService.getScriptProperties().setProperty('CACHE_VER', String(Date.now())); }

function alert_(subject, body) {
  const to = settings_(true)._alertEmail;
  if (to) safeMail_(to, subject, body + '\n\n— GCC Connect');
}
function safeMail_(to, subject, body) {
  try { if (MailApp.getRemainingDailyQuota() > 0) MailApp.sendEmail(String(to), subject, body); }
  catch (e) { log_('mail error', String(e)); }
}
function log_(action, detail) {
  try { const sh = ss_().getSheetByName('Log'); if (sh) sh.appendRow([new Date(), action, String(detail).slice(0, 500)]); } catch (_) {}
}
function toast_(msg) { try { SpreadsheetApp.getActive().toast(msg, 'GCC Connect', 8); } catch (_) {} }

/* ============================================================
 *  SAMPLE CONTENT (only added to empty sheets)
 * ============================================================ */

function seedSamples_() {
  const today = new Date();
  const addDays = n => { const d = new Date(today); d.setDate(d.getDate() + n); return d; };
  const seed = (name, rows) => {
    const sh = ss_().getSheetByName(name);
    if (sh.getLastRow() > 1) return;
    const h = SCHEMA[name];
    sh.getRange(2, 1, rows.length, h.length).setValues(rows.map(o => h.map(k => (k in o) ? o[k] : '')));
  };
  seed('Series', [
    { SeriesId: 'stewardship', Title: 'Stewardship Parables', Subtitle: 'Faithful with what He gives', Language: 'EN', Description: 'A 4-part journey through the kingdom parables of stewardship.', Order: 1, Visible: true }
  ]);
  seed('Notes', [
    { NotesId: 'stew-1', Title: 'The Parable of the Talents', Scripture: 'Matthew 25:14–30', Language: 'EN', Visible: true,
      Outline: '# Everything we have is entrusted\n- The master gave to each according to his [[ability]].\n- We are not owners but [[stewards]].\n# Faithfulness, not size\n- The reward was the same for 5 and 2 talents: "Well done, good and [[faithful]] servant."\n# Fear buries potential\n- The third servant hid his talent because he was [[afraid]].\n> Reflect: What has God placed in my hands this week?' }
  ]);
  seed('Devotionals', [
    { Date: today, Language: 'EN', Title: 'Steady in Every Season', VerseRef: 'Psalm 46:1', Verse: 'God is our refuge and strength, a very present help in trouble.', Body: 'Whatever this week holds, God is not distant. He is present — right here, right now. Take a moment to hand Him the thing you are carrying.', Theme: 'Trust' },
    { Date: today, Language: 'HI', Title: 'हर मौसम में स्थिर', VerseRef: 'भजन संहिता 46:1', Verse: '(यहाँ अपनी हिंदी बाइबिल से पद लिखें)', Body: 'इस सप्ताह चाहे कुछ भी हो, परमेश्वर दूर नहीं है। वह अभी, यहीं आपके साथ है।', Theme: 'भरोसा' }
  ]);
  seed('Bulletin', [
    { Date: today, Language: 'Both', Title: 'Welcome to the GCC Connect app!', Body: 'Sermons, notes, events, prayer and giving — all in one place. Tap "Add to Home Screen" to install.', Pinned: true, Visible: true },
    { Date: today, Language: 'EN', Title: 'House groups meet this week', Body: 'Find your nearest house group under Connect ▸ House Groups.', Link: '#/groups', LinkLabel: 'Find a group', Visible: true }
  ]);
  seed('Events', [
    { EventId: 'christmas-2026', Title: 'Christmas Celebration Service', Start: new Date(2026, 11, 25, 10, 30), End: new Date(2026, 11, 25, 13, 0), Location: 'GCC Shillong', Language: 'Both', Description: 'Celebrate the birth of our Saviour with worship, carols and the Word. Bring your family and friends!', RsvpOpen: true, Capacity: 0, Visible: true },
    { EventId: 'watchnight-2026', Title: 'Watch Night Service', Start: new Date(2026, 11, 31, 21, 0), End: new Date(2027, 0, 1, 0, 30), Location: 'GCC Shillong', Language: 'Both', Description: 'Pray out the old year and welcome 2027 together.', RsvpOpen: false, Visible: true }
  ]);
  seed('HouseGroups', [
    { Name: 'House Group 1', Leader: '(Leader name)', Area: '(Locality)', Day: 'Wednesday', Time: '6:30 PM', Language: 'EN', Visible: true },
    { Name: 'Hindi House Group', Leader: '(Leader name)', Area: '(Locality)', Day: 'Thursday', Time: '6:30 PM', Language: 'HI', Visible: true }
  ]);
  seed('Resources', [
    { Title: 'Stewardship Parables — Study Guide', Type: 'PDF', Language: 'EN', Topic: 'Bible study', Url: 'https://drive.google.com/', Description: 'Replace with your Drive link (Share ▸ Anyone with the link).', Visible: true }
  ]);
}
