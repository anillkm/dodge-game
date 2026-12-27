// Plain script. If the game cannot start, it says why instead of leaving an empty screen.
(function(){
  var shown=false,tr=/^tr/i.test(navigator.language||'');
  function fail(e){
    if(shown||window.__up||document.querySelector('.home')||document.body.classList.contains('playing'))return;shown=true;var u=document.getElementById('ui'),d=document.createElement('div'),t=document.createElement('p'),w=document.createElement('p'),b=document.createElement('button');
    d.className='nojs';d.setAttribute('data-raw','');t.textContent=tr?'Oyun bu taray\u0131c\u0131da a\u00e7\u0131lamad\u0131. Bir i\u00e7erik engelleyici a\u00e7\u0131ksa bu site i\u00e7in kapat ve yeniden dene.':'The game could not start in this browser. If a content blocker is on, turn it off for this site and try again.';
    w.className='sel hint';w.textContent=String(e&&(e.message||e)||'')+(e&&e.stack?' | '+String(e.stack).split('\n').slice(0,2).join(' '):'');
    b.className='btn sun';b.textContent=tr?'Yeniden dene':'Try again';b.onclick=function(){location.replace(location.pathname+'?r='+Date.now())};d.appendChild(t);d.appendChild(w);d.appendChild(b);u.innerHTML='';u.appendChild(d);
  }
  window.__fail=fail;
  addEventListener('error',function(e){var t=e.target;if(t&&t.tagName==='SCRIPT')fail('File did not load: '+t.src);else if(e.message)fail(e.error||e.message)},true);
  addEventListener('unhandledrejection',function(e){if(!document.querySelector('.home'))fail(e.reason)});
  setTimeout(function(){if(!window.__up)fail('Timed out')},15000);
})();
