/* Visibility and Erasure: Tigris Valley Globe.
   The main entry of the project. The visual corpus hangs above the city of each producer and is
   tied to Hasankeyf by a line. Corpus positions are assigned by keyword from the producer's seat:
   they are approximate, not surveyed. The reservoir outline is the 525 m model (computed, unverified).
   Layers are grouped by altitude: world furniture (corpus, orbits, clouds) fades out as the camera
   descends; valley layers fade in. */
import * as THREE from './vendor/three/three.module.min.js';
import {OrbitControls} from './vendor/three/OrbitControls.js';
import {surface} from './tiles.js';

const S={layers:'Layers',sections:'Sections',all:'All',none:'None',other:'Other layers',lines:'Lines to Hasankeyf',
  names:'Place names',sat:'Satellite fragments',lake:'Reservoir and Tigris',orbits:'Orbits',clouds:'Clouds',
  weave:'Woven world',ground:'Ground imagery',year:'Up to year',records:'records',maker:'Producer',date:'Date',type:'Type',
  placed:'Placed at',src:'Open source',close:'Close',approx:'approximate, by producer seat'};
const $=id=>document.getElementById(id),esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const R=1,HK=[41.41,37.71],mob=innerWidth<760,EARTH_KM=6371,MIN_DIST=1.0002;

const renderer=new THREE.WebGLRenderer({antialias:true,logarithmicDepthBuffer:true});
renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.setSize(innerWidth,innerHeight);renderer.setClearColor(0x000000,1);
$('globe').appendChild(renderer.domElement);
const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(mob?52:40,innerWidth/innerHeight,.001,100);
const controls=new OrbitControls(camera,renderer.domElement);
Object.assign(controls,{enableDamping:true,dampingFactor:.06,enablePan:false,minDistance:MIN_DIST,maxDistance:6,
  autoRotate:true,autoRotateSpeed:.25,rotateSpeed:.5,zoomSpeed:.6});
function pos(lon,lat,r){const phi=(lon+180)*Math.PI/180,th=(90-lat)*Math.PI/180;
  return new THREE.Vector3(-Math.cos(phi)*Math.sin(th)*r,Math.cos(th)*r,Math.sin(phi)*Math.sin(th)*r);}
camera.position.copy(pos(HK[0]-14,HK[1]+2,2.5));camera.lookAt(0,0,0);

/* altitude: units above the surface, and the same in km. Layers read ALT.v each frame. */
const ALT={v:1.5,km:9550};
function altitude(){ALT.v=camera.position.length()-R;ALT.km=ALT.v*EARTH_KM;
  camera.near=Math.max(2e-7,ALT.v*.02);   /* a floor of a few metres: a larger one clips the ground away as the camera comes down */camera.far=Math.max(12,ALT.v*40);camera.updateProjectionMatrix();}
/* 0 below a, 1 above b */
const ramp=(x,a,b)=>Math.min(1,Math.max(0,(x-a)/(b-a)));

/* world sphere and clouds */
const globe=new THREE.Mesh(new THREE.SphereGeometry(R,128,96),new THREE.MeshBasicMaterial({color:0x000000}));scene.add(globe);
const weave=new THREE.Group();scene.add(weave);
const load=src=>new Promise((ok,no)=>{const i=new Image();i.crossOrigin='anonymous';i.onload=()=>ok(i);i.onerror=no;i.src=src;});
function noise(){const w=1024,h=512,c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');
  x.fillStyle='#000';x.fillRect(0,0,w,h);
  for(let k=0;k<320;k++){const cx=Math.random()*w,cy=h*.1+Math.random()*h*.8,r=2+Math.random()*16;
    x.fillStyle='rgba(255,255,255,'+(.15+Math.random()*.5)+')';x.beginPath();x.ellipse(cx,cy,r*2.4,r,Math.random()*.6-.3,0,7);x.fill();}
  return c;}
const clouds=new THREE.Mesh(new THREE.SphereGeometry(R*1.006,96,64),
  new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:0,depthWrite:false}));scene.add(clouds);
