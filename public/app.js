import { convert, detect, readDict, LANGS } from './engine.js';

const $ = id => document.getElementById(id);
const source = $('source');
const output = $('output');
const language = $('language');
const tones = $('tones');
const tonesWrap = $('tones-wrap');
const btn = $('convert');

let dicts = {};
let index;
let mode = 'singing'; // Default: Lirik sebagai menu utama
let custom = {};
let installEvent;
let timer;

const samples = {
  en: "How are you today?\nI would like to improve my pronunciation.\nThe beautiful night feels like a dream.",
  zh: "你好！今天过得怎么样？\n我爱你，谢谢你。\n我喜欢音乐。",
  yue: "你好！你今日點呀？\n我愛你，多謝你。\n我鍾意音樂。"
};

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

custom = safeRead('evo-custom', {});
if (typeof custom !== 'object' || !custom) custom = {};

const pref = safeRead('evo-settings', {});
language.value = ['auto', 'en', 'zh', 'yue'].includes(pref.lang) ? pref.lang : 'auto';
tones.checked = !!pref.tones;
if (pref.mode === 'reading' || pref.mode === 'singing') mode = pref.mode;
source.value = safeRead('evo-source', '') || '';

function currentLang() {
  return language.value === 'auto' ? detect(source.value) : language.value;
}

function syncModeButtons() {
  for (const id of ['singing', 'reading']) {
    const active = id === mode;
    $(id).classList.toggle('active', active);
    $(id).setAttribute('aria-pressed', active ? 'true' : 'false');
  }
}

function autoGrow() {
  const isWide = window.matchMedia('(min-width: 821px)').matches;
  source.style.height = 'auto';
  output.style.height = 'auto';
  if (isWide) {
    const h = Math.max(source.scrollHeight, output.scrollHeight);
    const px = h > 0 ? `${h}px` : '';
    source.style.height = px;
    output.style.height = px;
  } else {
    if (source.scrollHeight > 0) source.style.height = `${source.scrollHeight}px`;
    if (output.scrollHeight > 0) output.style.height = `${output.scrollHeight}px`;
  }
}

function update() {
  const lang = currentLang();
  $('detected').textContent = language.value === 'auto'
    ? (source.value.trim() ? `${LANGS[lang]} · Auto` : 'Auto')
    : LANGS[lang];
  $('char-count').textContent = `${[...source.value].length.toLocaleString('id-ID')} karakter`;

  const hideTones = lang === 'en' || mode === 'singing';
  tones.disabled = hideTones;
  if (tonesWrap) tonesWrap.classList.toggle('hidden', hideTones);

  btn.disabled = !index || !source.value.trim();
  $('copy').disabled = !output.value;
  $('download').disabled = !output.value;

  $('guide').textContent = lang === 'en'
    ? 'é = e seperti “enak”; e = e pepet seperti “tenang”. th: ujung lidah di antara gigi, hembuskan; dh: sama tetapi bersuara. sy ≈ sh, zh ≈ s bersuara pada vision. ii/uu = vokal lebih panjang.'
    : lang === 'zh'
      ? 'q / ch dan p / ph / t / th / k / kh dibedakan lewat hembusan udara; sy adalah bunyi lembut dengan lidah di depan. yu = i dengan bibir membulat. Nada: 1 datar tinggi, 2 naik, 3 turun-naik, 4 turun, 5 netral.'
      : 'ch lebih berhembus dari c; ph/th/kh punya hembusan udara. oi/eng mewakili beberapa vokal bulat. Nada Jyutping: 1 tinggi, 2 naik, 3 tengah, 4 rendah turun, 5 rendah naik, 6 rendah datar. Pilih Kanton secara manual karena aksara Han juga digunakan dalam Mandarin.';

  safeSave('evo-settings', { lang: language.value, tones: tones.checked, mode });
  safeSave('evo-source', source.value);
  updateVoice();
  autoGrow();
}

