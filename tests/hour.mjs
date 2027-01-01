// Midnight to one: a dark theme stays dark and a light one stays light, and hazards keep their tested colours.
import assert from 'node:assert/strict';import {THEMES,applyTheme,hour,hourUI} from '../public/js/themes.js';import {WORLDS} from '../public/js/content.js';
const lum=h=>{const v=[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4);return .2126*v[0]+.7152*v[1]+.0722*v[2]},con=(a,b)=>{const[x,y]=[lum(a),lum(b)].sort((p,q)=>q-p);return(x+.05)/(y+.05)};
for(const t of THEMES)for(const w of WORLDS)for(const cb of[false,true]){const p=applyTheme(t.id,w,cb),h=hour(p);
  assert.equal(h.hz,p.hz);assert.equal(h.safe,p.safe);assert.equal(h.look,p.look);assert.equal(h.theme,p.theme);
  assert.ok(t.light?lum(h.bg)>.5:lum(h.bg)<.12,t.id+' '+h.bg);assert.ok(con(h.hz,h.bg)>=Math.min(3,con(p.hz,p.bg)*.9),`${t.id} hazards ${con(h.hz,h.bg)} before ${con(p.hz,p.bg)}`);
  const u=hourUI(t);for(const k of['ink','panel','panel2'])assert.ok(con(u.text,u[k])>=Math.min(4.5,con(t.ui.text,t.ui[k])*.92),`${t.id} text on ${k}: ${con(u.text,u[k])} before ${con(t.ui.text,t.ui[k])}`)}
console.log('the hour after midnight ok');
