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
  var printerSlot=document.querySelector('.printer-slot');
  var frameElements=Array.from(document.querySelectorAll('.print-frame'));
  var retakeButtons=Array.from(document.querySelectorAll('[data-retake]'));
  var printAnimationTimers=[null,null,null];
  var frames=[null,null,null];
  var stream=null;
  var downloadUrl=null;
  var printerAnimationTimer=null;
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
    if(printAnimationTimers[index]!==null)window.clearTimeout(printAnimationTimers[index]);
    frameElements[index].classList.remove('just-printed');
    void frameElements[index].offsetWidth;
    frameElements[index].classList.add('just-printed');
    printAnimationTimers[index]=window.setTimeout(function(){
      frameElements[index].classList.remove('just-printed');
      printAnimationTimers[index]=null;
    },900);
    if(printerAnimationTimer!==null)window.clearTimeout(printerAnimationTimer);
    printerSlot.classList.remove('is-printing');
    void printerSlot.offsetWidth;
    printerSlot.classList.add('is-printing');
    printerAnimationTimer=window.setTimeout(function(){
      printerSlot.classList.remove('is-printing');
      printerAnimationTimer=null;
    },900);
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
  function drawFacetStone(context,x,y,size,base,highlight){
    var center=x+size/2;
    context.save();
    context.beginPath();
    context.moveTo(center,y);
    context.lineTo(x+size,y+size*.35);
    context.lineTo(x+size*.75,y+size);
    context.lineTo(x+size*.25,y+size);
    context.lineTo(x,y+size*.35);
    context.closePath();
    var gradient=context.createLinearGradient(x,y,x+size,y+size);
    gradient.addColorStop(0,highlight);
    gradient.addColorStop(.55,base);
    gradient.addColorStop(1,'#596454');
    context.fillStyle=gradient;
    context.fill();
    context.strokeStyle='rgba(230,213,170,.55)';
    context.lineWidth=.8;
    context.stroke();
    context.beginPath();
    context.moveTo(center,y+size*.12);
    context.lineTo(center,y+size*.88);
    context.strokeStyle='rgba(255,255,255,.32)';
    context.lineWidth=.7;
    context.stroke();
    context.restore();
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
        loadExportLogo('.strip-footer-graffiti')
      ]);
      var photoImages=results[0];
      var tesseraLogo=results[1];
      var graffitiLogo=results[2];
      var canvas=document.getElementById('strip-renderer');
      canvas.width=840;
      canvas.height=2520;
      var context=canvas.getContext('2d');
      if(!context)throw new Error('Photo-strip rendering is unavailable in this browser.');

      context.fillStyle='#050505';
      context.fillRect(0,0,840,2520);
      context.strokeStyle='#252525';
      context.lineWidth=2;
      context.strokeRect(2,2,836,2516);

      for(var perforationY=24;perforationY<2500;perforationY+=30){
        context.fillStyle='#f1eee7';
        roundRect(context,20,perforationY-9,18,18,6);
        context.fill();
        roundRect(context,802,perforationY-9,18,18,6);
        context.fill();
      }

      photoImages.forEach(function(image,index){
        var x=110,y=40+index*792,width=620,height=620;
        context.fillStyle='#f3f0e9';
        context.fillRect(x,y,width,height);
        drawCover(context,image,x,y,width,height);
        context.strokeStyle='#d8d4cb';
        context.lineWidth=2;
        context.strokeRect(x,y,width,height);
        if(index<photoImages.length-1){
          var dividerY=y+height;
          context.fillStyle='#050505';
          context.fillRect(0,dividerY,840,172);
          drawFacetStone(context,179,dividerY+74,24,'#b99a61','#e6d5aa');
          drawFacetStone(context,237,dividerY+70,31,'#73988a','#c9ddd1');
          drawFacetStone(context,572,dividerY+70,31,'#73988a','#c9ddd1');
          drawFacetStone(context,637,dividerY+74,24,'#b99a61','#e6d5aa');
          if(tesseraLogo)drawContain(context,tesseraLogo,255,dividerY-37,343,246);
          else{
            context.textAlign='center';
            context.fillStyle='#f1eee7';
            context.font='700 22px "Space Mono", monospace';
            context.fillText('TESSERA',420,dividerY+99);
          }
        }
      });

      context.save();
      context.translate(420,2284);
      context.rotate(-.07);
      if(graffitiLogo)drawCover(context,graffitiLogo,-271,-139,542,278);
      else{
        context.textAlign='center';
        context.fillStyle='#f1eee7';
        context.font='700 22px "Space Mono", monospace';
        context.fillText('GRAFFITI',0,8);
      }
      context.restore();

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
    frameElements.forEach(function(element,index){
      element.classList.remove('just-printed');
      if(printAnimationTimers[index]!==null){
        window.clearTimeout(printAnimationTimers[index]);
        printAnimationTimers[index]=null;
      }
    });
    printerSlot.classList.remove('is-printing');
    if(printerAnimationTimer!==null){
      window.clearTimeout(printerAnimationTimer);
      printerAnimationTimer=null;
    }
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
