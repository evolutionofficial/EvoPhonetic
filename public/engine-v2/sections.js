// Square brackets are explicit lyric metadata. Also recognize complete lines
// containing familiar song-section labels, never a matching word inside lyrics.
const LABEL = String.raw`(?:pre[ -]?chorus|post[ -]?chorus|verse|chorus|refrain|bridge|intro(?:duction)?|outro|instrumental(?: break)?|interlude|(?:guitar|piano|keyboard|bass|drum|sax|vocal|violin|synth)\s+solo|solo|breakdown|break|hook|tag|coda|ending|vamp|spoken(?: word)?|rap|ad[ -]?libs?|intermission|reprise|buildup|drop|final chorus|section\s+[a-z])`;
const HEADING = new RegExp(String.raw`^\s*${LABEL}(?:\s*[-:]?\s*(?:\d+|[ivxlcdm]+|[a-d]))?(?:\s*(?:\(?\s*(?:x\s*\d+|\d+\s*x)\s*\)?))?\s*:?\s*$`, 'i');
export function splitSongSections(value){
 const text=String(value??'').replace(/\r\n?/g,'\n');
 const parts=[];
 const add=(text,section)=>{if(!text)return;const prev=parts.at(-1);if(prev&&prev.section===section)prev.text+=text;else parts.push({text,section})};
 // Preserve every input newline. Inline bracketed annotations stay literal too,
 // but plain labels are recognized only on their own line.
 const lines=text.split('\n');
 for(let i=0;i<lines.length;i++){
  const line=lines[i];
  if(HEADING.test(line)){add(line,true)}
  else {
   let last=0;
   for(const m of line.matchAll(/\[[^\[\]\n]+\]/g)){add(line.slice(last,m.index),false);add(m[0],true);last=m.index+m[0].length}
   add(line.slice(last),false);
  }
  if(i<lines.length-1)add('\n',false);
 }
 return parts;
}
export function stripSongSections(value){
 return splitSongSections(value).map(part=>part.section?' ':part.text).join('').split('\n').map(line=>line.trim()).filter(Boolean).join('\n');
}