/* woven world: meridians slide sideways over land, so a coastline reads as a break in the line */
load('corpus/kara.png').then(im=>{const w=im.width,h=im.height,c=document.createElement('canvas');c.width=w;c.height=h;
  const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(im,0,0);const d=x.getImageData(0,0,w,h).data;
  const land=(lon,lat)=>d[4*(Math.min(h-1,Math.max(0,Math.round((90-lat)/180*h)))*w+((Math.round((lon+180)/360*w)%w)+w)%w)]/255;
  const AD=1.5,pts=[];
  for(let lon=-180;lon<180;lon+=AD){let prev=null;
    for(let lat=-84;lat<=84;lat+=.5){const v=pos(lon+land(lon,lat)*AD*.62,lat,R*1.002);if(prev)pts.push(prev,v);prev=v;}}
  weave.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts),
    new THREE.LineBasicMaterial({color:0xffffff,transparent:true,opacity:.85})));});

const L={lines:true,names:!mob,sat:true,lake:true,orbits:true,weave:true,clouds:true,ground:true};
/* clouds: MODIS Terra true colour, 19 July 2019, thresholded to black and white and baked into
   corpus/clouds.png. The live GIBS service answers only intermittently, so the mask is stored. */
load('corpus/clouds.png').then(im=>{const t=new THREE.Texture(im);t.needsUpdate=true;t.anisotropy=4;
  clouds.material=new THREE.MeshBasicMaterial({color:0xffffff,alphaMap:t,transparent:true,depthWrite:false});})
 .catch(()=>{const t=new THREE.CanvasTexture(noise());
  clouds.material=new THREE.MeshBasicMaterial({color:0xffffff,alphaMap:t,transparent:true,depthWrite:false});});

/* orbits */
const orbits=new THREE.Group();scene.add(orbits);
for(let k=0;k<9;k++){const r=R*(1.5+Math.random()*.5),pts=[],a=1+Math.random()*.25;
  for(let i=0;i<=256;i++){const t=i/256*Math.PI*2;pts.push(new THREE.Vector3(Math.cos(t)*r*a,0,Math.sin(t)*r));}
  const l=new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts),
    new THREE.LineDashedMaterial({color:0xffffff,dashSize:.02,gapSize:.02,transparent:true,opacity:.3}));
  l.computeLineDistances();l.rotation.set((Math.random()-.5)*2.6,Math.random()*Math.PI,(Math.random()-.5)*1.6);orbits.add(l);}

const G=await fetch('data/globe.json').then(r=>r.json());
const COR=await fetch('data/korpus.json').then(r=>r.json());
const byId=Object.fromEntries(COR.map(k=>[k.id,k]));
const rnd=(a,b)=>a+Math.random()*(b-a),gauss=()=>(Math.random()+Math.random()+Math.random()-1.5)/1.5;

/* The reservoir outline is the 525 m model (computed, unverified), so it is drawn at 525 m: on the
   terrain it lands on the contour itself rather than floating above the valley.
   The Tigris downstream is a schematic line, world furniture, and fades out on the way down. */
const lakeG=new THREE.Group(),riverG=new THREE.Group();scene.add(lakeG,riverG);
{const KOT=1+525/6371000;
 const p=G.gol.map(q=>pos(q[0],q[1],R*KOT+8e-6));
 lakeG.add(new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(p),new THREE.LineBasicMaterial({color:0xff3df0})));
 const D=[[39.9,38.35],[40.2,37.91],[41.0,37.82],[41.41,37.71],[41.85,37.53],[42.2,37.3],[43.1,36.35],[43.7,34.6],
   [44.4,33.3],[45.8,32.5],[47.2,31.8],[47.4,31.0],[47.8,30.5],[48.5,30.0]],q=[];
 for(let i=0;i<D.length-1;i++)for(let t=0;t<1;t+=.1)
   q.push(pos(D[i][0]+(D[i+1][0]-D[i][0])*t,D[i][1]+(D[i+1][1]-D[i][1])*t,R*1.0015));
 riverG.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(q),new THREE.LineBasicMaterial({color:0xffffff})));}

/* the ground itself: satellite imagery and terrain, loaded as the camera descends */
const surf=surface(scene,R,pos,{exaggeration:1});

