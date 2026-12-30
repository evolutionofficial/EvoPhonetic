import {stripSongSections} from './sections.js';
import {makeAutoSegments,detectLatinLanguage} from './auto-segments.js';
import {looksLikePinyin} from './pinyin.js';
// Only voices deliberately selected and exercised by the engine regression tests.
// id, label (Indonesian), backend, voice, script, priority, sample.
const definitions=[
['id','Indonesia','ipa','id','Latn',1,'Selamat pagi, saya sedang belajar bahasa Indonesia.'],
['en','Inggris Amerika','legacy','en-US','Latn',1,'Hello, how are you?'],
['en-gb','Inggris British','ipa','en','Latn',1,'I thought the water was cold.'],
['zh','Mandarin','legacy','zh-CN','Hani',1,'你好，我喜欢音乐。'],
['yue','Kanton','legacy','yue-HK','Hani',1,'你好，我鍾意音樂。'],
['ko','Korea','korean','ko-KR','Hang',1,'안녕하세요. 만나서 반갑습니다.'],
['th','Thailand','thai','th-TH','Thai',1,'สวัสดีครับ คุณสบายดีไหม'],
['ja','Jepang','japanese','ja-JP','Jpan',1,'こんにちは。私は音楽が好きです。'],
['ru','Rusia','ipa','ru','Cyrl',1,'Здравствуйте, как дела?'],
['fr','Prancis','ipa','fr','Latn',1,'Bonjour, comment allez-vous ?'],
['nl','Belanda','ipa','nl','Latn',1,'Goedemorgen, hoe gaat het?'],
['de','Jerman','ipa','de','Latn',1,'Guten Morgen, wie geht es dir?'],
['tr','Turki','ipa','tr','Latn',1,'Merhaba, nasılsınız?'],
['ar','Arab (MSA)','arabic','ar','Arab',1,'مَرْحَبًا، كَيْفَ حَالُكَ؟'],
['es','Spanyol (Spanyol)','ipa','es','Latn',2,'Buenos días, ¿cómo estás?'],
['es-419','Spanyol (Amerika Latin)','ipa','es-419','Latn',2,'Buenos días, ¿cómo estás?'],
['it','Italia','ipa','it','Latn',2,'Buongiorno, come stai?'],
['pt','Portugis (Portugal)','ipa','pt','Latn',2,'Bom dia, como estás?'],
['pt-br','Portugis (Brasil)','ipa','pt-BR','Latn',2,'Bom dia, tudo bem?'],
['uk','Ukraina','ipa','uk','Cyrl',2,'Добрий день, як справи?'],
['pl','Polandia','ipa','pl','Latn',2,'Dzień dobry, jak się masz?'],
['cs','Ceko','ipa','cs','Latn',2,'Dobrý den, jak se máš?'],
['sk','Slovakia','ipa','sk','Latn',2,'Dobrý deň, ako sa máš?'],
['sv','Swedia','ipa','sv','Latn',2,'God morgon, hur mår du?'],
['nb','Norwegia','ipa','nb','Latn',2,'God morgen, hvordan går det?'],
['da','Denmark','ipa','da','Latn',2,'Godmorgen, hvordan har du det?'],
['fi','Finlandia','ipa','fi','Latn',2,'Hyvää huomenta, mitä kuuluu?'],
['is','Islandia','ipa','is','Latn',2,'Góðan daginn, hvernig hefurðu það?'],
['ro','Rumania','ipa','ro','Latn',2,'Bună dimineața, ce mai faci?'],
['hu','Hungaria','ipa','hu','Latn',2,'Jó reggelt, hogy vagy?'],
['el','Yunani Modern','ipa','el','Grek',2,'Καλημέρα, τι κάνεις;'],
['bg','Bulgaria','ipa','bg','Cyrl',2,'Добро утро, как си?'],
['hr','Kroasia','ipa','hr','Latn',2,'Dobro jutro, kako si?'],
['sr','Serbia','ipa','sr','Cyrl',2,'Добро јутро, како си?'],
['sl','Slovenia','ipa','sl','Latn',2,'Dobro jutro, kako si?'],
['bs','Bosnia','ipa','bs','Latn',2,'Dobro jutro, kako si?'],
['lt','Lituania','ipa','lt','Latn',2,'Labas rytas, kaip sekasi?'],
['lv','Latvia','ipa','lv','Latn',2,'Labrīt, kā tev iet?'],
['et','Estonia','ipa','et','Latn',2,'Tere hommikust, kuidas läheb?'],
['ca','Katalan','ipa','ca','Latn',2,'Bon dia, com estàs?'],
['sq','Albania','ipa','sq','Latn',2,'Mirëmëngjes, si je?'],
['ga','Irlandia (Gaelik)','ipa','ga','Latn',2,'Dia duit, conas atá tú?'],
['cy','Welsh','ipa','cy','Latn',2,'Bore da, sut wyt ti?'],
['la','Latin Klasik','ipa','la','Latn',2,'Salve, gratias tibi ago.'],
['la-church','Latin Gerejawi','church-latin','la','Latn',2,'Gloria in excelsis Deo.'],
['fa','Persia (Farsi)','ipa','fa','Arab',2,'سلام، حال شما چطور است؟'],
['he','Ibrani','ipa','he','Hebr',2,'שלום, מה שלומך?'],
['hy','Armenia Timur','ipa','hy','Armn',2,'Բարեւ, ինչպե՞ս ես։'],
['ka','Georgia','ipa','ka','Geor',2,'გამარჯობა, როგორ ხარ?'],
['az','Azerbaijan','ipa','az','Latn',2,'Salam, necəsən?'],
['vi','Vietnam Utara','ipa','vi','Latn',2,'Xin chào, bạn khỏe không?'],
['vi-central','Vietnam Tengah','ipa','vi-VN-x-central','Latn',2,'Xin chào, bạn khỏe không?'],
['vi-south','Vietnam Selatan','ipa','vi-VN-x-south','Latn',2,'Xin chào, bạn khỏe không?'],
['ms','Melayu','ipa','ms','Latn',2,'Selamat pagi, apa khabar?'],
['hi','Hindi','ipa','hi','Deva',2,'नमस्ते, आप कैसे हैं?'],
['ur','Urdu','ipa','ur','Arab',2,'السلام علیکم، آپ کیسے ہیں؟'],
['bn','Bengali','ipa','bn','Beng',2,'নমস্কার, কেমন আছেন?'],
['ta','Tamil','ipa','ta','Taml',2,'வணக்கம், எப்படி இருக்கிறீர்கள்?'],
['te','Telugu','ipa','te','Telu',2,'నమస్కారం, ఎలా ఉన్నారు?'],
['gu','Gujarati','ipa','gu','Gujr',2,'નમસ્તે, કેમ છો?'],
['pa','Punjabi (Gurmukhi)','ipa','pa','Guru',2,'ਸਤਿ ਸ੍ਰੀ ਅਕਾਲ, ਤੁਸੀਂ ਕਿਵੇਂ ਹੋ?'],
['ne','Nepal','ipa','ne','Deva',2,'नमस्ते, तपाईंलाई कस्तो छ?'],
['si','Sinhala','ipa','si','Sinh',2,'ආයුබෝවන්, ඔබට කොහොමද?'],
['mr','Marathi','ipa','mr','Deva',2,'नमस्कार, तुम्ही कसे आहात?'],
['kk','Kazakh','ipa','kk','Cyrl',2,'Сәлем, қалайсың?'],
['uz','Uzbek','ipa','uz','Latn',2,'Salom, qalaysiz?'],
['mn','Mongolia','ipa','mn','Cyrl',2,'Сайн байна уу?'],
];
const notes={
 'id':'Bahasa Indonesia (bukan Melayu). Pilih hasil English atau Mandarin untuk panduan bunyi penutur bahasa tersebut.',
 'zh':'Mandarin Hanzi dan Pinyin. Pinyin bertanda nada dapat dideteksi otomatis; untuk Pinyin tanpa tanda nada, pilih Mandarin secara manual.',
 'ko':'Pengucapan Hangul (batchim, liaison, asimilasi), bukan romanisasi huruf per huruf.',
 'th':'Kamus IPA Thai; kata tanpa spasi disegmentasi. Kata di luar kamus ditandai; nada opsional (1 tengah, 2 rendah, 3 turun, 4 tinggi, 5 naik).',
 'ja':'Kamus morfologi Kanji/Kana; nama diri dan pembacaan Kanji yang ambigu dapat perlu koreksi.',
 'ar':'Arab baku modern. Harakat menentukan ucapan; kata tanpa harakat yang tidak ada dalam kamus kecil ditandai sebagai perkiraan.',
 'fa':'Teks Persia tanpa vokal pendek bisa ambigu.',
 'he':'Teks Ibrani tanpa niqqud bisa ambigu.',
 'ur':'Teks Urdu tanpa tanda vokal bisa ambigu.',
 'fr':'ang/eng/ong adalah pendekatan vokal nasal; jangan mengucapkan ng penuh.',
 'nl':'kh untuk konsonan gesek tenggorokan; gh untuk pasangannya yang bersuara.',
 'de':'hy ≈ ich-Laut; kh ≈ ach-Laut; yu untuk vokal bulat depan.',
 'en-gb':'Inggris Britania, bukan Amerika. th/dh memerlukan posisi lidah di antara gigi.',
 'la':'Pelafalan Latin klasik, bukan Latin gerejawi.',
 'la-church':'Aturan Latin gerejawi tradisi Italia/Roma; variasi liturgi lain mungkin berbeda.',
 'vi':'Angka menunjukkan kelas nada eSpeak (jika disediakan).',
 'vi-central':'Dialek Vietnam Tengah; angka nada mengikuti engine.',
 'vi-south':'Dialek Vietnam Selatan; angka nada mengikuti engine.',
};
const standardLocale={'id':'id-ID','ms':'ms-MY','en':'en-US','en-gb':'en-GB','zh':'zh-CN','yue':'yue-HK','ko':'ko-KR','ja':'ja-JP','th':'th-TH','ar':'ar','es-419':'es-MX','pt-br':'pt-BR','vi-central':'vi-VN','vi-south':'vi-VN','la-church':'la'};
export const LANGUAGES=Object.freeze(definitions.map(([id,label,backend,voice,script,priority,sample])=>Object.freeze({id,label,backend,voice,script,priority,sample,locale:standardLocale[id]||id,note:notes[id]||'Ejaan Indonesia adalah pendekatan bunyi IPA. Periksa ucapan nama diri dan dialek.',tone:['zh','yue','th','vi','vi-central','vi-south'].includes(id)})));
export const LANGS=Object.freeze(Object.fromEntries(LANGUAGES.map(l=>[l.id,l.label])));
export const LANGUAGE_BY_ID=new Map(LANGUAGES.map(l=>[l.id,l]));
const aliases={'id-id':'id','id-ID':'id','in':'id','ms-MY':'ms','ms-my':'ms','en-us':'en','en-US':'en','en-GB':'en-gb','cmn':'zh','zh-cn':'zh','zh-CN':'zh','zh-hk':'yue','yue-HK':'yue','ko-KR':'ko','ja-JP':'ja','th-TH':'th','pt-BR':'pt-br','la-ecclesiastical':'la-church'};
export function normalizeLanguage(id){return aliases[id]||id}
export function detectPrimaryLanguage(text){
 text=stripSongSections(text);
 if(/[\p{Script=Hiragana}\p{Script=Katakana}]/u.test(text))return 'ja';
 if(/\p{Script=Hangul}/u.test(text))return 'ko';
 if(/\p{Script=Thai}/u.test(text))return 'th';
 if(/\p{Script=Hebrew}/u.test(text))return 'he';
 if(/\p{Script=Arabic}/u.test(text)){if(/[ٹڈڑںےھ]/u.test(text))return 'ur';if(/[پچژگ]/u.test(text))return 'fa';return 'ar'}
 if(/\p{Script=Greek}/u.test(text))return 'el';
 if(/\p{Script=Armenian}/u.test(text))return 'hy';
 if(/\p{Script=Georgian}/u.test(text))return 'ka';
 if(/\p{Script=Bengali}/u.test(text))return 'bn';
 if(/\p{Script=Tamil}/u.test(text))return 'ta';
 if(/\p{Script=Telugu}/u.test(text))return 'te';
 if(/\p{Script=Gujarati}/u.test(text))return 'gu';
 if(/\p{Script=Gurmukhi}/u.test(text))return 'pa';
 if(/\p{Script=Sinhala}/u.test(text))return 'si';
 if(/\p{Script=Devanagari}/u.test(text))return 'hi';
 if(/\p{Script=Cyrillic}/u.test(text)){if(/[іїєґ]/iu.test(text))return 'uk';if(/[әғқңұүһ]/iu.test(text))return 'kk';if(/[ө]/iu.test(text))return 'mn';return 'ru'}
 if(/\p{Script=Han}/u.test(text)||looksLikePinyin(text))return 'zh';
 return detectLatinLanguage(text); // Weak Latin-script evidence still needs manual selection.
}

export const segmentLanguages=text=>makeAutoSegments(text,detectPrimaryLanguage);
export function detectLanguages(text){
 return [...new Set(segmentLanguages(text).map(x=>x.language).filter(Boolean))];
}
export function detectLanguage(text){
 const ids=detectLanguages(text);
 return ids.length>1?'multi':ids[0]||'en';
}
export function getSpeechSegments(text,id='auto'){
 if(id!=='auto'){const clean=stripSongSections(text);return clean?[{language:normalizeLanguage(id),text:clean}]:[]}
 const out=[];let pending='';
 for(const p of segmentLanguages(text)){
  if(p.section){pending+=' ';continue}
  if(!p.language){pending+=p.text;continue}
  const previous=out.at(-1);
  if(previous?.language===p.language)previous.text+=pending+p.text;
  else{if(previous)previous.text+=pending;out.push({language:p.language,text:p.text})}
  pending='';
 }
 if(pending&&out.length)out.at(-1).text+=pending;
 return out.map(x=>({...x,text:x.text.trim()})).filter(x=>x.text);
}
