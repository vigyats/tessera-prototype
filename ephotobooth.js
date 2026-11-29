(function(){
  'use strict';
  var video=document.getElementById('camera-preview');
  if(!video)return;

  var enableButton=document.getElementById('camera-enable');
  var captureButton=document.getElementById('camera-capture');
  var captureLabel=document.getElementById('capture-label');
  var cameraStatus=document.getElementById('camera-status');
  var cameraError=document.getElementById('camera-error');
  var cameraPlaceholder=document.getElementById('camera-placeholder');
  var frameCount=document.getElementById('camera-frame-count');
  var progress=document.getElementById('print-progress');
  var hint=document.getElementById('printer-hint');
  var downloadButton=document.getElementById('download-strip');
  var startOverButton=document.getElementById('start-over');
  var frameElements=Array.from(document.querySelectorAll('.print-frame'));
  var retakeButtons=Array.from(document.querySelectorAll('[data-retake]'));
  var frames=[null,null,null];
  var stream=null;
  var downloadUrl=null;
  var cameraReady=false;
  var retakeIndex=null;

  function setError(message){
    cameraError.textContent=message;
    cameraError.hidden=!message;
    cameraStatus.textContent=message?'CAMERA ERROR':(cameraReady?'CAMERA READY':'CAMERA OFF');
  }
  function nextEmptyFrame(){
    return frames.findIndex(function(frame){return frame===null;});
  }
  function currentFrame(){
    return retakeIndex===null?nextEmptyFrame():retakeIndex;
  }
  function update(){
    var count=frames.filter(Boolean).length;
    var target=currentFrame();
    frameElements.forEach(function(element,index){
      var image=element.querySelector('img');
      var placeholder=element.querySelector('.print-placeholder');
      var retake=retakeButtons[index];
      var hasPhoto=Boolean(frames[index]);
      if(frames[index])image.src=frames[index];
      else image.removeAttribute('src');
      image.alt=hasPhoto?'Captured photo '+(index+1):'Photo '+(index+1)+' not captured yet';
      element.classList.toggle('has-photo',hasPhoto);
      element.classList.toggle('is-retake-target',retakeIndex===index);
      placeholder.hidden=hasPhoto;
      retake.disabled=!hasPhoto;
      retake.setAttribute('aria-label',hasPhoto?'Retake photo '+(index+1):'Photo '+(index+1)+' has not been captured');
    });
    progress.textContent=count+' / 3 PRINTED';
    startOverButton.disabled=count===0;
    downloadButton.disabled=count!==3;
    captureButton.disabled=!cameraReady||target<0;
    if(target<0){
      captureLabel.textContent='ALL FRAMES PRINTED';
      frameCount.textContent='FRAME 03 / 03 · COMPLETE';
    }else{
      captureLabel.textContent=(retakeIndex===null?'CAPTURE PHOTO ':'RETAKE PHOTO ')+(target+1);
      frameCount.textContent='FRAME '+String(target+1).padStart(2,'0')+' / 03';
    }
    if(count===3&&retakeIndex===null)hint.textContent='Your strip is ready. Retake any frame or download the finished Tessera strip.';
    else if(retakeIndex!==null)hint.textContent='Retaking frame '+(retakeIndex+1)+'. Capture to replace it.';
    else if(count>0)hint.textContent=count+' photo'+(count===1?'':'s')+' printed. '+(3-count)+' more to complete your strip.';
    else hint.textContent='Your shots will print here, one at a time.';
  }
  function stopCamera(){
    if(stream){
      stream.getTracks().forEach(function(track){track.stop();});
      stream=null;
    }
    video.srcObject=null;
    cameraReady=false;
    cameraPlaceholder.hidden=false;
    enableButton.disabled=false;
    enableButton.innerHTML='ENABLE CAMERA <span aria-hidden="true">↗</span>';
    cameraStatus.textContent='CAMERA OFF';
    update();
  }
  async function enableCamera(){
    setError('');
    if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia){
      setError('Camera access requires a secure page. Open this site using HTTPS or localhost, then try again.');
      return;
    }
    enableButton.disabled=true;
    cameraStatus.textContent='CONNECTING…';
    try{
      stream=await navigator.mediaDevices.getUserMedia({
        audio:false,
        video:{facingMode:'user',width:{ideal:1280},height:{ideal:960}}
      });
      video.srcObject=stream;
      await video.play();
      if(!video.videoWidth||!video.videoHeight)await new Promise(function(resolve,reject){
        video.addEventListener('loadedmetadata',resolve,{once:true});
        video.addEventListener('error',function(){reject(new Error('The camera preview could not be started.'));},{once:true});
      });
      cameraReady=true;
      cameraPlaceholder.hidden=true;
      cameraStatus.textContent='CAMERA READY';
      enableButton.disabled=true;
      enableButton.innerHTML='CAMERA CONNECTED <span aria-hidden="true">✓</span>';
      update();
    }catch(error){
      stopCamera();
      if(error&&error.name==='NotAllowedError')setError('Camera permission was denied. Allow camera access in your browser settings, then try again.');
      else if(error&&error.name==='NotFoundError')setError('No camera was found. Connect a camera and try again.');
      else if(error&&error.name==='NotReadableError')setError('The camera is already in use by another app. Close it and try again.');
      else setError(error&&error.message?error.message:'The camera could not be started. Check browser permissions and try again.');
    }
  }
  function capturePhoto(){
    if(!cameraReady||!video.videoWidth||!video.videoHeight){
      setError('Wait for the camera preview to appear before taking a photo.');
      return;
    }
    var index=currentFrame();
    if(index<0)return;
    var canvas=document.createElement('canvas');
    canvas.width=960;
    canvas.height=720;
    var context=canvas.getContext('2d');
    if(!context){
      setError('Photo capture is unavailable in this browser.');
      return;
    }
    var scale=Math.max(canvas.width/video.videoWidth,canvas.height/video.videoHeight);
    var width=video.videoWidth*scale;
    var height=video.videoHeight*scale;
    context.translate(canvas.width,0);
    context.scale(-1,1);
    context.drawImage(video,(canvas.width-width)/2,(canvas.height-height)/2,width,height);
    var preview;
    try{
      preview=canvas.toDataURL('image/jpeg',.92);
    }catch(error){
      setError(error&&error.name==='SecurityError'
        ?'The camera image could not be exported by this browser. Check camera permissions and try again.'
        :'The photo could not be prepared. Please try again.');
      return;
    }
    clearDownloadFallback();
    frames[index]=preview;
    retakeIndex=null;
    setError('');
    frameElements[index].classList.remove('just-printed');
    void frameElements[index].offsetWidth;
    frameElements[index].classList.add('just-printed');
    window.setTimeout(function(){frameElements[index].classList.remove('just-printed');},700);
    update();
  }
  function drawCover(context,image,x,y,width,height){
    var scale=Math.max(width/image.width,height/image.height);
    var sourceWidth=width/scale;
    var sourceHeight=height/scale;
    context.drawImage(image,(image.width-sourceWidth)/2,(image.height-sourceHeight)/2,sourceWidth,sourceHeight,x,y,width,height);
  }
  function drawContain(context,image,x,y,width,height){
    if(!image||!image.complete||!image.naturalWidth||!image.naturalHeight)return;
    var scale=Math.min(width/image.naturalWidth,height/image.naturalHeight);
    var drawWidth=image.naturalWidth*scale;
    var drawHeight=image.naturalHeight*scale;
    context.drawImage(image,x+(width-drawWidth)/2,y+(height-drawHeight)/2,drawWidth,drawHeight);
  }
  function loadImage(source){
    return new Promise(function(resolve,reject){
      var image=new Image();
      image.onload=function(){resolve(image);};
      image.onerror=function(){reject(new Error('A captured photo could not be loaded for export. Please retake that photo.'));};
      image.src=source;
      if(image.complete&&image.naturalWidth)resolve(image);
    });
  }
  async function loadExportLogo(selector){
    var logo=document.querySelector(selector);
    if(!logo||!logo.complete||!logo.naturalWidth)return null;
    try{
      var url=new URL(logo.currentSrc||logo.src,location.href);
      if(location.protocol==='file:')return logo;
      if(url.origin!==location.origin)return null;
      var response=await fetch(url.href,{credentials:'same-origin',cache:'force-cache'});
      if(!response.ok)return null;
      var blob=await response.blob();
      var dataUrl=await new Promise(function(resolve,reject){
        var reader=new FileReader();
        reader.onload=function(){resolve(reader.result);};
        reader.onerror=function(){reject(new Error('Logo read failed'));};
        reader.readAsDataURL(blob);
      });
      return await loadImage(dataUrl);
    }catch(error){
      return null;
    }
  }
  function clearDownloadFallback(){
    var fallback=document.getElementById('download-fallback');
    fallback.removeAttribute('href');
    fallback.hidden=true;
    if(downloadUrl){
      URL.revokeObjectURL(downloadUrl);
      downloadUrl=null;
    }
  }
  function roundRect(context,x,y,width,height,radius){
    context.beginPath();
    context.moveTo(x+radius,y);
    context.arcTo(x+width,y,x+width,y+height,radius);
    context.arcTo(x+width,y+height,x,y+height,radius);
    context.arcTo(x,y+height,x,y,radius);
    context.arcTo(x,y,x+width,y,radius);
    context.closePath();
  }
  async function downloadStrip(){
    if(frames.some(function(frame){return !frame;}))return;
    downloadButton.disabled=true;
    hint.textContent='Preparing your Tessera strip…';
    try{
      var results=await Promise.all([
        Promise.all(frames.map(loadImage)),
        loadExportLogo('.strip-brand img'),
        loadExportLogo('.strip-footer-graffiti'),
        loadExportLogo('.institution img')
      ]);
      var photoImages=results[0];
      var tesseraLogo=results[1];
      var graffitiLogo=results[2];
      var scitLogo=results[3];
      var canvas=document.getElementById('strip-renderer');
      canvas.width=840;
      canvas.height=2220;
      var context=canvas.getContext('2d');
      if(!context)throw new Error('Photo-strip rendering is unavailable in this browser.');

      var background=context.createLinearGradient(0,0,840,2220);
      background.addColorStop(0,'#171a17');
      background.addColorStop(.52,'#20231e');
      background.addColorStop(1,'#171a17');
      context.fillStyle=background;
      context.fillRect(0,0,840,2220);
      context.strokeStyle='#ad8b46';
      context.lineWidth=2;
      roundRect(context,22,22,796,2176,12);
      context.stroke();
      context.strokeStyle='rgba(173,139,70,.36)';
      context.lineWidth=1;
      roundRect(context,34,34,772,2152,8);
      context.stroke();

      for(var perforationY=28;perforationY<2200;perforationY+=30){
        context.beginPath();
        context.ellipse(13,perforationY,3,4,0,0,Math.PI*2);
        context.ellipse(827,perforationY,3,4,0,0,Math.PI*2);
        context.fillStyle='#ddc994';
        context.fill();
      }

      var header=context.createLinearGradient(48,42,792,246);
      header.addColorStop(0,'#193a34');
      header.addColorStop(.62,'#102a27');
      header.addColorStop(1,'#23392f');
      context.fillStyle=header;
      roundRect(context,48,42,744,204,10);
      context.fill();
      context.strokeStyle='rgba(196,168,100,.55)';
      context.lineWidth=1;
      roundRect(context,56,50,728,188,6);
      context.stroke();
      context.save();
      context.rotate(-.018);
      drawContain(context,tesseraLogo,120,58,600,174);
      context.restore();
      if(!tesseraLogo){
        context.textAlign='center';
        context.fillStyle='#d2bb7d';
        context.font='700 54px "Space Mono", monospace';
        context.fillText('TESSERA',420,155);
      }
      context.fillStyle='#d1af61';
      context.beginPath();
      context.moveTo(82,78);
      context.lineTo(102,78);
      context.lineTo(92,88);
      context.closePath();
      context.fill();
      context.beginPath();
      context.moveTo(738,206);
      context.lineTo(758,206);
      context.lineTo(748,196);
      context.closePath();
      context.fill();
      context.strokeStyle='#9b793d';
      context.beginPath();
      context.moveTo(115,252);
      context.lineTo(725,252);
      context.stroke();

      photoImages.forEach(function(image,index){
        var x=76,y=278+index*570,width=688,height=516;
        context.save();
        context.shadowColor='rgba(0,0,0,.4)';
        context.shadowBlur=10;
        context.shadowOffsetY=3;
        context.fillStyle='#111713';
        context.fillRect(x,y,width,height);
        context.restore();
        context.fillStyle='#c99b42';
        context.strokeStyle='#dfbf72';
        context.lineWidth=1;
        [x+4,x+width-4].forEach(function(markX){
          context.beginPath();
          context.arc(markX,y+height/2,4,0,Math.PI*2);
          context.fill();
          context.stroke();
        });
        context.save();
        context.beginPath();
        context.rect(x+10,y+10,width-20,height-54);
        context.clip();
        drawCover(context,image,x+10,y+10,width-20,height-54);
        context.restore();
        context.strokeStyle='#af8d4a';
        context.lineWidth=1.5;
        context.strokeRect(x,y,width,height);
        context.strokeStyle='rgba(199,162,83,.2)';
        context.lineWidth=2;
        context.strokeRect(x+4,y+4,width-8,height-8);

        context.textAlign='left';
        context.fillStyle='#d2bb7d';
        context.font='600 11px "Space Mono", monospace';
        context.fillText('0'+(index+1)+'  /  TESSERA',x+15,y+493);
        context.textAlign='right';
        context.fillStyle='#9e987c';
        context.font='500 9px "Space Mono", monospace';
        context.fillText('GRAFFITI 2027',x+width-15,y+493);
        context.strokeStyle='#9b793d';
        context.lineWidth=1;
        context.beginPath();
        context.moveTo(x+15,y+501);
        context.lineTo(x+width-15,y+501);
        context.stroke();
      });

      var footerY=2015;
      context.strokeStyle='#9b793d';
      context.beginPath();
      context.moveTo(115,footerY);
      context.lineTo(725,footerY);
      context.stroke();
      context.save();
      context.translate(420,2118);
      context.rotate(.035);
      drawContain(context,graffitiLogo,-150,-90,300,180);
      context.restore();
      context.textAlign='left';
      context.fillStyle='#c0a96f';
      context.font='700 18px "Space Mono", monospace';
      context.fillText('GRAFFITI',92,2075);
      context.font='500 10px "Space Mono", monospace';
      context.fillStyle='#8f947f';
      context.fillText('MEMORIES  /  2027',92,2102);
      context.textAlign='right';
      context.fillStyle='#c0a96f';
      context.font='700 18px "Space Mono", monospace';
      context.fillText('TESSERA',748,2075);
      context.font='500 10px "Space Mono", monospace';
      context.fillStyle='#8f947f';
      context.fillText('FRAME 01—03',748,2102);
      if(scitLogo)drawContain(context,scitLogo,92,2148,190,48);
      else{
        context.textAlign='left';
        context.fillStyle='#c0a96f';
        context.font='700 17px "Space Mono", monospace';
        context.fillText('SCIT',92,2182);
      }

      var dataUrl;
      try{
        dataUrl=canvas.toDataURL('image/png');
      }catch(error){
        if(error&&error.name==='SecurityError')throw new Error('A photo or image could not be exported securely. Please retake your photos and try again.');
        throw error;
      }
      var base64=dataUrl.slice(dataUrl.indexOf(',')+1);
      var binary=window.atob(base64);
      var bytes=new Uint8Array(binary.length);
      for(var byteIndex=0;byteIndex<binary.length;byteIndex++)bytes[byteIndex]=binary.charCodeAt(byteIndex);
      clearDownloadFallback();
      downloadUrl=URL.createObjectURL(new Blob([bytes],{type:'image/png'}));
      var link=document.createElement('a');
      link.href=downloadUrl;
      link.download='graffiti-2027-tessera-photo-strip.png';
      link.hidden=true;
      document.body.appendChild(link);
      link.click();
      link.remove();
      var fallback=document.getElementById('download-fallback');
      fallback.href=downloadUrl;
      fallback.hidden=false;
      downloadButton.disabled=false;
      hint.textContent='Your strip is ready. If the download did not start, use the download link below.';
    }catch(error){
      downloadButton.disabled=false;
      hint.textContent=error&&error.message?error.message:'The photo strip could not be prepared. Please try again.';
    }
  }
  function startOver(){
    frames=[null,null,null];
    retakeIndex=null;
    frameElements.forEach(function(element){element.classList.remove('just-printed');});
    clearDownloadFallback();
    setError('');
    update();
  }

  enableButton.addEventListener('click',enableCamera);
  captureButton.addEventListener('click',capturePhoto);
  downloadButton.addEventListener('click',downloadStrip);
  startOverButton.addEventListener('click',startOver);
  retakeButtons.forEach(function(button){
    button.addEventListener('click',function(){
      var index=Number(button.dataset.retake);
      if(!frames[index])return;
      clearDownloadFallback();
      retakeIndex=index;
      setError('');
      update();
      if(!cameraReady)enableCamera();
    });
  });
  window.addEventListener('pagehide',stopCamera);
  window.addEventListener('pagehide',clearDownloadFallback);
  update();
})();