/* cities: dot, name, arc to Hasankeyf */
const arcG=new THREE.Group(),nameG=new THREE.Group();scene.add(arcG,nameG);
const hk=pos(HK[0],HK[1],1).normalize();
function arc(lon,lat){const b=pos(lon,lat,1).normalize(),ang=hk.angleTo(b),p=[];if(ang<.004)return null;
  const n=48,lift=.03+ang*.22;
  for(let i=0;i<=n;i++){const t=i/n,v=new THREE.Vector3().copy(hk).multiplyScalar(Math.sin((1-t)*ang)/Math.sin(ang))
    .addScaledVector(b,Math.sin(t*ang)/Math.sin(ang));p.push(v.multiplyScalar(R*(1.002+Math.sin(Math.PI*t)*lift)));}
  return new THREE.Line(new THREE.BufferGeometry().setFromPoints(p),
    new THREE.LineBasicMaterial({color:0xffffff,transparent:true,opacity:.5}));}
function label(t){const c=document.createElement('canvas'),x=c.getContext('2d'),f='700 28px Helvetica, Arial, sans-serif';
  x.font=f;const w=Math.ceil(x.measureText(t).width)+16;c.width=w;c.height=40;x.font=f;
  x.fillStyle='#fff';x.fillRect(0,0,w,40);x.fillStyle='#000';x.textBaseline='middle';x.fillText(t,8,21);
  const tx=new THREE.CanvasTexture(c);tx.colorSpace=THREE.SRGBColorSpace;
  const s=new THREE.Sprite(new THREE.SpriteMaterial({map:tx,depthTest:true,sizeAttenuation:true}));
  s.userData.w=w;s.center.set(-.08,.5);return s;}
const PLACE=G.yer.map((y,i)=>{const o={i,name:y[1],lon:y[2],lat:y[3],recs:[]};
  o.arc=arc(o.lon,o.lat);if(o.arc)arcG.add(o.arc);
  o.dot=new THREE.Mesh(new THREE.SphereGeometry(.0045,10,8),new THREE.MeshBasicMaterial({color:0xffffff}));
  o.dot.position.copy(pos(o.lon,o.lat,R*1.002));arcG.add(o.dot);
  o.lab=label(o.name.toLocaleUpperCase('en'));o.lab.position.copy(pos(o.lon,o.lat,R*1.004));nameG.add(o.lab);return o;});

/* corpus planes: a drift of records above the producer's city */
const corpusG=new THREE.Group();scene.add(corpusG);
const sheets=[],tl=new THREE.TextureLoader();tl.crossOrigin='anonymous';
const SP=mob?.75:1,tally={};G.kayit.forEach(q=>tally[q[1]]=(tally[q[1]]||0)+1);
function blank(id){const c=document.createElement('canvas');c.width=160;c.height=110;const x=c.getContext('2d');
  x.fillStyle='#fff';x.fillRect(0,0,160,110);x.strokeStyle='#000';x.lineWidth=4;x.strokeRect(2,2,156,106);
  x.fillStyle='#000';x.font='700 40px Helvetica, Arial, sans-serif';x.textAlign='center';x.textBaseline='middle';
  x.fillText(id,80,57);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t;}
G.kayit.forEach(r=>{const [id,ci,img,w,h]=r,k=byId[id];if(!k)return;
  const y=PLACE[ci],rank=y.recs.length,many=tally[ci];
  const spread=Math.min(7,.9+Math.sqrt(many)*.85),lon=y.lon+gauss()*spread*1.25,lat=y.lat+gauss()*spread,
    lift=1.025+rank*(many>30?.0042:.007)+Math.random()*.01,sz=(many>30?rnd(.035,.075):rnd(.045,.09))*SP;
  const W=w||160,Hh=h||110,
    m=new THREE.MeshBasicMaterial({side:THREE.DoubleSide,transparent:true,opacity:0,map:img?null:blank(id)});
  const me=new THREE.Mesh(new THREE.PlaneGeometry(sz*W/Math.max(W,Hh),sz*Hh/Math.max(W,Hh)),m);
  const n=pos(lon,lat,1).normalize(),p=n.clone().multiplyScalar(R*lift);me.position.copy(p);
  const east=new THREE.Vector3().crossVectors(new THREE.Vector3(0,1,0),n).normalize(),
    up=new THREE.Vector3().crossVectors(n,east).normalize();
  me.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(east,up,n));
  me.rotateX((Math.random()-.5)*.5);me.rotateY((Math.random()-.5)*.5);me.rotateZ((Math.random()-.5)*.2);
  if(img)tl.load('corpus/'+img,t=>{t.colorSpace=THREE.SRGBColorSpace;m.map=t;m.needsUpdate=true;});
  me.userData={k,id,sec:parseInt(id,10),place:y,p0:p.clone(),n,f:Math.random()*6.28,s:.001+Math.random()*.003,
    t0:performance.now()+Math.random()*2200,img};
  y.recs.push(me);corpusG.add(me);sheets.push(me);});
