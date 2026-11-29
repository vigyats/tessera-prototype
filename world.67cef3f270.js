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
    const horizontalOrbitScale=compactLayout?.31:.37;
    const verticalOrbitScale=compactLayout?.33:.39;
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
      for(let i=0;i<positions.count;i+=3){
        const shade=.68+random(seed*71+i)*.52;
        for(let vertex=0;vertex<3;vertex++){
          const offset=(i+vertex)*3;
          colors[offset]=color.r*shade;
          colors[offset+1]=color.g*shade;
          colors[offset+2]=color.b*shade;
        }
      }
      geometry.setAttribute('color',new THREE.BufferAttribute(colors,3));
      geometry.computeVertexNormals();
      return geometry;
    }

    const orbitTilt=.24;
    const tiles=[];
    const tileCount=compactLayout?32:48;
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
      tiles.push({
        group,stone,baseScale,angle,phase:i*.63,
        radius:.94+random(i+109)*.13,
        rotation:stone.rotation.clone()
      });
    }

    const innerStones=[];
    const innerStoneCount=compactLayout?8:16;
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
      innerStones.push({
        group,stone,baseScale,angle,
        radius:.61+random(i+317)*.055,
        rotation:stone.rotation.clone(),
        phase:i*.77
      });
    }

    const gems=[];
    const gemCount=compactLayout?10:18;
    for(let i=0;i<gemCount;i++){
      const angle=(i/gemCount)*Math.PI*2+(random(i+127)-.5)*.07;
      const group=new THREE.Group();
      composition.add(group);
      const color=stoneColors[(i*5+2)%stoneColors.length];
      const stone=addMesh(stoneGeometry(i+151,color),stoneMaterial,group);
      const scale=.035+random(i+163)*.035;
      const baseScale=new THREE.Vector3(scale*1.2,scale,scale*.8);
      stone.scale.copy(baseScale);
      gems.push({group,stone,baseScale,angle,phase:i*1.13,radius:.78+random(i+179)*.12});
    }

    const orbitLines=[];
    const unitCircle=new THREE.EllipseCurve(0,0,1,1,0,Math.PI*2,false,0).getPoints(240);
    for(const scale of [1,.84,.64]){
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

    const dustCount=compactLayout?90:180;
    const dustPositions=new Float32Array(dustCount*3);
    const dustOrbit=[];
    for(let i=0;i<dustCount;i++){
      const angle=random(i+191)*Math.PI*2;
      const radius=.91+random(i+223)*.22;
      dustOrbit.push({angle,radius});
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
    let ready=false,contextLost=false;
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
      dustOrbit.forEach(({angle,radius},index)=>{
        const ringRadius=radius*1.04;
        dustAttribute.setXYZ(
          index,
          Math.cos(angle)*radiusX*ringRadius,
          Math.sin(angle)*radiusY*ringRadius*Math.cos(orbitTilt),
          Math.sin(angle)*radiusY*ringRadius*Math.sin(orbitTilt)
        );
      });
      dustAttribute.needsUpdate=true;
      tiles.forEach(tile=>{
        const a=tile.angle;
        tile.group.position.set(
          Math.cos(a)*radiusX*tile.radius,
          Math.sin(a)*radiusY*tile.radius*Math.cos(orbitTilt),
          Math.sin(a)*radiusY*tile.radius*Math.sin(orbitTilt)
        );
        tile.group.rotation.set(0,0,0);
      });
      innerStones.forEach(stone=>{
        const radiusX=Math.min(4.05,2*camera.position.z*Math.tan(THREE.MathUtils.degToRad(camera.fov*.5))*camera.aspect*horizontalOrbitScale);
        const radiusY=Math.min(2.42,2*camera.position.z*Math.tan(THREE.MathUtils.degToRad(camera.fov*.5))*verticalOrbitScale);
        stone.group.position.set(
          Math.cos(stone.angle)*radiusX*stone.radius,
          Math.sin(stone.angle)*radiusY*stone.radius*Math.cos(orbitTilt),
          Math.sin(stone.angle)*radiusY*stone.radius*Math.sin(orbitTilt)
        );
      });
      gems.forEach(item=>{
        item.group.position.set(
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
      tiles.forEach((tile,index)=>{
        const angle=tile.angle-drift*.024;
        const entry=entryProgress(index*.022);
        const radiusX=Math.min(4.05,2*camera.position.z*Math.tan(THREE.MathUtils.degToRad(camera.fov*.5))*camera.aspect*horizontalOrbitScale);
        const radiusY=Math.min(2.42,2*camera.position.z*Math.tan(THREE.MathUtils.degToRad(camera.fov*.5))*verticalOrbitScale);
        const entryRadius=.08+entry*(tile.radius-.08);
        tile.group.position.x=Math.cos(angle)*radiusX*entryRadius;
        tile.group.position.y=Math.sin(angle)*radiusY*entryRadius*Math.cos(orbitTilt);
        tile.group.position.z=Math.sin(angle)*radiusY*entryRadius*Math.sin(orbitTilt);
        tile.stone.rotation.set(
          tile.rotation.x+drift*.07,
          tile.rotation.y+drift*.11,
          tile.rotation.z+drift*.05
        );
        tile.stone.scale.copy(tile.baseScale).multiplyScalar(.001+entry*.999);
      });
      innerStones.forEach((stone,index)=>{
        const angle=stone.angle-drift*.038;
        const entry=entryProgress(.12+index*.032);
        const radiusX=Math.min(4.05,2*camera.position.z*Math.tan(THREE.MathUtils.degToRad(camera.fov*.5))*camera.aspect*horizontalOrbitScale);
        const radiusY=Math.min(2.42,2*camera.position.z*Math.tan(THREE.MathUtils.degToRad(camera.fov*.5))*verticalOrbitScale);
        const entryRadius=.12+entry*(stone.radius-.12);
        stone.group.position.set(
          Math.cos(angle)*radiusX*entryRadius,
          Math.sin(angle)*radiusY*entryRadius*Math.cos(orbitTilt),
          Math.sin(angle)*radiusY*entryRadius*Math.sin(orbitTilt)
        );
        stone.stone.rotation.set(
          stone.rotation.x+drift*.12,
          stone.rotation.y+drift*.16,
          stone.rotation.z+drift*.08
        );
        stone.stone.scale.copy(stone.baseScale).multiplyScalar(.001+entry*.999);
      });
      gems.forEach((item,index)=>{
        const angle=item.angle-drift*.034;
        const entry=entryProgress(.2+index*.035);
        const radiusX=Math.min(4.05,2*camera.position.z*Math.tan(THREE.MathUtils.degToRad(camera.fov*.5))*camera.aspect*horizontalOrbitScale);
        const radiusY=Math.min(2.42,2*camera.position.z*Math.tan(THREE.MathUtils.degToRad(camera.fov*.5))*verticalOrbitScale);
        const entryRadius=.1+entry*(item.radius-.1);
        item.group.position.set(
          Math.cos(angle)*radiusX*item.radius*entryRadius,
          Math.sin(angle)*radiusY*item.radius*entryRadius*Math.cos(orbitTilt),
          Math.sin(angle)*radiusY*item.radius*entryRadius*Math.sin(orbitTilt)
        );
        item.stone.rotation.set(drift*.09+item.phase,drift*.12, item.phase+drift*.05);
        item.stone.scale.copy(item.baseScale).multiplyScalar(.001+entry*.999);
      });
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
      pointerX+=(targetX-pointerX)*(1-Math.exp(-4*dt));
      if(now-lastDraw>=1000/30){lastDraw=now;draw();}
      if(!window.worldPaused&&!reduced.matches||Math.abs(pointerX-targetX)>.001){
        raf=requestAnimationFrame(tick);
      }
    }
    function start(){
      if(raf)cancelAnimationFrame(raf);
      raf=null;
      last=performance.now();
      if(!document.hidden&&!contextLost){
        draw();
        if(!window.worldPaused&&!reduced.matches)raf=requestAnimationFrame(tick);
      }
    }
    document.addEventListener('graffiti:experience-start',()=>{
      introStartedAt=elapsed;
      start();
    });
    mount.addEventListener('pointermove',event=>{
      const rect=mount.getBoundingClientRect();
      targetX=((event.clientX-rect.left)/rect.width-.5)*2;
      if(!window.worldPaused&&!raf)start();
    });
    mount.addEventListener('pointerleave',()=>{targetX=0;if(!raf)start();});
    window.addEventListener('world-motion',start);
    reduced.addEventListener('change',start);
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