function run() {
  if (!index || !source.value.trim()) return;
  const r = convert(source.value, currentLang(), dicts, index, {
    hyphen: mode === 'reading',
    tones: tones.checked && mode === 'reading',
    custom
  });
  output.value = r.plain;
  $('roman').textContent = r.roman;
  $('result-info').textContent = `${r.count.toLocaleString('id-ID')} kata / suku`;

  const note = $('conversion-note');
  if (r.unknown.length) {
    note.textContent = `Perlu dicek: ${r.unknown.slice(0, 12).join(', ')}${r.unknown.length > 12 ? '…' : ''}`;
    note.classList.add('warn');
  } else {
    note.textContent = 'Selesai dikonversi secara lokal.';
    note.classList.remove('warn');
  }
  update();
}

function setMode(m) {
  mode = m;
  syncModeButtons();
  update();
  if (output.value) run();
}

function getVoice() {
  if (!('speechSynthesis' in window)) return null;
  const lang = currentLang();
  const prefix = lang === 'en' ? 'en' : lang === 'zh' ? 'zh' : 'yue';
  return speechSynthesis.getVoices()
    .filter(v => v.localService)
    .find(v => lang === 'yue'
      ? /^yue|^zh[-_]HK/i.test(v.lang)
      : v.lang.toLowerCase().startsWith(prefix) && (lang !== 'zh' || (!/^zh[-_]hk/i.test(v.lang) && !/cantonese/i.test(v.name)))
    ) || null;
}

function updateVoice() {
  const v = getVoice();
  $('speak').disabled = !v || !source.value.trim();
  $('speak').title = v ? `Suara lokal: ${v.name}` : 'Suara offline bahasa ini belum tersedia di perangkat';
}

if ('speechSynthesis' in window) speechSynthesis.addEventListener('voiceschanged', updateVoice);

$('speak').onclick = () => {
  if (speechSynthesis.speaking) {
    speechSynthesis.cancel();
    $('speak').textContent = '▶ Dengarkan';
    return;
  }
  const v = getVoice();
  if (!v) return;
  const u = new SpeechSynthesisUtterance(source.value);
  u.voice = v;
  u.lang = v.lang;
  u.rate = Number($('rate').value);
  u.onend = u.onerror = () => {
    $('speak').textContent = '▶ Dengarkan';
  };
  $('speak').textContent = '■ Stop';
  speechSynthesis.speak(u);
};

$('singing').onclick = () => setMode('singing');
$('reading').onclick = () => setMode('reading');
source.addEventListener('input', update);
output.addEventListener('input', update);
window.addEventListener('resize', autoGrow);

language.addEventListener('change', () => {
  update();
  if (output.value) run();
});

tones.addEventListener('change', () => {
  update();
  if (output.value) run();
});

btn.onclick = run;

$('example').onclick = () => {
  source.value = samples[currentLang()];
  update();
  if (index) run();
};

$('clear').onclick = () => {
  source.value = '';
  output.value = '';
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
      if (output.value) run();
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
  if (output.value) run();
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

async function boot() {
  try {
    const r = await fetch('/data/index.json');
    if (!r.ok) throw Error('index');
    const meta = await r.json();
    await Promise.all(Object.entries(meta.files).map(async ([lang, files]) => {
      const pieces = await Promise.all(files.map(async f => {
        const res = await fetch(`/${f}`);
        if (!res.ok) throw Error(f);
        return res.text();
      }));
      dicts[lang] = readDict(pieces.join(''));
      if (dicts[lang].size !== meta.counts[lang]) throw Error(`Kamus tidak lengkap: ${lang}`);
    }));
    index = meta;
    $('conversion-note').textContent = 'Kamus lokal siap.';
    update();
    if (source.value.trim()) run();
  } catch (e) {
    $('conversion-note').textContent = 'Gagal memuat kamus. Buka kembali dengan internet sekali.';
    $('conversion-note').classList.add('warn');
    console.error(e);
  }

  if ('serviceWorker' in navigator) {
    try {
      await navigator.serviceWorker.register('/sw.js');
      await navigator.serviceWorker.ready;
      const s = $('offline-status');
      s.classList.add('ready');
      s.innerHTML = '<i></i> Siap offline';
    } catch {
      $('offline-status').textContent = 'Cache offline belum siap';
    }
  } else {
    $('offline-status').textContent = 'Offline tidak didukung';
  }
}

update();
boot();