sheets.sort((a,b)=>a.userData.sec-b.userData.sec||parseFloat(a.userData.id.split('.')[1])-parseFloat(b.userData.id.split('.')[1]));

/* satellite fragments floating over the valley */
const satG=new THREE.Group();scene.add(satG);
const ty=(lat,z)=>(1-Math.asinh(Math.tan(lat*Math.PI/180))/Math.PI)/2*2**z,tx=(lon,z)=>(lon+180)/360*2**z;
async function mosaic(url,lon,lat,z,nx,ny){const x0=Math.floor(tx(lon,z)-nx/2),y0=Math.floor(ty(lat,z)-ny/2),
  c=document.createElement('canvas');c.width=256*nx;c.height=256*ny;const x=c.getContext('2d');
  const jobs=[];let ok=0;
  for(let j=0;j<ny;j++)for(let i=0;i<nx;i++)
    jobs.push(load(url.replace('{z}',z).replace('{x}',x0+i).replace('{y}',y0+j))
      .then(im=>{x.drawImage(im,i*256,j*256);ok++;}).catch(()=>{}));
  await Promise.all(jobs);if(!ok)throw 0;
  x.strokeStyle='#ff3df0';x.lineWidth=3;x.beginPath();
  G.gol.forEach((p,k)=>{const X=(tx(p[0],z)-x0)*256,Y=(ty(p[1],z)-y0)*256;k?x.lineTo(X,Y):x.moveTo(X,Y);});x.stroke();
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return [t,c.width,c.height];}
const EOX=y=>'https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless-'+y+'_3857/default/g/{z}/{y}/{x}.jpg',
  WB=n=>'https://wayback.maptiles.arcgis.com/arcgis/rest/services/World_Imagery/WMTS/1.0.0/default028mm/MapServer/tile/'+n+'/{z}/{y}/{x}';
[[EOX(2018),41.41,37.715,12,2,3],[EOX(2021),41.41,37.715,12,3,2],[EOX(2018),41.55,37.76,11,3,2],
 [EOX(2022),41.55,37.76,11,2,3],[EOX(2019),41.85,37.53,12,2,2],[EOX(2024),41.2,37.80,11,2,3],
 [WB(10),41.4118,37.7137,15,2,2],[WB(41468),41.4118,37.7137,15,2,2]].forEach(async u=>{
  try{const [t,w,h]=await mosaic(...u);const sz=rnd(.1,.18)*SP;
  const me=new THREE.Mesh(new THREE.PlaneGeometry(sz*w/Math.max(w,h),sz*h/Math.max(w,h)),
    new THREE.MeshBasicMaterial({map:t,side:THREE.DoubleSide,transparent:true}));
  const n=pos(HK[0]+gauss()*9+6,HK[1]+gauss()*6-7,1).normalize();
  me.position.copy(n.clone().multiplyScalar(R*rnd(1.05,1.2)));me.lookAt(n.clone().multiplyScalar(3));
  me.rotateX((Math.random()-.5)*.4);me.rotateY((Math.random()-.5)*.4);satG.add(me);}catch(e){}});

/* ---------- layer panel ---------- */
const SEC={};sheets.forEach(m=>{(SEC[m.userData.sec]=SEC[m.userData.sec]||{n:0,name:m.userData.k.kat,on:true}).n++;});
let yearMax=2026,sel=null;
const years=sheets.map(m=>m.userData.k.yil).filter(Boolean),yMin=Math.min(...years);
const p=$('panel');
p.innerHTML='<h2>'+S.sections+'</h2><div class="r"><button type="button" id="b-all">'+S.all+'</button>'
 +'<button type="button" id="b-none">'+S.none+'</button></div><div id="sl"></div>'
 +'<h2>'+S.year+' <b id="year-t">2026</b></h2><input type="range" id="year" min="'+yMin+'" max="2026" value="2026" aria-label="'+S.year+'">'
 +'<h2>'+S.other+'</h2><div id="ol"></div><p id="count"></p>'
 +'<p class="small">Each image hangs above the city of its producer and is tied to Hasankeyf by a line. Positions are approximate.</p>';
