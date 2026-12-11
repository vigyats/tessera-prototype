(() => {
  'use strict';

  const matchFaces=[
    {symbol:'◆',facet:'facet-teal',name:'teal'},
    {symbol:'✦',facet:'facet-gold',name:'gold'},
    {symbol:'◈',facet:'facet-red',name:'coral'},
    {symbol:'⬟',facet:'facet-cream',name:'cream'},
    {symbol:'✧',facet:'facet-blue',name:'blue'},
    {symbol:'❖',facet:'facet-violet',name:'violet'},
    {symbol:'✹',facet:'facet-rose',name:'rose'},
    {symbol:'◇',facet:'facet-mint',name:'mint'}
  ];

  const matchBoard=document.getElementById('match-board');
  const matchTime=document.getElementById('match-time');
  const matchMovesLabel=document.getElementById('match-moves');
  const matchPairsLabel=document.getElementById('match-pairs');
  const matchStart=document.getElementById('match-start');
  const matchFeedback=document.getElementById('match-feedback');
  const resultDialog=document.getElementById('match-result-dialog');
  const resultTitle=document.getElementById('match-result-title');
  const resultCopy=document.getElementById('match-result-copy');
  const resultTime=document.getElementById('match-result-time');
  const resultScore=document.getElementById('match-result-score');
  const resultDownload=document.getElementById('match-result-download');
  const resultClose=document.getElementById('match-result-close');
  const resultDownloadStatus=document.getElementById('match-result-download-status');
  let finalResult={won:false,elapsed:0,score:0,moves:0,pairs:0};
  let matchTiles=[];
  let matchRevealed=[];
  let matchFound=new Set();
  let matchMoves=0;
  let matchRemaining=60;
  let matchActive=false;
  let matchLocked=false;
  let matchEnd=0;
  let matchInterval=null;
  let mismatchTimeout=null;

  function shuffle(items){
    for(let i=items.length-1;i>0;i--){
      const j=Math.floor(Math.random()*(i+1));
      [items[i],items[j]]=[items[j],items[i]];
    }
    return items;
  }
  function makeMatchTiles(){
    matchTiles=shuffle(matchFaces.flatMap((face,pair)=>[
      {pair,face},{pair,face}
    ]));
  }
  function renderMatchBoard(){
    matchBoard.replaceChildren();
    matchTiles.forEach((tile,index)=>{
      const button=document.createElement('button');
      const isVisible=matchRevealed.includes(index)||matchFound.has(index);
      button.type='button';
      button.className='match-tile'+(isVisible?' is-open '+tile.face.facet:'')+
        (matchFound.has(index)?' is-matched':'');
      button.disabled=!matchActive||matchLocked||matchFound.has(index)||matchRevealed.includes(index);
      button.textContent=isVisible?tile.face.symbol:'✧';
      button.setAttribute('aria-label',isVisible?tile.face.name+' tessera facet':'Hidden tessera facet');
      button.addEventListener('click',()=>revealMatchTile(index));
      matchBoard.append(button);
    });
  }
  function updateMatchStats(){
    matchTime.textContent=String(matchRemaining);
    matchMovesLabel.textContent=String(matchMoves);
    matchPairsLabel.textContent=matchFound.size/2+'/8';
  }
  function formatMatchTime(seconds){
    return String(Math.floor(seconds/60)).padStart(2,'0')+':'+
      String(seconds%60).padStart(2,'0');
  }
  function showMatchResult(won,elapsed,score){
    finalResult={won,elapsed,score,moves:matchMoves,pairs:matchFound.size/2};
    resultTitle.textContent=won?'Mosaic complete!':'Time is up';
    resultCopy.textContent=(won
      ?'All pairs found in '+formatMatchTime(elapsed)+'.'
      :'You found '+finalResult.pairs+' of 8 pairs before time ran out.')+
      " The game isn't over yet. See you at Graffiti!";
    resultTime.textContent=formatMatchTime(elapsed);
    resultScore.textContent=score.toLocaleString();
    resultDownloadStatus.textContent='';
    resultDialog.showModal();
  }
  function downloadResultCard(){
    const canvas=document.createElement('canvas');
    canvas.width=1080;
    canvas.height=1350;
    const context=canvas.getContext('2d');
    if(!context){
      resultDownloadStatus.textContent='Your browser could not create the result card.';
      return;
    }

    const background=context.createLinearGradient(0,0,1080,1350);
    background.addColorStop(0,'#07151a');
    background.addColorStop(.55,'#101825');
    background.addColorStop(1,'#080b12');
    context.fillStyle=background;
    context.fillRect(0,0,canvas.width,canvas.height);

    context.strokeStyle='rgba(125,211,255,.28)';
    context.lineWidth=2;
    context.strokeRect(54,54,972,1242);
    context.textAlign='center';
    context.fillStyle='#8fd7d0';
    context.font='600 25px Arial, sans-serif';
    context.fillText('GRAFFITI 2027',540,160);

    const facetColors=['#35c8bd','#e8b44e','#ed6256','#f0e2bb','#57a7d8','#a78bfa','#e87991','#8acb94'];
    facetColors.forEach((color,index)=>{
      const angle=Math.PI*2*index/facetColors.length;
      context.save();
      context.translate(540+Math.cos(angle)*68,300+Math.sin(angle)*68);
      context.rotate(Math.PI/4);
      context.fillStyle=color;
      context.fillRect(-18,-18,36,36);
      context.restore();
    });

    context.fillStyle='#eef2f8';
    context.font='700 54px Arial, sans-serif';
    context.fillText('TESSERA MATCH',540,465);
    context.fillStyle=finalResult.won?'#d9b96a':'#ed8c78';
    context.font='600 23px Arial, sans-serif';
    context.fillText(finalResult.won?'MOSAIC COMPLETE':'TIME IS UP',540,535);

    context.strokeStyle='rgba(148,178,230,.22)';
    context.beginPath();
    context.moveTo(190,600);
    context.lineTo(890,600);
    context.stroke();
    context.fillStyle='#8b93a7';
    context.font='600 20px Arial, sans-serif';
    context.fillText('TIME',335,680);
    context.fillText('SCORE',745,680);
    context.fillStyle='#eef2f8';
    context.font='700 64px Arial, sans-serif';
    context.fillText(formatMatchTime(finalResult.elapsed),335,775);
    context.fillText(finalResult.score.toLocaleString(),745,775);
    context.fillStyle='#8b93a7';
    context.font='400 22px Arial, sans-serif';
    context.fillText(finalResult.moves+' MOVES  ·  '+finalResult.pairs+' / 8 PAIRS',540,895);
    context.fillStyle='#d9b96a';
    context.font='600 19px Arial, sans-serif';
    context.fillText('EVERY PIECE SHAPES THE PICTURE',540,1190);

    if(typeof canvas.toBlob!=='function'){
      resultDownloadStatus.textContent='PNG download is not supported in this browser.';
      return;
    }
    canvas.toBlob(function(blob){
      if(!blob){
        resultDownloadStatus.textContent='The result card could not be generated.';
        return;
      }
      const url=URL.createObjectURL(blob);
      const link=document.createElement('a');
      link.href=url;
      link.download='tessera-match-result.png';
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(()=>URL.revokeObjectURL(url),1000);
      resultDownloadStatus.textContent='Result card downloaded as PNG.';
    },'image/png');
  }
  function finishMatch(won){
    matchActive=false;
    matchLocked=false;
    clearInterval(matchInterval);
    clearTimeout(mismatchTimeout);
    matchStart.disabled=false;
    matchStart.textContent='Play again';
    renderMatchBoard();
    const elapsed=60-matchRemaining;
    const score=won?Math.max(100,1000-Math.max(0,matchMoves-8)*30-elapsed*5):0;
    if(!won){
      matchFeedback.textContent='Time! Reset the tiles and try another run.';
    }else{
      matchFeedback.textContent='Mosaic complete · '+score.toLocaleString()+' points!';
    }
    showMatchResult(won,elapsed,score);
  }
  function revealMatchTile(index){
    if(!matchActive||matchLocked||matchRevealed.includes(index)||matchFound.has(index))return;
    matchRevealed.push(index);
    if(matchRevealed.length===2){
      matchMoves++;
      updateMatchStats();
      const [first,second]=matchRevealed;
      if(matchTiles[first].pair===matchTiles[second].pair){
        matchFound.add(first);
        matchFound.add(second);
        matchRevealed=[];
        matchFeedback.textContent='A match! Keep the mosaic growing.';
        if(matchFound.size===matchTiles.length){
          matchRemaining=Math.max(0,Math.ceil((matchEnd-Date.now())/1000));
          updateMatchStats();
          renderMatchBoard();
          finishMatch(true);
          return;
        }
      }else{
        matchLocked=true;
        matchFeedback.textContent='Not a pair. Remember those facets.';
        mismatchTimeout=setTimeout(()=>{
          matchRevealed=[];
          matchLocked=false;
          if(matchActive)renderMatchBoard();
        },650);
      }
    }
    renderMatchBoard();
  }
  function startMatch(){
    clearInterval(matchInterval);
    clearTimeout(mismatchTimeout);
    matchMoves=0;
    matchRemaining=60;
    matchFound=new Set();
    matchRevealed=[];
    matchLocked=false;
    matchActive=true;
    matchEnd=Date.now()+60000;
    makeMatchTiles();
    matchStart.disabled=true;
    matchStart.textContent='Find the pairs';
    matchFeedback.textContent='Flip two facets and find their match.';
    updateMatchStats();
    renderMatchBoard();
    matchInterval=setInterval(()=>{
      matchRemaining=Math.max(0,Math.ceil((matchEnd-Date.now())/1000));
      updateMatchStats();
      if(matchRemaining<=0)finishMatch(false);
    },250);
  }
  resultDownload.addEventListener('click',downloadResultCard);
  resultClose.addEventListener('click',()=>resultDialog.close());
  matchStart.addEventListener('click',startMatch);
  makeMatchTiles();
  renderMatchBoard();
  updateMatchStats();
})();

