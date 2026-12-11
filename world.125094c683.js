(function () {
  'use strict';
  const THREE=globalThis.THREE;
  const mount=document.getElementById('world');
  let renderer;
  try{
    renderer=new THREE.WebGLRenderer({alpha:true,antialias:true,powerPreference:'high-performance'});
    buildMosaic();
  }catch(error){
    if(renderer){renderer.dispose();renderer.domElement.remove();}
    console.error('Tessera mosaic initialization failed:',error);
    document.body.classList.add('webgl-unavailable');
    document.body.dataset.worldStatus='fallback';
    window.__graffitiModelFallback=true;
    window.dispatchEvent(new Event('graffiti:model-fallback'));
  }

  function buildMosaic(){
    renderer.setPixelRatio(Math.min(devicePixelRatio,1.8));
    renderer.setClearColor(0x07151a,0);
    renderer.toneMapping=THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure=1.08;
    mount.append(renderer.domElement);

    const scene=new THREE.Scene();
    const camera=new THREE.PerspectiveCamera(36,1,.1,80);
    camera.position.set(0,0,9.2);
    const compactLayout=matchMedia('(max-width:760px)').matches;
    const tesseraLogoImage=document.querySelector('.tessera-centerpiece');
    const tesseraSpinButton=document.querySelector('.tessera-spin-trigger');
    const horizontalOrbitScale=compactLayout?.30:.37;
    const verticalOrbitScale=compactLayout?.30:.39;
    const stoneSizeScale=compactLayout?.82:1;
    const composition=new THREE.Group();
    scene.add(composition);

    const studio=new THREE.Scene();
    studio.background=new THREE.Color(0x071115);
    const dome=new THREE.Mesh(
      new THREE.SphereGeometry(20,32,16),
      new THREE.MeshBasicMaterial({color:0x10232a,side:THREE.BackSide})
    );
    studio.add(dome);
    function softbox(x,y,z,width,height,color,intensity){
      const panel=new THREE.Mesh(
        new THREE.PlaneGeometry(width,height),
        new THREE.MeshBasicMaterial({
          color:new THREE.Color(color).multiplyScalar(intensity),
          side:THREE.DoubleSide
        })
      );
      panel.position.set(x,y,z);
      panel.lookAt(0,0,0);
      studio.add(panel);
    }
    softbox(-5,5,6,3,10,0xffe6a3,4);
    softbox(5,1,4,2,8,0x68d8cf,3);
    softbox(0,8,-2,8,2,0xf5ebd2,3);
    softbox(-4,0,-5,1,7,0xf05037,2);
    softbox(5,-3,-4,4,2,0x16877e,2);
    const pmrem=new THREE.PMREMGenerator(renderer);
    const environment=pmrem.fromScene(studio,.03,.1,50);
    scene.environment=environment.texture;
    pmrem.dispose();
    studio.traverse(object=>{
      if(object.isMesh){object.geometry.dispose();object.material.dispose();}
    });

    scene.add(new THREE.HemisphereLight(0xffefd0,0x12353a,1.35));
    const key=new THREE.DirectionalLight(0xffe2a2,3.4);
    key.position.set(-5,7,6);
    scene.add(key);
    const rim=new THREE.DirectionalLight(0x28c9bd,2.7);
    rim.position.set(4,3,-4);
    scene.add(rim);
    const warmth=new THREE.PointLight(0xe9a83f,8,9);
    warmth.position.set(-2,-1,3);
    scene.add(warmth);

    const stoneColors=[
      new THREE.Color(0x087d78),
      new THREE.Color(0x064c53),
      new THREE.Color(0xd99a2b),
      new THREE.Color(0xf5d58b),
      new THREE.Color(0xd83f2d),
      new THREE.Color(0x347d70)
    ];
    const stoneMaterial=new THREE.MeshPhysicalMaterial({
      color:0xffffff,vertexColors:true,metalness:.12,roughness:.62,
      clearcoat:.14,clearcoatRoughness:.5,envMapIntensity:.9,flatShading:true
    });
    function addMesh(geometry,mat,parent){
      const object=new THREE.Mesh(geometry,mat);
      object.castShadow=true;
      object.receiveShadow=true;
      parent.add(object);
      return object;
    }
    function random(seed){
      const value=Math.sin(seed*127.1+311.7)*43758.5453123;
      return value-Math.floor(value);
    }
    function stoneGeometry(seed,color){
      const indexed=new THREE.IcosahedronGeometry(1,1);
      const vertices=indexed.attributes.position;
      for(let i=0;i<vertices.count;i++){
        const x=vertices.getX(i),y=vertices.getY(i),z=vertices.getZ(i);
        const vertexSeed=seed*131+Math.round(x*1000)*13+Math.round(y*1000)*17+Math.round(z*1000)*19;
        const radius=.74+random(vertexSeed)*.44;
        vertices.setXYZ(i,x*radius,y*radius,z*radius);
      }
      const geometry=indexed.index?indexed.toNonIndexed():indexed;
      if(geometry!==indexed)indexed.dispose();
      const positions=geometry.attributes.position;
      const colors=new Float32Array(positions.count*3);
      const shades=new Float32Array(positions.count);
      for(let i=0;i<positions.count;i+=3){
        const shade=.68+random(seed*71+i)*.52;
        for(let vertex=0;vertex<3;vertex++){
          const offset=(i+vertex)*3;
          colors[offset]=color.r*shade;
          colors[offset+1]=color.g*shade;
          colors[offset+2]=color.b*shade;
          shades[i+vertex]=shade;
        }
      }
      geometry.setAttribute('color',new THREE.BufferAttribute(colors,3));
      geometry.userData.paletteShades=shades;
      geometry.computeVertexNormals();
      return geometry;
    }

    const orbitTilt=.24;
    const tiles=[];
    const mobileStonePositions=[[-1.3,-.14],[1.04,-.14],[1.4,-.34],[-.92,-.48],[.95,-.48]];
    const mobileSpinnerStoneIndices=new Set([0,2,4]);
    const innerSpinnerStoneIndices=new Set([0,5,10]);
    const tileCount=compactLayout?mobileStonePositions.length:48;
    for(let i=0;i<tileCount;i++){
      const angle=(i/tileCount)*Math.PI*2+(random(i+1)-.5)*(Math.PI*2/tileCount*.55);
      const group=new THREE.Group();
      composition.add(group);
      const color=stoneColors[(i*5+Math.floor(random(i+21)*2))%stoneColors.length];
      const stone=addMesh(stoneGeometry(i+1,color),stoneMaterial,group);
      const baseScale=new THREE.Vector3(
        (.14+random(i+31)*.085)*stoneSizeScale,
        (.12+random(i+47)*.075)*stoneSizeScale,
        (.09+random(i+59)*.065)*stoneSizeScale
      );
      stone.scale.copy(baseScale);
      stone.rotation.set(random(i+71)*Math.PI,random(i+83)*Math.PI,random(i+97)*Math.PI);
      const tile={
        group,stone,baseScale,angle,phase:i*.63,
        radius:.94+random(i+109)*.13,
        rotation:stone.rotation.clone()
      };
      stone.userData.dragItem=tile;
      tiles.push(tile);
    }

    const innerStones=[];
    const innerStoneCount=compactLayout?0:16;
    for(let i=0;i<innerStoneCount;i++){
      const angle=(i/innerStoneCount)*Math.PI*2+(random(i+251)-.5)*.11;
      const group=new THREE.Group();
      composition.add(group);
      const color=stoneColors[(i*3+Math.floor(random(i+263)*2))%stoneColors.length];
      const stone=addMesh(stoneGeometry(i+277,color),stoneMaterial,group);
      const scale=.055+random(i+283)*.035;
      const baseScale=new THREE.Vector3(scale*1.15,scale*.86,scale*.78);
      stone.scale.copy(baseScale);
      stone.rotation.set(random(i+293)*Math.PI,random(i+307)*Math.PI,random(i+313)*Math.PI);
      const innerStone={
        group,stone,baseScale,angle,
        radius:.61+random(i+317)*.055,
        rotation:stone.rotation.clone(),
        phase:i*.77
      };
      stone.userData.dragItem=innerStone;
      innerStones.push(innerStone);
    }

    const gems=[];
    const gemCount=compactLayout?0:18;
    for(let i=0;i<gemCount;i++){
      const angle=(i/gemCount)*Math.PI*2+(random(i+127)-.5)*.07;
      const group=new THREE.Group();
      composition.add(group);
      const color=stoneColors[(i*5+2)%stoneColors.length];
      const stone=addMesh(stoneGeometry(i+151,color),stoneMaterial,group);
      const scale=.035+random(i+163)*.035;
      const baseScale=new THREE.Vector3(scale*1.2,scale,scale*.8);
      stone.scale.copy(baseScale);
      const gem={group,stone,baseScale,angle,phase:i*1.13,radius:.78+random(i+179)*.12};
      stone.userData.dragItem=gem;
      gems.push(gem);
    }

    const dragItems=[...tiles,...innerStones,...gems];
    dragItems.forEach(item=>{
      item.originalColors=item.stone.geometry.attributes.color.array.slice();
    });
    const paletteAnimations=[];
    const paletteButtons=Array.from(document.querySelectorAll('.scene-palette [data-palette-color]'));
    const raycastMeshes=dragItems.map(item=>item.stone);
    const raycaster=new THREE.Raycaster();
    const pointer=new THREE.Vector2();
    const dragPlane=new THREE.Plane();
    const dragNormal=new THREE.Vector3();
    const dragIntersection=new THREE.Vector3();
    const dragWorldPosition=new THREE.Vector3();
    const returningStones=new Map();
    const collisionStates=new Map(dragItems.map(item=>[item,{
      offset:new THREE.Vector3(),
      velocity:new THREE.Vector3(),
      target:new THREE.Vector3()
    }]));
    const collisionDelta=new THREE.Vector3();
    let activeDrag=null;

    const orbitLines=[];
    const unitCircle=new THREE.EllipseCurve(0,0,1,1,0,Math.PI*2,false,0).getPoints(240);
    const orbitScales=compactLayout?[]:[1,.84,.64];
    for(const scale of orbitScales){
      const points=unitCircle.map(point=>new THREE.Vector3(
        point.x,point.y*Math.cos(orbitTilt),point.y*Math.sin(orbitTilt)
      ));
      const geometry=new THREE.BufferGeometry().setFromPoints(points);
      const line=new THREE.LineLoop(geometry,new THREE.LineBasicMaterial({
        color:scale===.84?0x2a9e91:0xb89550,transparent:true,
        opacity:scale===1?.2:scale===.84?.12:.08,depthWrite:false
      }));
      composition.add(line);
      orbitLines.push({line,scale});
    }
    const spinnerRingPoints=Array.from({length:180},(_,index)=>{
      const angle=(index/180)*Math.PI*2;
      return new THREE.Vector3(Math.cos(angle),Math.sin(angle)*.46,0);
    });
    const spinnerRing=new THREE.LineLoop(
      new THREE.BufferGeometry().setFromPoints(spinnerRingPoints),
      new THREE.LineBasicMaterial({color:0xdcc27d,transparent:true,opacity:0,depthWrite:false,depthTest:false})
    );
    spinnerRing.visible=false;
    spinnerRing.renderOrder=2;
    composition.add(spinnerRing);

    const dustCount=compactLayout?12:180;
    const dustPositions=new Float32Array(dustCount*3);
    const dustOrbit=[];
    for(let i=0;i<dustCount;i++){
      if(compactLayout){
        dustOrbit.push({
          x:(random(i+191)-.5)*2.5,
          y:(random(i+223)-.5)*2.3,
          z:(random(i+251)-.5)*.45
        });
      }else{
        const angle=random(i+191)*Math.PI*2;
        const radius=.91+random(i+223)*.22;
        dustOrbit.push({angle,radius});
      }
    }
    const dustGeometry=new THREE.BufferGeometry();
    dustGeometry.setAttribute('position',new THREE.BufferAttribute(dustPositions,3));
    const dustMaterial=new THREE.PointsMaterial({
      color:0xf0cb83,size:compactLayout?.011:.014,transparent:true,opacity:compactLayout?.32:.42,
      sizeAttenuation:true,depthWrite:false
    });
    const dust=new THREE.Points(dustGeometry,dustMaterial);
    composition.add(dust);

    const reduced=matchMedia('(prefers-reduced-motion: reduce)');
    let elapsed=0,last=performance.now(),lastDraw=0,raf=null;
    let introStartedAt=null;
    let pointerX=0,targetX=0;
    let spinStartedAt=null;
    const spinDuration=3600;
    let ready=false,contextLost=false;
    function positionItem(item,x,y,z){
      if(activeDrag&&activeDrag.item===item)return;
      const returning=returningStones.get(item);
      if(returning){
        const progress=Math.min((performance.now()-returning.started)/760,1);
        const eased=progress*progress*(3-2*progress);
        item.group.position.set(
          returning.from.x+(x-returning.from.x)*eased,
          returning.from.y+(y-returning.from.y)*eased,
          returning.from.z+(z-returning.from.z)*eased
        );
        if(progress>=1)returningStones.delete(item);
      }else{
        item.group.position.set(x,y,z);
      }
      item.group.position.add(collisionStates.get(item).offset);
    }
    function updateStoneContacts(){
      collisionStates.forEach(state=>state.target.set(0,0,0));
      if(!activeDrag)return;
      const dragged=activeDrag.item;
      const draggedRadius=Math.max(dragged.baseScale.x,dragged.baseScale.y,dragged.baseScale.z)*1.12;
      for(const item of dragItems){
        if(item===dragged)continue;
        const state=collisionStates.get(item);
        collisionDelta.copy(item.group.position).sub(dragged.group.position);
        const distance=collisionDelta.length();
        const itemRadius=Math.max(item.baseScale.x,item.baseScale.y,item.baseScale.z)*1.12;
        const overlap=draggedRadius+itemRadius-distance;
        if(overlap>0){
          if(distance>0)collisionDelta.multiplyScalar(1/distance);
          else collisionDelta.set(1,0,0);
          state.target.copy(collisionDelta).multiplyScalar(overlap);
        }
      }
    }
    function hasCollisionMotion(){
      for(const state of collisionStates.values()){
        if(state.target.lengthSq()>.000001||state.offset.lengthSq()>.000001||state.velocity.lengthSq()>.000001)return true;
      }
      return false;
    }
    function entryProgress(delay){
      if(reduced.matches)return 1;
      if(introStartedAt===null)return 0;
      return THREE.MathUtils.smoothstep(elapsed-introStartedAt-delay,0,1.25);
    }
    function resize(){
      const width=mount.clientWidth,height=mount.clientHeight;
      if(!width||!height)return;
      renderer.setSize(width,height);
      camera.aspect=width/height;
      camera.updateProjectionMatrix();
      const verticalView=2*camera.position.z*Math.tan(THREE.MathUtils.degToRad(camera.fov*.5));
      const horizontalView=verticalView*camera.aspect;
      const radiusX=Math.min(4.05,horizontalView*horizontalOrbitScale);
      const radiusY=Math.min(2.42,verticalView*verticalOrbitScale);
      orbitLines.forEach(({line,scale})=>line.scale.set(radiusX*scale,radiusY*scale,radiusY*scale));
      const dustAttribute=dustGeometry.attributes.position;
      dustOrbit.forEach((point,index)=>{
        if(compactLayout){
          dustAttribute.setXYZ(index,point.x*radiusX,point.y*radiusY,point.z);
        }else{
          const ringRadius=point.radius*1.04;
          dustAttribute.setXYZ(
            index,
            Math.cos(point.angle)*radiusX*ringRadius,
            Math.sin(point.angle)*radiusY*ringRadius*Math.cos(orbitTilt),
            Math.sin(point.angle)*radiusY*ringRadius*Math.sin(orbitTilt)
          );
        }
      });
      dustAttribute.needsUpdate=true;
      tiles.forEach((tile,index)=>{
        const a=tile.angle;
        const mobilePosition=mobileStonePositions[index];
        positionItem(tile,
          compactLayout?mobilePosition[0]*radiusX:Math.cos(a)*radiusX*tile.radius,
          compactLayout?mobilePosition[1]*radiusY:Math.sin(a)*radiusY*tile.radius*Math.cos(orbitTilt),
          compactLayout?0:Math.sin(a)*radiusY*tile.radius*Math.sin(orbitTilt)
        );
        tile.group.rotation.set(0,0,0);
      });
      innerStones.forEach(stone=>{
        const radiusX=Math.min(4.05,2*camera.position.z*Math.tan(THREE.MathUtils.degToRad(camera.fov*.5))*camera.aspect*horizontalOrbitScale);
        const radiusY=Math.min(2.42,2*camera.position.z*Math.tan(THREE.MathUtils.degToRad(camera.fov*.5))*verticalOrbitScale);
        positionItem(stone,
          Math.cos(stone.angle)*radiusX*stone.radius,
          Math.sin(stone.angle)*radiusY*stone.radius*Math.cos(orbitTilt),
          Math.sin(stone.angle)*radiusY*stone.radius*Math.sin(orbitTilt)
        );
      });
      gems.forEach(item=>{
        positionItem(item,
          Math.cos(item.angle)*radiusX*item.radius,
          Math.sin(item.angle)*radiusY*item.radius*Math.cos(orbitTilt),
          Math.sin(item.angle)*radiusY*item.radius*Math.sin(orbitTilt)
        );
      });
      draw();
    }
    function draw(){
      const time=elapsed;
      const drift=window.worldPaused||reduced.matches?0:time;
      const spinActive=spinStartedAt!==null;
      const spinProgress=spinActive?Math.min((performance.now()-spinStartedAt)/spinDuration,1):1;
      const spinBlend=spinActive?Math.sin(spinProgress*Math.PI):0;
      const spinEase=spinProgress*spinProgress*(3-2*spinProgress);
      let orbitRadius=0;
      if(spinActive&&tesseraLogoImage&&mount.clientHeight){
        const logoBounds=tesseraLogoImage.getBoundingClientRect();
        const viewHeight=2*camera.position.z*Math.tan(THREE.MathUtils.degToRad(camera.fov*.5));
        const pixelsPerWorldUnit=mount.clientHeight/viewHeight;
        if(pixelsPerWorldUnit>0)orbitRadius=Math.max(logoBounds.width,logoBounds.height)*.5/pixelsPerWorldUnit+.14;
      }
      spinnerRing.visible=spinActive&&orbitRadius>0;
      spinnerRing.material.opacity=spinnerRing.visible?Math.sin(spinProgress*Math.PI)*.38:0;
      if(spinnerRing.visible){
        spinnerRing.scale.set(orbitRadius,orbitRadius,1);
        spinnerRing.rotation.set(.12,0,-.12+spinEase*.24);
      }
      tiles.forEach((tile,index)=>{
        const angle=tile.angle-drift*.045;
        const entry=entryProgress(index*.022);
        const radiusX=Math.min(4.05,2*camera.position.z*Math.tan(THREE.MathUtils.degToRad(camera.fov*.5))*camera.aspect*horizontalOrbitScale);
        const radiusY=Math.min(2.42,2*camera.position.z*Math.tan(THREE.MathUtils.degToRad(camera.fov*.5))*verticalOrbitScale);
        const mobilePosition=mobileStonePositions[index];
        const entryRadius=.08+entry*(tile.radius-.08);
        let x=compactLayout?mobilePosition[0]*radiusX+Math.cos(drift*.42+tile.phase)*.035*entry:Math.cos(angle)*radiusX*entryRadius;
        let y=compactLayout?mobilePosition[1]*radiusY+Math.sin(drift*.5+tile.phase)*.035*entry:Math.sin(angle)*radiusY*entryRadius*Math.cos(orbitTilt);
        let z=compactLayout?Math.sin(drift*.4+tile.phase)*.06*entry:Math.sin(angle)*radiusY*entryRadius*Math.sin(orbitTilt);
        if(compactLayout&&spinActive&&orbitRadius>0&&mobileSpinnerStoneIndices.has(index)){
          const spinPhase=spinEase*Math.PI*2+(index/2)*(Math.PI*2/3);
          const orbitX=Math.cos(spinPhase)*orbitRadius;
          const orbitY=Math.sin(spinPhase)*orbitRadius*.46;
          const orbitZ=Math.sin(spinPhase)*.04;
          x+=(orbitX-x)*spinBlend;
          y+=(orbitY-y)*spinBlend;
          z+=(orbitZ-z)*spinBlend;
        }
        positionItem(tile,x,y,z);
        tile.stone.rotation.set(
          tile.rotation.x+drift*.1,
          tile.rotation.y+drift*.14,
          tile.rotation.z+drift*.07
        );
        tile.stone.scale.copy(tile.baseScale).multiplyScalar(.001+entry*.999);
      });
      innerStones.forEach((stone,index)=>{
        const angle=stone.angle-drift*.06;
        const entry=entryProgress(.12+index*.032);
        const radiusX=Math.min(4.05,2*camera.position.z*Math.tan(THREE.MathUtils.degToRad(camera.fov*.5))*camera.aspect*horizontalOrbitScale);
        const radiusY=Math.min(2.42,2*camera.position.z*Math.tan(THREE.MathUtils.degToRad(camera.fov*.5))*verticalOrbitScale);
        const entryRadius=.12+entry*(stone.radius-.12);
        let x=Math.cos(angle)*radiusX*entryRadius;
        let y=Math.sin(angle)*radiusY*entryRadius*Math.cos(orbitTilt);
        let z=Math.sin(angle)*radiusY*entryRadius*Math.sin(orbitTilt);
        if(!compactLayout&&spinActive&&orbitRadius>0&&innerSpinnerStoneIndices.has(index)){
          const spinPhase=spinEase*Math.PI*2+(index/5)*(Math.PI*2/3);
          const orbitX=Math.cos(spinPhase)*orbitRadius;
          const orbitY=Math.sin(spinPhase)*orbitRadius*.46;
          const orbitZ=Math.sin(spinPhase)*.04;
          x+=(orbitX-x)*spinBlend;
          y+=(orbitY-y)*spinBlend;
          z+=(orbitZ-z)*spinBlend;
        }
        positionItem(stone,x,y,z);
        stone.stone.rotation.set(
          stone.rotation.x+drift*.15,
          stone.rotation.y+drift*.2,
          stone.rotation.z+drift*.1
        );
        stone.stone.scale.copy(stone.baseScale).multiplyScalar(.001+entry*.999);
      });
      gems.forEach((item,index)=>{
        const angle=item.angle-drift*.052;
        const entry=entryProgress(.2+index*.035);
        const radiusX=Math.min(4.05,2*camera.position.z*Math.tan(THREE.MathUtils.degToRad(camera.fov*.5))*camera.aspect*horizontalOrbitScale);
        const radiusY=Math.min(2.42,2*camera.position.z*Math.tan(THREE.MathUtils.degToRad(camera.fov*.5))*verticalOrbitScale);
        const entryRadius=.1+entry*(item.radius-.1);
        positionItem(
          item,
          Math.cos(angle)*radiusX*item.radius*entryRadius,
          Math.sin(angle)*radiusY*item.radius*entryRadius*Math.cos(orbitTilt),
          Math.sin(angle)*radiusY*item.radius*entryRadius*Math.sin(orbitTilt)
        );
        item.stone.rotation.set(drift*.11+item.phase,drift*.15, item.phase+drift*.07);
        item.stone.scale.copy(item.baseScale).multiplyScalar(.001+entry*.999);
      });
      updateStoneContacts();
      composition.rotation.y=pointerX*.04;
      composition.rotation.x=0;
      composition.rotation.z=0;
      renderer.render(scene,camera);
      if(!ready){
        ready=true;
        requestAnimationFrame(()=>requestAnimationFrame(()=>{
          if(contextLost){ready=false;return;}
          document.body.dataset.worldReady='true';
          document.body.dataset.worldStatus='ready';
          window.__graffitiModelReady=true;
          window.dispatchEvent(new Event('graffiti:model-ready'));
        }));
      }
    }
    function tick(now){
      raf=null;
      if(document.hidden||contextLost)return;
      const dt=Math.min((now-last)/1000,.05);
      last=now;
      if(!window.worldPaused&&!reduced.matches)elapsed+=dt;
      if(spinStartedAt!==null){
        const spinElapsed=now-spinStartedAt;
        if(spinElapsed>=spinDuration){
          spinStartedAt=null;
          if(tesseraLogoImage)tesseraLogoImage.classList.remove('is-spinning');
        }
      }
      pointerX+=(targetX-pointerX)*(1-Math.exp(-6*dt));
      if(activeDrag){
        activeDrag.item.group.position.lerp(activeDrag.targetPosition,1-Math.exp(-24*dt));
      }
      collisionStates.forEach(state=>{
        collisionDelta.copy(state.target).sub(state.offset);
        state.velocity.addScaledVector(collisionDelta,64*dt);
        state.velocity.multiplyScalar(Math.exp(-16*dt));
        state.offset.addScaledVector(state.velocity,dt);
        if(state.target.lengthSq()<.000001&&state.offset.lengthSq()<.000001&&state.velocity.lengthSq()<.000001){
          state.offset.set(0,0,0);
          state.velocity.set(0,0,0);
        }
      });
      const hadPaletteAnimations=paletteAnimations.length>0;
      updatePaletteAnimations(now);
      if(now-lastDraw>=1000/60||hadPaletteAnimations){lastDraw=now;draw();}
      if(!window.worldPaused&&!reduced.matches||Math.abs(pointerX-targetX)>.001||returningStones.size>0||activeDrag||hasCollisionMotion()||paletteAnimations.length>0||spinStartedAt!==null){
        raf=requestAnimationFrame(tick);
      }
    }
    function start(){
      if(raf)cancelAnimationFrame(raf);
      raf=null;
      last=performance.now();
      if(!document.hidden&&!contextLost){
        draw();
        if(!window.worldPaused&&!reduced.matches||returningStones.size>0||activeDrag||hasCollisionMotion()||paletteAnimations.length>0||spinStartedAt!==null)raf=requestAnimationFrame(tick);
      }
    }
    function updatePaletteAnimations(now){
      for(let index=paletteAnimations.length-1;index>=0;index--){
        const animation=paletteAnimations[index];
        const progress=Math.max(0,Math.min((now-animation.started)/animation.duration,1));
        if(progress>0){
          const eased=progress*progress*(3-2*progress);
          const colors=animation.attribute.array;
          for(let colorIndex=0;colorIndex<colors.length;colorIndex++){
            colors[colorIndex]=animation.from[colorIndex]+(animation.to[colorIndex]-animation.from[colorIndex])*eased;
          }
          animation.attribute.needsUpdate=true;
        }
        if(progress>=1)paletteAnimations.splice(index,1);
      }
    }
    function selectPalette(button){
      const paletteColor=new THREE.Color(button.dataset.paletteColor);
      const shuffledItems=dragItems.slice();
      for(let index=shuffledItems.length-1;index>0;index--){
        const other=Math.floor(Math.random()*(index+1));
        [shuffledItems[index],shuffledItems[other]]=[shuffledItems[other],shuffledItems[index]];
      }
      const coloredItems=new Set(shuffledItems.slice(0,Math.ceil(shuffledItems.length/2)));
      const now=performance.now();
      paletteAnimations.length=0;
      dragItems.forEach((item,index)=>{
        const attribute=item.stone.geometry.attributes.color;
        const from=attribute.array.slice();
        const to=new Float32Array(from.length);
        if(coloredItems.has(item)){
          const shades=item.stone.geometry.userData.paletteShades;
          for(let vertex=0;vertex<shades.length;vertex++){
            const offset=vertex*3;
            to[offset]=paletteColor.r*shades[vertex];
            to[offset+1]=paletteColor.g*shades[vertex];
            to[offset+2]=paletteColor.b*shades[vertex];
          }
        }else{
          to.set(item.originalColors);
        }
        paletteAnimations.push({attribute,from,to,started:now+index*5,duration:650});
      });
      paletteButtons.forEach(paletteButton=>{
        const selected=paletteButton===button;
        paletteButton.setAttribute('aria-pressed',String(selected));
      });
      if(reduced.matches){
        updatePaletteAnimations(now+paletteAnimations.length*5+650);
        draw();
      }else if(!raf){
        start();
      }
    }
    paletteButtons.forEach(button=>{
      button.addEventListener('click',()=>selectPalette(button));
    });
    function spinMosaic(){
      if(reduced.matches)return;
      spinStartedAt=performance.now();
      if(tesseraLogoImage)tesseraLogoImage.classList.add('is-spinning');
      if(!raf)start();
    }
    if(tesseraSpinButton)tesseraSpinButton.addEventListener('click',spinMosaic);
    document.addEventListener('graffiti:experience-start',()=>{
      introStartedAt=elapsed;
      start();
    });
    function updatePointer(event){
      const rect=mount.getBoundingClientRect();
      if(!rect.width||!rect.height)return;
      pointer.set(
        ((event.clientX-rect.left)/rect.width)*2-1,
        1-((event.clientY-rect.top)/rect.height)*2
      );
      targetX=pointer.x;
    }
    mount.addEventListener('pointerdown',event=>{
      if(event.button!==0&&event.pointerType==='mouse')return;
      updatePointer(event);
      raycaster.setFromCamera(pointer,camera);
      composition.updateMatrixWorld(true);
      const hit=raycaster.intersectObjects(raycastMeshes,false)[0];
      if(!hit)return;
      const item=hit.object.userData.dragItem;
      if(!item)return;
      item.group.getWorldPosition(dragWorldPosition);
      camera.getWorldDirection(dragNormal);
      dragPlane.setFromNormalAndCoplanarPoint(dragNormal,dragWorldPosition);
      if(!raycaster.ray.intersectPlane(dragPlane,dragIntersection))return;
      composition.worldToLocal(dragIntersection);
      returningStones.delete(item);
      const collisionState=collisionStates.get(item);
      collisionState.offset.set(0,0,0);
      collisionState.velocity.set(0,0,0);
      collisionState.target.set(0,0,0);
      activeDrag={
        item,
        pointerId:event.pointerId,
        offset:item.group.position.clone().sub(dragIntersection),
        targetPosition:item.group.position.clone()
      };
      mount.classList.add('is-stone-dragging');
      mount.classList.remove('is-stone-hovered');
      renderer.domElement.setPointerCapture(event.pointerId);
      event.preventDefault();
    });
    mount.addEventListener('pointermove',event=>{
      updatePointer(event);
      if(activeDrag&&activeDrag.pointerId===event.pointerId){
        raycaster.setFromCamera(pointer,camera);
        if(raycaster.ray.intersectPlane(dragPlane,dragIntersection)){
          composition.updateMatrixWorld(true);
          composition.worldToLocal(dragIntersection);
          activeDrag.targetPosition.copy(dragIntersection.add(activeDrag.offset));
        }
      }else if(!activeDrag){
        raycaster.setFromCamera(pointer,camera);
        composition.updateMatrixWorld(true);
        mount.classList.toggle('is-stone-hovered',raycaster.intersectObjects(raycastMeshes,false).length>0);
      }
      if(!raf)start();
    });
    function finishDrag(event){
      if(!activeDrag||activeDrag.pointerId!==event.pointerId)return;
      returningStones.set(activeDrag.item,{
        from:activeDrag.item.group.position.clone(),
        started:performance.now()
      });
      collisionStates.get(activeDrag.item).target.set(0,0,0);
      activeDrag=null;
      mount.classList.remove('is-stone-dragging');
      if(!raf)start();
    }
    mount.addEventListener('pointerup',finishDrag);
    mount.addEventListener('pointercancel',finishDrag);
    mount.addEventListener('lostpointercapture',finishDrag);
    mount.addEventListener('pointerleave',()=>{
      if(!activeDrag)mount.classList.remove('is-stone-hovered');
      targetX=0;
      if(!raf)start();
    });
    window.addEventListener('world-motion',start);
    reduced.addEventListener('change',()=>{
      if(reduced.matches&&spinStartedAt!==null){
        spinStartedAt=null;
        if(tesseraLogoImage)tesseraLogoImage.classList.remove('is-spinning');
      }
      start();
    });
    document.addEventListener('visibilitychange',start);
    new ResizeObserver(resize).observe(mount);
    renderer.domElement.addEventListener('webglcontextlost',event=>{
      event.preventDefault();
      contextLost=true;
      if(raf)cancelAnimationFrame(raf);
    });
    renderer.domElement.addEventListener('webglcontextrestored',()=>{
      contextLost=false;
      resize();
      start();
    });
    resize();
    start();
  }
})();
