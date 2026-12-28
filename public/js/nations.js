// Flag and football themes. Each one is a line of data: colours, a pattern and a motif. looks.js paints the hazards.
// Flags are drawn whole, in their real proportions, as a calm cloth behind the game. They are never used as a hazard.
// Football themes use city names and colours only: no crests, logos or club names.
import {TAU,rgba,mix,style} from './draw.js';
import {makeLook} from './looks.js';
const S=800,PI=Math.PI,cos=Math.cos,sin=Math.sin,W='#ffffff';
const R=(i,k)=>{const x=Math.sin(i*127.1+k*311.7)*43758.5453;return x-Math.floor(x)};
const box=(c,x,y,w,h,f)=>{c.fillStyle=f;c.fillRect(x,y,w,h)},disc=(c,x,y,r,f)=>{c.fillStyle=f;c.beginPath();c.arc(x,y,r,0,TAU);c.fill()};
const star=(c,x,y,r,f,n=5,a=-PI/2,q=.382)=>{c.fillStyle=f;c.beginPath();for(let i=0;i<n*2;i++){const z=i%2?r*q:r;c.lineTo(x+cos(a+i*PI/n)*z,y+sin(a+i*PI/n)*z)}c.closePath();c.fill()};
const bars=(c,w,h,v,l,z=l.map(()=>1))=>{const t=z.reduce((a,b)=>a+b,0);let o=0;l.forEach((f,i)=>{const q=z[i]/t;v?box(c,o*w,0,q*w+1,h,f):box(c,0,o*h,w,q*h+1,f);o+=q})};
const nordic=(c,w,h,f,x)=>{box(c,0,0,w,h,f);box(c,w*5/16,0,w*2/16,h,x);box(c,0,h*.4,w,h*.2,x)};
const MAPLE='m-90 2030 45-863a95 95 0 0 0-111-98l-859 151 116-320a65 65 0 0 0-20-73l-941-762 212-99a65 65 0 0 0 34-79l-186-572 542 115a65 65 0 0 0 73-38l105-247 423 454a65 65 0 0 0 111-57l-204-1052 327 189a65 65 0 0 0 91-27l332-652 332 652a65 65 0 0 0 91 27l327-189-204 1052a65 65 0 0 0 111 57l423-454 105 247a65 65 0 0 0 73 38l542-115-186 572a65 65 0 0 0 34 79l212 99-941 762a65 65 0 0 0-20 73l116 320-859-151a95 95 0 0 0-111 98l45 863z';
// h is always 600; w follows the official proportions.
const FLAG={
 tr:[1.5,(c,w,h)=>{box(c,0,0,w,h,'#e30a17');disc(c,300,300,150,W);disc(c,337.5,300,120,'#e30a17');star(c,492.5,300,75,W,5,PI)}],
 us:[1.9,(c,w,h)=>{for(let i=0;i<13;i++)box(c,0,i*h/13,w,h/13+1,i%2?W:'#b31942');const u=w*.4,v=h*7/13;box(c,0,0,u,v,'#0a3161');for(let j=0;j<9;j++)for(let i=0;i<(j%2?5:6);i++)star(c,u*((j%2?2:1)+i*2)/12,v*(j+1)/10,h*.0308,W)}],
 sa:[1.5,(c,w,h)=>{box(c,0,0,w,h,'#006c35');c.save();c.translate(w/2,h/2+60);c.strokeStyle=W;c.fillStyle=W;c.lineCap='round';c.lineWidth=20;c.beginPath();c.moveTo(0,120);c.quadraticCurveTo(-8,30,0,-60);c.stroke();c.lineWidth=5;c.strokeStyle='#006c35';for(let i=0;i<7;i++){c.beginPath();c.moveTo(-14,108-i*22);c.lineTo(14,102-i*22);c.stroke()}for(let i=0;i<9;i++){const a=-PI/2+(i-4)*.52,l=118-Math.abs(i-4)*5;c.beginPath();c.moveTo(0,-62);c.quadraticCurveTo(cos(a)*l*.7,-62+sin(a)*l*.95-18,cos(a)*l,-62+sin(a)*l*.7+Math.abs(i-4)*12);c.quadraticCurveTo(cos(a)*l*.55,-62+sin(a)*l*.6,0,-50);c.fill()}for(const x of[-14,0,14])disc(c,x,-44+Math.abs(x)*.3,9,W);c.restore()}],
 az:[2,(c,w,h)=>{bars(c,w,h,0,['#00b5e2','#ef3340','#509e2f']);disc(c,w/2-20,300,90,W);disc(c,w/2+2,300,75,'#ef3340');star(c,w/2+60,300,50,W,8,-PI/2,.55)}],
 de:[5/3,(c,w,h)=>bars(c,w,h,0,['#000000','#dd0000','#ffcc00'])],
 fr:[1.5,(c,w,h)=>bars(c,w,h,1,['#002654',W,'#ed2939'])],
 uk:[2,(c,w,h)=>{box(c,0,0,w,h,'#012169');const L=(x1,y1,x2,y2,q,f)=>{c.strokeStyle=f;c.lineWidth=q;c.beginPath();c.moveTo(x1,y1);c.lineTo(x2,y2);c.stroke()};L(0,0,w,h,120,W);L(0,h,w,0,120,W);c.save();c.beginPath();for(const p of[[0,0,w/2,0,w/2,h/2],[w,0,w,h/2,w/2,h/2],[w,h,w/2,h,w/2,h/2],[0,h,0,h/2,w/2,h/2]]){c.moveTo(p[0],p[1]);c.lineTo(p[2],p[3]);c.lineTo(p[4],p[5]);c.closePath()}c.clip();L(0,0,w,h,80,'#c8102e');L(0,h,w,0,80,'#c8102e');c.restore();box(c,w/2-100,0,200,h,W);box(c,0,h/2-100,w,200,W);box(c,w/2-60,0,120,h,'#c8102e');box(c,0,h/2-60,w,120,'#c8102e')}],
 it:[1.5,(c,w,h)=>bars(c,w,h,1,['#008c45','#f4f5f0','#cd212a'])],
 es:[1.5,(c,w,h)=>bars(c,w,h,0,['#aa151b','#f1bf00','#aa151b'],[1,2,1])],
 br:[10/7,(c,w,h)=>{box(c,0,0,w,h,'#009739');c.fillStyle='#fedd00';c.beginPath();c.moveTo(73,300);c.lineTo(w/2,73);c.lineTo(w-73,300);c.lineTo(w/2,h-73);c.closePath();c.fill();disc(c,w/2,300,150,'#012169');c.save();c.beginPath();c.arc(w/2,300,150,0,TAU);c.clip();c.strokeStyle=W;c.lineWidth=24;c.beginPath();c.arc(w/2-86,600,351,-PI*.75,-PI*.1);c.stroke();[[-90,40,6],[-60,70,5],[-30,35,5],[0,60,8],[35,85,5],[60,50,7],[0,105,6],[-40,110,5],[85,40,5],[30,-60,8],[-75,15,4],[60,95,5]].forEach(([x,y,r])=>star(c,w/2+x,300+y,r+3,W));c.restore()}],
 ar:[1.6,(c,w,h)=>{bars(c,w,h,0,['#74acdf',W,'#74acdf']);for(let i=0;i<32;i++){c.save();c.translate(w/2,300);c.rotate(i/32*TAU);c.fillStyle='#f6b40e';c.beginPath();c.moveTo(38,-5);c.quadraticCurveTo(62,i%2?-9:0,82,0);c.quadraticCurveTo(62,i%2?9:0,38,5);c.fill();c.restore()}disc(c,w/2,300,43,'#85340a');disc(c,w/2,300,40,'#f6b40e')}],
 jp:[1.5,(c,w,h)=>{box(c,0,0,w,h,W);disc(c,w/2,300,180,'#bc002d')}],
 kr:[1.5,(c,w,h)=>{box(c,0,0,w,h,W);const a=Math.atan2(2,3);c.save();c.translate(w/2,300);c.rotate(a);const r=150;c.fillStyle='#cd2e3a';c.beginPath();c.arc(0,0,r,PI,0);c.fill();c.fillStyle='#0047a0';c.beginPath();c.arc(0,0,r,0,PI);c.fill();disc(c,-r/2,0,r/2,'#cd2e3a');disc(c,r/2,0,r/2,'#0047a0');c.restore();
   for(const[sx,sy,t]of[[-1,-1,[1,1,1]],[1,-1,[0,1,0]],[-1,1,[1,0,1]],[1,1,[0,0,0]]]){c.save();c.translate(w/2+sx*cos(a)*300,300+sy*sin(a)*300);c.rotate(sx*sy*a+PI/2);t.forEach((s,i)=>{const y=(i-1)*37.5*-sy*1-12.5;if(s)box(c,-75,y,150,25,'#000');else{box(c,-75,y,68.7,25,'#000');box(c,6.3,y,68.7,25,'#000')}});c.restore()}}],
 mx:[7/4,(c,w,h)=>{bars(c,w,h,1,['#006341',W,'#c8102e']);c.save();c.translate(w/2,300);c.strokeStyle='#2f7d3a';c.lineCap='round';c.lineWidth=13;c.beginPath();c.arc(0,6,82,.25,PI-.25);c.stroke();for(let i=0;i<11;i++){const q=.3+i*(PI-.6)/10;disc(c,cos(q)*82,6+sin(q)*82,11,i%2?'#3c9a48':'#2f7d3a')}c.fillStyle='#3c8f46';c.lineWidth=24;c.strokeStyle='#3c8f46';c.beginPath();c.moveTo(0,60);c.lineTo(0,-46);c.moveTo(0,20);c.lineTo(-34,8);c.lineTo(-34,-20);c.moveTo(0,8);c.lineTo(34,-6);c.lineTo(34,-32);c.stroke();disc(c,0,-60,8,'#c8102e');disc(c,-34,-34,7,'#c8102e');disc(c,34,-46,7,'#c8102e');c.restore()}],
 nl:[1.5,(c,w,h)=>bars(c,w,h,0,['#ae1c28',W,'#21468b'])],
 pt:[1.5,(c,w,h)=>{box(c,0,0,w*.4,h,'#046a38');box(c,w*.4,0,w*.6,h,'#da291c');const x=w*.4;c.strokeStyle='#ffe900';c.lineWidth=15;for(const[p,q,a]of[[145,145,0],[145,48,.5],[145,48,-.5],[48,145,0]]){c.beginPath();c.ellipse(x,300,p,q,a,0,TAU);c.stroke()}const sh=(k,f)=>{c.fillStyle=f;c.beginPath();c.moveTo(x-74*k,300-92*k);c.lineTo(x+74*k,300-92*k);c.lineTo(x+74*k,300+20*k);c.arc(x,300+20*k,74*k,0,PI);c.closePath();c.fill()};sh(1.06,W);sh(1,'#da291c');sh(.64,W);for(const[u,v]of[[0,-34],[-27,-4],[0,-4],[27,-4],[0,26]]){c.fillStyle='#002d73';c.beginPath();c.moveTo(x+u-9,300+v-12);c.lineTo(x+u+9,300+v-12);c.lineTo(x+u+9,300+v+2);c.arc(x+u,300+v+2,9,0,PI);c.fill()}for(const[u,v]of[[-60,-76],[0,-76],[60,-76],[-60,-10],[60,-10],[-38,56],[38,56]])box(c,x+u-7,300+v-8,14,16,'#ffe900')}],
 ca:[2,(c,w,h)=>{bars(c,w,h,1,['#d80621',W,'#d80621'],[1,2,1]);c.save();c.translate(w/2,300);c.scale(.125,.125);c.fillStyle='#d80621';c.fill(new Path2D(MAPLE));c.restore()}],
 gr:[1.5,(c,w,h)=>{for(let i=0;i<9;i++)box(c,0,i*h/9,w,h/9+1,i%2?W:'#0d5eaf');const u=h*5/9;box(c,0,0,u,u,'#0d5eaf');box(c,u*.4,0,u*.2,u,W);box(c,0,u*.4,u,u*.2,W)}],
 se:[1.6,(c,w,h)=>nordic(c,w,h,'#006aa7','#fecc02')],
 ch:[1,(c,w,h)=>{box(c,0,0,w,h,'#da291c');box(c,241,112.5,118,375,W);box(c,112.5,241,375,118,W)}],
 in:[1.5,(c,w,h)=>{bars(c,w,h,0,['#ff671f',W,'#046a38']);c.save();c.translate(w/2,300);c.strokeStyle='#06038d';c.lineWidth=9;c.beginPath();c.arc(0,0,80,0,TAU);c.stroke();disc(c,0,0,15,'#06038d');for(let i=0;i<24;i++){c.save();c.rotate(i/24*TAU);c.fillStyle='#06038d';c.beginPath();c.moveTo(12,-2);c.lineTo(40,-4.5);c.lineTo(78,0);c.lineTo(40,4.5);c.lineTo(12,2);c.fill();c.restore();disc(c,cos((i+.5)/24*TAU)*75,sin((i+.5)/24*TAU)*75,3.6,'#06038d')}c.restore()}],
 cn:[1.5,(c,w,h)=>{box(c,0,0,w,h,'#ee1c25');const u=30;star(c,5*u,5*u,3*u,'#ffff00');for(const[x,y]of[[10,2],[12,4],[12,7],[10,9]])star(c,x*u,y*u,u,'#ffff00',5,Math.atan2(5-y,5-x))}],
 ua:[1.5,(c,w,h)=>bars(c,w,h,0,['#0057b7','#ffd700'])],
 ma:[1.5,(c,w,h)=>{box(c,0,0,w,h,'#c1272d');c.strokeStyle='#006233';c.lineWidth=17;c.lineJoin='miter';c.beginPath();for(let i=0;i<5;i++){const a=-PI/2+i*TAU*2/5;c.lineTo(w/2+cos(a)*112,308+sin(a)*112)}c.closePath();c.stroke()}],
};
const made=new Map();let sheet=null;
function cloth(id){let s=made.get(id);if(s)return s;const[r,f]=FLAG[id];s=document.createElement('canvas');s.height=600;s.width=Math.round(600*r);const c=s.getContext('2d');f(c,s.width,600);if(made.size>6)made.delete(made.keys().next().value);made.set(id,s);return s}
function flagScene(id,d){return(c,g,t,b)=>{
  const s=cloth(id),h=S/FLAG[id][0],y=400-h/2,n=style.low?20:40,w=S/n,q=s.width/n,amp=h>780?7:15,still=style.calm?0:1;
  // The space above and below stays in a deep shade of the flag, with slow threads of light.
  if(h<780){c.strokeStyle=d.glow;c.lineWidth=2;for(let i=0;i<10;i++){const o=i<5?y*(i+.5)/5:S-y*(i-4.5)/5;c.globalAlpha=.10;c.beginPath();for(let x=0;x<=S;x+=50)c.lineTo(x,o+sin(x*.012+t*.6+i)*9);c.stroke()}}
  // The waving cloth is put together on its own canvas, then laid down in one piece, so no seams show.
  if(!sheet){sheet=document.createElement('canvas');sheet.width=sheet.height=640}const f=sheet.getContext('2d'),z=640/S,H=h*z,v=640/n;f.globalAlpha=1;f.clearRect(0,0,640,640);
  for(let i=0;i<n;i++){const p=i/n,a=(.35+.65*p),o=Math.round((y+sin(p*7-t*1.15)*amp*a*still)*z),k=cos(p*7-t*1.15)*a;f.globalAlpha=1;f.drawImage(s,i*q,0,q,600,i*v,o,v,H);f.globalAlpha=Math.abs(k)*(k>0?.06+.03*b:.24);f.fillStyle=k>0?W:'#000';f.fillRect(i*v,o,v,H)}
  c.globalAlpha=d.dim||.5;c.drawImage(sheet,0,0,S,S);
}}
const uiOf=(d,line,sun,echo)=>({ink:mix(d,'#000000',.45),panel:mix(d,'#000000',.12),panel2:mix(d,'#ffffff',.10),line:line,text:'#ffffff',dim:mix(d,'#ffffff',.74),sun,echo,on:mix(d,'#000000',.6)});
// id, name, price, rarity, deep background, glow, hazard colour, second colour, ink, safe colour, accent, motif, big motif, options
const F=(id,name,price,rar,bg,glow,hz,b,k,safe,ac,m,big,o={})=>({id:'fl-'+id,name,grp:'flag',how:['coins',price],rar,ui:uiOf(bg,glow,ac,safe),bg,bg2:mix(bg,glow,.35),ac:[ac,mix(ac,W,.35),mix(ac,safe,.35),mix(ac,W,.55),mix(ac,hz,.3)],hz,safe,look:makeLook({m,big,b,k,...o}),voice:{lead:o.lead||'tri',graze:o.graze||'tri',bright:o.bright||1},core:W,scene:flagScene(id,{glow,dim:o.dim})});
const FLAGS=[
 F('tr','Türkiye',250,1,'#3a0509','#e30a17','#fff4f2','#ff4b57','#2a0206','#ffd83d','#ffc2c6','tulip','tulip',{dim:.55}),
 F('us','United States',300,1,'#0a1a38','#b31942','#ffffff','#ff4d6d','#06102a','#5cffb0','#ffd0d8','baseball','baseball',{dim:.4,lead:'saw'}),
 F('sa','Saudi Arabia',300,1,'#02301a','#00a651','#fff3cf','#e0a93a','#01180c','#6fe6ff','#d8ffe4','diamond','diamond',{dim:.55}),
 F('az','Azerbaijan',300,1,'#062836','#00b5e2','#ffd23f','#ff5a4a','#04161e','#a6ff7a','#8be9ff','flame','flame',{dim:.42}),
 F('de','Germany',300,1,'#171311','#dd0000','#ffd21f','#ff4a3a','#0c0908','#6fe6ff','#ffe58a','gear','gear',{dim:.42,lead:'sq'}),
 F('fr','France',300,1,'#081a36','#3f6fd0','#ffd79a','#ff5964','#050f22','#45b4ff','#bcd2ff','croissant','croissant',{dim:.36}),
 F('uk','United Kingdom',400,2,'#07133a','#c8102e','#ffffff','#ff5670','#040a20','#5cffb0','#c9d6ff','drop','drop',{dim:.36,lead:'saw'}),
 F('it','Italy',300,1,'#052a1a','#00a552','#ffb347','#e8323c','#031509','#8fe9ff','#c9ffdc','pizza','pizza',{dim:.36}),
 F('es','Spain',300,1,'#3a080b','#f1bf00','#ffe04a','#ff6a2a','#1e0305','#7af0ff','#ffe999','orange','orange',{dim:.4}),
 F('br','Brazil',400,2,'#03301a','#fedd00','#ffe838','#3cd070','#02180c','#8fd0ff','#fff08a','leaf','leaf',{dim:.4,bright:1.2}),
 F('ar','Argentina',400,2,'#0b2a45','#74acdf','#ffffff','#f6b40e','#061726','#8dffb4','#cfe8ff','ball','ball',{dim:.38,spin:1}),
 F('jp','Japan',400,2,'#2a0a14','#e8415f','#ffc4da','#ff4f86','#18040b','#8dff4a','#ffdbe6','petal','petal',{dim:.32,spin:1}),
 F('kr','South Korea',400,2,'#0a1838','#4a7be0','#ffb84d','#f0475a','#050c20','#7af7d2','#d4e0ff','lantern','lantern',{dim:.32}),
 F('mx','Mexico',300,1,'#04281a','#00915e','#ff9c70','#ffe14d','#02140c','#9df7ff','#c8ffe0','chili','berry',{dim:.36,bright:1.2}),
 F('nl','Netherlands',300,1,'#0b1a38','#3f66b8','#ff9a3c','#ffe0b0','#060e22','#7dffd0','#ffd2a6','tulip','tulip',{dim:.36}),
 F('pt','Portugal',400,2,'#052a18','#da291c','#f4f8ff','#3b82e0','#03160c','#ffe45c','#ffd9d2','tile','tile',{dim:.42}),
 F('ca','Canada',300,1,'#360810','#d80621','#ffffff','#8fd8ff','#1c0308','#7dffc0','#ffd0d6','snow','snow',{dim:.36}),
 F('gr','Greece',250,1,'#07264a','#0d5eaf','#e6f06a','#ff6b4a','#04142a','#9affe0','#cfe6ff','olive','olive',{dim:.38}),
 F('se','Sweden',250,1,'#032a45','#006aa7','#ffdf3a','#ff6a6a','#021726','#9dffc4','#ffee9a','berry','berry',{dim:.42}),
 F('ch','Switzerland',250,1,'#3a0808','#da291c','#ffd95a','#c98f1a','#1d0303','#86f3ff','#ffd4cc','cheese','cheese',{dim:.42}),
 F('in','India',400,2,'#0a2c1c','#ff671f','#ffc0d8','#ff5fa0','#05180f','#8dff4a','#ffd9b8','lotus','lotus',{dim:.36,spin:1}),
 F('cn','China',400,2,'#3c0508','#ee1c25','#ffe03a','#ff8a3a','#200204','#8af5ff','#ffd98a','lantern','lantern',{dim:.42}),
 F('ua','Ukraine',250,1,'#062650','#0057b7','#ffd91a','#a8641a','#03142c','#9dffd0','#fff0a0','sunflower','sunflower',{dim:.42}),
 F('ma','Morocco',250,1,'#340a0c','#c1272d','#ffe2b0','#1fae6b','#1a0405','#7fe9ff','#ffc9b8','tile','tile',{dim:.5}),
];
// ---- football ----
let crowdC=new Map();
function crowd(cols){const id=cols.join();let s=crowdC.get(id);if(s)return s;s=document.createElement('canvas');s.width=800;s.height=78;const c=s.getContext('2d');for(let j=0;j<5;j++)for(let i=0;i<58;i++){const x=i*14+(j%2)*7,y=8+j*14,f=cols[Math.floor(R(i+j*60,3)*cols.length)];c.fillStyle=f;c.fillRect(x+1,y+5,10,9);c.fillStyle=['#e8b48c','#c98a5e','#8a5a3a','#f0c8a4'][Math.floor(R(i,j+9)*4)];c.beginPath();c.arc(x+6,y+2,3.8,0,TAU);c.fill()}if(crowdC.size>5)crowdC.clear();crowdC.set(id,s);return s}
function kitPattern(c,p,A,B,C){const x=74,w=652;const v=(n,f)=>{for(let i=0;i<n;i++)box(c,x+i*w/n,x,w/n+1,w,f[i%f.length])};
  if(p==='stripes')v(8,[A,B]);else if(p==='wide')v(5,[A,B]);else if(p==='halves')v(2,[A,B]);else if(p==='hoops')for(let i=0;i<8;i++)box(c,x,x+i*w/8,w,w/8+1,i%2?B:A);
  else if(p==='band'){box(c,x,x,w,w,A);box(c,x+w*.32,x,w*.36,w,B)}else if(p==='trim'){box(c,x,x,w,w,A);for(const q of[0,w-34])box(c,x+q,x,34,w,B);box(c,x+34,x,10,w,C);box(c,x+w-44,x,10,w,C)}else if(p==='sleeves'){box(c,x,x,w,w,A);box(c,x,x,w*.2,w,B);box(c,x+w*.8,x,w*.2,w,B)}
  else if(p==='centre'){box(c,x,x,w,w,A);box(c,x+w*.36,x,w*.28,w,C);box(c,x+w*.4,x,w*.2,w,B)}else if(p==='chest'){box(c,x,x,w,w,A);box(c,x,x+w*.3,w,w*.13,B);box(c,x,x+w*.43,w,w*.04,C)}}
