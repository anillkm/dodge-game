// The line under the score: how close a run came. rec: what record() said. next: the next place above, from the server, if it is close.
import {fmt} from './lang.js';
export const NEAR=.05;
const PLACE={all:'',day:' today',week:' this week'};
// Returns [loud part, rest]. The own record comes before a place.
export function closeLine(score,rec,next,ord){
  const gap=rec.old-score,place=next&&Object.hasOwn(PLACE,next.p)&&next.gap>0&&next.rank>0?`${fmt(next.gap)} points short of ${ord(next.rank)} place${PLACE[next.p]}`:'';
  if(!rec.pb&&gap>0){const t=`${fmt(gap)} short of your best`;if(gap<=rec.old*NEAR)return['So close!',t];return place?['So close!',place]:['',t]}
  if(place)return[rec.pb?'New best!':'So close!',place];
  return['',rec.pb?rec.old?`New best, up ${fmt(score-rec.old)}`:'First score on the board':'Level with your best']}