(function initEventsPage(){
  'use strict';
  if(!document.body.classList.contains('events-page'))return;

  /* ---- Launch countdown · 09 Jan 2027 ---- */
  var countdownWrap=document.getElementById('festival-countdown');
  if(countdownWrap){
    var cdDays=document.getElementById('cd-days');
    var cdHours=document.getElementById('cd-hours');
    var cdMins=document.getElementById('cd-mins');
    var cdSecs=document.getElementById('cd-secs');
    var festivalDate=new Date('2027-01-09T09:00:00').getTime();
    function pad(n){return String(n).padStart(2,'0');}
    function updateCountdown(){
      var diff=festivalDate-Date.now();
      if(diff<=0){
        countdownWrap.innerHTML='<div class="launch-unit" style="min-width:auto;padding:14px 22px"><b style="animation:none">LAUNCHED</b><small>WE ARE LIVE</small></div>';
        return;
      }
      cdDays.textContent=pad(Math.floor(diff/86400000));
      cdHours.textContent=pad(Math.floor(diff%86400000/3600000));
      cdMins.textContent=pad(Math.floor(diff%3600000/60000));
      cdSecs.textContent=pad(Math.floor(diff%60000/1000));
    }
    updateCountdown();
    setInterval(updateCountdown,1000);
  }

  /* ---- Event category filters ---- */
  var filterBtns=Array.from(document.querySelectorAll('.filter-btn'));
  var eventCards=Array.from(document.querySelectorAll('.event-card[data-category]'));
  eventCards.forEach(function(card){
    var registerLink=card.querySelector('.event-join-btn');
    if(!registerLink)return;
    card.addEventListener('click',function(event){
      if(event.target.closest('a,button'))return;
      registerLink.click();
    });
  });
  if(!filterBtns.length||!eventCards.length)return;

  filterBtns.forEach(function(btn){
    btn.addEventListener('click',function(){
      filterBtns.forEach(function(b){b.classList.remove('filter-active');});
      btn.classList.add('filter-active');
      var cat=btn.dataset.filter;
      eventCards.forEach(function(card){
        if(cat==='all'||card.dataset.category===cat){
          card.classList.remove('filter-hidden');
          card.classList.add('filter-show');
          setTimeout(function(){card.classList.remove('filter-show');},500);
        }else{
          card.classList.add('filter-hidden');
          card.classList.remove('filter-show');
        }
      });
    });
  });
})();

(function initOrbitSpinner(){
 const trigger=document.getElementById('orbit-spin-trigger');
 if(!trigger)return;

 const items=Array.from(document.querySelectorAll('.orbit-item'));
 const prefersReducedMotion=window.matchMedia('(prefers-reduced-motion: reduce)');
 let frame=0;

 trigger.addEventListener('click',function(){
   if(prefersReducedMotion.matches)return;

   const animations=items.flatMap(function(item){
     return item.getAnimations().filter(function(animation){
       return animation.animationName==='orbit-spin';
     });
   });
   if(!animations.length)return;

   if(frame)cancelAnimationFrame(frame);
   const startRate=Math.max(1,animations[0].playbackRate);
   const peakRate=Math.max(60,startRate);
   const startedAt=performance.now();
   const acceleration=180;
   const coast=3200;

   function updateSpin(now){
     const elapsed=now-startedAt;
     let rate;
     if(elapsed<acceleration){
       const progress=elapsed/acceleration;
       const eased=progress*progress*(3-2*progress);
       rate=startRate+(peakRate-startRate)*eased;
     }else{
       const progress=Math.min(1,(elapsed-acceleration)/coast);
       rate=1+(peakRate-1)*Math.pow(1-progress,1.6);
     }

     animations.forEach(function(animation){animation.playbackRate=rate;});
     if(elapsed<acceleration+coast){
       frame=requestAnimationFrame(updateSpin);
     }else{
       animations.forEach(function(animation){animation.playbackRate=1;});
       frame=0;
     }
   }

   frame=requestAnimationFrame(updateSpin);
 });
})();

