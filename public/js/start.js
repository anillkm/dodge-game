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
  // Networks drop files. Anything that did not arrive is asked for again before giving up.
  var tries={},busy=0,note;function again(t){var css=t.tagName==='LINK',u=(css?t.href:t.src).split('?')[0].replace(/^https?:\/\/[^\/]+(?=\/a\/)/,''),n=tries[u]=(tries[u]||0)+1;if(n>3)return false;busy++;setTimeout(function(){busy--;var s=document.createElement(t.tagName);if(css){s.rel='stylesheet';s.href=u+'?n='+n}else{if(t.type)s.type=t.type;s.src=u+'?n='+n}document.head.appendChild(s)},t.crossOrigin?0:700*n*n);return true}
  // The game file may come from another of our addresses. If that one stays silent, it is asked for here.
  setTimeout(function(){var s=document.querySelector('script[crossorigin][src*="/a/"]');if(s&&!window.__echo&&!window.__up)again(s)},5000);
  setTimeout(function(){if(window.__up||shown)return;note=document.createElement('p');note.className='nojs';note.setAttribute('data-raw','');note.textContent=tr?'Oyun y\u00fckleniyor. Ba\u011flant\u0131n yava\u015f g\u00f6r\u00fcn\u00fcyor.':'The game is loading. Your connection looks slow.';document.getElementById('ui').appendChild(note)},4000);
  // A style file that failed before this script ran left no event behind.
  addEventListener('load',function(){var l=document.querySelectorAll('link[rel=stylesheet]');for(var i=0;i<l.length;i++)if(getComputedStyle(document.getElementById('cv')).position!=='fixed'&&!tries[l[i].href.split('?')[0].replace(/^https?:\/\/[^\/]+(?=\/a\/)/,'')])again(l[i])});
  addEventListener('beforeinstallprompt',function(e){e.preventDefault();window.__bip=e});
  addEventListener('error',function(e){var t=e.target;if(t&&(t.tagName==='SCRIPT'&&!/google/.test(t.src)&&!window.__up||t.tagName==='LINK'&&t.rel==='stylesheet')){if(!again(t)&&t.tagName==='SCRIPT')fail('File did not load: '+t.src)}else if(t&&t.tagName)return;else if(e.message)fail(e.error||e.message)},true);
  addEventListener('unhandledrejection',function(e){if(!document.querySelector('.home'))fail(e.reason)});
  setTimeout(function(){if(!window.__up)fail('Timed out')},45000);
})();
