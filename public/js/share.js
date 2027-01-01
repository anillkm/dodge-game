// The one place that hands something to the phone's share sheet or saves a file. Call send() inside the tap, before anything that waits.
export const canSend=()=>!!navigator.share;
export const canFile=f=>{try{return!!(navigator.share&&navigator.canShare&&navigator.canShare({files:[f]}))}catch(e){return false}};
export const send=(o,toast)=>{try{return navigator.share({title:'ECHOSKIM',...o}).catch(e=>{if(e.name!=='AbortError')toast('Sharing is blocked in this browser')})}catch(e){toast('Sharing is blocked in this browser')}};
export function keep(blob,name){const a=document.createElement('a'),u=URL.createObjectURL(blob);a.href=u;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),3e4)}
