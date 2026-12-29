import { readFile, writeFile, mkdir, copyFile, readdir, cp } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { build } from 'esbuild';
const here=path.dirname(fileURLToPath(import.meta.url)), modules=path.join(here,'node_modules');
const target=path.resolve(here,'../public/engine-v2/vendor');
await mkdir(path.join(target,'ephone/lang'),{recursive:true});
await mkdir(path.join(target,'ja/dict'),{recursive:true});
await mkdir(path.join(target,'licenses'),{recursive:true});
const copy=(from,to)=>copyFile(path.join(modules,from),path.join(target,to));
await copy('ephone/ephone.js','ephone/ephone.js');
await copy('ephone/lang/all.js','ephone/lang/all.js');
await copy('ephone/COPYING','licenses/ephone-COPYING.txt');
await copy('kuromoji/build/kuromoji.js','ja/kuromoji.js');
await copy('kuromoji/LICENSE-2.0.txt','licenses/kuromoji-LICENSE.txt');
await copy('kuromoji/LICENSE-2.0.txt','licenses/korean-pronunciation-Apache-2.0.txt');
await copy('kuromoji/NOTICE.md','licenses/kuromoji-NOTICE.md');
for (const name of await readdir(path.join(modules,'kuromoji/dict'))) await copy('kuromoji/dict/'+name,'ja/dict/'+name);
await build({entryPoints:[path.join(here,'ko-entry.cjs')],outfile:path.join(target,'ko.mjs'),bundle:true,platform:'browser',format:'esm',minify:true,legalComments:'inline',logLevel:'warning'});
// GPL: keep source links, notices and exact npm lock alongside the engine; see docs and
// licenses/source-links.txt. This build never calls network during runtime.
await writeFile(path.join(target,'licenses/source-links.txt'),[
'Evo Phonetic engine v2 — dependency source and license notices',
'ephone 1.0.2 (GPL-3.0-or-later): https://github.com/sjmik/ephone-js; https://www.npmjs.com/package/ephone/v/1.0.2',
'eSpeak NG (GPL-3.0-or-later): https://github.com/espeak-ng/espeak-ng',
'korean-pronunciation 1.0.1 (Apache-2.0): https://github.com/ntdgo/korean-pronunciation; https://www.npmjs.com/package/korean-pronunciation/v/1.0.1',
'g2pK (Apache-2.0): https://github.com/Kyubyong/g2pK',
'CMU Pronouncing Dictionary notice: ../../../licenses/CMU.txt (also see upstream https://github.com/cmusphinx/cmudict)',
'kuromoji 0.1.2 (Apache-2.0; dictionary notice in kuromoji-NOTICE.md): https://github.com/takuyaa/kuromoji.js',
'Corresponding application source and build recipe: https://github.com/evolutionofficial/EvoPhonetic/tree/engine/multilingual-v2',
'Thai dictionary: ../data/THAI-NOTICE.txt',
''].join('\n'));
await writeFile(path.join(target,'README.txt'),'Generated from engine-build/package-lock.json. Do not edit. Build: npm --prefix engine-build ci && npm --prefix engine-build run build.\n');
console.log('Engine offline assets generated in public/engine-v2/vendor');