Object.entries(SEC).forEach(([b,o])=>{const l=document.createElement('label');
  l.innerHTML='<input type="checkbox" checked><i>'+String(b).padStart(2,'0')+'</i><span>'+esc(o.name)+'</span><em>'+o.n+'</em>';
  $('sl').appendChild(l);l.firstChild.onchange=e=>{o.on=e.target.checked;apply();};});
[['lines',S.lines],['names',S.names],['lake',S.lake],['ground',S.ground],['sat',S.sat],['orbits',S.orbits],['weave',S.weave],['clouds',S.clouds]]
 .forEach(([k,name])=>{const l=document.createElement('label');
  l.innerHTML='<input type="checkbox"'+(L[k]?' checked':'')+'><i></i><span>'+name+'</span>';
  $('ol').appendChild(l);l.firstChild.onchange=e=>{L[k]=e.target.checked;apply();};});
const setAll=v=>{Object.values(SEC).forEach(o=>o.on=v);$('sl').querySelectorAll('input').forEach(i=>i.checked=v);apply();};
$('b-all').onclick=()=>setAll(true);$('b-none').onclick=()=>setAll(false);
$('year').oninput=e=>{yearMax=+e.target.value;$('year-t').textContent=yearMax;apply();};
const shown=m=>SEC[m.userData.sec].on&&(!m.userData.k.yil||m.userData.k.yil<=yearMax);
function apply(){let n=0;sheets.forEach(m=>{m.visible=shown(m);if(m.visible)n++;});
  PLACE.forEach(y=>{const v=y.recs.some(m=>m.visible);
    if(y.arc)y.arc.visible=L.lines&&v;y.dot.visible=v;y.lab.visible=L.names&&v;});
  satG.visible=L.sat;lakeG.visible=L.lake;riverG.visible=L.lake;orbits.visible=L.orbits;clouds.visible=L.clouds;weave.visible=L.weave;
  $('count').textContent=n+' / '+sheets.length+' '+S.records;if(sel&&!sel.visible)hideCard();}
$('layers-b').onclick=()=>{p.hidden=!p.hidden;$('layers-b').setAttribute('aria-expanded',!p.hidden);};if(mob)p.hidden=true;

/* ---------- selection and record card ---------- */
const cb=$('card');let flight=null;
function stress(){PLACE.forEach(y=>{if(y.arc)y.arc.material.opacity=sel?(y===sel.userData.place?1:.12):.5;});
  sheets.forEach(m=>{m.material.color.setScalar(!sel||m===sel?1:.38);});}
function hideCard(){sel=null;cb.hidden=true;stress();}
function showCard(m,fly){sel=m;const u=m.userData,k=u.k;stress();controls.autoRotate=false;
  cb.innerHTML='<div class="ch"><b>'+esc(k.id)+'</b><span>'+esc(k.kat)+'</span>'
   +'<button type="button" id="c-x" aria-label="'+S.close+'">×</button></div>'
   +(u.img?'<img src="corpus/'+u.img+'" alt="">':'')+'<h3>'+esc(k.baslik)+'</h3><dl>'
   +[[S.maker,k.uretici],[S.date,k.tarih],[S.type,k.tip],[S.placed,u.place.name+' ('+S.approx+')']]
     .filter(r=>r[1]).map(r=>'<dt>'+r[0]+'</dt><dd>'+esc(r[1])+'</dd>').join('')+'</dl>'
   +(k.not?'<p>'+esc(k.not)+'</p>':'')
   +'<div class="r"><button type="button" id="c-prev" aria-label="Previous">←</button>'
   +'<button type="button" id="c-next" aria-label="Next">→</button>'
   +(k.link?'<a href="'+esc(k.link)+'" target="_blank" rel="noopener noreferrer">'+S.src+' -></a>':'')+'</div>';
  cb.hidden=false;$('c-x').onclick=hideCard;
  const g=sheets.filter(shown),i=g.indexOf(m);
  $('c-prev').onclick=()=>showCard(g[(i-1+g.length)%g.length],true);$('c-next').onclick=()=>showCard(g[(i+1)%g.length],true);
  if(fly){const d=camera.position.length();
    flight={a:camera.position.clone(),b:u.n.clone().multiplyScalar(Math.max(2.3,Math.min(d,2.8))),t0:performance.now()};}}