(function initEventOrbitNavigation(){
 const links=Array.from(document.querySelectorAll('.orbit-logo[href^="#event-"]'));
 if(!links.length)return;

 const allEventsFilter=document.querySelector('.filter-btn[data-filter="all"]');
 const prefersReducedMotion=window.matchMedia('(prefers-reduced-motion: reduce)');
 let highlightedCard=null;
 let highlightTimer=0;

 links.forEach(function(link){
   link.addEventListener('click',function(event){
     const target=document.getElementById(link.hash.slice(1));
     if(!target)return;
     event.preventDefault();

     if(target.classList.contains('filter-hidden')&&allEventsFilter){
       allEventsFilter.click();
     }

     requestAnimationFrame(function(){
       target.scrollIntoView({
         behavior:prefersReducedMotion.matches?'auto':'smooth',
         block:'center'
       });
       if(highlightedCard)highlightedCard.classList.remove('is-orbit-highlight');
       if(highlightTimer)clearTimeout(highlightTimer);
       target.classList.add('is-orbit-highlight');
       highlightedCard=target;
       highlightTimer=setTimeout(function(){
         target.classList.remove('is-orbit-highlight');
         highlightedCard=null;
         highlightTimer=0;
       },2700);
     });
   });
 });
})();

(function initGlitchRegistrationDialog(){
  'use strict';
  const trigger=document.getElementById('glitch-register-open');
  const dialog=document.getElementById('glitch-register-dialog');
  const closeButton=document.getElementById('glitch-register-close');
  if(!trigger||!dialog||!closeButton)return;

  trigger.addEventListener('click',function(){dialog.showModal();});
  closeButton.addEventListener('click',function(){dialog.close();});
  dialog.addEventListener('click',function(event){
    if(event.target===dialog)dialog.close();
  });
})();

