// Prints the SQL for one moderation action. Input comes from the environment and is escaped here.
import {nameKey} from '../public/js/names.js';import {dayKey} from '../public/js/period.js';
const q=s=>"'"+String(s).replace(/'/g,"''")+"'",day=q(dayKey()),a=process.env.ACTION,p=(process.env.PLAYER||'').trim(),who=`(SELECT id FROM players WHERE key=${q(nameKey(p))})`;
if(/player/.test(a||'')&&!p){console.error('Type the nickname in the player box.');process.exit(1)}
const once="NOT EXISTS(SELECT 1 FROM meta WHERE k='reset1')",cols={best:'board,period,pid,score,wave,title,at',champ:'day,pid,msg,edits,hidden,at',ghosts:'day,pid,score,path,at'};
export const RESET=[...Object.entries(cols).flatMap(([t,c])=>[`INSERT INTO old_${t}(${c}) SELECT ${c} FROM ${t} WHERE ${once}`,`DELETE FROM ${t} WHERE ${once} AND EXISTS(SELECT 1 FROM old_${t} o WHERE ${c.split(',').map(x=>`o.${x}=${t}.${x}`).join(' AND ')})`]),`DELETE FROM reports WHERE ${once}`,"INSERT OR IGNORE INTO meta(k,v) VALUES('reset1',CAST(strftime('%s','now') AS INTEGER)*1000)"].join('; ');
if(a)console.log({
 // Once only: after it ran, the mark in meta turns every later run into a no-op. Nothing is deleted that was not copied first.
 'reset-rankings':RESET,
 balance:`SELECT mode,diff,wave,cause,SUM(n) AS n,SUM(secs) AS s FROM ends GROUP BY mode,diff,wave,cause ORDER BY n DESC LIMIT 400`,
 health:`SELECT (SELECT COUNT(*) FROM players) AS players,(SELECT COUNT(*) FROM best) AS scores,(SELECT COUNT(*) FROM champ) AS messages,(SELECT COUNT(*) FROM users) AS accounts,(SELECT COUNT(*) FROM duels) AS duels,(SELECT COUNT(*) FROM lg) AS league,(SELECT COUNT(*) FROM best WHERE pid NOT IN (SELECT id FROM players)) AS lost_scores,(SELECT COUNT(*) FROM champ WHERE pid NOT IN (SELECT id FROM players)) AS lost_messages,(SELECT COUNT(*) FROM lg WHERE pid NOT IN (SELECT id FROM players)) AS lost_league,(SELECT COUNT(*) FROM ghosts WHERE pid NOT IN (SELECT id FROM players)) AS lost_ghosts,(SELECT COUNT(*) FROM users WHERE pid IS NOT NULL AND pid NOT IN (SELECT id FROM players)) AS lost_links,(SELECT COUNT(*) FROM sessions WHERE uid NOT IN (SELECT uid FROM users)) AS lost_sessions,(SELECT COUNT(*) FROM (SELECT pid FROM users WHERE pid IS NOT NULL GROUP BY pid HAVING COUNT(*)>1)) AS double_links`,
 show:`SELECT p.name,c.msg,c.hidden,c.edits,(SELECT COUNT(*) FROM reports r WHERE r.day=c.day AND r.pid=c.pid) AS reports FROM champ c JOIN players p ON p.id=c.pid WHERE c.day=${day}`,
 'remove-message':`UPDATE champ SET hidden=1 WHERE day=${day}`,
 'restore-message':`UPDATE champ SET hidden=0 WHERE day=${day}; DELETE FROM reports WHERE day=${day}`,
 'ban-player':`UPDATE players SET banned=1 WHERE key=${q(nameKey(p))}`,
 'unban-player':`UPDATE players SET banned=0 WHERE key=${q(nameKey(p))}`,
 'delete-player':`DELETE FROM best WHERE pid=${who}; DELETE FROM champ WHERE pid=${who}; DELETE FROM reports WHERE pid=${who}; DELETE FROM fates WHERE pid=${who}; UPDATE decrees SET pid='' WHERE pid=${who}; DELETE FROM lg WHERE pid=${who}; DELETE FROM ghosts WHERE pid=${who}; DELETE FROM old_best WHERE pid=${who}; DELETE FROM old_champ WHERE pid=${who}; DELETE FROM old_ghosts WHERE pid=${who}; DELETE FROM duels WHERE pid=${who}; DELETE FROM duel_runs WHERE pid=${who} OR duel NOT IN (SELECT id FROM duels); UPDATE users SET pid=NULL WHERE pid=${who}; DELETE FROM players WHERE key=${q(nameKey(p))}`,
}[a]);
