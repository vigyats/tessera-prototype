(function(){
  'use strict';
  var video=document.getElementById('camera-preview');
  if(!video)return;

  var formatPicker=document.getElementById('booth-format-picker');
  var boothLayout=document.getElementById('photobooth-layout');
  var modeToolbar=document.getElementById('booth-mode-toolbar');
  var modeName=document.getElementById('booth-mode-name');
  var changeFormatButton=document.getElementById('change-format');
  var linkedinDetails=document.getElementById('linkedin-details');
  var linkedinDetailsForm=document.getElementById('linkedin-details-form');
  var linkedinDetailsBackButton=document.getElementById('linkedin-details-back');
  var linkedinNameInput=document.getElementById('linkedin-name');
  var linkedinDesignationInput=document.getElementById('linkedin-designation');
  var linkedinCompanyInput=document.getElementById('linkedin-company');
  var linkedinUploadRow=document.getElementById('linkedin-upload-row');
  var linkedinPhotoUpload=document.getElementById('linkedin-photo-upload');
  var linkedinUploadStatus=document.getElementById('linkedin-upload-status');
  var cameraFrameNote=document.querySelector('.camera-frame-note');
  var tesseraLensStation=document.getElementById('tessera-lens-station');
  var tesseraLensPhoto=document.getElementById('tessera-lens-photo');
  var tesseraLensPlaceholder=document.getElementById('tessera-lens-placeholder');
  var tesseraLensStatus=document.getElementById('tessera-lens-status');
  var tesseraLensDownload=document.getElementById('tessera-lens-download');
  var tesseraLensRetake=document.getElementById('tessera-lens-retake');
  var linkedinCropEditor=document.getElementById('linkedin-crop-editor');
  var linkedinCropPreview=document.getElementById('linkedin-crop-preview');
  var linkedinCropImage=document.getElementById('linkedin-crop-image');
  var linkedinCropZoom=document.getElementById('linkedin-crop-zoom');
  var linkedinCropZoomValue=document.getElementById('linkedin-crop-zoom-value');
  var linkedinCropReset=document.getElementById('linkedin-crop-reset');
  var printerStation=document.getElementById('printer-station');
  var linkedinStation=document.getElementById('linkedin-station');
  var linkedinCanvas=document.getElementById('linkedin-renderer');
  var linkedinStatus=document.getElementById('linkedin-status');
  var linkedinRetakeButton=document.getElementById('linkedin-retake');
  var linkedinDownloadButton=document.getElementById('linkedin-download');
  var linkedinTemplateButtons=Array.from(document.querySelectorAll('[data-template]'));
  var mode='choose';
  var activeTemplate='classic';
  var linkedinName='';
  var linkedinDesignation='';
  var linkedinCompany='';
  var linkedinAssetsPromise=null;
  var linkedinRenderVersion=0;
  var linkedinReady=false;
  var linkedinImageBlob=null;
  var linkedinDownloadUrl=null;
  var linkedinShareUnavailable=false;
  var linkedinPhotoSource=null;
  var linkedinUploadVersion=0;
  var linkedinCrop={zoom:1,x:0,y:0};
  var linkedinCropPhoto=null;
  var linkedinCropDrag=null;
  var linkedinCropRenderTimer=null;
  var tesseraLenses=[
    {id:'natural',name:'Natural',filter:'none'},
    {id:'golden-hour',name:'Golden Hour',filter:'sepia(.16) saturate(1.12) hue-rotate(-8deg) brightness(1.05)'},
    {id:'soft-film',name:'Soft Film',filter:'sepia(.12) saturate(.86) contrast(.94) brightness(1.06)'},
    {id:'cool-afterglow',name:'Afterglow',filter:'saturate(1.1) hue-rotate(12deg) contrast(1.04)'},
    {id:'neon-pop',name:'Neon Pop',filter:'contrast(1.08) saturate(1.2) brightness(1.02)'}
  ];
  var activeLensId='natural';
  var photoLensFilters=['natural','natural','natural'];
  var tesseraLensRenderVersion=0;
  var tesseraLensPreviewUrl=null;
  var tesseraLensButtons=Array.from(document.querySelectorAll('[data-lens]'));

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
  var instagramStoryButton=document.getElementById('generate-instagram-story');
  var instagramStoryPanel=document.getElementById('instagram-story-panel');
  var instagramStoryCanvas=document.getElementById('instagram-story-renderer');
  var instagramStoryStatus=document.getElementById('instagram-story-status');
  var instagramStoryDownload=document.getElementById('instagram-story-download');
  var photoStrip=document.getElementById('photo-strip');
  var printerSlot=document.querySelector('.printer-slot');
  var frameElements=Array.from(document.querySelectorAll('.print-frame'));
  var retakeButtons=Array.from(document.querySelectorAll('[data-retake]'));
  var printAnimationTimers=[null,null,null];
  var frames=[null,null,null];
  var stream=null;
  var downloadUrl=null;
  var instagramStoryUrl=null;
  var instagramStoryVersion=0;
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
  function lensPresetFor(id){
    return tesseraLenses.find(function(lens){return lens.id===id;})||tesseraLenses[0];
  }
  function currentFrame(){
    if(mode==='linkedin'||mode==='lens'){
      if(retakeIndex===0)return 0;
      return frames[0]===null?0:-1;
    }
    return retakeIndex===null?nextEmptyFrame():retakeIndex;
  }
  function update(){
    var singlePhotoMode=mode==='linkedin'||mode==='lens';
    var count=singlePhotoMode?(frames[0]?1:0):frames.filter(Boolean).length;
    var target=currentFrame();
    frameElements.forEach(function(element,index){
      var image=element.querySelector('img');
      var placeholder=element.querySelector('.print-placeholder');
      var retake=retakeButtons[index];
      var hasPhoto=Boolean(frames[index]);
      if(frames[index])image.src=frames[index];
      else image.removeAttribute('src');
      image.alt=hasPhoto?'Captured photo '+(index+1):'Photo '+(index+1)+' not captured yet';
      image.style.filter=hasPhoto?lensPresetFor(photoLensFilters[index]).filter:'';
      element.classList.toggle('has-photo',hasPhoto);
      element.classList.toggle('is-retake-target',retakeIndex===index);
      placeholder.hidden=hasPhoto;
      retake.disabled=!hasPhoto;
      retake.setAttribute('aria-label',hasPhoto?'Retake photo '+(index+1):'Photo '+(index+1)+' has not been captured');
    });
    progress.textContent=singlePhotoMode?count+' / 1 READY':count+' / 3 PRINTED';
    startOverButton.disabled=count===0;
    downloadButton.disabled=count!==3;
    instagramStoryButton.disabled=count!==3;
    captureButton.disabled=!cameraReady||target<0;
    if(mode==='linkedin'){
      captureLabel.textContent=target<0?(linkedinPhotoSource==='upload'?'REPLACE PHOTO':'HEADSHOT CAPTURED'):(frames[0]?'RETAKE HEADSHOT':'CAPTURE HEADSHOT');
      frameCount.textContent=target<0&&linkedinPhotoSource==='upload'?'PHOTO UPLOADED':(target<0?'HEADSHOT CAPTURED':'HEADSHOT 01 / 01');
      linkedinRetakeButton.disabled=!frames[0];
    }else if(mode==='lens'){
      captureLabel.textContent=target<0?'PHOTO READY':(frames[0]?'RETAKE PHOTO':'CAPTURE PHOTO');
      frameCount.textContent=target<0?'LENS PHOTO READY':'TESSERA LENS · ONE PHOTO';
      tesseraLensRetake.disabled=!frames[0];
    }else if(target<0){
      captureLabel.textContent='ALL FRAMES PRINTED';
      frameCount.textContent='FRAME 03 / 03 · COMPLETE';
    }else{
      captureLabel.textContent=(retakeIndex===null?'CAPTURE PHOTO ':'RETAKE PHOTO ')+(target+1);
      frameCount.textContent='FRAME '+String(target+1).padStart(2,'0')+' / 03';
    }
    if(mode==='lens')hint.textContent=frames[0]?'Your Tessera Lens photo is ready to download or retake.':'Choose one of the five looks, then capture your photo.';
    else if(mode==='linkedin')hint.textContent=frames[0]?'Your headshot is ready to retake or add to a branded post.':'Capture one headshot for your LinkedIn post.';
    else if(count===3&&retakeIndex===null)hint.textContent='Your strip is ready. Retake any frame or download the finished Tessera strip.';
    else if(retakeIndex!==null)hint.textContent='Retaking frame '+(retakeIndex+1)+'. Capture to replace it.';
    else if(count>0)hint.textContent=count+' photo'+(count===1?'':'s')+' printed. '+(3-count)+' more to complete your strip.';
    else hint.textContent='Your shots will print here, one at a time.';
    if(mode==='lens'){
      renderTesseraLensPreview();
    }else if(mode==='linkedin')renderLinkedInPreview();
    if(cameraFrameNote){
      cameraFrameNote.textContent=mode==='lens'
        ?'Your selected look is applied to the photo preview and download.'
        :mode==='linkedin'
          ?'Choose a Tessera Lens look for your live preview and LinkedIn post.'
          :'Only the area inside this frame appears in your photo strip.';
    }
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
  async function uploadLinkedinPhoto(file){
    if(!file)return;
    if(file.type&&!file.type.startsWith('image/')){
      linkedinUploadStatus.textContent='Choose an image file to use in your LinkedIn post.';
      linkedinPhotoUpload.value='';
      return;
    }
    var version=++linkedinUploadVersion;
    var imageUrl=null;
    linkedinPhotoUpload.disabled=true;
    linkedinUploadStatus.textContent='Preparing your photo…';
    try{
      imageUrl=URL.createObjectURL(file);
      var image;
      try{
        image=await loadImage(imageUrl);
      }catch(error){
        throw new Error('The selected photo could not be loaded. Choose a JPG, PNG, or WebP image.');
      }
      if(version!==linkedinUploadVersion||mode!=='linkedin')return;
      var scale=Math.min(1,1600/Math.max(image.naturalWidth,image.naturalHeight));
      var canvas=document.createElement('canvas');
      canvas.width=Math.max(1,Math.round(image.naturalWidth*scale));
      canvas.height=Math.max(1,Math.round(image.naturalHeight*scale));
      var context=canvas.getContext('2d');
      if(!context)throw new Error('Photo upload is unavailable in this browser.');
      context.fillStyle='#fff';
      context.fillRect(0,0,canvas.width,canvas.height);
      context.drawImage(image,0,0,canvas.width,canvas.height);
      frames[0]=canvas.toDataURL('image/jpeg',.9);
      photoLensFilters[0]=activeLensId;
      linkedinPhotoSource='upload';
      linkedinCrop={zoom:1,x:0,y:0};
      linkedinCropZoom.value='1';
      linkedinCropZoomValue.value='100%';
      linkedinCropZoomValue.textContent='100%';
      retakeIndex=null;
      setError('');
      linkedinUploadStatus.textContent='Photo ready. It will be used in your LinkedIn post image.';
      update();
    }catch(error){
      if(version!==linkedinUploadVersion||mode!=='linkedin')return;
      console.error('LinkedIn photo upload failed:',error);
      linkedinUploadStatus.textContent=error&&error.message
        ?error.message
        :'The selected photo could not be loaded. Try a JPG, PNG, or WebP image.';
    }finally{
      if(imageUrl)URL.revokeObjectURL(imageUrl);
      if(version===linkedinUploadVersion){
        linkedinPhotoUpload.disabled=false;
        linkedinPhotoUpload.value='';
      }
    }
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
    photoLensFilters[index]=activeLensId;
    if(mode==='strip')clearInstagramStory();
    if(mode==='linkedin'&&index===0){
      linkedinPhotoSource='camera';
      linkedinCrop={zoom:1,x:0,y:0};
      linkedinUploadStatus.textContent='Headshot captured. Upload a different photo here to replace it.';
    }
    retakeIndex=null;
    setError('');
    if(mode==='strip'){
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
    }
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
  function getStripCanvasRect(element,stripRect,scale){
    var rect=element.getBoundingClientRect();
    return {
      x:(rect.left-stripRect.left)*scale,
      y:(rect.top-stripRect.top)*scale,
      width:rect.width*scale,
      height:rect.height*scale
    };
  }
  function renderPhotoStrip(canvas,photoImages,tesseraLogo,graffitiLogo,options){
    options=options||{};
    var stripRect=photoStrip.getBoundingClientRect();
    if(!stripRect.width||!stripRect.height)throw new Error('The photo strip preview is not available. Return to the photo strip and try again.');
    if(!tesseraLogo)throw new Error('The Tessera logo could not be loaded for the photo strip.');
    if(!options.hideGraffitiLogo&&!graffitiLogo)throw new Error('The Graffiti logo could not be loaded for the photo strip.');
    var scale=1080/stripRect.width;
    canvas.width=1080;
    canvas.height=Math.round(stripRect.height*scale);
    var context=canvas.getContext('2d');
    if(!context)throw new Error('Photo-strip rendering is unavailable in this browser.');
    context.fillStyle='#050505';
    context.fillRect(0,0,canvas.width,canvas.height);

    context.fillStyle='#f1eee7';
    var leftPerforation=16*scale;
    var rightPerforation=(stripRect.width-16)*scale;
    for(var holeY=12;holeY<stripRect.height;holeY+=24){
      [leftPerforation,rightPerforation].forEach(function(holeX){
        context.beginPath();
        context.ellipse(holeX,holeY*scale,4*scale,6*scale,0,0,Math.PI*2);
        context.fill();
      });
    }
    var imageWraps=Array.from(photoStrip.querySelectorAll('.print-image-wrap'));
    imageWraps.forEach(function(wrap,index){
      var rect=getStripCanvasRect(wrap,stripRect,scale);
      context.fillStyle='#f3f0e9';
      context.fillRect(rect.x,rect.y,rect.width,rect.height);
      context.save();
      context.filter=lensPresetFor(photoLensFilters[index]).filter;
      drawCover(context,photoImages[index],rect.x,rect.y,rect.width,rect.height);
      context.restore();
    });

    Array.from(photoStrip.querySelectorAll('.strip-divider')).forEach(function(divider){
      var dividerRect=getStripCanvasRect(divider,stripRect,scale);
      context.fillStyle='#050505';
      context.fillRect(dividerRect.x,dividerRect.y,dividerRect.width,dividerRect.height);
      Array.from(divider.querySelectorAll('.strip-gemstone')).forEach(function(stone){
        var rect=getStripCanvasRect(stone,stripRect,scale);
        var base=stone.classList.contains('strip-gemstone--teal')||stone.classList.contains('strip-gemstone--coral')
          ?'#73988a'
          :'#b99a61';
        drawFacetStone(context,rect.x,rect.y,rect.width,base,'#e6d5aa');
      });
      var logo=divider.querySelector('img');
      if(logo&&tesseraLogo){
        var logoRect=getStripCanvasRect(logo,stripRect,scale);
        drawContain(context,tesseraLogo,logoRect.x,logoRect.y,logoRect.width,logoRect.height);
      }else{
        context.fillStyle='#f1eee7';
        context.font='700 '+Math.round(22*scale)+'px "Space Mono", monospace';
        context.textAlign='center';
        context.fillText('TESSERA',dividerRect.x+dividerRect.width/2,dividerRect.y+dividerRect.height*.7);
      }
    });

    var footer=photoStrip.querySelector('.strip-footer');
    var footerRect=getStripCanvasRect(footer,stripRect,scale);
    var logoElement=footer.querySelector('.strip-footer-graffiti');
    if(!options.hideGraffitiLogo&&graffitiLogo&&logoElement){
      var logoStyle=window.getComputedStyle(logoElement);
      var logoWidth=parseFloat(logoStyle.width)*scale;
      var logoHeight=parseFloat(logoStyle.height)*scale;
      var transform=logoStyle.transform;
      var angle=0;
      if(transform&&transform!=='none'){
        var matrix=transform.slice(transform.indexOf('(')+1,transform.lastIndexOf(')')).split(',');
        angle=Math.atan2(parseFloat(matrix[1]),parseFloat(matrix[0]));
      }
      context.save();
      context.translate(footerRect.x+footerRect.width/2,footerRect.y+footerRect.height/2);
      context.rotate(angle);
      context.shadowColor='rgba(0,0,0,.8)';
      context.shadowBlur=5*scale;
      context.shadowOffsetY=5*scale;
      drawContain(context,graffitiLogo,-logoWidth/2,-logoHeight/2,logoWidth,logoHeight);
      context.restore();
    }
    context.strokeStyle='#252525';
    context.lineWidth=2*scale;
    context.strokeRect(context.lineWidth/2,context.lineWidth/2,canvas.width-context.lineWidth,canvas.height-context.lineWidth);
    return canvas;
  }
  function drawStorySparkle(context,x,y,size,color){
    context.save();
    context.beginPath();
    for(var point=0;point<8;point++){
      var angle=-Math.PI/2+point*Math.PI/4;
      var radius=point%2===0?size:size*.2;
      var starX=x+Math.cos(angle)*radius;
      var starY=y+Math.sin(angle)*radius;
      if(point===0)context.moveTo(starX,starY);
      else context.lineTo(starX,starY);
    }
    context.closePath();
    context.fillStyle=color;
    context.shadowColor=color;
    context.shadowBlur=size*2;
    context.fill();
    context.restore();
  }
  function drawStoryStarCluster(context,points){
    context.save();
    points.forEach(function(point,index){
      if(index===0||index===points.length-1){
        drawStorySparkle(context,point[0],point[1],point[2],'rgba(237,231,211,.92)');
      }else{
        context.beginPath();
        context.arc(point[0],point[1],point[2]*.55,0,Math.PI*2);
        context.fillStyle='rgba(224,232,248,.88)';
        context.fill();
      }
    });
    context.restore();
  }
  function drawStoryShootingStar(context,x,y,tailX,tailY){
    context.save();
    var trail=context.createLinearGradient(tailX,tailY,x,y);
    trail.addColorStop(0,'rgba(204,220,255,0)');
    trail.addColorStop(1,'rgba(255,246,215,.95)');
    context.beginPath();
    context.moveTo(tailX,tailY);
    context.lineTo(x,y);
    context.lineCap='round';
    context.strokeStyle=trail;
    context.lineWidth=5;
    context.shadowColor='rgba(218,231,255,.9)';
    context.shadowBlur=16;
    context.stroke();
    drawStorySparkle(context,x,y,8,'rgba(255,250,228,.98)');
    context.restore();
  }
  function drawInstagramStory(stripCanvas,graffitiLogo){
    var canvas=instagramStoryCanvas;
    canvas.width=1080;
    canvas.height=1920;
    var context=canvas.getContext('2d');
    if(!context)throw new Error('Instagram Story rendering is unavailable in this browser.');
    context.fillStyle='#000000';
    context.fillRect(0,0,canvas.width,canvas.height);
    var starSeed=2027;
    function randomStarValue(){
      starSeed=(starSeed*1664525+1013904223)>>>0;
      return starSeed/4294967296;
    }
    for(var starIndex=0;starIndex<190;starIndex++){
      var starX=randomStarValue()*canvas.width;
      var starY=randomStarValue()*canvas.height;
      var starSize=.7+randomStarValue()*2;
      context.beginPath();
      context.arc(starX,starY,starSize,0,Math.PI*2);
      context.fillStyle=starIndex%4===0?'rgba(226,222,210,.72)':'rgba(171,194,232,.58)';
      context.fill();
    }
    drawStoryStarCluster(context,[[88,520,14],[158,465,5],[232,500,4],[196,575,11]]);
    drawStoryStarCluster(context,[[848,500,13],[910,445,5],[986,492,4],[932,565,11]]);
    drawStoryStarCluster(context,[[92,990,13],[160,925,5],[237,974,4],[198,1050,10]]);
    drawStoryStarCluster(context,[[846,1010,13],[910,950,5],[988,1005,4],[934,1075,10]]);
    drawStoryStarCluster(context,[[93,1402,12],[164,1350,4],[232,1400,9]]);
    drawStorySparkle(context,260,690,13,'rgba(238,223,176,.9)');
    drawStorySparkle(context,814,790,13,'rgba(238,223,176,.9)');
    drawStoryShootingStar(context,860,1275,1020,1175);
    context.strokeStyle='rgba(214,183,102,.48)';
    context.lineWidth=2;
    context.strokeRect(36,36,canvas.width-72,canvas.height-72);

    context.textAlign='center';
    context.fillStyle='#d9bd73';
    context.font='700 22px "Space Mono", monospace';
    context.fillText('GRAFFITI ’27  ·  TESSERA PHOTO DUMP',540,112);
    context.fillStyle='#f3ead4';
    context.font='400 82px "Permanent Marker", cursive';
    context.lineJoin='round';
    context.lineWidth=6;
    context.strokeStyle='#000000';
    context.strokeText('A little piece of',540,220);
    context.fillText('A little piece of',540,220);
    context.fillStyle='#e2c26e';
    context.save();
    context.translate(540,325);
    context.rotate(-.035);
    context.font='400 112px "Permanent Marker", cursive';
    context.strokeText('Tessera.',0,0);
    context.fillText('Tessera.',0,0);
    context.restore();
    context.fillStyle='#c7c8b6';
    context.font='400 30px "Permanent Marker", cursive';
    context.fillText('a little loud, a little blurry, all ours.',540,383);

    var aspect=stripCanvas.width/stripCanvas.height;
    var maxStoryStripHeight=1120;
    var stripHeight=Math.min(maxStoryStripHeight,stripCanvas.height);
    var stripWidth=stripHeight*aspect;
    var stripX=(canvas.width-stripWidth)/2;
    var stripY=430;
    context.save();
    context.translate(canvas.width/2,stripY+stripHeight/2);
    context.rotate(-.018);
    context.fillStyle='#d6c18f';
    context.shadowColor='rgba(0,0,0,.55)';
    context.shadowBlur=28;
    context.shadowOffsetY=16;
    context.fillRect(-stripWidth/2-13,-stripHeight/2-13,stripWidth+26,stripHeight+26);
    context.shadowColor='transparent';
    context.drawImage(stripCanvas,-stripWidth/2,-stripHeight/2,stripWidth,stripHeight);
    context.restore();

    if(graffitiLogo)drawContain(context,graffitiLogo,150,1610,780,260);
    return canvas;
  }
  function clearInstagramStory(){
    instagramStoryVersion++;
    instagramStoryPanel.hidden=true;
    instagramStoryDownload.removeAttribute('href');
    instagramStoryDownload.hidden=true;
    if(instagramStoryUrl){
      URL.revokeObjectURL(instagramStoryUrl);
      instagramStoryUrl=null;
    }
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
  function canvasToBlob(canvas){
    return new Promise(function(resolve,reject){
      if(typeof canvas.toBlob!=='function'){
        reject(new Error('PNG downloads are not supported in this browser.'));
        return;
      }
      canvas.toBlob(function(blob){
        if(blob)resolve(blob);
        else reject(new Error('The image could not be prepared for download. Please try again.'));
      },'image/png');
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
  function loadLinkedinAssets(){
    if(!linkedinAssetsPromise){
      linkedinAssetsPromise=Promise.all([
        loadImage(new URL('./images/graffiti.png',location.href).href),
        loadImage(new URL('./images/tessera.png',location.href).href),
        loadImage(new URL('./images/scit.png',location.href).href)
      ]).then(function(images){
        return {graffiti:images[0],tessera:images[1],scit:images[2]};
      });
    }
    return linkedinAssetsPromise;
  }
  function drawWrappedText(context,text,x,y,maxWidth,lineHeight){
    var lines=[];
    var line='';
    text.split(/\s+/).forEach(function(word){
      var candidate=line?line+' '+word:word;
      if(line&&context.measureText(candidate).width>maxWidth){
        lines.push(line);
        line=word;
      }else line=candidate;
    });
    if(line)lines.push(line);
    lines.forEach(function(value,index){context.fillText(value,x,y+index*lineHeight);});
    return y+lines.length*lineHeight;
  }
  function getLinkedinCropGeometry(photo,size){
    var scale=Math.max(size/photo.naturalWidth,size/photo.naturalHeight)*linkedinCrop.zoom;
    var width=photo.naturalWidth*scale;
    var height=photo.naturalHeight*scale;
    var maxX=Math.max(0,(width-size)/(2*size));
    var maxY=Math.max(0,(height-size)/(2*size));
    linkedinCrop.x=Math.max(-maxX,Math.min(maxX,linkedinCrop.x));
    linkedinCrop.y=Math.max(-maxY,Math.min(maxY,linkedinCrop.y));
    return {
      width:width,
      height:height,
      left:(size-width)/2+linkedinCrop.x*size,
      top:(size-height)/2+linkedinCrop.y*size
    };
  }
  function updateLinkedinCropEditor(photo){
    var enabled=Boolean(photo&&linkedinPhotoSource==='upload');
    linkedinCropEditor.hidden=!enabled;
    linkedinCropPhoto=enabled?photo:null;
    if(!enabled)return;
    if(linkedinCropImage.dataset.source!==frames[0]){
      linkedinCropImage.src=frames[0];
      linkedinCropImage.dataset.source=frames[0];
    }
    linkedinCropImage.style.filter=lensPresetFor(photoLensFilters[0]).filter;
    var size=linkedinCropPreview.clientWidth;
    if(!size)return;
    var geometry=getLinkedinCropGeometry(photo,size);
    linkedinCropImage.style.width=geometry.width+'px';
    linkedinCropImage.style.height=geometry.height+'px';
    linkedinCropImage.style.left=geometry.left+'px';
    linkedinCropImage.style.top=geometry.top+'px';
    linkedinCropZoomValue.value=Math.round(linkedinCrop.zoom*100)+'%';
    linkedinCropZoomValue.textContent=linkedinCropZoomValue.value;
  }
  function queueLinkedinCropRender(){
    if(linkedinCropRenderTimer!==null)window.clearTimeout(linkedinCropRenderTimer);
    linkedinCropRenderTimer=window.setTimeout(function(){
      linkedinCropRenderTimer=null;
      renderLinkedInPreview();
    },80);
  }
  function drawLinkedinTemplate(photo,assets){
    var canvas=linkedinCanvas;
    var context=canvas.getContext('2d');
    if(!context)throw new Error('LinkedIn post preview is unavailable in this browser.');
    var templates={
      classic:{background:'#0a2d53',panel:'#104675',accent:'#f0c96d',secondary:'#46b7c8',ink:'#f4f6fb',muted:'#bbccdc'},
      mosaic:{background:'#084b73',panel:'#0b3e67',accent:'#43c5b8',secondary:'#e7c16f',ink:'#f4f8fc',muted:'#bfd5e3'},
      editorial:{background:'#eaf2fa',panel:'#174d7d',accent:'#23649a',secondary:'#5ba9cf',ink:'#173654',muted:'#526d86'},
      afterglow:{background:'#101f48',panel:'#1b3970',accent:'#f0cb78',secondary:'#67cee0',ink:'#f5f4ec',muted:'#c3d1e1'}
    };
    var design=templates[activeTemplate]||templates.classic;
    canvas.width=1080;
    canvas.height=1350;
    context.fillStyle=design.background;
    context.fillRect(0,0,canvas.width,canvas.height);
    context.fillStyle=design.secondary;
    context.globalAlpha=.16;
    if(activeTemplate==='mosaic'){
      context.fillRect(0,0,24,canvas.height);
      context.fillRect(canvas.width-24,0,24,canvas.height);
      context.fillRect(0,1332,canvas.width,18);
    }else if(activeTemplate==='editorial'){
      context.fillRect(0,0,canvas.width,18);
      context.fillRect(0,1332,canvas.width,18);
    }else if(activeTemplate==='afterglow'){
      context.fillRect(0,0,canvas.width,18);
      context.fillRect(0,canvas.height-18,canvas.width,18);
    }else{
      context.fillRect(0,0,canvas.width,12);
      context.fillRect(0,canvas.height-12,canvas.width,12);
    }
    context.globalAlpha=1;

    drawContain(context,assets.scit,230,48,620,122);

    var textCenterX=300,textWidth=450;
    context.textAlign='center';
    context.fillStyle=design.ink;
    context.font='36px "Times New Roman", Georgia, serif';
    context.fillText('I am officially a part of',textCenterX,340);
    context.font='bold 47px "Times New Roman", Georgia, serif';
    context.fillText("Graffiti '27: Tessera,",textCenterX,394);
    context.font='36px "Times New Roman", Georgia, serif';
    context.fillText('SCIT’s flagship annual',textCenterX,440);
    context.fillText('techno-managerial fest!',textCenterX,480);
    context.fillStyle=design.muted;
    context.font='33px "Times New Roman", Georgia, serif';
    var bodyEnd=drawWrappedText(
      context,
      'Tessera is all about bringing together diverse ideas, unique talents, and relentless energy to create something extraordinary.',
      textCenterX,552,textWidth,42
    );
    var identityY=bodyEnd+100;
    context.fillStyle=design.ink;
    context.font='bold 100px "Times New Roman", Georgia, serif';
    var nameEnd=drawWrappedText(context,linkedinName,textCenterX,identityY,textWidth,110);
    identityY=nameEnd-110;
    var affiliation=[linkedinDesignation,linkedinCompany].filter(Boolean).join(' · ');
    if(affiliation){
      context.fillStyle=design.muted;
      context.font='27px "Times New Roman", Georgia, serif';
      identityY=drawWrappedText(context,affiliation,textCenterX,identityY+44,textWidth,34)-34;
    }
    context.fillStyle=design.accent;
    context.font='italic 32px "Times New Roman", Georgia, serif';
    drawWrappedText(context,'Every piece shapes the picture',textCenterX,identityY+86,textWidth,40);

    var centerX=810,centerY=690,photoRadius=210;
    context.beginPath();
    context.arc(centerX,centerY,237,0,Math.PI*2);
    context.fillStyle=design.panel;
    context.fill();
    context.strokeStyle=design.accent;
    context.lineWidth=7;
    context.stroke();
    context.beginPath();
    context.arc(centerX,centerY,222,0,Math.PI*2);
    context.strokeStyle=design.secondary;
    context.lineWidth=2;
    context.stroke();
    context.save();
    context.beginPath();
    context.arc(centerX,centerY,photoRadius,0,Math.PI*2);
    context.clip();
    if(photo){
      var crop=getLinkedinCropGeometry(photo,photoRadius*2);
      context.filter=lensPresetFor(photoLensFilters[0]).filter;
      context.drawImage(photo,centerX-photoRadius+crop.left,centerY-photoRadius+crop.top,crop.width,crop.height);
    }else{
      var placeholder=context.createLinearGradient(centerX-photoRadius,centerY-photoRadius,centerX+photoRadius,centerY+photoRadius);
      placeholder.addColorStop(0,design.panel);
      placeholder.addColorStop(1,design.background);
      context.fillStyle=placeholder;
      context.fillRect(centerX-photoRadius,centerY-photoRadius,photoRadius*2,photoRadius*2);
      context.fillStyle=design.ink;
      context.textAlign='center';
      context.font='600 25px "Times New Roman", Georgia, serif';
      context.fillText('YOUR HEADSHOT',centerX,centerY);
    }
    context.restore();

    drawContain(context,assets.graffiti,70,1050,450,280);
    drawContain(context,assets.tessera,570,1050,500,280);
  }
  function syncLinkedinActions(){
    var disabled=!frames[0]||!linkedinReady;
    linkedinDownloadButton.setAttribute('aria-disabled',String(disabled));
    linkedinDownloadButton.tabIndex=disabled?-1:0;
    if(disabled)linkedinDownloadButton.removeAttribute('href');
    else if(linkedinDownloadUrl)linkedinDownloadButton.href=linkedinDownloadUrl;
    linkedinRetakeButton.disabled=!frames[0];
  }
  async function renderLinkedInPreview(){
    var version=++linkedinRenderVersion;
    linkedinReady=false;
    linkedinImageBlob=null;
    linkedinShareUnavailable=false;
    if(linkedinDownloadUrl){
      URL.revokeObjectURL(linkedinDownloadUrl);
      linkedinDownloadUrl=null;
    }
    linkedinDownloadButton.removeAttribute('href');
    syncLinkedinActions();
    try{
      var assets=await loadLinkedinAssets();
      var photo=frames[0]?await loadImage(frames[0]):null;
      if(version!==linkedinRenderVersion)return;
      updateLinkedinCropEditor(photo);
      drawLinkedinTemplate(photo,assets);
      var imageBlob=photo?await canvasToBlob(linkedinCanvas):null;
      if(version!==linkedinRenderVersion)return;
      linkedinImageBlob=imageBlob;
      linkedinDownloadUrl=imageBlob?URL.createObjectURL(imageBlob):null;
      linkedinReady=Boolean(photo&&imageBlob);
      syncLinkedinActions();
      if(photo){
        var selected=linkedinTemplateButtons.find(function(button){return button.dataset.template===activeTemplate;});
        linkedinStatus.textContent=(selected?selected.textContent.trim():'Selected')+' template is ready to download.';
      }else linkedinStatus.textContent='Capture a headshot to preview your post.';
    }catch(error){
      if(version!==linkedinRenderVersion)return;
      linkedinStatus.textContent=error&&error.message?error.message:'The LinkedIn post preview could not be prepared.';
      syncLinkedinActions();
    }
  }
  async function renderTesseraLensPreview(){
    var version=++tesseraLensRenderVersion;
    if(tesseraLensPreviewUrl){
      URL.revokeObjectURL(tesseraLensPreviewUrl);
      tesseraLensPreviewUrl=null;
    }
    tesseraLensDownload.hidden=true;
    tesseraLensDownload.removeAttribute('href');
    if(!frames[0]){
      tesseraLensPhoto.hidden=true;
      tesseraLensPhoto.removeAttribute('src');
      tesseraLensPlaceholder.hidden=false;
      tesseraLensStatus.textContent='Choose a look and capture a photo to get started.';
      return;
    }
    tesseraLensPhoto.hidden=true;
    tesseraLensPlaceholder.hidden=true;
    var selectedLens=lensPresetFor(photoLensFilters[0]);
    tesseraLensStatus.textContent='Applying the '+selectedLens.name+' look…';
    try{
      var photo=await loadImage(frames[0]);
      if(version!==tesseraLensRenderVersion)return;
      var canvas=document.createElement('canvas');
      canvas.width=photo.naturalWidth;
      canvas.height=photo.naturalHeight;
      var context=canvas.getContext('2d');
      if(!context)throw new Error('Tessera Lens rendering is unavailable in this browser.');
      context.filter=selectedLens.filter;
      context.drawImage(photo,0,0);
      var imageBlob=await canvasToBlob(canvas);
      if(version!==tesseraLensRenderVersion)return;
      tesseraLensPreviewUrl=URL.createObjectURL(imageBlob);
      tesseraLensPhoto.src=tesseraLensPreviewUrl;
      tesseraLensPhoto.hidden=false;
      tesseraLensDownload.href=tesseraLensPreviewUrl;
      tesseraLensDownload.download='tessera-lens-'+selectedLens.id+'.png';
      tesseraLensDownload.hidden=false;
      tesseraLensStatus.textContent=selectedLens.name+' is ready. Download your photo or choose another look.';
    }catch(error){
      if(version!==tesseraLensRenderVersion)return;
      tesseraLensPlaceholder.hidden=false;
      tesseraLensStatus.textContent=error&&error.message?error.message:'Your Tessera Lens photo could not be prepared. Please try again.';
    }
  }
  function setMode(nextMode){
    mode=nextMode;
    var choosing=mode==='choose';
    var showingEditor=mode==='strip'||mode==='linkedin'||mode==='lens';
    formatPicker.hidden=!choosing;
    modeToolbar.hidden=choosing||mode==='linkedin-details';
    linkedinDetails.hidden=mode!=='linkedin-details';
    linkedinUploadRow.hidden=mode!=='linkedin';
    boothLayout.hidden=!showingEditor;
    printerStation.hidden=mode!=='strip';
    tesseraLensStation.hidden=mode!=='lens';
    linkedinStation.hidden=mode!=='linkedin';
    boothLayout.classList.toggle('is-linkedin',mode==='linkedin');
    boothLayout.classList.toggle('is-lens',mode==='lens');
    modeName.textContent=mode==='linkedin'?'LINKEDIN POST':mode==='lens'?'TESSERA LENS':'PHOTO STRIP';
    update();
  }
  function downloadLinkedinImage(event){
    if(!frames[0]||!linkedinReady||!linkedinImageBlob)return;
    if(linkedinShareUnavailable)return;
    var isMobile=/Android|iPhone|iPad|iPod/i.test(navigator.userAgent)
      ||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
    if(!isMobile||typeof File!=='function'||typeof navigator.share!=='function'||typeof navigator.canShare!=='function')return;
    var file=new File([linkedinImageBlob],'graffiti-2027-linkedin-headshot.png',{type:'image/png'});
    try{
      if(!navigator.canShare({files:[file]}))return;
      event.preventDefault();
      linkedinStatus.textContent='Choose Save Image or Save to Files in the share menu.';
      navigator.share({files:[file],title:'Graffiti 2027 LinkedIn image'}).then(function(){
        linkedinStatus.textContent='Your image is ready to use. If you chose Save Image or Save to Files, it is on your device.';
      }).catch(function(error){
        if(error&&error.name==='AbortError'){
          linkedinShareUnavailable=true;
          linkedinStatus.textContent='Sharing was cancelled. Tap Download Image again to download it directly.';
        }else{
          linkedinShareUnavailable=true;
          linkedinStatus.textContent='The share menu could not open. Tap Download Image again for a direct download.';
        }
      });
    }catch(error){
      linkedinShareUnavailable=true;
      linkedinStatus.textContent='The share menu could not open. Tap Download Image again for a direct download.';
    }
  }
  async function downloadStrip(){
    if(frames.some(function(frame){return !frame;}))return;
    downloadButton.disabled=true;
    hint.textContent='Preparing your Tessera strip…';
    try{
      var results=await Promise.all([
        Promise.all(frames.map(loadImage)),
        loadExportLogo('.strip-divider img'),
        loadExportLogo('.strip-footer-graffiti')
      ]);
      var photoImages=results[0];
      var tesseraLogo=results[1];
      var graffitiLogo=results[2];
      var canvas=document.getElementById('strip-renderer');
      renderPhotoStrip(canvas,photoImages,tesseraLogo,graffitiLogo);
      var imageBlob=await canvasToBlob(canvas);
      clearDownloadFallback();
      downloadUrl=URL.createObjectURL(imageBlob);
      var link=document.createElement('a');
      link.href=downloadUrl;
      link.download='graffiti-2027-tessera-photo-strip.png';
      link.target='_blank';
      link.rel='noopener';
      link.hidden=true;
      document.body.appendChild(link);
      link.click();
      link.remove();
      var fallback=document.getElementById('download-fallback');
      fallback.href=downloadUrl;
      fallback.hidden=false;
      fallback.target='_blank';
      fallback.rel='noopener';
      downloadButton.disabled=false;
      hint.textContent='Your strip is ready. If your phone does not start the download, tap the link below to open or save it.';
    }catch(error){
      downloadButton.disabled=false;
      hint.textContent=error&&error.message?error.message:'The photo strip could not be prepared. Please try again.';
    }
  }
  async function generateInstagramStory(){
    if(frames.some(function(frame){return !frame;}))return;
    clearInstagramStory();
    var version=instagramStoryVersion;
    var photoFrames=frames.slice();
    instagramStoryButton.disabled=true;
    instagramStoryStatus.textContent='Putting your Tessera photo dump together…';
    try{
      var results=await Promise.all([
        Promise.all(photoFrames.map(loadImage)),
        loadExportLogo('.strip-divider img'),
        loadImage(new URL('./images/graffiti.png',location.href).href),
        document.fonts.load('400 82px "Permanent Marker"')
      ]);
      if(version!==instagramStoryVersion)return;
      var stripCanvas=document.getElementById('strip-renderer');
      renderPhotoStrip(stripCanvas,results[0],results[1],null,{hideGraffitiLogo:true});
      drawInstagramStory(stripCanvas,results[2]);
      var storyBlob=await canvasToBlob(instagramStoryCanvas);
      if(version!==instagramStoryVersion)return;
      instagramStoryUrl=URL.createObjectURL(storyBlob);
      instagramStoryDownload.href=instagramStoryUrl;
      instagramStoryDownload.hidden=false;
      instagramStoryPanel.hidden=false;
      var link=document.createElement('a');
      link.href=instagramStoryUrl;
      link.download='graffiti-2027-tessera-instagram-story.png';
      link.target='_blank';
      link.rel='noopener';
      link.hidden=true;
      document.body.appendChild(link);
      link.click();
      link.remove();
      instagramStoryStatus.textContent='Your 9:16 story is ready. If it does not download, use the link below to save it.';
    }catch(error){
      if(version!==instagramStoryVersion)return;
      instagramStoryStatus.textContent=error&&error.message?error.message:'The Instagram Story could not be prepared. Please try again.';
    }finally{
      instagramStoryButton.disabled=frames.some(function(frame){return !frame;});
    }
  }
  function startOver(){
    linkedinUploadVersion++;
    linkedinPhotoUpload.disabled=false;
    linkedinPhotoUpload.value='';
    linkedinUploadStatus.textContent='Choose a photo from your device instead of using the camera.';
    frames=[null,null,null];
    photoLensFilters=[activeLensId,activeLensId,activeLensId];
    linkedinPhotoSource=null;
    linkedinCrop={zoom:1,x:0,y:0};
    linkedinCropZoom.value='1';
    linkedinCropZoomValue.value='100%';
    linkedinCropZoomValue.textContent='100%';
    linkedinCropDrag=null;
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
    clearInstagramStory();
    setError('');
    update();
  }

  function selectTesseraLens(id){
    activeLensId=lensPresetFor(id).id;
    video.style.filter=lensPresetFor(activeLensId).filter;
    tesseraLensButtons.forEach(function(button){
      var selected=button.dataset.lens===activeLensId;
      button.classList.toggle('is-selected',selected);
      button.setAttribute('aria-pressed',String(selected));
    });
    if((mode==='linkedin'||mode==='lens')&&frames[0])photoLensFilters[0]=activeLensId;
    update();
  }

  document.querySelectorAll('[data-mode]').forEach(function(button){
    button.addEventListener('click',function(){
      if(button.dataset.mode==='linkedin'){
        linkedinDetailsForm.reset();
        linkedinUploadStatus.textContent='Choose a photo from your device instead of using the camera.';
        linkedinName='';
        linkedinDesignation='';
        linkedinCompany='';
        setMode('linkedin-details');
        linkedinNameInput.focus();
      }else setMode(button.dataset.mode);
    });
  });
  tesseraLensButtons.forEach(function(button){
    button.addEventListener('click',function(){selectTesseraLens(button.dataset.lens);});
  });
  linkedinNameInput.addEventListener('input',function(){linkedinNameInput.setCustomValidity('');});
  linkedinDetailsForm.addEventListener('submit',function(event){
    event.preventDefault();
    linkedinName=linkedinNameInput.value.trim();
    if(!linkedinName){
      linkedinNameInput.setCustomValidity('Please enter your name.');
      linkedinNameInput.reportValidity();
      return;
    }
    linkedinDesignation=linkedinDesignationInput.value.trim();
    linkedinCompany=linkedinCompanyInput.value.trim();
    setMode('linkedin');
  });
  linkedinDetailsBackButton.addEventListener('click',function(){setMode('choose');});
  linkedinPhotoUpload.addEventListener('change',function(){
    uploadLinkedinPhoto(linkedinPhotoUpload.files&&linkedinPhotoUpload.files[0]);
  });
  linkedinCropZoom.addEventListener('input',function(){
    linkedinCrop.zoom=Number(linkedinCropZoom.value);
    updateLinkedinCropEditor(linkedinCropPhoto);
    queueLinkedinCropRender();
  });
  linkedinCropReset.addEventListener('click',function(){
    linkedinCrop={zoom:1,x:0,y:0};
    linkedinCropZoom.value='1';
    updateLinkedinCropEditor(linkedinCropPhoto);
    renderLinkedInPreview();
  });
  linkedinCropPreview.addEventListener('pointerdown',function(event){
    if(!linkedinCropPhoto||event.button!==0)return;
    event.preventDefault();
    linkedinCropDrag={
      pointerId:event.pointerId,
      startX:event.clientX,
      startY:event.clientY,
      x:linkedinCrop.x,
      y:linkedinCrop.y,
      size:linkedinCropPreview.clientWidth
    };
    linkedinCropPreview.setPointerCapture(event.pointerId);
    linkedinCropPreview.classList.add('is-dragging');
  });
  linkedinCropPreview.addEventListener('pointermove',function(event){
    if(!linkedinCropDrag||linkedinCropDrag.pointerId!==event.pointerId)return;
    linkedinCrop.x=linkedinCropDrag.x+(event.clientX-linkedinCropDrag.startX)/linkedinCropDrag.size;
    linkedinCrop.y=linkedinCropDrag.y+(event.clientY-linkedinCropDrag.startY)/linkedinCropDrag.size;
    updateLinkedinCropEditor(linkedinCropPhoto);
    queueLinkedinCropRender();
  });
  function finishLinkedinCropDrag(event){
    if(!linkedinCropDrag||linkedinCropDrag.pointerId!==event.pointerId)return;
    linkedinCropDrag=null;
    linkedinCropPreview.classList.remove('is-dragging');
    if(linkedinCropPreview.hasPointerCapture(event.pointerId))linkedinCropPreview.releasePointerCapture(event.pointerId);
    if(linkedinCropRenderTimer!==null){
      window.clearTimeout(linkedinCropRenderTimer);
      linkedinCropRenderTimer=null;
    }
    renderLinkedInPreview();
  }
  linkedinCropPreview.addEventListener('pointerup',finishLinkedinCropDrag);
  linkedinCropPreview.addEventListener('pointercancel',finishLinkedinCropDrag);
  linkedinCropPreview.addEventListener('keydown',function(event){
    var step=event.shiftKey?0.05:0.015;
    if(event.key==='ArrowLeft')linkedinCrop.x-=step;
    else if(event.key==='ArrowRight')linkedinCrop.x+=step;
    else if(event.key==='ArrowUp')linkedinCrop.y-=step;
    else if(event.key==='ArrowDown')linkedinCrop.y+=step;
    else return;
    event.preventDefault();
    updateLinkedinCropEditor(linkedinCropPhoto);
    queueLinkedinCropRender();
  });
  changeFormatButton.addEventListener('click',function(){
    if(frames.some(Boolean)&&!window.confirm('Changing formats will clear your captured photos. Continue?'))return;
    stopCamera();
    startOver();
    setMode('choose');
  });
  linkedinTemplateButtons.forEach(function(button){
    button.addEventListener('click',function(){
      activeTemplate=button.dataset.template;
      linkedinTemplateButtons.forEach(function(option){
        var selected=option===button;
        option.classList.toggle('is-selected',selected);
        option.setAttribute('aria-pressed',String(selected));
      });
      renderLinkedInPreview();
    });
  });
  linkedinRetakeButton.addEventListener('click',function(){
    if(!frames[0])return;
    clearDownloadFallback();
    retakeIndex=0;
    setError('');
    update();
    if(!cameraReady)enableCamera();
  });
  linkedinDownloadButton.addEventListener('click',downloadLinkedinImage);
  tesseraLensRetake.addEventListener('click',function(){
    if(!frames[0])return;
    clearDownloadFallback();
    retakeIndex=0;
    setError('');
    update();
    if(!cameraReady)enableCamera();
  });
  enableButton.addEventListener('click',enableCamera);
  captureButton.addEventListener('click',capturePhoto);
  downloadButton.addEventListener('click',downloadStrip);
  instagramStoryButton.addEventListener('click',generateInstagramStory);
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
  window.addEventListener('pagehide',clearInstagramStory);
  window.addEventListener('pagehide',function(){
    tesseraLensRenderVersion++;
    if(tesseraLensPreviewUrl){
      URL.revokeObjectURL(tesseraLensPreviewUrl);
      tesseraLensPreviewUrl=null;
    }
  });
  window.addEventListener('pagehide',function(){
    if(linkedinDownloadUrl){
      URL.revokeObjectURL(linkedinDownloadUrl);
      linkedinDownloadUrl=null;
    }
  });
  update();
})();
