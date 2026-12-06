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

(function(){
  'use strict';
  var facets=Array.from(document.querySelectorAll('.scene-facets [data-theme-key]'));
  var card=document.querySelector('.theme-memory-card');
  if(!facets.length||!card)return;

  var themes={
    'theme-01':null,
    'theme-02':null,
    'theme-03':null,
    'theme-04':null
  };
  var activeKey=null,pinned=false,closeTimer=null,activeFacet=null;
  var yearLabel=card.querySelector('.theme-memory-kicker b span');
  var title=card.querySelector('h2');
  var description=card.querySelector('p');
  var source=card.querySelector('.theme-memory-source');
  var closeButton=card.querySelector('.theme-memory-close');

  function clearCloseTimer(){
    clearTimeout(closeTimer);
    closeTimer=null;
  }
  function closeArchive(returnFocus){
    clearCloseTimer();
    activeKey=null;
    pinned=false;
    document.body.classList.remove('archive-active');
    card.hidden=true;
    document.querySelectorAll('.scene-facets--active').forEach(function(svg){svg.classList.remove('scene-facets--active');});
    facets.forEach(function(facet){facet.classList.remove('is-selected');facet.setAttribute('aria-pressed','false');});
    if(returnFocus&&activeFacet)activeFacet.focus();
    activeFacet=null;
  }
  function activate(facet,lock){
    var key=facet.dataset.themeKey;
    var theme=themes[key];
    if(!theme)return;
    clearCloseTimer();
    activeKey=key;
    pinned=Boolean(lock);
    activeFacet=facet;
    yearLabel.textContent=theme.year;
    title.textContent=theme.title;
    description.textContent=theme.description;
    source.href=theme.url;
    source.setAttribute('aria-label','Explore the original Graffiti '+theme.year+' theme source');
    document.body.classList.add('archive-active');
    card.hidden=false;
    document.querySelectorAll('.scene-facets').forEach(function(svg){
      svg.classList.toggle('scene-facets--active',Array.from(svg.querySelectorAll('[data-theme-key]')).some(function(item){return item.dataset.themeKey===key;}));
    });
    facets.forEach(function(item){
      var selected=item.dataset.themeKey===key;
      item.classList.toggle('is-selected',selected);
      item.setAttribute('aria-pressed',String(selected));
      item.setAttribute('aria-label','Explore '+themes[item.dataset.themeKey].year+': '+themes[item.dataset.themeKey].title);
    });
  }
  function scheduleClose(){
    clearCloseTimer();
    closeTimer=setTimeout(function(){
      var focused=document.activeElement;
      if(!pinned&&!card.matches(':hover')&&!facets.includes(focused)&&!card.contains(focused))closeArchive(false);
    },260);
  }
  function toggle(facet){
    if(activeKey===facet.dataset.themeKey&&pinned)closeArchive(false);
    else activate(facet,true);
  }

  facets.forEach(function(facet){
    facet.setAttribute('aria-pressed','false');
    facet.addEventListener('pointerenter',function(){activate(facet,false);});
    facet.addEventListener('pointerleave',scheduleClose);
    facet.addEventListener('focus',function(){activate(facet,false);});
    facet.addEventListener('blur',scheduleClose);
    facet.addEventListener('click',function(){toggle(facet);});
    facet.addEventListener('keydown',function(event){
      if(event.key==='Enter'||event.key===' '){event.preventDefault();toggle(facet);}
      if(event.key==='Escape')closeArchive(false);
    });
  });
  card.addEventListener('pointerenter',clearCloseTimer);
  card.addEventListener('pointerleave',scheduleClose);
  card.addEventListener('focusout',function(){setTimeout(function(){
    if(!pinned&&!card.contains(document.activeElement))scheduleClose();
  },0);});
  closeButton.addEventListener('click',function(){closeArchive(false);});
  document.addEventListener('keydown',function(event){if(event.key==='Escape'&&activeKey)closeArchive(false);});
  document.addEventListener('pointerdown',function(event){
    if(activeKey&&!pinned&&!facets.includes(event.target)&&!card.contains(event.target))closeArchive(false);
  });
})();
