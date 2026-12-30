import {
  LANGUAGES,
  ENGINE_VERSION,
  AUDIENCES,
  convertText,
  detectLanguage,
  detectLanguages,
  getSpeechSegments,
  getLanguage,
  prepareOffline,
  isOfflineReady
} from './engine-v2/index.js';

const $ = id => document.getElementById(id);
const source = $('source');
const output = $('output');
const audience = $('audience');
const language = $('language');
const tones = $('tones');
const tonesWrap = $('tones-wrap');
const btn = $('convert');

let mode = 'singing'; // Default: Lirik sebagai menu utama
let custom = {};
let installEvent;
let timer;
let runToken = 0;
let outputEdited = false;

function notice(msg) {
  const t = $('toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(timer);
  timer = setTimeout(() => t.classList.remove('show'), 2800);
}

function safeRead(k, f) {
  try {
    return JSON.parse(localStorage.getItem(k)) ?? f;
  } catch {
    return f;
  }
}

function safeSave(k, v) {
  try {
    localStorage.setItem(k, JSON.stringify(v));
  } catch {}
}

// Populate <select id="language"> from engine v2 LANGUAGES registry
function populateLanguages() {
  language.replaceChildren();
  const autoOpt = document.createElement('option');
  autoOpt.value = 'auto';
  autoOpt.textContent = 'Otomatis detect language';
  language.append(autoOpt);

  const primaryGroup = document.createElement('optgroup');
  primaryGroup.label = 'Utama';
  const otherGroup = document.createElement('optgroup');
  otherGroup.label = 'Bahasa lainnya';

  for (const l of LANGUAGES) {
    const opt = document.createElement('option');
    opt.value = l.id;
    opt.textContent = l.label;
    (l.priority === 1 ? primaryGroup : otherGroup).append(opt);
  }
  language.append(primaryGroup, otherGroup);
}

populateLanguages();

custom = safeRead('evo-custom', {});
if (typeof custom !== 'object' || !custom) custom = {};

const pref = safeRead('evo-settings', {});
const validIds = new Set(['auto', ...LANGUAGES.map(l => l.id)]);
language.value = validIds.has(pref.lang) ? pref.lang : 'auto';
audience.value = AUDIENCES.some(a => a.id === pref.audience) ? pref.audience : 'id';
tones.checked = !!pref.tones;
if (pref.mode === 'reading' || pref.mode === 'singing') mode = pref.mode;
source.value = safeRead('evo-source', '') || '';

function currentLang() {
  return language.value === 'auto' ? detectLanguage(source.value) : language.value;
}

function syncModeButtons() {
  for (const id of ['singing', 'reading']) {
    const active = id === mode;
    $(id).classList.toggle('active', active);
    $(id).setAttribute('aria-pressed', active ? 'true' : 'false');
  }
}

function update() {
  const lang = currentLang();
  const meta = getLanguage(lang);
  const label = lang === 'multi' ? detectLanguages(source.value).map(id => getLanguage(id)?.label || id).join(' + ') : meta?.label || lang;

  $('detected').textContent = language.value === 'auto'
    ? (source.value.trim() ? `${label} · Auto` : 'Auto')
    : label;

  $('char-count').textContent = `${[...source.value].length.toLocaleString('id-ID')} karakter`;

  const hideTones = audience.value !== 'id' || mode === 'singing' || !meta?.tone;
  tones.disabled = hideTones;
  if (tonesWrap) tonesWrap.classList.toggle('hidden', hideTones);

  btn.disabled = !source.value.trim();
  $('copy').disabled = !output.value;
  $('download').disabled = !output.value;

  $('guide').textContent = audience.value==='id' ? (meta?.note || AUDIENCES[0].note) : AUDIENCES.find(a=>a.id===audience.value)?.note;

  safeSave('evo-settings', { lang: language.value, tones: tones.checked, mode, audience: audience.value });
  safeSave('evo-source', source.value);
  updateVoice();
}

async function run() {
  const text = source.value;
  if (!text.trim()) return;

  const token = ++runToken;
  const note = $('conversion-note');
  const lang = currentLang();
  const meta = getLanguage(lang);

  btn.disabled = true;
  note.textContent = `Memproses (${meta?.label || lang})…`;
  note.classList.remove('warn');

  try {
    const r = await convertText(text, language.value, {
      mode,
      audience: audience.value,
      hyphen: mode === 'reading',
      tones: tones.checked && mode === 'reading',
      markStress: false,
      custom
    });

    // Guard against stale async conversion overwriting newer input
    if (token !== runToken) return;

    output.value = r.plain;
    outputEdited = false;
    $('roman').textContent = r.roman || r.standard || '—';
    $('result-info').textContent = `${r.count.toLocaleString('id-ID')} kata / suku`;

    const notes = [];
    if (r.unknown?.length) {
      notes.push(`Perlu dicek: ${r.unknown.slice(0, 10).join(', ')}${r.unknown.length > 10 ? '…' : ''}`);
    }
    if (r.warnings?.length) {
      notes.push(r.warnings[0]);
    }

    if (notes.length) {
      note.textContent = notes.join(' · ');
      note.classList.add('warn');
    } else {
      note.textContent = `Selesai · ${r.languages?.length > 1 ? r.languages.map(id => getLanguage(id)?.label || id).join(' + ') : getLanguage(r.language)?.label || r.language}`;
      note.classList.remove('warn');
    }
  } catch (e) {
    if (token !== runToken) return;
    note.textContent = `Gagal mengonversi: ${e.message || e}`;
    note.classList.add('warn');
    console.error(e);
  } finally {
    if (token === runToken) update();
  }
}

function setMode(m) {
  mode = m;
  syncModeButtons();
  update();
  if (output.value && source.value.trim()) run();
}

function getVoice(lang = currentLang()) {
  if (!('speechSynthesis' in window)) return null;
  const locale = (getLanguage(lang)?.locale || lang).toLowerCase();
  const prefix = locale.split('-')[0];
  const voices = speechSynthesis.getVoices().filter(v => v.localService);
  return voices.find(v => v.lang.toLowerCase() === locale)
    || voices.find(v => v.lang.toLowerCase().startsWith(prefix))
    || null;
}

function voicePlan() {
  return getSpeechSegments(source.value, language.value).map(piece => ({ ...piece, voice: getVoice(piece.language) }));
}

function updateVoice() {
  const plan = voicePlan();
  const missing = [...new Set(plan.filter(p => !p.voice).map(p => getLanguage(p.language)?.label || p.language))];
  $('speak').disabled = !plan.length || missing.length > 0;
  $('speak').title = missing.length ? `Suara offline belum tersedia: ${missing.join(', ')}` :
    plan.length ? `Suara lokal: ${[...new Set(plan.map(p => p.voice.name))].join(', ')}` : 'Tidak ada lirik untuk dibaca';
}

if ('speechSynthesis' in window) speechSynthesis.addEventListener('voiceschanged', updateVoice);

let speechRun = 0;
$('speak').onclick = () => {
  if (!('speechSynthesis' in window)) return;
  if (speechSynthesis.speaking || speechSynthesis.pending) {
    speechRun++;
    speechSynthesis.cancel();
    $('speak').textContent = '▶ Dengarkan';
    return;
  }
  const plan = voicePlan();
  if (!plan.length || plan.some(p => !p.voice)) return;
  const token = ++speechRun;
  const rate = Number($('rate').value);
  $('speak').textContent = '■ Stop';
  plan.forEach((p, i) => {
    const u = new SpeechSynthesisUtterance(p.text);
    u.voice = p.voice;
    u.lang = p.voice.lang;
    u.rate = rate;
    u.onend = () => { if (token === speechRun && i === plan.length - 1) $('speak').textContent = '▶ Dengarkan'; };
    u.onerror = () => {
      if (token !== speechRun) return;
      speechRun++;
      speechSynthesis.cancel();
      $('speak').textContent = '▶ Dengarkan';
    };
    speechSynthesis.speak(u);
  });
};

$('singing').onclick = () => setMode('singing');
$('reading').onclick = () => setMode('reading');
source.addEventListener('input', update);
output.addEventListener('input', () => { outputEdited = true; update(); });

audience.addEventListener('change', () => {
  update();
  if (source.value.trim()) run();
});

language.addEventListener('change', () => {
  update();
  if (output.value && source.value.trim()) run();
});

tones.addEventListener('change', () => {
  update();
  if (output.value && source.value.trim()) run();
});

btn.onclick = run;

$('example').onclick = () => {
  const meta = getLanguage(currentLang());
  source.value = meta?.sample || 'Hello, how are you?';
  update();
  run();
};

$('clear').onclick = () => {
  runToken++;
  source.value = '';
  output.value = '';
  outputEdited = false;
  $('roman').textContent = 'Belum ada hasil.';
  $('result-info').textContent = 'Hasil dapat diedit langsung';
  const note = $('conversion-note');
  note.textContent = 'Tempel teks lalu tekan Konversi.';
  note.classList.remove('warn');
  update();
  source.focus();
};

$('paste').onclick = async () => {
  try {
    source.value = await navigator.clipboard.readText();
    update();
    source.focus();
  } catch {
    source.focus();
    notice('Tekan Ctrl+V / tahan lalu Tempel.');
  }
};

$('copy').onclick = async () => {
  try {
    await navigator.clipboard.writeText(output.value);
    notice('Hasil disalin.');
  } catch {
    output.select();
    notice('Tekan Ctrl+C untuk menyalin.');
  }
};

$('download').onclick = () => {
  const url = URL.createObjectURL(new Blob([output.value], { type: 'text/plain;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = 'evo-phonetic.txt';
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};

function renderCustom() {
  const list = $('custom-list');
  list.replaceChildren();
  const entries = Object.entries(custom).sort();
  entries.forEach(([word, val]) => {
    const row = document.createElement('div');
    row.className = 'entry';
    const span = document.createElement('span');
    span.textContent = `${word} → ${val}`;
    const del = document.createElement('button');
    del.className = 'ghost';
    del.type = 'button';
    del.textContent = 'Hapus';
    del.onclick = () => {
      delete custom[word];
      safeSave('evo-custom', custom);
      renderCustom();
      if (output.value && source.value.trim()) run();
    };
    row.append(span, del);
    list.append(row);
  });
  if (!entries.length) list.textContent = 'Belum ada pengucapan khusus.';
}

$('custom-form').onsubmit = e => {
  e.preventDefault();
  const w = $('custom-word').value.trim().toLowerCase();
  const v = $('custom-value').value.trim();
  if (!w || !v) return;
  custom[w] = v;
  safeSave('evo-custom', custom);
  e.target.reset();
  renderCustom();
  notice('Pengucapan khusus tersimpan.');
  if (output.value && source.value.trim()) run();
};

renderCustom();
syncModeButtons();

window.addEventListener('beforeinstallprompt', e => {
  e.preventDefault();
  installEvent = e;
  $('install').classList.remove('hidden');
});

$('install').onclick = async () => {
  if (installEvent) {
    await installEvent.prompt();
    installEvent = null;
    $('install').classList.add('hidden');
  }
};

async function initOffline() {
  const statusEl = $('offline-status');
  if (!('serviceWorker' in navigator)) {
    statusEl.textContent = 'Offline tidak didukung';
    return;
  }

  try {
    // Revalidate the service worker when returning to an installed PWA.
    // A new controller has a complete, freshly precached release.
    let hadController = !!navigator.serviceWorker.controller;
    let reloading = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (!hadController) { hadController = true; return; }
      if (reloading) return;
      if (outputEdited || ('speechSynthesis' in window && speechSynthesis.speaking)) {
        notice('Pembaruan siap. Muat ulang setelah selesai membaca atau menyunting hasil.');
        return;
      }
      // Source/preferences are already persisted; save again before regenerating output.
      safeSave('evo-source', source.value);
      reloading = true;
      location.reload();
    });
    const registration = await navigator.serviceWorker.register('/sw.js', { updateViaCache: 'none' });
    const checkUpdate = () => {
      if (navigator.onLine) registration.update().catch(() => {});
    };
    window.addEventListener('online', checkUpdate);
    window.addEventListener('pageshow', checkUpdate);
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') checkUpdate();
    });
    checkUpdate();
    await navigator.serviceWorker.ready;
    const ready = await isOfflineReady(['id', 'en', 'zh', 'yue']);
    if (ready) {
      statusEl.classList.add('ready');
      statusEl.innerHTML = '<i></i> Siap offline';
    } else {
      statusEl.classList.remove('ready');
      statusEl.innerHTML = `<i></i> Online · ${LANGUAGES.length} bahasa`;
      statusEl.style.cursor = 'pointer';
      statusEl.title = 'Klik untuk mengunduh kamus utama agar bisa offline';
      statusEl.onclick = async () => {
        statusEl.onclick = null;
        statusEl.style.cursor = '';
        try {
          await prepareOffline(['id', 'en', 'zh', 'yue'], {
            onProgress: ({ done, total }) => {
              statusEl.innerHTML = `<i></i> Unduh offline ${done}/${total}`;
            }
          });
          statusEl.classList.add('ready');
          statusEl.innerHTML = '<i></i> Siap offline';
          notice('Kamus utama siap dipakai offline.');
        } catch (err) {
          statusEl.innerHTML = '<i></i> Gagal unduh offline';
          console.error(err);
        }
      };
    }
  } catch {
    statusEl.textContent = 'Cache offline belum siap';
  }
}

