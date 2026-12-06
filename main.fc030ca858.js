(() => {
  'use strict';
  let toastTimer;window.showToast=message=>{const el=document.getElementById('notice');el.textContent=message;el.classList.add('visible');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('visible'),5500);};
  const media=matchMedia('(prefers-reduced-motion: reduce)');window.worldPaused=media.matches;
  const updateMotion=()=>{document.body.classList.toggle('motion-paused',window.worldPaused);window.dispatchEvent(new Event('world-motion'));};
  media.addEventListener('change',e=>{window.worldPaused=e.matches;updateMotion();});updateMotion();
  const dialog=document.getElementById('secret-dialog');
  if(dialog){
    document.querySelectorAll('[data-secret]').forEach(button=>button.addEventListener('click',()=>{const theme=button.dataset.secret==='theme';document.getElementById('secret-title').innerHTML=theme?'A world in motion.':'New minds.<br>Same wild spirit.';document.getElementById('secret-copy').textContent=theme?'Tessera is here, with a thousand colorful pieces coming together in one impossible flight. The next expression is already in motion.':'A new team is leaving its mark on Graffiti 2027. Names and faces will be revealed soon. Stay close. The next chapter is taking shape.';dialog.showModal();}));
    document.querySelectorAll('.dialog-close,.dialog-done').forEach(button=>button.addEventListener('click',()=>dialog.close()));
    dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();}});
  }
})();

/* Navbar loading overlay: shows a persisting loader, then opens the target page */
(function(){
  'use strict';
  var navLoader=document.getElementById('nav-loader');
  var navLoaderTarget=document.getElementById('nav-loader-target');
  var navBusy=false;
  function openWithLoader(link){
    if(navBusy)return;
    navBusy=true;
    var href=link.getAttribute('href');
    var target=link.getAttribute('data-target')||'_self';
    var label=link.textContent.trim();
    // On local file:// preview, '/' resolves to drive root; fall back to home.html
    var dest = (location.protocol==='file:' && href==='/') ? 'home.html' : href;
    if(navLoaderTarget)navLoaderTarget.textContent=label;
    if(navLoader){navLoader.classList.add('visible');navLoader.removeAttribute('aria-hidden');navLoader.inert=false;}
    setTimeout(function(){
      if(target==='_blank')window.open(dest,'_blank','noopener,noreferrer');
      else location.href=dest;
      if(navLoader){navLoader.classList.remove('visible');navLoader.setAttribute('aria-hidden','true');navLoader.inert=true;}
      navBusy=false;
    },1000);
  }
  document.querySelectorAll('.site-nav-list a, .brand.logo-frame').forEach(function(link){
    link.addEventListener('click',function(event){
      event.preventDefault();
      openWithLoader(link);
    });
  });

  /* Active-state underline: highlight the link matching the current page */
  (function setActiveNav(){
    var current=location.pathname.split('/').pop();
    current=current===''||current==='home.html'?'home.html':current;
    document.querySelectorAll('.site-nav-list a').forEach(function(link){
      var href=link.getAttribute('href');
      var targetPage=href.replace(/^\.\//,'');
      targetPage=targetPage==='/'||targetPage==='index.html'||targetPage==='home.html'||targetPage===''?'home.html':targetPage;
      if(targetPage===current){
        link.classList.add('is-active');
      }
    });
  })();
})();