(function initMiniGames(){
  'use strict';
  const launcher=document.getElementById('mini-games-open');
  const dialog=document.getElementById('mini-games-dialog');
  if(!launcher||!dialog)return;

  const closeButton=document.getElementById('mini-games-close');
  const menu=document.getElementById('mini-games-menu');
  const panels=Array.from(document.querySelectorAll('.mini-game-panel'));
  const choices=Array.from(document.querySelectorAll('[data-mini-game]'));
  const backButtons=Array.from(document.querySelectorAll('[data-mini-back]'));
  const gameResult=document.getElementById('mini-game-result');
  const gameResultTitle=document.getElementById('mini-game-result-title');
  const gameResultScore=document.getElementById('mini-game-result-score');
  const gameResultFeedback=document.getElementById('mini-game-result-feedback');
  const gameResultDownload=document.getElementById('mini-game-result-download');
  const gameResultAgain=document.getElementById('mini-game-result-again');
  const gameResultClose=document.getElementById('mini-game-result-close');
  let currentGame='';
  let finalGameResult=null;

  const dartBoard=document.getElementById('dart-board');
  const dartAimLine=document.getElementById('dart-aim-line');
  const dartAimMarker=document.getElementById('dart-aim-marker');
  const dartProjectile=document.getElementById('dart-projectile');
  const dartImpactLayer=document.getElementById('dart-impact-layer');
  const dartScoreLabel=document.getElementById('dart-score');
  const dartStatus=document.getElementById('dart-status');
  const dartReset=document.getElementById('dart-reset');
  const dartPowerMeter=document.querySelector('.dart-power');
  const dartPowerFill=document.getElementById('dart-power-fill');
  const dartPowerLabel=document.getElementById('dart-power-label');
  let dartScore=0;
  let dartsLeft=3;
  let dartAiming=false;
  let dartPointerId=-1;
  let dartSwipeStartedAt=0;
  let dartSwipeDistance=0;
  let dartLastPointer={x:0,y:0};
  let dartThrowAnimating=false;
  let dartAnimationTimer=null;
  let dartKeyboardAim={x:.65,y:.68};

  const moleGrid=document.getElementById('mole-grid');
  const moleScoreLabel=document.getElementById('mole-score');
  const moleStatus=document.getElementById('mole-status');
  const moleStart=document.getElementById('mole-start');
  const moleTimeLabel=document.getElementById('mole-time');
  const moleClock=document.getElementById('mole-clock');
  const moleClockFill=document.getElementById('mole-clock-fill');
  const moleHoles=[];
  let moleScore=0;
  let moleRemaining=20;
  let activeMole=-1;
  let activeTargetType='mole';
  let moleRunning=false;
  let moleTimer=null;
  let moleSpawnTimer=null;

  const skyCanvas=document.getElementById('sky-canvas');
  const skyContext=skyCanvas.getContext('2d');
  const skyStart=document.getElementById('sky-start');
  const skyFlapButton=document.getElementById('sky-flap');
  const skyScoreLabel=document.getElementById('sky-score');
  const skyStatus=document.getElementById('sky-status');
  const skyHint=document.querySelector('.sky-hint');
  let skyWidth=skyCanvas.width;
  let skyHeight=skyCanvas.height;
  let skyPlayerX=skyWidth*.22;
  let skyPlayerY=skyHeight/2;
  let skyVelocity=0;
  let skyObstacles=[];
  let skyFrames=0;
  let skyScore=0;
  let skyRunning=false;
  let skyWaitingForFlap=false;
  let skyFrame=0;

  function showGameResult(game,score,details){
    finalGameResult={game:game,score:score,details:details,completedAt:new Date()};
    gameResultTitle.textContent=game+' complete';
    gameResultScore.textContent=score;
    gameResultFeedback.textContent="The game isn't over yet. See you at Graffiti!";
    gameResult.classList.toggle('is-sky-result',game==='Sky Hop');
    gameResult.hidden=false;
    gameResultAgain.focus();
  }
  function downloadScoreImage(){
    if(!finalGameResult)return;
    const canvas=document.createElement('canvas');
    canvas.width=1200;
    canvas.height=675;
    const context=canvas.getContext('2d');
    if(!context){
      gameResultFeedback.textContent='This browser could not create the score image.';
      return;
    }
    const accent=finalGameResult.game==='Sky Hop'?'#39f1ff':finalGameResult.game==='Dart Toss'?'#ff5968':'#8de46d';
    const background=context.createLinearGradient(0,0,1200,675);
    background.addColorStop(0,'#07101f');
    background.addColorStop(.55,'#101d37');
    background.addColorStop(1,'#21102e');
    context.fillStyle=background;
    context.fillRect(0,0,1200,675);
    context.globalAlpha=.16;
    context.strokeStyle=accent;
    context.lineWidth=1;
    for(let x=0;x<=1200;x+=48){
      context.beginPath();
      context.moveTo(x,0);
      context.lineTo(x,675);
      context.stroke();
    }
    for(let y=0;y<=675;y+=48){
      context.beginPath();
      context.moveTo(0,y);
      context.lineTo(1200,y);
      context.stroke();
    }
    context.globalAlpha=1;
    context.strokeStyle=accent;
    context.lineWidth=3;
    context.strokeRect(42,42,1116,591);
    context.fillStyle=accent;
    context.font='700 27px Arial, sans-serif';
    context.fillText('GRAFFITI ARCADE  /  SCORE CARD',88,112);
    context.fillStyle='#f4f7ff';
    context.font='700 56px Arial, sans-serif';
    context.fillText(finalGameResult.game.toUpperCase(),88,205);
    context.fillStyle='#9fb1ce';
    context.font='700 23px Arial, sans-serif';
    context.fillText('FINAL SCORE',90,286);
    context.fillStyle=accent;
    context.font='700 88px Arial, sans-serif';
    context.shadowColor=accent;
    context.shadowBlur=18;
    context.fillText(finalGameResult.score,86,390);
    context.shadowBlur=0;
    context.fillStyle='#d5deef';
    context.font='400 25px Arial, sans-serif';
    if(finalGameResult.details)context.fillText(finalGameResult.details,90,474);
    context.fillStyle='#8c9bb4';
    context.font='400 20px Arial, sans-serif';
    context.fillText('Completed '+finalGameResult.completedAt.toLocaleString(),90,565);
    context.fillStyle=accent;
    context.fillRect(88,510,330,3);
    canvas.toBlob(function(blob){
      if(!blob){
        gameResultFeedback.textContent='The score image could not be created. Please try again.';
        return;
      }
      const downloadUrl=URL.createObjectURL(blob);
      const link=document.createElement('a');
      link.href=downloadUrl;
      link.download='graffiti-'+finalGameResult.game.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')+'-score.png';
      document.body.appendChild(link);
      link.click();
      link.remove();
      gameResultFeedback.textContent='Score image downloaded.';
      setTimeout(function(){URL.revokeObjectURL(downloadUrl);},1000);
    },'image/png');
  }
  function clearDartAim(){
    dartAimLine.classList.remove('is-visible');
    dartAimMarker.classList.remove('is-visible');
    dartProjectile.style.left='';
    dartProjectile.style.top='';
    dartProjectile.style.transform='';
    dartProjectile.classList.remove('is-throwing');
    dartBoard.classList.remove('is-aiming');
  }
  function resetDarts(){
    clearTimeout(dartAnimationTimer);
    dartAnimationTimer=null;
    dartThrowAnimating=false;
    dartScore=0;
    dartsLeft=3;
    dartAiming=false;
    dartPointerId=-1;
    dartKeyboardAim={x:.65,y:.68};
    dartScoreLabel.textContent='0';
    dartStatus.textContent='Darts left: 3. Grab the dart and flick to throw.';
    dartPowerFill.style.width='0%';
    dartPowerMeter.setAttribute('aria-valuenow','0');
    dartPowerMeter.setAttribute('aria-valuetext','Ready to throw');
    dartPowerLabel.textContent='Ready to throw';
    clearDartAim();
    while(dartImpactLayer.firstChild)dartImpactLayer.removeChild(dartImpactLayer.firstChild);
    dartBoard.disabled=false;
  }
  function dartBoardPoint(event){
    const bounds=dartBoard.getBoundingClientRect();
    return {
      x:(event.clientX-bounds.left)/bounds.width,
      y:(event.clientY-bounds.top)/bounds.height
    };
  }
  function getDartSwipeSpeed(){
    const bounds=dartBoard.getBoundingClientRect();
    const boardSize=(bounds.width+bounds.height)/2;
    const elapsed=Math.max(80,performance.now()-dartSwipeStartedAt);
    return dartSwipeDistance/boardSize/(elapsed/1000);
  }
  function updateDartPower(speed){
    const value=Math.round(Math.max(0,Math.min(100,speed/3*100)));
    const label=speed<1.15?'Too soft':speed>2.45?'Too fast':speed<1.45?'Build a little more speed':'Good flick';
    dartPowerFill.style.width=value+'%';
    dartPowerMeter.setAttribute('aria-valuenow',String(value));
    dartPowerMeter.setAttribute('aria-valuetext',label);
    dartPowerLabel.textContent=label;
  }
  function getDartLanding(point,speed,addDrift){
    const speedError=1.8-speed;
    const powerShift=Math.max(-.12,Math.min(.12,speedError*.055));
    const spread=.055+Math.min(1.5,Math.abs(speedError))*.025;
    const driftX=addDrift?(Math.random()-.5)*spread*2:0;
    const driftY=addDrift?(Math.random()-.5)*spread*2:0;
    return {
      x:Math.max(0,Math.min(1,point.x+driftX)),
      y:Math.max(0,Math.min(1,point.y+powerShift+driftY))
    };
  }
  function showDartAim(point){
    dartAimMarker.style.left=(Math.max(0,Math.min(1,point.x))*100)+'%';
    dartAimMarker.style.top=(Math.max(0,Math.min(1,point.y))*100)+'%';
    dartAimMarker.classList.add('is-visible');
    const bounds=dartBoard.getBoundingClientRect();
    const dx=(point.x-.5)*bounds.width;
    const dy=(point.y-.83)*bounds.height;
    const angle=Math.atan2(dy,dx)*180/Math.PI;
    dartAimLine.style.width=Math.hypot(dx,dy)+'px';
    dartAimLine.style.transform='rotate('+angle+'deg)';
    dartAimLine.classList.add('is-visible');
  }
  function getDartResult(point){
    const dx=(point.x-.5)*2;
    const dy=(point.y-.5)*2;
    const radius=Math.hypot(dx,dy);
    if(radius>.96)return {points:0,label:'Miss'};
    if(radius<=.035)return {points:50,label:'Bullseye'};
    if(radius<=.075)return {points:25,label:'Outer bull'};
    const sectors=[20,1,18,4,13,6,10,15,2,17,3,19,7,16,8,11,14,9,12,5];
    const degrees=(Math.atan2(dy,dx)*180/Math.PI+450)%360;
    const sector=sectors[Math.floor((degrees+9)/18)%20];
    const multiplier=radius>=.55&&radius<=.61?3:radius>=.84&&radius<=.9?2:1;
    return {points:sector*multiplier,label:multiplier===1?'Single '+sector:sector+' × '+multiplier};
  }
  function throwDart(aimPoint,speed){
    if(dartsLeft<=0||dartThrowAnimating)return;
    const point=getDartLanding(aimPoint,speed,true);
    const result=getDartResult(point);
    dartScore+=result.points;
    dartsLeft--;
    dartScoreLabel.textContent=String(dartScore);
    updateDartPower(speed);
    dartStatus.textContent=dartsLeft
      ?result.label+' · +'+result.points+' points · Darts left: '+dartsLeft
      :'Round complete · '+dartScore+' points from 3 darts.';
    const bounds=dartBoard.getBoundingClientRect();
    const dx=(point.x-.5)*bounds.width;
    const dy=(point.y-.83)*bounds.height;
    const angle=Math.atan2(dy,dx)*180/Math.PI;
    dartThrowAnimating=true;
    dartBoard.disabled=true;
    dartProjectile.classList.add('is-throwing');
    dartProjectile.style.left='50%';
    dartProjectile.style.top='83%';
    dartProjectile.style.transform='translate(-50%,-50%) rotate(-90deg)';
    requestAnimationFrame(function(){
      dartProjectile.style.left=(point.x*100)+'%';
      dartProjectile.style.top=(point.y*100)+'%';
      dartProjectile.style.transform='translate(-100%,-50%) rotate('+angle+'deg)';
    });
    dartAnimationTimer=setTimeout(function(){
      if(result.points){
        const hit=dartProjectile.cloneNode(true);
        hit.removeAttribute('id');
        hit.classList.remove('dart-projectile','is-throwing');
        hit.classList.add('dart-hit');
        hit.style.left=(point.x*100)+'%';
        hit.style.top=(point.y*100)+'%';
        hit.style.transform='translate(-100%,-50%) rotate('+angle+'deg)';
        dartImpactLayer.appendChild(hit);
      }
      dartProjectile.classList.remove('is-throwing');
      dartProjectile.style.left='';
      dartProjectile.style.top='';
      dartProjectile.style.transform='';
      dartAnimationTimer=null;
      dartThrowAnimating=false;
      dartBoard.disabled=dartsLeft===0;
      if(!dartsLeft)showGameResult('Dart Toss',dartScore+' points','3 darts thrown.');
    },300);
  }
  function startDartAim(event){
    if(dartsLeft<=0||dartThrowAnimating)return;
    const point=dartBoardPoint(event);
    const bounds=dartBoard.getBoundingClientRect();
    const startDistance=Math.hypot((point.x-.5)*bounds.width,(point.y-.83)*bounds.height);
    if(startDistance>Math.min(54,bounds.width*.18)){
      dartStatus.textContent='Start on the large dart at the bottom, then flick upward.';
      return;
    }
    event.preventDefault();
    dartAiming=true;
    dartPointerId=event.pointerId;
    dartSwipeStartedAt=performance.now();
    dartSwipeDistance=0;
    dartLastPointer={x:event.clientX,y:event.clientY};
    dartBoard.setPointerCapture(event.pointerId);
    dartBoard.classList.add('is-aiming');
    showDartAim(point);
    dartStatus.textContent='Flick in one smooth motion · speed changes the dart’s flight.';
  }
  function moveDartAim(event){
    if(!dartAiming||event.pointerId!==dartPointerId)return;
    event.preventDefault();
    dartSwipeDistance+=Math.hypot(event.clientX-dartLastPointer.x,event.clientY-dartLastPointer.y);
    dartLastPointer={x:event.clientX,y:event.clientY};
    const speed=getDartSwipeSpeed();
    updateDartPower(speed);
    showDartAim(getDartLanding(dartBoardPoint(event),speed,false));
  }
  function finishDartAim(event){
    if(!dartAiming||event.pointerId!==dartPointerId)return;
    const point=dartBoardPoint(event);
    dartSwipeDistance+=Math.hypot(event.clientX-dartLastPointer.x,event.clientY-dartLastPointer.y);
    const bounds=dartBoard.getBoundingClientRect();
    if(dartSwipeDistance<bounds.height*.1){
      dartAiming=false;
      dartPointerId=-1;
      clearDartAim();
      dartStatus.textContent='Swipe farther from the dart to throw.';
      return;
    }
    const speed=getDartSwipeSpeed();
    dartAiming=false;
    dartPointerId=-1;
    clearDartAim();
    throwDart({
      x:Math.max(0,Math.min(1,point.x)),
      y:Math.max(0,Math.min(1,point.y))
    },speed);
  }
  function cancelDartAim(event){
    if(!dartAiming||event.pointerId!==dartPointerId)return;
    dartAiming=false;
    dartPointerId=-1;
    clearDartAim();
    dartStatus.textContent='Throw cancelled · drag from the dart at the bottom to aim.';
  }
  function aimDartWithKeyboard(event){
    const step=.025;
    const moves={ArrowUp:[0,-step],ArrowDown:[0,step],ArrowLeft:[-step,0],ArrowRight:[step,0]};
    if(moves[event.key]){
      event.preventDefault();
      dartKeyboardAim={
        x:Math.max(.02,Math.min(.98,dartKeyboardAim.x+moves[event.key][0])),
        y:Math.max(.02,Math.min(.98,dartKeyboardAim.y+moves[event.key][1]))
      };
      showDartAim(getDartLanding(dartKeyboardAim,1.8,false));
      dartStatus.textContent='Aim adjusted · press Enter to throw. Darts left: '+dartsLeft;
    }else if(event.key==='Enter'||event.key===' '){
      event.preventDefault();
      clearDartAim();
      throwDart(dartKeyboardAim,1.8);
    }
  }

  function renderMoles(){
    moleGrid.classList.toggle('is-running',moleRunning);
    moleHoles.forEach(function(hole,index){
      const active=moleRunning&&activeMole===index;
      hole.classList.toggle('is-active',active);
      hole.classList.toggle('is-bomb',active&&activeTargetType==='bomb');
      hole.disabled=!moleRunning;
      hole.setAttribute('aria-label',active
        ?(activeTargetType==='bomb'?'Bomb up — avoid it!':'Mole up — hit it!')
        :'Hole '+(index+1));
    });
  }
  function updateMoleClock(){
    moleTimeLabel.textContent=String(moleRemaining);
    moleClockFill.style.width=(moleRemaining/20*100)+'%';
    moleClock.classList.toggle('is-urgent',moleRemaining<=5);
    moleClock.setAttribute('aria-valuenow',String(moleRemaining));
    moleClock.setAttribute('aria-valuetext',moleRemaining+' seconds remaining');
  }
  function stopMole(){
    clearInterval(moleTimer);
    clearInterval(moleSpawnTimer);
    moleTimer=null;
    moleSpawnTimer=null;
    moleRunning=false;
    activeMole=-1;
    activeTargetType='mole';
    renderMoles();
  }
  function resetMole(){
    stopMole();
    moleScore=0;
    moleRemaining=20;
    moleScoreLabel.textContent='0';
    updateMoleClock();
    moleStatus.textContent='20 seconds on the clock.';
    moleStart.disabled=false;
    moleStart.textContent='Start game';
  }
  function finishMole(){
    stopMole();
    moleStatus.textContent='Time! You scored '+moleScore+' points.';
    moleStart.disabled=false;
    moleStart.textContent='Play again';
    showGameResult('Whack-a-Mole',moleScore+' points','20-second round.');
  }
  function startMole(){
    resetMole();
    moleRunning=true;
    activeMole=Math.floor(Math.random()*moleHoles.length);
    activeTargetType='mole';
    moleStart.textContent='Game in progress';
    moleStart.disabled=true;
    moleStatus.textContent='Moles +1 · bombs -2. Watch carefully!';
    renderMoles();
    moleHoles[activeMole].focus();
    moleSpawnTimer=setInterval(function(){
      activeMole=Math.floor(Math.random()*moleHoles.length);
      activeTargetType=Math.random()<.1?'bomb':'mole';
      renderMoles();
    },600);
    moleTimer=setInterval(function(){
      moleRemaining--;
      updateMoleClock();
      if(moleRemaining<=0){
        moleRemaining=0;
        finishMole();
        return;
      }
      moleStatus.textContent=moleRemaining+' seconds left · '+moleScore+' points.';
    },1000);
  }
  for(let index=0;index<9;index++){
    const hole=document.createElement('button');
    const target=document.createElement('span');
    const ears=document.createElement('span');
    const eyes=document.createElement('span');
    const nose=document.createElement('span');
    const bomb=document.createElement('span');
    hole.type='button';
    hole.className='mole-hole';
    hole.disabled=true;
    target.className='mole-target';
    target.setAttribute('aria-hidden','true');
    ears.className='mole-ears';
    ears.setAttribute('aria-hidden','true');
    eyes.className='mole-eyes';
    nose.className='mole-nose';
    bomb.className='mole-bomb';
    bomb.textContent='💣';
    bomb.setAttribute('aria-hidden','true');
    target.append(eyes,nose);
    hole.append(ears,target,bomb);
    hole.addEventListener('click',function(){
      if(!moleRunning||activeMole!==index)return;
      const hitBomb=activeTargetType==='bomb';
      moleScore=hitBomb?Math.max(0,moleScore-2):moleScore+1;
      activeMole=-1;
      activeTargetType='mole';
      moleScoreLabel.textContent=String(moleScore);
      moleStatus.textContent=hitBomb
        ?'Bomb! -2 points · '+moleRemaining+' seconds left.'
        :'Nice hit · '+moleRemaining+' seconds left.';
      hole.classList.add('is-hit');
      setTimeout(function(){hole.classList.remove('is-hit');},240);
      const popup=document.createElement('span');
      popup.className='mole-hit-popup';
      popup.textContent=hitBomb?'-2':'+1';
      popup.classList.toggle('is-penalty',hitBomb);
      popup.setAttribute('aria-hidden','true');
      hole.appendChild(popup);
      setTimeout(function(){popup.remove();},700);
      const scoreDisplay=moleScoreLabel.parentElement;
      scoreDisplay.classList.add('is-pop');
      setTimeout(function(){scoreDisplay.classList.remove('is-pop');},300);
      renderMoles();
    });
    moleHoles.push(hole);
    moleGrid.append(hole);
  }

  function drawSky(){
    if(!skyContext)return;
    const background=skyContext.createLinearGradient(0,0,0,skyHeight);
    background.addColorStop(0,'#061326');
    background.addColorStop(.72,'#0b2140');
    background.addColorStop(1,'#101b2c');
    skyContext.fillStyle=background;
    skyContext.fillRect(0,0,skyWidth,skyHeight);
    skyContext.strokeStyle='rgba(57,241,255,.09)';
    skyContext.lineWidth=1;
    for(let gridX=0;gridX<skyWidth;gridX+=42){
      skyContext.beginPath();
      skyContext.moveTo(gridX,0);
      skyContext.lineTo(gridX,skyHeight);
      skyContext.stroke();
    }
    for(let gridY=0;gridY<skyHeight;gridY+=42){
      skyContext.beginPath();
      skyContext.moveTo(0,gridY);
      skyContext.lineTo(skyWidth,gridY);
      skyContext.stroke();
    }
    const beaconGradient=skyContext.createRadialGradient(skyWidth*.88,skyHeight*.12,1,skyWidth*.88,skyHeight*.12,Math.min(50,skyWidth*.13));
    beaconGradient.addColorStop(0,'rgba(57,241,255,.32)');
    beaconGradient.addColorStop(1,'rgba(57,241,255,0)');
    skyContext.fillStyle=beaconGradient;
    skyContext.fillRect(skyWidth*.88-Math.min(50,skyWidth*.13),skyHeight*.12-Math.min(50,skyWidth*.13),Math.min(100,skyWidth*.26),Math.min(100,skyWidth*.26));
    skyContext.fillStyle='#7ef8ff';
    skyContext.beginPath();
    skyContext.arc(skyWidth*.88,skyHeight*.12,Math.min(20,skyWidth*.055),0,Math.PI*2);
    skyContext.fill();
    skyContext.strokeStyle='rgba(126,248,255,.8)';
    skyContext.lineWidth=2;
    skyContext.stroke();
    function drawCloud(x,y,scale){
      skyContext.beginPath();
      skyContext.ellipse(x,y,27*scale,13*scale,0,0,Math.PI*2);
      skyContext.arc(x-15*scale,y-7*scale,11*scale,0,Math.PI*2);
      skyContext.arc(x-1*scale,y-13*scale,15*scale,0,Math.PI*2);
      skyContext.arc(x+14*scale,y-6*scale,12*scale,0,Math.PI*2);
      skyContext.fillStyle='rgba(15,54,79,.62)';
      skyContext.fill();
      skyContext.strokeStyle='rgba(57,241,255,.22)';
      skyContext.lineWidth=1;
      skyContext.stroke();
    }
    const cloudOffset=skyRunning?(skyFrames*.45)%(skyWidth+120):0;
    drawCloud((skyWidth*.12-cloudOffset+skyWidth+120)%(skyWidth+120)-60,skyHeight*.22,.9);
    drawCloud((skyWidth*.5-cloudOffset+skyWidth+120)%(skyWidth+120)-60,skyHeight*.36,.65);
    drawCloud((skyWidth*.78-cloudOffset+skyWidth+120)%(skyWidth+120)-60,skyHeight*.25,.78);
    const pipeWidth=Math.max(44,Math.min(64,skyWidth*.09));
    const groundHeight=Math.max(30,skyHeight*.07);
    skyObstacles.forEach(function(obstacle){
      const gapTop=obstacle.gapY-obstacle.gap/2;
      const gapBottom=obstacle.gapY+obstacle.gap/2;
      const pipeGradient=skyContext.createLinearGradient(obstacle.x,0,obstacle.x+obstacle.width,0);
      pipeGradient.addColorStop(0,'#071426');
      pipeGradient.addColorStop(.22,'#12324a');
      pipeGradient.addColorStop(.7,'#0d263b');
      pipeGradient.addColorStop(1,'#06101f');
      skyContext.fillStyle=pipeGradient;
      skyContext.fillRect(obstacle.x,0,obstacle.width,gapTop);
      skyContext.fillRect(obstacle.x,gapBottom,obstacle.width,skyHeight-gapBottom-groundHeight);
      skyContext.strokeStyle='rgba(57,241,255,.72)';
      skyContext.lineWidth=2;
      skyContext.strokeRect(obstacle.x+1,0,obstacle.width-2,gapTop);
      skyContext.strokeRect(obstacle.x+1,gapBottom,obstacle.width-2,skyHeight-gapBottom-groundHeight);
      skyContext.fillStyle='#39f1ff';
      skyContext.fillRect(obstacle.x-5,gapTop-10,obstacle.width+10,10);
      skyContext.fillRect(obstacle.x-5,gapBottom,obstacle.width+10,10);
      skyContext.fillStyle='rgba(171,251,255,.46)';
      skyContext.fillRect(obstacle.x+8,0,7,Math.max(0,gapTop-10));
      skyContext.fillRect(obstacle.x+8,gapBottom+10,7,Math.max(0,skyHeight-gapBottom-groundHeight-10));
      skyContext.fillStyle='rgba(178,106,255,.35)';
      skyContext.fillRect(obstacle.x+obstacle.width-9,0,5,Math.max(0,gapTop-10));
      skyContext.fillRect(obstacle.x+obstacle.width-9,gapBottom+10,5,Math.max(0,skyHeight-gapBottom-groundHeight-10));
    });
    skyContext.fillStyle='#091426';
    skyContext.fillRect(0,skyHeight-groundHeight,skyWidth,9);
    skyContext.fillStyle='#050d19';
    skyContext.fillRect(0,skyHeight-groundHeight+9,skyWidth,groundHeight-9);
    skyContext.fillStyle='rgba(57,241,255,.4)';
    for(let grassX=0;grassX<skyWidth;grassX+=24){
      skyContext.beginPath();
      skyContext.moveTo(grassX,skyHeight-groundHeight);
      skyContext.lineTo(grassX+4,skyHeight-groundHeight-6);
      skyContext.lineTo(grassX+8,skyHeight-groundHeight);
      skyContext.fill();
    }
    const birdRadius=Math.max(14,Math.min(20,skyWidth*.05));
    skyContext.save();
    skyContext.translate(skyPlayerX,skyPlayerY);
    skyContext.rotate(Math.max(-.45,Math.min(.45,skyVelocity*.06)));
    skyContext.fillStyle='rgba(76,93,105,.18)';
    skyContext.beginPath();
    skyContext.ellipse(1,4,birdRadius+1,birdRadius*.82,0,0,Math.PI*2);
    skyContext.fill();
    skyContext.shadowColor='#39f1ff';
    skyContext.shadowBlur=14;
    skyContext.fillStyle='#39f1ff';
    skyContext.beginPath();
    skyContext.ellipse(0,0,birdRadius,birdRadius*.78,0,0,Math.PI*2);
    skyContext.fill();
    skyContext.strokeStyle='#d5feff';
    skyContext.lineWidth=2;
    skyContext.stroke();
    skyContext.shadowBlur=0;
    skyContext.save();
    skyContext.translate(-3,4);
    skyContext.rotate(Math.sin(skyFrames*.38)*.3);
    skyContext.fillStyle='#bd75ff';
    skyContext.beginPath();
    skyContext.ellipse(0,0,9,5,0,0,Math.PI*2);
    skyContext.fill();
    skyContext.restore();
    skyContext.fillStyle='#ffffff';
    skyContext.beginPath();
    skyContext.arc(7,-6,5,0,Math.PI*2);
    skyContext.fill();
    skyContext.fillStyle='#071426';
    skyContext.beginPath();
    skyContext.arc(9,-6,2.2,0,Math.PI*2);
    skyContext.fill();
    skyContext.fillStyle='#ffcc6e';
    skyContext.beginPath();
    skyContext.moveTo(14,-1);
    skyContext.lineTo(25,3);
    skyContext.lineTo(14,7);
    skyContext.closePath();
    skyContext.fill();
    skyContext.restore();
    skyContext.fillStyle='#9dfbff';
    skyContext.textAlign='left';
    skyContext.font='700 20px monospace';
    skyContext.shadowColor='#39f1ff';
    skyContext.shadowBlur=8;
    skyContext.fillText(String(skyScore).padStart(2,'0'),20,32);
    skyContext.shadowBlur=0;
  }
  function resizeSkyCanvas(){
    const bounds=skyCanvas.getBoundingClientRect();
    if(!bounds.width||!bounds.height)return;
    const pixelRatio=Math.min(window.devicePixelRatio||1,2);
    const canvasWidth=Math.round(bounds.width*pixelRatio);
    const canvasHeight=Math.round(bounds.height*pixelRatio);
    if(skyCanvas.width===canvasWidth&&skyCanvas.height===canvasHeight)return;
    skyCanvas.width=canvasWidth;
    skyCanvas.height=canvasHeight;
    skyContext.setTransform(pixelRatio,0,0,pixelRatio,0,0);
    skyWidth=bounds.width;
    skyHeight=bounds.height;
    skyPlayerX=skyWidth*.22;
    const birdRadius=Math.max(14,Math.min(20,skyWidth*.05));
    skyPlayerY=skyRunning?Math.max(birdRadius,Math.min(skyPlayerY,skyHeight-birdRadius-Math.max(30,skyHeight*.07))):skyHeight/2;
    skyObstacles=[];
    drawSky();
  }
  function stopSky(){
    skyRunning=false;
    skyWaitingForFlap=false;
    if(skyFrame)cancelAnimationFrame(skyFrame);
    skyFrame=0;
    skyFlapButton.disabled=false;
    drawSky();
  }
  function flapSky(){
    if(!skyRunning)startSky();
    skyWaitingForFlap=false;
    skyVelocity=skyWidth<600?-4.6:-5.3;
    skyStatus.textContent='Flight active · Tap, click, Space, or Flap to rise.';
    if(skyHint)skyHint.textContent='SPACE / TAP TO FLAP';
  }
  function endSky(){
    stopSky();
    skyStart.disabled=false;
    skyStart.textContent='Fly again';
    skyStatus.textContent='Flight over · You cleared '+skyScore+' gates.';
    showGameResult('Sky Hop',skyScore+' gates cleared','');
  }
  function tickSky(){
    if(!skyRunning)return;
    if(skyWaitingForFlap){
      drawSky();
      skyFrame=requestAnimationFrame(tickSky);
      return;
    }
    skyFrames++;
    const mobileSky=skyWidth<600;
    skyVelocity+=mobileSky?.17:.22;
    if(mobileSky)skyVelocity=Math.min(skyVelocity,4.8);
    skyPlayerY+=skyVelocity;
    const difficulty=Math.min(10,skyScore);
    const spawnEvery=Math.max(84,110-skyScore*2);
    if(skyFrames%spawnEvery===1){
      const pipeWidth=Math.max(44,Math.min(64,skyWidth*.09));
      const mobileSky=skyWidth<600;
      const baseGap=Math.min(
        skyHeight*(mobileSky?.52:.43),
        Math.max(mobileSky?150:136,skyWidth*(mobileSky?.6:.5))
      );
      skyObstacles.push({
        x:skyWidth+20,
        gapY:skyHeight*(.36+Math.random()*.22),
        gap:Math.max(mobileSky?112:120,baseGap-difficulty*3),
        width:pipeWidth,
        speed:(mobileSky?2.55:2.9)+difficulty*(mobileSky?.09:.11),
        passed:false
      });
    }
    skyObstacles.forEach(function(obstacle){
      obstacle.x-=obstacle.speed;
      if(!obstacle.passed&&obstacle.x+obstacle.width<skyPlayerX){
        obstacle.passed=true;
        skyScore++;
        skyScoreLabel.textContent=String(skyScore);
      }
    });
    skyObstacles=skyObstacles.filter(function(obstacle){return obstacle.x>-70;});
    const birdRadius=Math.max(14,Math.min(20,skyWidth*.05));
    const groundHeight=Math.max(30,skyHeight*.07);
    const crashed=skyPlayerY<birdRadius||skyPlayerY>skyHeight-groundHeight-birdRadius||skyObstacles.some(function(obstacle){
      const overlaps=skyPlayerX+birdRadius*.8>obstacle.x&&skyPlayerX-birdRadius*.8<obstacle.x+obstacle.width;
      if(!overlaps)return false;
      const gapTop=obstacle.gapY-obstacle.gap/2;
      const gapBottom=obstacle.gapY+obstacle.gap/2;
      return skyPlayerY-birdRadius<gapTop||skyPlayerY+birdRadius>gapBottom;
    });
    drawSky();
    if(crashed){
      endSky();
      return;
    }
    skyFrame=requestAnimationFrame(tickSky);
  }
  function startSky(){
    stopSky();
    skyPlayerY=skyHeight/2;
    skyVelocity=0;
    skyObstacles=[];
    skyFrames=0;
    skyScore=0;
    skyScoreLabel.textContent='0';
    skyRunning=true;
    skyWaitingForFlap=true;
    skyFlapButton.disabled=false;
    skyStart.disabled=true;
    skyStatus.textContent='Ready · Tap FLAP, click the sky, or press Space to launch.';
    if(skyHint)skyHint.textContent='TAP / SPACE TO LAUNCH';
    drawSky();
    skyFlapButton.focus();
    skyFrame=requestAnimationFrame(tickSky);
  }
  function resetMiniGames(){
    currentGame='';
    finalGameResult=null;
    gameResult.hidden=true;
    dialog.classList.remove('is-playing');
    dialog.classList.remove('is-sky-active');
    menu.hidden=false;
    panels.forEach(function(panel){panel.hidden=true;});
    resetMole();
    stopSky();
    resetDarts();
  }
  function showMiniGame(name){
    currentGame=name;
    finalGameResult=null;
    gameResult.hidden=true;
    dialog.classList.add('is-playing');
    menu.hidden=true;
    panels.forEach(function(panel){
      panel.hidden=panel.dataset.miniPanel!==name;
    });
    dialog.classList.toggle('is-sky-active',name==='sky');
    if(name==='darts')resetDarts();
    if(name==='mole')resetMole();
    if(name==='sky'){
      stopSky();
      skyScore=0;
      skyScoreLabel.textContent='0';
      skyStart.disabled=false;
      skyStart.textContent='Start flight';
      skyStatus.textContent='Clear as many gates as you can.';
      drawSky();
      requestAnimationFrame(resizeSkyCanvas);
    }
  }

  launcher.addEventListener('click',function(){
    resetMiniGames();
    dialog.showModal();
  });
  closeButton.addEventListener('click',function(){dialog.close();});
  dialog.addEventListener('close',resetMiniGames);
  choices.forEach(function(choice){
    choice.addEventListener('click',function(){showMiniGame(choice.dataset.miniGame);});
  });
  backButtons.forEach(function(button){
    button.addEventListener('click',resetMiniGames);
  });
  dartBoard.addEventListener('pointerdown',startDartAim);
  dartBoard.addEventListener('pointermove',moveDartAim);
  dartBoard.addEventListener('pointerup',finishDartAim);
  dartBoard.addEventListener('pointercancel',cancelDartAim);
  dartBoard.addEventListener('keydown',aimDartWithKeyboard);
  dartBoard.addEventListener('click',function(event){
    if(event.detail===0)throwDart(dartKeyboardAim,1.8);
  });
  dartReset.addEventListener('click',resetDarts);
  gameResultDownload.addEventListener('click',downloadScoreImage);
  gameResultClose.addEventListener('click',function(){dialog.close();});
  gameResultAgain.addEventListener('click',function(){
    if(!finalGameResult)return;
    const game=finalGameResult.game;
    finalGameResult=null;
    gameResult.hidden=true;
    if(game==='Dart Toss'){
      resetDarts();
      dartBoard.focus();
    }else if(game==='Whack-a-Mole'){
      startMole();
    }else if(game==='Sky Hop'){
      startSky();
    }
  });
  moleStart.addEventListener('click',startMole);
  skyStart.addEventListener('click',startSky);
  skyFlapButton.addEventListener('click',flapSky);
  skyCanvas.addEventListener('pointerdown',flapSky);
  document.addEventListener('keydown',function(event){
    const target=event.target;
    const onInteractiveElement=target instanceof Element&&target.closest('button,a,input,select,textarea,[contenteditable="true"]');
    if(event.code==='Space'&&!event.repeat&&dialog.open&&!gameResult.hidden&&!onInteractiveElement){
      event.preventDefault();
      gameResultAgain.click();
    }else if(event.code==='Space'&&!event.repeat&&currentGame==='sky'&&dialog.open&&gameResult.hidden&&(!onInteractiveElement||target===skyFlapButton)){
      event.preventDefault();
      flapSky();
    }
  });
  if(!skyContext){
    skyStatus.textContent='Sky Hop needs Canvas support in this browser.';
    skyStart.disabled=true;
  }else{
    drawSky();
    if('ResizeObserver' in window){
      new ResizeObserver(resizeSkyCanvas).observe(skyCanvas);
    }else{
      window.addEventListener('resize',resizeSkyCanvas);
    }
  }
  resetMole();
})();
