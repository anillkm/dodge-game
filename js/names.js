// Nickname rules, shared by the page and the server.
const BAD=['fuck','shit','cunt','nigg','fagg','bitch','whore','slut','rape','rapist','nazi','hitler','penis','vagina','dick','cock','pussy','porn','retard','kike','spic','chink','tranny','pedo','jizz','wank','bastard','orospu','siktir','sikis','amcik','yarrak','yarak','pezevenk','gavat','ibne','kahpe','amina','gotveren','puta','mierda','scheisse','hure'];
const LEET={0:'o',1:'i',3:'e',4:'a',5:'s',7:'t',8:'b','@':'a','$':'s','!':'i','|':'i'};
export function checkName(raw){
  const n=String(raw??'').normalize('NFC').replace(/\s+/g,' ').trim();
  if(n.length<2||n.length>14)return{ok:false,why:'Use 2 to 14 characters.'};
  if(!/^[\p{L}\p{N} _.\-]+$/u.test(n))return{ok:false,why:'Use letters, numbers, spaces, dots, dashes or underscores.'};
  const flat=n.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ı/g,'i').replace(/[01345678@$!|]/g,c=>LEET[c]||c).replace(/[^a-z]/g,'');
  const one=flat.replace(/(.)\1+/g,'$1');
  if(BAD.some(w=>flat.includes(w)||one.includes(w.replace(/(.)\1+/g,'$1')) && w.length>4))return{ok:false,why:'Pick a different nickname.'};
  return{ok:true,name:n};
}