const ray=new THREE.Raycaster(),mouse=new THREE.Vector2();let down=null;
const hit=e=>{mouse.set(e.clientX/innerWidth*2-1,-(e.clientY/innerHeight)*2+1);ray.setFromCamera(mouse,camera);
  const h=ray.intersectObjects([globe,...sheets.filter(m=>m.visible)],false)[0];return h&&h.object!==globe?h.object:null;};
renderer.domElement.addEventListener('pointerdown',e=>{down=[e.clientX,e.clientY];});
renderer.domElement.addEventListener('pointerup',e=>{if(!down||Math.hypot(e.clientX-down[0],e.clientY-down[1])>6)return;
  const m=hit(e);if(m)showCard(m,false);else hideCard();});
renderer.domElement.addEventListener('pointermove',e=>{if(e.buttons)return;
  renderer.domElement.style.cursor=hit(e)?'pointer':'grab';});
addEventListener('keydown',e=>{if(e.target.tagName==='INPUT')return;if(e.key==="Escape")hideCard();
  if(sel&&e.key==='ArrowRight')$('c-next').click();if(sel&&e.key==='ArrowLeft')$('c-prev').click();});

/* ---------- draw ---------- */
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();
  renderer.setSize(innerWidth,innerHeight);});
const calm=matchMedia('(prefers-reduced-motion: reduce)').matches;if(calm)controls.autoRotate=false;
controls.addEventListener('start',()=>{controls.autoRotate=false;flight=null;clearTimeout(window.__idle);});
controls.addEventListener('end',()=>{if(!calm)window.__idle=setTimeout(()=>{if(!sel)controls.autoRotate=true;},8000);});
const scaleBox=$('scale');
function loop(now){requestAnimationFrame(loop);altitude();
  const far=ramp(ALT.v,.08,.3);   /* 1 out in space, 0 down at the valley */
  for(const m of sheets){const u=m.userData;
    m.material.opacity=Math.min(1,Math.max(0,(now-u.t0)/1200))*far;
    if(!calm)m.position.copy(u.p0).addScaledVector(u.n,Math.sin(now*.0004+u.f)*u.s);}
  orbits.children.forEach(l=>l.material.opacity=.3*far);
  clouds.material.opacity=L.clouds?far*.5:0;
  if(weave.children[0])weave.children[0].material.opacity=.85*far;
  const furniture=far>.02;
  arcG.visible=furniture;nameG.visible=L.names&&furniture;satG.visible=L.sat&&furniture;
  weave.visible=L.weave&&furniture;corpusG.visible=furniture;riverG.visible=L.lake&&furniture;
  surf.update(camera,L.ground?ALT.v:9,now);
  /* Both the drag and the wheel are measured against height above the ground, not distance to the
     centre of the earth. Otherwise the last thousand kilometres take as many turns of the wheel as
     the first, and near the valley a single drag throws the camera across the province. */
  controls.rotateSpeed=Math.max(.04,Math.min(.5,ALT.v*.6));
  const step=1-.12*ALT.v/camera.position.length();
  controls.zoomSpeed=Math.max(.002,Math.min(4,Math.log(Math.max(.5,step))/Math.log(.95)));
  if(flight){const t=Math.min(1,(now-flight.t0)/1100),e=t<.5?2*t*t:1-Math.pow(-2*t+2,2)/2,
    d=flight.a.length()+(flight.b.length()-flight.a.length())*e;
    camera.position.copy(flight.a).lerp(flight.b,e).setLength(d);if(t>=1)flight=null;}
  const k=Math.min(1.6,camera.position.length()/2.4);
  nameG.children.forEach(s=>s.scale.set(s.userData.w/40*.022*k,.022*k,1));
  orbits.rotation.y+=calm?0:.0003;controls.update();
  /* keep the eye above the ground it is looking at, with 250 m to spare */
  {const floor=R*(1+(surf.groundAt(camera.position.clone().normalize())+250)/6371000);
   if(camera.position.length()<floor)camera.position.setLength(floor);}
  scaleBox.textContent=(ALT.km>999?Math.round(ALT.km/100)*100+' km':ALT.km>99?Math.round(ALT.km)+' km':ALT.km.toFixed(1)+' km')+' up';
  renderer.render(scene,camera);}
apply();requestAnimationFrame(loop);
window.__globe={scene,camera,sheets,controls,PLACE,showCard,SEC,apply,ALT,surf};
$('info-b').onclick=()=>{$('info').hidden=!$('info').hidden;};
