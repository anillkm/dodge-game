// Prints the SQL for one moderation action. Input comes from the environment and is escaped here.
import {nameKey} from '../public/js/names.js';import {dayKey} from '../public/js/period.js';
const q=s=>"'"+String(s).replace(/'/g,"''")+"'",day=q(dayKey()),a=process.env.ACTION,p=(process.env.PLAYER||'').trim(),who=`(SELECT id FROM players WHERE key=${q(nameKey(p))})`;
if(/player/.test(a)&&!p){console.error('Type the nickname in the player box.');process.exit(1)}
console.log({
 show:`SELECT p.name,c.msg,c.hidden,c.edits,(SELECT COUNT(*) FROM reports r WHERE r.day=c.day AND r.pid=c.pid) AS reports FROM champ c JOIN players p ON p.id=c.pid WHERE c.day=${day}`,
 'remove-message':`UPDATE champ SET hidden=1 WHERE day=${day}`,
 'restore-message':`UPDATE champ SET hidden=0 WHERE day=${day}; DELETE FROM reports WHERE day=${day}`,
 'ban-player':`UPDATE players SET banned=1 WHERE key=${q(nameKey(p))}`,
 'unban-player':`UPDATE players SET banned=0 WHERE key=${q(nameKey(p))}`,
 'delete-player':`DELETE FROM best WHERE pid=${who}; DELETE FROM champ WHERE pid=${who}; DELETE FROM reports WHERE pid=${who}; DELETE FROM lg WHERE pid=${who}; DELETE FROM ghosts WHERE pid=${who}; DELETE FROM duels WHERE pid=${who}; DELETE FROM duel_runs WHERE pid=${who} OR duel NOT IN (SELECT id FROM duels); UPDATE users SET pid=NULL WHERE pid=${who}; DELETE FROM players WHERE key=${q(nameKey(p))}`,
}[a]);