// LRCLIB Lyrics Browser Search
const lrcForm = $('lrc-form');
const lrcQuery = $('lrc-query');
const lrcBtn = $('lrc-btn');
const lrcPanel = $('lrc-panel');
const lrcStatus = $('lrc-status');
const lrcResults = $('lrc-results');
const lrcClose = $('lrc-close');

function formatDuration(sec) {
  if (typeof sec !== 'number' || !Number.isFinite(sec) || sec <= 0) return '';
  const m = Math.floor(sec / 60);
  const s = String(Math.floor(sec % 60)).padStart(2, '0');
  return `${m}:${s}`;
}

function closeLrcPanel() {
  if (lrcPanel) lrcPanel.classList.add('hidden');
}

function renderLrcEmpty(msg) {
  lrcResults.replaceChildren();
  const div = document.createElement('div');
  div.className = 'lrc-empty';
  div.textContent = msg;
  lrcResults.append(div);
}

async function searchLyrics(query) {
  const q = query.trim();
  if (!q) return;

  lrcPanel.classList.remove('hidden');
  lrcBtn.disabled = true;
  lrcStatus.textContent = `Mencari “${q}” di LRCLIB…`;
  renderLrcEmpty('Memuat hasil pencarian…');

  try {
    const res = await fetch(`/api/lyrics?q=${encodeURIComponent(q)}`);
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);

    const list = Array.isArray(data.results) ? data.results : [];
    lrcStatus.textContent = `${list.length} hasil dari LRCLIB untuk “${q}”`;
    lrcResults.replaceChildren();

    if (!list.length) {
      renderLrcEmpty('Lirik tidak ditemukan. Coba kata kunci judul + nama artis.');
      return;
    }

    for (const item of list) {
      const row = document.createElement('button');
      row.type = 'button';
      row.className = 'lrc-item';
      row.disabled = !item.hasLyrics;

      const meta = document.createElement('div');
      meta.className = 'lrc-meta';

      const track = document.createElement('div');
      track.className = 'lrc-track';
      track.textContent = item.trackName;

      const sub = document.createElement('div');
      sub.className = 'lrc-sub';
      sub.textContent = [item.artistName, item.albumName].filter(Boolean).join(' · ');
      meta.append(track, sub);

      const badges = document.createElement('div');
      badges.className = 'lrc-badges';

      const dur = formatDuration(item.duration);
      if (dur) {
        const durEl = document.createElement('span');
        durEl.className = 'lrc-dur';
        durEl.textContent = dur;
        badges.append(durEl);
      }

      const tag = document.createElement('span');
      tag.className = item.hasLyrics ? 'pill output-pill' : 'pill';
      tag.textContent = item.instrumental ? 'Instrumental' : (item.hasLyrics ? 'Lirik' : 'Kosong');
      badges.append(tag);

      row.append(meta, badges);
      row.onclick = () => {
        if (!item.lyrics) return;
        source.value = item.lyrics;
        closeLrcPanel();
        update();
        notice(`Lirik dimuat: ${item.trackName}`);
        run();
      };
      lrcResults.append(row);
    }
  } catch (err) {
    lrcStatus.textContent = 'Pencarian LRCLIB gagal';
    renderLrcEmpty(err.message || 'Tidak bisa menghubungi API LRCLIB.');
  } finally {
    lrcBtn.disabled = false;
  }
}

if (lrcForm) {
  lrcForm.onsubmit = e => {
    e.preventDefault();
    searchLyrics(lrcQuery.value);
  };
}

if (lrcClose) {
  lrcClose.onclick = closeLrcPanel;
}

window.addEventListener('keydown', e => {
  if (e.key === 'Escape' && lrcPanel && !lrcPanel.classList.contains('hidden')) {
    closeLrcPanel();
  }
});


update();
$('conversion-note').textContent = `Engine v${ENGINE_VERSION} siap · ${LANGUAGES.length} bahasa.`;
initOffline();
if (source.value.trim()) run();
