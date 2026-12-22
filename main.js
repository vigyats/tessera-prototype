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
  /* ---- Smooth page enter on load ---- */
  (function pageEnter(){
    var headerEl=document.querySelector('header');
    var mainEl=document.querySelector('main');
    var footerEl=document.querySelector('footer');
    if(headerEl)headerEl.classList.add('page-enter');
    if(mainEl)mainEl.classList.add('page-enter');
    if(footerEl)footerEl.classList.add('page-enter');
    setTimeout(function(){
      if(headerEl)headerEl.classList.remove('page-enter');
      if(mainEl)mainEl.classList.remove('page-enter');
      if(footerEl)footerEl.classList.remove('page-enter');
    },1150);
  })();

  /* ---- Team cards: LinkedIn on card click + Instagram button ---- */
  (function initTeamCards(){
    'use strict';
    if(!document.body.classList.contains('about-page'))return;

    document.querySelectorAll('.team-member').forEach(function(card){
      var linksDiv=card.querySelector('.team-member-links');
      var linkedinLink=linksDiv?linksDiv.querySelector('a[href*="linkedin.com"]'):null;
      var linkedinUrl=linkedinLink?linkedinLink.href:'';
      card.dataset.linkedin=linkedinUrl;

      // Add Instagram button only if data-instagram has a value
      var instagramUrl=card.dataset.instagram;
      if(instagramUrl){
        var instaLink=document.createElement('a');
        instaLink.href=instagramUrl;
        instaLink.className='insta-btn';
        instaLink.target='_blank';
        instaLink.rel='noopener noreferrer';
        instaLink.textContent='Instagram ↗';
        var telLink=linksDiv.querySelector('a[href^="tel"]');
        if(telLink)linksDiv.insertBefore(instaLink,telLink);
        else linksDiv.appendChild(instaLink);
      }

      // Make card clickable to open LinkedIn (ignore clicks on inner links)
      card.addEventListener('click',function(e){
        if(e.target.closest('a,button'))return;
        if(linkedinUrl)window.open(linkedinUrl,'_blank','noopener,noreferrer');
      });

      card.style.cursor='pointer';
    });
  })();
})();

