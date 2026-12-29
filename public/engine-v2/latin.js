// Ecclesiastical Latin, standard Roman/Italian pronunciation convention.
// Independent from eSpeak's classical Latin voice.
export function convertChurchLatin(text,opts={}){
 let count=0;let plain=text.replace(/[\p{Script=Latin}]+/gu,word=>{
  count++;let capital=/^[A-Z]/.test(word);let w=word.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').replace(/æ/g,'ae').replace(/œ/g,'oe').replace(/y/g,'i');
  w=w.replace(/ae|oe/g,'é').replace(/mihi/g,'miki').replace(/nihil/g,'nikhil').replace(/ph/g,'f').replace(/th/g,'t').replace(/ch/g,'k').replace(/qu/g,'kw').replace(/gn/g,'ny').replace(/xc(?=[eéiy])/g,'ksy').replace(/sc(?=[eéiy])/g,'sy').replace(/c(?=[eéiy])/g,'ç').replace(/g(?=[eéiy])/g,'j').replace(/(?<![stx])ti(?=[aeiou])/g,'tsi').replace(/c/g,'k').replace(/ç/g,'c').replace(/h/g,'').replace(/x/g,'ks').replace(/j/g,'j').replace(/([aeioué])i(?=[aeioué])/g,'$1y');
  return capital?w[0].toUpperCase()+w.slice(1):w
 });return{plain,roman:plain,count,unknown:[],warnings:['Latin gerejawi menggunakan tradisi pengucapan Roma/Italia; tekanan suku kata dan variasi liturgi mungkin berbeda.']};
}
