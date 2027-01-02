import {COSMETICS} from './cosmetics.js';
export const KEY='echoskim.v1';
export const DEF={v:1,nick:'',acct:null,alt:[],xp:0,coins:0,own:[],paid:{},eq:{skin:'spark',trail:'line',burst:'shatter',color:'sun',theme:'worlds'},best:{},stats:{},ach:{},aw:{},boards:{},missions:{},world:0,tut:false,title:'',fav:{},fits:[null,null,null,null],season:{n:-1,xp:0},past:[],chap:{},mast:{},rest:{day:'',n:3},ev:{},lg:{},reported:'',mode:'adventure',diff:'standard',ghost:'world',goal:'',gift:{day:'',n:0},lid:'',lids:[],moved:[],mt:0,
 set:{lang:'',music:.7,sfx:.8,ui:.6,mute:false,drag:false,joy:62,jsens:1,dead:.12,tap:false,pdead:.16,lefty:false,dsize:104,dalpha:1,shake:1,fx:2,app:0,colorblind:false,mouse:false,soft:false,haptics:true,rivals:true,crew:true,pace:true,say:true,sens:1.3,keys:{up:'KeyW',down:'KeyS',left:'KeyA',right:'KeyD',dash:'Space',focus:'ShiftLeft',pause:'Escape',restart:'KeyR'}}};
// "skin:cat" -> its price in coins, or 0 if it is not for sale.
const P={};for(const k in COSMETICS)for(const c of COSMETICS[k])if(c.how[0]==='coins')P[k+':'+c.id]=c.how[1];
export const priceOf=k=>P[k]||0;
