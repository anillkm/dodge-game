// Writes public/js/simver.js: a fingerprint of every file that decides how a run, or a round in a room, goes. Run it after changing one of them; tests/judge.mjs says when it was forgotten.
import fs from 'node:fs';import {createHash} from 'node:crypto';
const D=import.meta.dirname+'/../public/js/',L=['det','tape','game','hazards','hazards2','bosses','rivals','patterns','challenges','content','rng','reach','fate','netgame','bossgame','hunt','bondgame','bond'],F=D+'simver.js';
export const now=()=>{const h=createHash('sha256');for(const f of L)h.update(fs.readFileSync(D+f+'.js'));return h.digest('hex').slice(0,12)};
if(process.argv[1]===import.meta.filename){const v=now();if(fs.existsSync(F)&&fs.readFileSync(F,'utf8').includes(v))console.log('unchanged',v);else{fs.writeFileSync(F,`// Written by tools/simver.mjs. SIM: which rules a run was played with. SINCE: when they came.\nexport const SIM='${v}',SINCE=${Date.now()};\n`);console.log('new',v)}}
