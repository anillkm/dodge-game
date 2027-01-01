// How the rounds of "Be the Boss" end, so its numbers can follow real players: week, how many people, the form used most, who won, how often. No names, no players.
import {weekNo} from '../public/js/period.js';
import {FORMS} from '../public/js/hunt.js';
export const tables=['CREATE TABLE IF NOT EXISTS hunts(week INTEGER NOT NULL,people INTEGER NOT NULL,form TEXT NOT NULL,won TEXT NOT NULL,n INTEGER NOT NULL,PRIMARY KEY(week,people,form,won)) WITHOUT ROWID'];
// h comes from the room itself: [people, number of the form, did the boss win?]. once() says whether this round is counted for the first time.
export async function add(db,now,h,once){
  if(!Array.isArray(h))return;const[n,f,w]=h;if(!Number.isInteger(n)||n<2||n>8||!FORMS[f]||!await once())return;
  await db.prepare('INSERT INTO hunts(week,people,form,won,n) VALUES(?,?,?,?,1) ON CONFLICT DO UPDATE SET n=n+1').bind(weekNo(now),n,FORMS[f].id,w?'boss':'players').run()}