function pitch(p,A,B,C,dim){return(c,g,t,b)=>{
  const s=crowd([A,A,B,C]),n=style.low?10:20,still=style.calm?0:1,m=((g.mult||1)-1)/9;c.fillStyle='#05070a';c.globalAlpha=.75;c.fillRect(0,0,S,S);
  for(let e=0;e<4;e++){c.save();c.translate(400,400);c.rotate(e*PI/2);c.globalAlpha=.3;for(let i=0;i<n;i++){const u=i/n,a=u*2*PI+e*2*PI,hop=Math.max(0,sin(a/4-t*1.7))**6*13*still+b*3*(i%2);c.drawImage(s,i*800/n,0,800/n,78,-400+i*800/n,-400-hop,800/n+.6,78)}c.restore()}
  c.globalAlpha=dim;kitPattern(c,p,A,B,C);c.globalAlpha=.16;for(let i=0;i<9;i+=2)box(c,74,74+i*652/9,652,652/9,'#000'); // mowing
  c.globalAlpha=.06+.05*m+.05*b;const q=c.createRadialGradient(400,400,20,400,400,430);q.addColorStop(0,W);q.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=q;c.fillRect(74,74,652,652);
  c.globalAlpha=.3;c.strokeStyle=W;c.lineWidth=3;c.strokeRect(90,90,620,620);c.beginPath();c.moveTo(90,400);c.lineTo(710,400);c.stroke();c.beginPath();c.arc(400,400,82,0,TAU);c.stroke();for(const y of[90,710]){const d=y<400?1:-1;c.strokeRect(275,y,250,88*d);c.strokeRect(340,y,120,34*d);c.beginPath();c.arc(400,y+60*d,60,d>0?.5:PI+.5,d>0?PI-.5:TAU-.5);c.stroke()}
  for(const[x,y]of[[20,20],[780,20],[20,780],[780,780]]){const h=c.createRadialGradient(x,y,4,x,y,260);h.addColorStop(0,'rgba(255,255,240,.5)');h.addColorStop(1,'rgba(255,255,240,0)');c.globalAlpha=.32+.12*b;c.fillStyle=h;c.fillRect(x-260,y-260,520,520)}
}}
// id, name, price, rarity, pattern, colours A B C, deep background, hazard, second, ink, safe, accent, strength of the kit
const K=(id,name,price,rar,p,A,B,C,bg,hz,b,k,safe,ac,dim=.4)=>({id:'fc-'+id,name,grp:'kit',how:['coins',price],rar,ui:uiOf(bg,mix(A,W,A==='#000000'?.45:.12),ac,safe),bg,bg2:mix(bg,A,.4),ac:[ac,mix(ac,W,.35),mix(ac,safe,.3),mix(ac,W,.55),mix(ac,hz,.3)],hz,safe,look:makeLook({m:'ball',big:'ball',kit:1,b,k}),voice:{lead:'sq',graze:'tri',bright:1.1,kit:1},core:W,scene:pitch(p,A,B,C,dim)});
const KITS=[
 K('ist-yn','Istanbul Yellow-Navy',350,1,'stripes','#163962','#ffed00',W,'#0a1c36','#ffed00','#2f63b0','#050f20','#6dffd0','#ffed00',.42),
 K('ist-yr','Istanbul Yellow-Red',350,1,'halves','#a90432','#fdb912',W,'#3a0414','#ffc421','#e0123f','#1d0209','#74f0ff','#fdb912',.44),
 K('ist-bw','Istanbul Black-White',350,1,'stripes','#000000','#ffffff','#e00505','#101216','#ffffff','#ff3b3b','#000000','#5ce9ff','#ffffff',.34),
 K('trb','Trabzon Claret-Blue',350,1,'stripes','#7c1a34','#4ab4e6',W,'#2a0a18','#8fdcff','#c42a55','#16040c','#ffe66b','#8fdcff',.44),
 K('mad','Madrid White-Gold',500,2,'trim','#ffffff','#00529f','#febe10','#0c1a36','#ffd23f','#ffffff','#071022','#6df5d2','#ffe08a',.34),
 K('bcn','Barcelona Blue-Garnet',500,2,'stripes','#004d98','#a50044','#edbb00','#0a1430','#ffcf2e','#ff4f8a','#050a1c','#7af5e0','#ffd95c',.46),
 K('mcr','Manchester Red',500,2,'chest','#da291c','#000000','#fbe122','#360806','#ffe94a','#ffffff','#1b0302','#7df0ff','#ffe94a',.42),
 K('mcs','Manchester Sky',500,2,'trim','#6cabdd','#1c2c5b','#ffc659','#0c1c3a','#ffffff','#6cabdd','#060e20','#ffe07a','#b9dcff',.42),
 K('liv','Liverpool Red',500,2,'trim','#c8102e','#00665e','#f6eb61','#33040c','#fff27a','#19c2b0','#1a0206','#8ff5ff','#ffd7dc',.44),
 K('ldn-rw','London Red-White',500,2,'sleeves','#ef0107','#ffffff','#063672','#350406','#ffffff','#ff4a50','#1b0203','#ffd83d','#ffd0d0',.38),
 K('ldn-b','London Blue',500,2,'trim','#034694','#ffffff','#dba111','#04163a','#ffd95c','#5b9cff','#020b20','#7dffc8','#a9ccff',.44),
 K('muc','Munich Red-White',500,2,'trim','#dc052d','#ffffff','#0066b2','#34040f','#ffffff','#5ab0ff','#1a0207','#ffe66b','#ffccd5',.42),
 K('dor','Dortmund Yellow-Black',500,2,'chest','#fde100','#000000','#000000','#1d1a05','#fff04a','#4a4a4a','#0e0c00','#7deaff','#fde100',.4),
 K('tur','Turin Black-White',500,2,'wide','#ffffff','#000000','#ff7fb0','#121316','#ff9ac2','#ffffff','#000000','#7ff0ff','#ffd4e4',.32),
 K('mil-rb','Milan Red-Black',500,2,'stripes','#fb090b','#000000',W,'#2c0405','#ffffff','#ff3b3d','#0c0001','#ffd83d','#ffc4c4',.42),
 K('mil-bb','Milan Blue-Black',500,2,'stripes','#0068a8','#000000','#d9b45b','#04162a','#ffdf8a','#2f9be0','#010a14','#8dffc8','#9fd6ff',.46),
 K('par','Paris Navy-Red',500,2,'centre','#004170','#da291c','#ffffff','#041a30','#ffffff','#ff4f42','#020e1b','#ffe27a','#b8dcff',.44),
 K('ams','Amsterdam White-Red',500,2,'band','#ffffff','#d2122e','#000000','#2c0710','#ffe45c','#ff4a62','#170308','#7ff3ff','#ffd3da',.36),
 K('mad-rw','Madrid Red-White',500,2,'stripes','#cb3524','#ffffff','#272e61','#2a0a10','#ffe45c','#4a62e0','#150408','#7df7e4','#ffd2cc',.36),
 K('nap','Naples Sky',400,1,'chest','#12a0d7','#ffffff','#003c82','#04243a','#ffffff','#46c4ff','#02131f','#ffe680','#b4ecff',.42),
 K('gla-gw','Glasgow Green-White',400,1,'hoops','#018749','#ffffff','#ffd24a','#04261a','#ffdf5a','#3fd68c','#02130c','#8feaff','#c4ffe0',.36),
];
export const THEMES=[...FLAGS,...KITS];
