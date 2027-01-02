// What ended the run, and the one thing that helps against it.
const TIPS={
 bullet:['Bullet','Small steps are enough. Look for the gaps between the bullets, not at the bullets.'],
 laser:['Laser','A thin line shows where it will fire. Leave that line before it lights up.'],
 zone:['Blast zone','A circle fills up before it explodes. Walk out early and wait next to it.'],
 shockwave:['Shockwave','Every ring has a gap. Go to the gap, or dash through the ring.'],
 wall:['Wall','Find the opening while the wall is still at the edge, then line up with it.'],
 spinner:['Spinning arm','Walk in a circle with the arm. The middle is slower than the outside.'],
 missile:['Missile','Missiles turn slowly. Let one come close, then step to the side.'],
 comet:['Comet','Its path is marked first. Stay beside the line and mind what it leaves behind.'],
 pendulum:['Pendulum','It is fastest at the bottom. Cross right after it has passed.'],
 lattice:['Net','Stand in the middle of one square and stay there until it is over.'],
 boomerang:['Boomerang','It comes back. Do not stand on its way home.'],
 shears:['Shears','The blades close where they meet. Move out sideways, not backwards.'],
 fuse:['Fuse','The spark follows the line to the end. Keep away from the end.'],
 tide:['Tide','Watch where the edge stops and wait just behind it.'],
 echo:['Your Echo','It walks where you walked a moment ago. Never turn straight back.'],
 boss:['The boss','Touching the boss hurts too. Keep some distance while you dodge.'],
 fate:['Absolute Death','1 run in 1,000 ends like this, whatever you do. Nothing could have saved you.'],
 other:['A hazard','Dash through danger. During a dash nothing can hurt you.']};
// What has a drill of its own in training. Comets, bosses and the rest have none.
const DRILL={bullet:'bullets',laser:'lasers',zone:'zones',shockwave:'shockwaves',wall:'walls',spinner:'spinners',missile:'missiles',pendulum:'pendulums',lattice:'nets',boomerang:'boomerangs',shears:'shears',fuse:'fuses',tide:'tides',echo:'echo'};
export const drillFor=k=>DRILL[String(k||'').split('+')[0]]||'';
export const tipFor=k=>TIPS[String(k||'').split('+')[0]]||TIPS.other;