/* Navbar loading overlay: shows a persisting loader, then opens the target page */
(function(){
  'use strict';
  var navLoader=document.getElementById('nav-loader');
  var navLoaderTarget=document.getElementById('nav-loader-target');
  var navToggle=document.querySelector('.site-nav-toggle');
  var primaryNav=document.getElementById('site-navigation');
  var navBusy=false;
  function setNavOpen(open){
    if(!navToggle||!primaryNav)return;
    navToggle.setAttribute('aria-expanded',String(open));
    navToggle.setAttribute('aria-label',open?'Close navigation menu':'Open navigation menu');
    primaryNav.classList.toggle('is-open',open);
  }
  if(navToggle&&primaryNav){
    navToggle.addEventListener('click',function(){
      setNavOpen(navToggle.getAttribute('aria-expanded')!=='true');
    });
    document.addEventListener('keydown',function(event){
      if(event.key==='Escape'&&navToggle.getAttribute('aria-expanded')==='true'){
        setNavOpen(false);
        navToggle.focus();
      }
    });
    document.addEventListener('click',function(event){
      if(event.target instanceof Node&&!navToggle.contains(event.target)&&!primaryNav.contains(event.target)){
        setNavOpen(false);
      }
    });
  }
  function openWithLoader(link){
    if(navBusy)return;
    setNavOpen(false);
    navBusy=true;
    var href=link.getAttribute('href');
    var target=link.getAttribute('data-target')||'_self';
    var label=link.textContent.trim();
    // On local file:// preview, '/' resolves to drive root; fall back to home.html
    var dest = (location.protocol==='file:' && href==='/') ? 'home.html' : href;
    if(navLoaderTarget)navLoaderTarget.textContent=label;
    /* Page exit transition */
    var headerEl=document.querySelector('header');
    var mainEl=document.querySelector('main');
    var footerEl=document.querySelector('footer');
    if(headerEl)headerEl.classList.add('page-exit');
    if(mainEl)mainEl.classList.add('page-exit');
    if(footerEl)footerEl.classList.add('page-exit');
    if(navLoader){navLoader.classList.add('visible');navLoader.removeAttribute('aria-hidden');navLoader.inert=false;}
    setTimeout(function(){
      if(target==='_blank')window.open(dest,'_blank','noopener,noreferrer');
      else location.href=dest;
      if(navLoader){navLoader.classList.remove('visible');navLoader.setAttribute('aria-hidden','true');navLoader.inert=true;}
      navBusy=false;
    },420);
  }
  document.querySelectorAll('.site-nav-list a, .brand.logo-frame').forEach(function(link){
    link.addEventListener('click',function(event){
      event.preventDefault();
      openWithLoader(link);
    });
  });
  document.querySelectorAll('.team-member').forEach(function(card){
    var profile=card.querySelector('a[href*="linkedin.com"]');
    var name=card.querySelector('h4');
    if(profile&&name)profile.setAttribute('aria-label','Open '+name.textContent.trim()+' on LinkedIn');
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
    'theme-03':{
      year:'2026',
      chapter:'MOVING TOWARDS THE GOLDEN ERA',
      title:'Alchemy',
      description:'“Alchemy” looks towards a golden era for Graffiti.',
      archiveUrl:'https://web.archive.org/web/20251213192045/https://graffiti.scit.edu/'
    },
    'theme-04':{
      year:'2025',
      chapter:'LEGACY REVERBERATES',
      title:'Eminence',
      description:'“Eminence: Legacy Reverberates” marked Graffiti’s 25-year journey, celebrating SCIT’s enduring legacy and growth.',
      archiveUrl:'https://web.archive.org/web/20241218044100/https://graffiti.scit.edu/'
    },
    'theme-05':{
      year:'2024',
      chapter:'SHIFTING PARADIGMS',
      title:'Sylvera',
      description:'“Sylvera: Shifting Paradigms” marked SCIT’s journey into its 25th year.',
      archiveUrl:'https://web.archive.org/web/20240414040647/http://graffiti.scit.edu/'
    },
    'theme-01':{
      year:'2023',
      chapter:'A NEW BEGINNING',
      title:'Ab initio',
      description:'After two online editions, Graffiti returned to the Symbiosis Infotech Campus in 2023. SCIT’s recap describes “Ab initio” as a new beginning.',
      archiveUrl:'https://web.archive.org/web/20230127174050/https://graffiti.scit.edu/'
    },
    'theme-02':{
      year:'2020',
      chapter:'SCIT’S 20TH YEAR',
      title:'Venti-Cosmo',
      description:'For SCIT’s 20th year, the edition fused “venti” (twenty) with “cosmo” (the infinite, uncharted) to celebrate the future.',
      archiveUrl:'https://web.archive.org/web/20200812235227/https://graffiti.scit.edu/index.html'
    }
  };
  var activeKey=null,pinned=false,closeTimer=null,activeFacet=null,ignoreNextFocus=null;
  var yearLabel=card.querySelector('.theme-memory-kicker b span');
  var chapter=card.querySelector('.theme-memory-chapter');
  var title=card.querySelector('h2');
  var description=card.querySelector('p');
  var closeButton=card.querySelector('.theme-memory-close');
  var archiveLink=card.querySelector('.theme-memory-archive');

  function clearCloseTimer(){
    clearTimeout(closeTimer);
    closeTimer=null;
  }
  function closeArchive(returnFocus){
    clearCloseTimer();
    var focusTarget=activeFacet;
    activeKey=null;
    pinned=false;
    document.body.classList.remove('archive-active');
    card.hidden=true;
    document.querySelectorAll('.scene-facets--active').forEach(function(svg){svg.classList.remove('scene-facets--active');});
    facets.forEach(function(facet){facet.classList.remove('is-selected');facet.setAttribute('aria-pressed','false');});
    if(returnFocus&&focusTarget){ignoreNextFocus=focusTarget;focusTarget.focus();}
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
    chapter.textContent=theme.chapter;
    title.textContent=theme.title;
    description.textContent=theme.description;
    archiveLink.hidden=false;
    archiveLink.href=theme.archiveUrl;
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
    },850);
  }
  facets.forEach(function(facet){
    facet.setAttribute('aria-pressed','false');
    facet.addEventListener('pointerenter',function(){activate(facet,false);});
    facet.addEventListener('pointerleave',scheduleClose);
    facet.addEventListener('focus',function(){
      if(ignoreNextFocus===facet){ignoreNextFocus=null;return;}
      activate(facet,false);
    });
    facet.addEventListener('blur',scheduleClose);
    facet.addEventListener('click',function(){
      if(activeKey===facet.dataset.themeKey&&pinned)closeArchive(true);
      else activate(facet,true);
    });
    facet.addEventListener('keydown',function(event){
      if(event.key==='Enter'||event.key===' '){event.preventDefault();facet.click();}
      if(event.key==='Escape')closeArchive(true);
    });
  });
  card.addEventListener('pointerenter',clearCloseTimer);
  card.addEventListener('pointerleave',scheduleClose);
  card.addEventListener('focusout',function(){setTimeout(function(){
    if(!pinned&&!card.contains(document.activeElement))scheduleClose();
  },0);  });
  closeButton.addEventListener('click',function(){closeArchive(true);});
  document.addEventListener('keydown',function(event){if(event.key==='Escape'&&activeKey)closeArchive(true);});
  document.addEventListener('pointerdown',function(event){
    if(activeKey&&!pinned&&!facets.includes(event.target)&&!card.contains(event.target))closeArchive(false);
  });
})();

