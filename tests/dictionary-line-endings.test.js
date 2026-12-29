import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {readDict,convert} from '../public/engine.js';
import {createEngine} from '../public/engine-v2/index.js';

test('dictionary row parser ignores CRLF, LF, CR and a BOM',()=>{
 const expected=[['你','nǐ'],['我','wǒ'],['好','hǎo']];
 for (const newline of ['\n','\r\n','\r']){
  const text='\uFEFF'+expected.map(row=>row.join('\t')).join(newline)+newline;
  assert.deepEqual([...readDict(text)],expected);
 }
});
test('Mandarin and Cantonese preserve original input lines with real CRLF dictionaries',async()=>{
 const index=JSON.parse(await fs.readFile('public/data/index.json','utf8'));
 for (const [lang,input] of [['zh','難以忘記\n在我腦海裏'],['yue','我鍾意香港\n今日天氣好']]){
  const data=(await Promise.all(index.files[lang].map(f=>fs.readFile('public/'+f,'utf8')))).join('');
  const lf=readDict(data.replace(/\r\n?/g,'\n'));
  const crlf=readDict(data.replace(/\r\n?/g,'\n').replace(/\n/g,'\r\n'));
  for (const tones of [false,true]){
   const opts={tones,hyphen:false};
   const expected=convert(input,lang,{[lang]:lf},index,opts);
   const actual=convert(input,lang,{[lang]:crlf},index,opts);
   assert.deepEqual(actual,expected);
   assert.equal(actual.plain.split('\n').length,2);
   assert.ok(!actual.plain.includes('\r'));
   assert.ok(!actual.roman.includes('\r'));
  }
 }
});
test('v2 singing mode with Windows-converted static assets cannot add unintended line breaks',async()=>{
 const engine=createEngine({loadText:async href=>{
  const text=await fs.readFile(new URL(href),'utf8');
  return href.endsWith('.txt')?text.replace(/\r\n?/g,'\n').replace(/\n/g,'\r\n'):text;
 }});
 const result=await engine.convertText('難以忘記\n在我腦海裏','zh',{mode:'singing',hyphen:false});
 assert.equal(result.plain,'nan yi wang ci\ntsai wo nau hai li');
 assert.equal(result.plain.split('\n').length,2);
 assert.ok(!result.roman.includes('\r'));
});
