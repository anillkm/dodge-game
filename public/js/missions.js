// What missions can ask for. The page shows and pays them; the server works out the season missions of a week by itself, from the runs it has seen.
import {makeRng,hash} from './rng.js';
export const T=[
 ['grazes',n=>`Graze ${n} hazards`,[40,60,80],[400,600]],['perfect',n=>`Land ${n} Perfect grazes`,[8,12,18],[80,120]],['echo',n=>`Graze your Echo ${n} times`,[5,8,12],[50,80]],
 ['phase',n=>`Dash through ${n} hazards`,[6,10,15],[60,100]],['waves',n=>`Clear ${n} waves`,[8,12,16],[60,90]],['clean',n=>`Clear ${n} waves without a hit`,[3,5,7],[25,40]],
 ['bosses',n=>`Beat ${n} boss${n>1?'es':''}`,[1,2],[7,10]],['runs',n=>`Finish ${n} runs`,[3,4,5],[20,30]],['challenges',n=>`Survive ${n} challenges`,[2,3,5],[20,35]],['upgrades',n=>`Pick ${n} upgrades`,[4,6,8],[30,45]],
 ['score',n=>`Score ${n.toLocaleString('en')} points in total`,[8000,15000,25000],[120000,200000]],['time',n=>`Survive ${n/60} minutes in total`,[300,480,600],[3000,4500]],
];
export const ONLINE=['online',n=>`Finish ${n} online rounds`,[3],[5,8]];
// Three for the season every week, for anyone, and one more for a round with other people.
export const seasonMissions=week=>{const r=makeRng(hash('season'+week));return[...r.shuffle(T).slice(0,3),ONLINE].map(t=>({t,n:r.pick(t[3])}))};