(function initGallery(){
  'use strict';
  var grid=document.getElementById('gallery-grid');
  var lightbox=document.getElementById('gallery-lightbox');
  if(!grid||!lightbox)return;

  var cdnBase='https://cdn.jsdelivr.net/gh/scitgraffiti/graffiti26_assets@main/gallery/';
  var rawBase='https://raw.githubusercontent.com/scitgraffiti/graffiti26_assets/main/gallery/';
  var files=[];
  for(var first=1;first<=6;first++)files.push(first+'.jpg');
  files.push('10.jpg','11.jpg','12.JPG','13.jpg');
  for(var number=17;number<=53;number++){
    var upperCaseExtension=(number===17||number===21||number===23||(number>=24&&number<=38)||(number>=40&&number<=53));
    files.push(number+(upperCaseExtension?'.JPG':'.jpg'));
  }

  var photos=files.map(function(file,index){
    return {file:file,label:'Graffiti 2026 moment '+(index+1)};
  });
  var count=document.getElementById('gallery-count');
  var viewerImage=document.getElementById('gallery-viewer-image');
  var viewerCount=document.getElementById('gallery-viewer-count');
  var viewerTitle=document.getElementById('gallery-viewer-title');
  var closeButton=document.getElementById('gallery-viewer-close');
  var previousButton=document.getElementById('gallery-previous');
  var nextButton=document.getElementById('gallery-next');
  var downloadButton=document.getElementById('gallery-download');
  var downloadStatus=document.getElementById('gallery-download-status');
  var viewerStage=document.getElementById('gallery-viewer-stage');
  var activeIndex=0;
  var returnFocus=null;
  var previousOverflow='';

  function imageUrl(file,useRaw){
    return (useRaw?rawBase:cdnBase)+file;
  }
  function setPhoto(index){
    activeIndex=(index+photos.length)%photos.length;
    var photo=photos[activeIndex];
    viewerImage.dataset.rawFallback='false';
    viewerImage.src=imageUrl(photo.file,false);
    viewerImage.alt=photo.label;
    viewerCount.textContent=String(activeIndex+1).padStart(2,'0')+' / '+String(photos.length).padStart(2,'0');
    viewerTitle.textContent='MOMENT '+String(activeIndex+1).padStart(2,'0');
    downloadStatus.textContent='';
    [activeIndex-1,activeIndex+1].forEach(function(neighbor){
      var preload=new Image();
      preload.src=imageUrl(photos[(neighbor+photos.length)%photos.length].file,false);
    });
  }
  function openPhoto(index,trigger){
    returnFocus=trigger;
    previousOverflow=document.body.style.overflow;
    document.body.classList.add('gallery-viewer-open');
    document.body.style.overflow='hidden';
    setPhoto(index);
    lightbox.showModal();
    closeButton.focus();
  }
  function movePhoto(amount){
    setPhoto(activeIndex+amount);
  }
  function appendRawFallback(){
    downloadStatus.textContent='Download failed. ';
    var link=document.createElement('a');
    link.href=imageUrl(photos[activeIndex].file,true);
    link.target='_blank';
    link.rel='noopener noreferrer';
    link.textContent='Open original';
    downloadStatus.appendChild(link);
  }

  photos.forEach(function(photo,index){
    var figure=document.createElement('figure');
    figure.className='gallery-card';
    var button=document.createElement('button');
    button.className='gallery-card-trigger';
    button.type='button';
    button.setAttribute('aria-label','View '+photo.label);
    var image=document.createElement('img');
    image.src=imageUrl(photo.file,false);
    image.alt=photo.label;
    image.loading=index<8?'eager':'lazy';
    image.decoding='async';
    image.onerror=function(){
      if(image.dataset.rawFallback!=='true'){
        image.dataset.rawFallback='true';
        image.src=imageUrl(photo.file,true);
        return;
      }
      figure.classList.add('gallery-card--unavailable');
      image.alt=photo.label+' unavailable';
    };
    var overlay=document.createElement('span');
    overlay.className='gallery-card-overlay';
    overlay.setAttribute('aria-hidden','true');
    var label=document.createElement('span');
    label.textContent='MOMENT '+String(index+1).padStart(2,'0');
    var action=document.createElement('span');
    action.textContent='OPEN FRAME';
    overlay.appendChild(label);
    overlay.appendChild(action);
    button.appendChild(image);
    button.appendChild(overlay);
    button.addEventListener('click',function(){openPhoto(index,button);});
    figure.appendChild(button);
    grid.appendChild(figure);
  });
  if(count)count.textContent=photos.length+' PHOTOGRAPHS';

  /* ---- Optimized loading: wait only for first visible batch, then lazy-load rest ---- */
  (function initGalleryLoader(){
    'use strict';
    var navLoader=document.getElementById('nav-loader');
    var navLoaderTarget=document.getElementById('nav-loader-target');
    var allImages=Array.from(grid.querySelectorAll('img'));
    var eagerCount=8; // images visible in initial viewport (4-col grid ~2 rows)
    var loaded=0;
    var counted={};
    var timer=null;

    if(navLoader&&navLoaderTarget){
      navLoaderTarget.textContent='GALLERY';
      navLoader.classList.add('visible');
      navLoader.removeAttribute('aria-hidden');
    }

    function finishLoading(){
      if(timer){clearTimeout(timer);timer=null;}
      document.body.classList.remove('gallery-loading');
      if(navLoader){
        navLoader.classList.remove('visible');
        navLoader.setAttribute('aria-hidden','true');
      }
    }

    function markLoaded(img){
      if(counted[img.src])return;
      counted[img.src]=true;
      img.classList.add('loaded');
      loaded++;
      if(loaded>=eagerCount){
        finishLoading();
      }
    }

    function setupLazyObserver(){
      var observer=new IntersectionObserver(function(entries){
        entries.forEach(function(entry){
          if(entry.isIntersecting){
            var img=entry.target;
            observer.unobserve(img);
            img.classList.add('loading');
            if(img.complete){img.classList.add('loaded');}
            else{
              img.addEventListener('load',function(){img.classList.add('loaded');}, {once:true});
              img.addEventListener('error',function(){img.classList.add('loaded');}, {once:true});
            }
          }
        });
      },{rootMargin:'200px 0px'});
      allImages.forEach(function(img,i){
        if(i>=eagerCount)observer.observe(img);
      });
    }

    allImages.forEach(function(img,i){
      img.classList.add('loading');
      if(i<eagerCount){
        if(img.complete){markLoaded(img);}
        else{
          img.addEventListener('load',function(){markLoaded(img);}, {once:true});
          img.addEventListener('error',function(){markLoaded(img);}, {once:true});
        }
      }
    });

    // Max 5 second wait for eager images, then show gallery anyway
    timer=setTimeout(finishLoading,5000);

    // Lazy-load remaining images as they come into view
    setupLazyObserver();
  })();

  viewerImage.onerror=function(){
    if(viewerImage.dataset.rawFallback!=='true'){
      viewerImage.dataset.rawFallback='true';
      viewerImage.src=imageUrl(photos[activeIndex].file,true);
      return;
    }
    downloadStatus.textContent='This photo could not be loaded. Try the next or previous frame.';
  };
  closeButton.addEventListener('click',function(){lightbox.close();});
  previousButton.addEventListener('click',function(){movePhoto(-1);});
  nextButton.addEventListener('click',function(){movePhoto(1);});
  lightbox.addEventListener('click',function(event){
    if(event.target===lightbox)lightbox.close();
  });
  lightbox.addEventListener('close',function(){
    document.body.classList.remove('gallery-viewer-open');
    document.body.style.overflow=previousOverflow;
    viewerImage.removeAttribute('src');
    if(returnFocus&&returnFocus.isConnected)returnFocus.focus();
  });
  document.addEventListener('keydown',function(event){
    if(!lightbox.open)return;
    if(event.key==='ArrowLeft'){event.preventDefault();movePhoto(-1);}
    if(event.key==='ArrowRight'){event.preventDefault();movePhoto(1);}
  });

  var swipeStart=null;
  viewerStage.addEventListener('pointerdown',function(event){
    if(event.target.closest('button'))return;
    swipeStart=event.clientX;
  });
  viewerStage.addEventListener('pointerup',function(event){
    if(swipeStart===null)return;
    var distance=event.clientX-swipeStart;
    swipeStart=null;
    if(Math.abs(distance)>55)movePhoto(distance>0?-1:1);
  });
  viewerStage.addEventListener('pointercancel',function(){swipeStart=null;});

  downloadButton.addEventListener('click',async function(){
    var photo=photos[activeIndex];
    downloadButton.disabled=true;
    downloadButton.lastChild.textContent=' PREPARING';
    downloadStatus.textContent='';
    try{
      var response=null;
      try{response=await fetch(imageUrl(photo.file,false));}catch(primaryError){}
      if(!response||!response.ok)response=await fetch(imageUrl(photo.file,true));
      if(!response.ok)throw new Error('Image request failed with status '+response.status);
      var blob=await response.blob();
      var objectUrl=URL.createObjectURL(blob);
      var link=document.createElement('a');
      link.href=objectUrl;
      link.download='graffiti-2026-moment-'+String(activeIndex+1).padStart(2,'0')+'.'+photo.file.split('.').pop().toLowerCase();
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(function(){URL.revokeObjectURL(objectUrl);},1000);
      downloadStatus.textContent='Your photo download has started.';
    }catch(error){
      console.error('Gallery photo download failed:',error);
      appendRawFallback();
    }finally{
      downloadButton.disabled=false;
      downloadButton.lastChild.textContent=' DOWNLOAD PHOTO';
    }
  });
})();

