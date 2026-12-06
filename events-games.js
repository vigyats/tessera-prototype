(() => {
  'use strict';

  const scoreKey='graffiti-tessera-match-top-five';
  const playerInput=document.getElementById('arcade-player');
  const storageStatus=document.getElementById('arcade-storage-status');
  const leaderboard=document.getElementById('leaderboard-list');
  const leaderboardEmpty=document.getElementById('leaderboard-empty');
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
  let scores=[];

  function isValidScore(item){
    return item&&typeof item.name==='string'&&typeof item.game==='string'&&
      Number.isFinite(item.score)&&item.score>0&&Number.isFinite(item.createdAt);
  }
  function sortScores(items){
    return items.filter(item=>isValidScore(item)&&item.game==='Tessera Match')
      .sort((a,b)=>b.score-a.score||b.createdAt-a.createdAt).slice(0,5);
  }
  function renderLeaderboard(){
    leaderboard.replaceChildren();
    leaderboardEmpty.hidden=scores.length>0;
    scores.forEach((entry,index)=>{
      const row=document.createElement('li');
      row.className='leaderboard-row';
      const rank=document.createElement('span');
      rank.className='leaderboard-rank';
      rank.textContent=String(index+1).padStart(2,'0');
      const player=document.createElement('span');
      player.className='leaderboard-player';
      player.textContent=entry.name;
      const game=document.createElement('small');
      game.className='leaderboard-game';
      game.textContent=entry.game;
      player.append(game);
      const score=document.createElement('span');
      score.className='leaderboard-score';
      score.textContent=entry.score.toLocaleString()+' PTS';
      row.append(rank,player,score);
      leaderboard.append(row);
    });
  }
  function readScores(){
    try{
      const saved=localStorage.getItem(scoreKey);
      if(!saved)return [];
      const parsed=JSON.parse(saved);
      if(!Array.isArray(parsed))throw new TypeError('The saved leaderboard is not a list.');
      return sortScores(parsed);
    }catch(error){
      storageStatus.textContent='Scores could not be loaded or saved in this browser.';
      console.error('Tessera Arcade leaderboard could not be read:',error);
      return [];
    }
  }
  function saveScore(game,score){
    if(score<=0)return;
    const name=playerInput.value.trim().slice(0,16)||'Guest';
    const entry={name,game,score,createdAt:Date.now()};
    try{
      const saved=localStorage.getItem(scoreKey);
      const existing=saved?JSON.parse(saved):[];
      if(!Array.isArray(existing))throw new TypeError('The saved leaderboard is not a list.');
      scores=sortScores(existing.concat(entry));
      localStorage.setItem(scoreKey,JSON.stringify(scores));
      storageStatus.textContent='Saved on this browser · Top 5';
      renderLeaderboard();
    }catch(error){
      storageStatus.textContent='Your score was played, but could not be saved in this browser.';
      console.error('Tessera Arcade leaderboard could not be saved:',error);
    }
  }

  const matchBoard=document.getElementById('match-board');
  const matchTime=document.getElementById('match-time');
  const matchMovesLabel=document.getElementById('match-moves');
  const matchPairsLabel=document.getElementById('match-pairs');
  const matchStart=document.getElementById('match-start');
  const matchFeedback=document.getElementById('match-feedback');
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
  function finishMatch(won){
    matchActive=false;
    matchLocked=false;
    clearInterval(matchInterval);
    clearTimeout(mismatchTimeout);
    matchStart.disabled=false;
    matchStart.textContent='Play again';
    renderMatchBoard();
    if(!won){
      matchFeedback.textContent='Time! Reset the tiles and try another run.';
      return;
    }
    const elapsed=60-matchRemaining;
    const score=Math.max(100,1000-Math.max(0,matchMoves-8)*30-elapsed*5);
    matchFeedback.textContent='Mosaic complete · '+score.toLocaleString()+' points!';
    saveScore('Tessera Match',score);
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
  matchStart.addEventListener('click',startMatch);
  makeMatchTiles();
  renderMatchBoard();
  updateMatchStats();

  scores=readScores();
  renderLeaderboard();
})();

(function initEventsPage(){
  'use strict';
  if(!document.body.classList.contains('events-page'))return;

  /* ---- Card expand / collapse ---- */
  document.querySelectorAll('.event-card').forEach(function(card){
    var header=card.querySelector('.card-header');
    if(!header)return;
    header.addEventListener('click',function(e){
      e.stopPropagation();
      var isOpen=card.classList.contains('is-open');
      // close all others
      document.querySelectorAll('.event-card.is-open').forEach(function(c){
        if(c!==card)c.classList.remove('is-open');
      });
      card.classList.toggle('is-open',!isOpen);
    });
  });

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
  var eventCards=Array.from(document.querySelectorAll('.event-card'));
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
