// Nickname and message rules, shared by the page and the server.
// STRONG matches anywhere, even split up by spaces or symbols. WORD matches whole words, so "Dickens" and "sıkı" stay fine.
const STRONG=['fuck','nigger','nigga','faggot','cunt','motherf','hitler','pornhub','blowjob','orospu','siktir','sikerim','sikeyim','sikiyim','amcik','yarrak','pezevenk','gotveren','amkoy','aminako','kahpe','serefsiz','heilhitler','childporn','killyourself'];
const WORD=['shit','shitty','bullshit','bitch','bitches','whore','slut','sluts','rape','rapist','rapes','raped','nazi','nazis','penis','vagina','dick','dicks','cock','cocks','pussy','porn','retard','retarded','kike','spic','chink','tranny','pedo','pedos','jizz','wank','wanker','bastard','fag','fags','kys','asshole','ass','tits','sex','sexy','anal','cum','dildo','hentai',
 'sik','sikis','amk','aq','amq','oc','pic','ibne','ibneler','gavat','yarak','amina','got','gotun','dol','puta','puto','mierda','scheisse','hure','merde','pute'];
const LEET={0:'o',1:'i',3:'e',4:'a',5:'s',7:'t',8:'b','@':'a','$':'s','!':'i','|':'i','€':'e'};
const fold=s=>s.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g,'');
const uleet=s=>s.replace(/[01345678@$!|€]/g,c=>LEET[c]||c);
export function isClean(raw){
  const src=String(raw).normalize('NFKC');
  // Turkish dotless i and s/c/g with marks change the meaning, so those words are compared before folding
  const words=src.toLowerCase().replace(/i̇/g,'i').split(/[^\p{L}\p{N}@$!|€]+/u).filter(Boolean);
  for(const w of words){
    if(/[ıışşçğ]/.test(w)){if(/^(sıç|sıçtı|sıçayım|piç|piçler|piçsin|oç|göt|götün)$/.test(w))return false;if(/ı|ş/.test(w)&&!/^(amın|yarr)/.test(w))continue}
    const k=uleet(fold(w)).replace(/ı/g,'i').replace(/[^a-z]/g,''),one=k.replace(/(.)\1+/g,'$1');
    if(k==='got'&&!w.includes('ö'))continue;if((k==='pic'||k==='oc')&&!w.includes('ç'))continue;if(k==='ass'||k==='sex'||k==='dol'){if(w===k&&k!=='dol')return false;continue}
    if(WORD.includes(k)||WORD.includes(one)&&one.length>3)return false;
  }
  const flat=uleet(fold(src)).replace(/ı/g,'i').replace(/[^a-z]/g,''),one=flat.replace(/(.)\1+/g,'$1');
  return!STRONG.some(b=>flat.includes(b)||one.includes(b.replace(/(.)\1+/g,'$1')));
}
// Names that would look like the game itself, or like a player without a nickname in a room.
const RESERVED=/^(echoskim|guest\d*$|misafir\d*$)/;
export function checkName(raw){
  const n=String(raw??'').normalize('NFC').replace(/\s+/g,' ').trim();
  if([...n].length<2||[...n].length>14)return{ok:false,why:'Use 2 to 14 characters.'};
  if(!/^[\p{L}\p{N} _.\-]+$/u.test(n)||!/[\p{L}\p{N}]/u.test(n))return{ok:false,why:'Use letters, numbers, spaces, dots, dashes or underscores.'};
  if(!isClean(n)||/^(admin|administrator|moderator|mod|echoskim.*|system|server|owner|support|official|resmi|yonetici|guest\d*|misafir\d*)$/i.test(nameKey(n).normalize('NFKD').replace(/[\u0300-\u036f]/g,''))||RESERVED.test(fold(n).replace(/[^a-z0-9]/g,'')))return{ok:false,why:'Pick a different nickname.'};
  return{ok:true,name:n};
}
// Lookalikes ("N3o", "n_e_o") share one key, so they count as the same name.
export const nameKey=n=>uleet(fold(String(n).normalize('NFKC'))).replace(/ı/g,'i').replace(/l/g,'i').replace(/[^\p{L}\p{N}]/gu,'')||fold(String(n));
export const MSG_MAX=60;
export function checkMessage(raw){
  const m=String(raw??'').normalize('NFC').replace(/[\u0000-\u001f\u007f\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff]/g,' ').replace(/\s+/g,' ').trim(),n=[...m].length;
  if(n<1)return{ok:false,why:'Write something first.'};if(n>MSG_MAX)return{ok:false,why:`Keep it to ${MSG_MAX} characters.`};
  if(/[<>{}\\^~`]/.test(m)||/[\u0300-\u036f]{3,}/.test(m.normalize('NFD')))return{ok:false,why:'Use plain text only.'};
  if(/(https?:|www\.|:\/\/|discord|t\.me|@\w{3,})/i.test(m)||/[\p{L}\p{N}-]+\s*[.]\s?(com|net|org|io|gg|tr|xyz|me|co|app|dev|info|link|site|online|ru|tv|ly|shop|club)\b/iu.test(m))return{ok:false,why:'Links and contact details are not allowed.'};
  if((m.match(/\d/g)||[]).length>8)return{ok:false,why:'Too many digits. Phone numbers are not allowed.'};
  if(!isClean(m))return{ok:false,why:'Please choose different words.'};
  return{ok:true,message:m};
}
