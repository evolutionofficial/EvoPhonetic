import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,access} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {createRequire} from 'node:module';
import {createEngine,LANGUAGES,getOfflineAssets,ipaToIndonesian,getLanguage,detectLanguage} from '../public/engine-v2/index.js';

const require=createRequire(import.meta.url);
const engine=createEngine({
 loadText: href=>readFile(new URL(href),'utf8'),
 createJapaneseTokenizer:()=>new Promise((resolve,reject)=>{
  require('../engine-build/node_modules/kuromoji').builder({dicPath:fileURLToPath(new URL('../engine-build/node_modules/kuromoji/dict/',import.meta.url))}).build((err,t)=>err?reject(err):resolve(t));
 })
});
test('all advertised languages load and convert a representative sentence with no unknown symbols',async()=>{
 assert.equal(new Set(LANGUAGES.map(l=>l.id)).size,LANGUAGES.length);
 for (const lang of LANGUAGES){
  await engine.prepareLanguage(lang.id);
  const result=await engine.convertText(lang.sample,lang.id);
  assert.equal(result.language,lang.id,lang.id);
  assert.ok(result.plain.trim()&&result.roman.trim(),lang.id);
  if(lang.id==='id')assert.equal(result.plain,lang.sample,lang.id);
  else assert.notEqual(result.plain,lang.sample,lang.id);
  assert.deepEqual(result.unknown,[],lang.id);
  assert.ok(!/[\p{Script=Han}\p{Script=Hangul}\p{Script=Thai}\p{Script=Cyrillic}\p{Script=Arabic}]/u.test(result.plain),lang.id);
 }
});
test('Korean actual pronunciation: assimilation, liaison; lyric lines', async()=>{
 const r=await engine.convertText('감사합니다\n같이 먹는','ko');
 assert.match(r.phoneticHangul,/감사함니다/);
 assert.match(r.phoneticHangul,/가치 멍는/);
 assert.equal(r.plain.split('\n').length,2);
});
test('Thai segmentation and optional tones',async()=>{
 let r=await engine.convertText('สวัสดีครับ\nขอบคุณครับ','th',{tones:true});
 assert.match(r.plain,/sa2-wat2-dii1-khrap4/);
 assert.equal(r.plain.split('\n').length,2);
 assert.deepEqual(r.unknown,[]);
 assert.ok(!/\d/.test((await engine.convertText('สวัสดีครับ','th')).plain));
 assert.ok((await engine.convertText('ฒฒฒฒ','th')).unknown.length);
});
test('Japanese contextual reading and particles',async()=>{
 let r=await engine.convertText('私は音楽が好きです。','ja');
 assert.match(r.roman,/watashi wa ongaku ga suki desu/);
 assert.equal(r.unknown.length,0);
});
test('British and US are distinct; aliases preserve accent',async()=>{
 const gb=await engine.convertText('water','en-GB'),us=await engine.convertText('water','en-US');
 assert.equal(gb.language,'en-gb');assert.equal(us.language,'en');
 assert.notEqual(gb.plain,us.plain);assert.match(gb.roman,/w.*ɔ/);
});
test('Arabic known forms, explicit uncertainty and diacritics',async()=>{
 assert.deepEqual((await engine.convertText('مرحبا كيف حالك','ar')).unknown,[]);
 assert.ok((await engine.convertText('كتب','ar')).warnings.some(w=>w.includes('harakat')));
 assert.deepEqual((await engine.convertText('كَتَبَ','ar')).unknown,[]);
});
test('Latin classical and church standards differ',async()=>{
 const a=await engine.convertText('Gloria in excelsis Deo.','la'),b=await engine.convertText('Gloria in excelsis Deo.','la-church');
 assert.notEqual(a.plain,b.plain);assert.match(b.plain,/eksyelsis/);
});
test('supported codes and offline assets',async()=>{
 assert.equal(getLanguage('en-GB').id,'en-gb');
 assert.equal(detectLanguage('สวัสดี'),'th');
 assert.equal(detectLanguage('안녕하세요'),'ko');
 assert.equal(detectLanguage('こんにちは'),'ja');
 assert.equal(detectLanguage('你好'),'zh');
 await assert.rejects(engine.convertText('test','unknown'),/tidak didukung/);
 const assets=getOfflineAssets();
 assert.equal(new Set(assets).size,assets.length);
 for(const asset of assets)await access(new URL(asset));
 assert.ok(assets.some(x=>x.endsWith('tid.dat.gz')));
 assert.ok(assets.some(x=>x.endsWith('all.js')));
 assert.ok(assets.some(x=>x.endsWith('thai.tsv')));
});
test('eSpeak preserves lyric line boundaries and reports unmapped symbols',async()=>{
 let r=await engine.convertText('Bonjour\n\nComment allez-vous?','fr',{mode:'singing'});
 assert.equal(r.plain.split('\n').length,3);
 assert.equal(r.plain.split('\n')[1],'');
 assert.deepEqual(ipaToIndonesian('ɯ♬').unknown,['♬']);
});