(function initStarscape(){
  'use strict';
  if(!document.body.classList.contains('gallery-page'))return;
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;

  var container=document.querySelector('.starscape');
  if(!container)return;

  function random(min,max){return Math.random()*(max-min)+min;}

  var starCount=70;
  var shootingCount=6;

  for(var i=0;i<starCount;i++){
    var star=document.createElement('div');
    star.className='star';
    var size=random(1,3);
    star.style.width=size+'px';
    star.style.height=size+'px';
    star.style.left=random(0,100)+'%';
    star.style.top=random(0,100)+'%';
    star.style.animationDuration=random(2,6)+'s';
    star.style.animationDelay=random(0,10)+'s';
    star.style.opacity=random(0.3,1);
    container.appendChild(star);
  }

  for(var i=0;i<shootingCount;i++){
    var shooter=document.createElement('div');
    shooter.className='shooting-star';
    var startX=random(-10,25);
    var startY=random(-10,35);
    var endX=random(75,135);
    var endY=random(55,115);
    shooter.style.left=startX+'%';
    shooter.style.top=startY+'%';
    shooter.style.width=random(70,150)+'px';
    shooter.style.setProperty('--sx',endX+'%');
    shooter.style.setProperty('--sy',endY+'%');
    shooter.style.animationDuration=random(5,10)+'s';
    shooter.style.animationDelay=random(0,15)+'s';
    container.appendChild(shooter);
  }
})();
