// Shared by the page and the server so days, weeks and seasons always agree. Everything is UTC.
export const dayKey=(t=Date.now())=>new Date(t).toISOString().slice(0,10);
export const weekNo=(t=Date.now())=>Math.floor((t/864e5+3)/7); // weeks start on Monday
export const weekKey=t=>'w'+weekNo(t);
export const seasonNo=(t=Date.now())=>Math.floor((weekNo(t)-2)/6); // a season lasts six weeks
export const seasonEnds=(t=Date.now())=>(((seasonNo(t)+1)*6+2)*7-3)*864e5;
export const weekEnds=(t=Date.now())=>((weekNo(t)+1)*7-3)*864e5;
export const dayEnds=(t=Date.now())=>(Math.floor(t/864e5)+1)*864e5;
// The two rare scenes (fate.js): 1 run in 1,000 each. n and m are two even draws. Rush lasts a minute, so its moment comes sooner.
export const lot=(n,m,mode)=>mode==='training'?null:n%1000===0?{doom:15+m%(mode==='rush'?40:76)}:n%1000===1?{grace:1}:null;
