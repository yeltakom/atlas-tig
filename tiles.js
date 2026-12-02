/* Quadtree surface for the globe: satellite imagery and terrain height, loaded only where the camera
   looks and only as deep as the distance warrants. This is what lets the world view descend into the
   Tigris valley without leaving the globe.
   Imagery: Sentinel-2 cloudless 2024 (EOX, native 10 m) to z 14, Esri World Imagery Wayback 2024 below.
     The Wayback release documented as 41468 answers 301 to version 44873 on every tile, so the target
     is requested directly; one redirect per tile is too slow for a quadtree.
   Height: Mapzen terrarium tiles (max z 15), decoded to metres and applied at true scale, so the
     valley relief is the real relief, not an exaggeration. */
import * as THREE from './vendor/three/three.module.min.js';

const EARTH_M=6371000;
const EOX='https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless-2024_3857/default/g/{z}/{y}/{x}.jpg';
/* Wayback release 41468 is "World Imagery (Wayback 2024-01-18)". A tile answers 301 to whichever
   release last changed that tile, so the imagery is dated by the release and the redirect is part of
   how the service works. Asking the redirect target directly would silently pin one date everywhere. */
const WB='https://wayback.maptiles.arcgis.com/arcgis/rest/services/World_Imagery/WMTS/1.0.0/default028mm/MapServer/tile/41468/{z}/{y}/{x}';
const TERR='https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png';
const ZMAX=17,ZEOX=14,ZTERR=15,ZROOT=3,SEG=12,HN=64;
const url=(t,z,x,y)=>t.replace('{z}',z).replace('{x}',x).replace('{y}',y);
const lonOf=(x,z)=>x/2**z*360-180;
const latOf=(y,z)=>Math.atan(Math.sinh(Math.PI*(1-2*y/2**z)))*180/Math.PI;

export function surface(scene,R,pos,opts={}){
  const exag=opts.exaggeration||1,group=new THREE.Group();group.name='surface';scene.add(group);
  const loader=new THREE.TextureLoader();loader.crossOrigin='anonymous';
  const nodes=new Map();const live=new Set();const heights=new Map();
  /* a browser opens only a handful of connections per host, so cap what is in flight rather than
     what is started per frame: a long queue would starve the tiles the camera is actually over */
  let flying=0,digging=0;

  function decode(img){const c=document.createElement('canvas');c.width=c.height=HN;
    const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(img,0,0,HN,HN);
    const d=x.getImageData(0,0,HN,HN).data,h=new Float32Array(HN*HN);
    for(let i=0;i<HN*HN;i++)h[i]=d[i*4]*256+d[i*4+1]+d[i*4+2]/256-32768;
    return h;}

  /* A tile is a grid over its own lon/lat box plus a skirt: a rim of triangles dropped below the
     edge. Neighbouring tiles at different levels tessellate differently, and without the rim the
     mismatch opens a crack straight through to the black sphere. */
  function build(n){
    const N=SEG+1,lift=1e-5+n.z*3e-7,P=[],U=[],I=[];
    const at=(u,v,drop)=>{const lon=n.lon0+(n.lon1-n.lon0)*u,lat=n.lat0+(n.lat1-n.lat0)*v;
      let h=0;
      if(n.h){const s=n.ho,hx=Math.min(HN-1,Math.round((s.ox+u*s.sub)*(HN-1))),
        hy=Math.min(HN-1,Math.round((s.oy+v*s.sub)*(HN-1)));h=n.h[hy*HN+hx];}
      return pos(lon,lat,R*(1+h*exag/EARTH_M)+lift-drop);};
    for(let j=0;j<N;j++)for(let i=0;i<N;i++){const q=at(i/SEG,j/SEG,0);P.push(q.x,q.y,q.z);U.push(i/SEG,1-j/SEG);}
    for(let j=0;j<SEG;j++)for(let i=0;i<SEG;i++){const a=j*N+i,b=a+1,c=a+N,d=c+1;I.push(a,c,b,b,c,d);}
    const drop=Math.min(n.span*.04,5e-5);   /* at most about 320 m: enough to close a crack, never a wall seen from the air */   /* at most about 320 m: a rim long enough to close a crack, never a wall seen from the air */
    const rim=(list,flip)=>{const base=P.length/3;
      list.forEach(([u,v])=>{const q=at(u,v,drop);P.push(q.x,q.y,q.z);U.push(u,1-v);});
      list.forEach((_,k)=>{if(k===list.length-1)return;
        const a=list[k][2],b=list[k+1][2],c=base+k,d=base+k+1;
        if(flip)I.push(a,c,b,b,c,d);else I.push(a,b,c,b,d,c);});};
    const edge=[];for(let i=0;i<N;i++)edge.push([i/SEG,0,i]);rim(edge,false);
    const edge2=[];for(let i=0;i<N;i++)edge2.push([i/SEG,1,(N-1)*N+i]);rim(edge2,true);
    const edge3=[];for(let j=0;j<N;j++)edge3.push([0,j/SEG,j*N]);rim(edge3,true);
    const edge4=[];for(let j=0;j<N;j++)edge4.push([1,j/SEG,j*N+N-1]);rim(edge4,false);
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));
    g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));
    g.setIndex(I);
    const m=new THREE.MeshBasicMaterial({map:n.tex,side:THREE.DoubleSide,transparent:true,opacity:0});
    const me=new THREE.Mesh(g,m);me.renderOrder=n.z;me.frustumCulled=false;
    if(n.mesh){group.remove(n.mesh);n.mesh.geometry.dispose();n.mesh.material.dispose();}
    group.add(me);n.mesh=me;n.t0=performance.now();}

  function node(z,x,y){const k=z+'/'+x+'/'+y;let n=nodes.get(k);if(n)return n;
    n={z,x,y,k,lon0:lonOf(x,z),lon1:lonOf(x+1,z),lat0:latOf(y,z),lat1:latOf(y+1,z),
       tex:null,h:null,mesh:null,kids:null,seen:0,tries:0};
    n.cLon=(n.lon0+n.lon1)/2;n.cLat=(n.lat0+n.lat1)/2;n.n=pos(n.cLon,n.cLat,1).normalize();
    n.c=n.n.clone().multiplyScalar(R);n.span=R*Math.PI*2/2**z;
    n.ball=new THREE.Sphere(n.c,n.span*.8);nodes.set(k,n);return n;}

  function imagery(n){return url(n.z>ZEOX?WB:EOX,n.z,n.x,n.y);}
  function got(n,t){t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;n.tex=t;n.loading=false;flying--;
    build(n);fetchHeight(n);}      /* flat first, reshaped when the height tile answers */
  function give(n){n.loading=false;n.bad=true;flying--;}
  function fetchTile(n){if(n.loading||n.tex||n.bad||flying>=16)return;flying++;n.loading=true;
    loader.load(imagery(n),t=>got(n,t),undefined,()=>{n.tries++;
      /* one retry on the other source, then give the tile up: a missing tile must not block its
         siblings, so it counts as settled and the quadtree carries on without it */
      if(n.tries<2)loader.load(url(n.z>ZEOX?EOX:WB,n.z,n.x,n.y),t=>got(n,t),undefined,()=>give(n));
      else give(n);});}
  function fetchHeight(n){const dz=Math.max(0,n.z-ZTERR),tz=n.z-dz,tx=n.x>>dz,ty=n.y>>dz,s=1/2**dz;
    n.ho={ox:(n.x-(tx<<dz))*s,oy:(n.y-(ty<<dz))*s,sub:s};
    const key=tz+'/'+tx+'/'+ty,hit=heights.get(key);
    if(hit){if(hit.dead)return;if(hit.h){n.h=hit.h;build(n);}else hit.wait.push(n);return;}
    if(digging>=6)return;digging++;
    const slot={h:null,wait:[n]};heights.set(key,slot);
    const i=new Image();i.crossOrigin='anonymous';
    i.onload=()=>{digging--;try{slot.h=decode(i);}catch(e){}
      slot.wait.forEach(w=>{if(slot.h)w.h=slot.h;if(w.tex)build(w);});slot.wait=[];};
    i.onerror=()=>{digging--;slot.dead=true;slot.wait=[];};
    i.src=url(TERR,tz,tx,ty);}

  const settled=n=>!!n.mesh||!!n.bad;
  const hide=n=>{if(n.mesh)n.mesh.visible=false;if(n.kids)n.kids.forEach(hide);};
  function kids(n){if(!n.kids)n.kids=[[0,0],[1,0],[0,1],[1,1]].map(([a,b])=>node(n.z+1,n.x*2+a,n.y*2+b));
    return n.kids;}

  /* A tile hands over to its four children once each of them is drawn, is beyond the horizon, or is
     outside the view. The test has to be the real view volume: an approximate one either leaves a
     hole through to the black sphere or keeps a coarse ancestor on screen, where its much rougher
     height grid pushes up through the fine tiles. */
  const frustum=new THREE.Frustum(),mat=new THREE.Matrix4();
  let horizon=0;
  const inView=(n,sub)=>n.n.dot(sub)>=horizon-n.span/R&&frustum.intersectsSphere(n.ball);
  const done=(n,sub)=>!!n.mesh||!!n.bad||!inView(n,sub);
  function walk(n,cam,now,sub,alt){
    if(!inView(n,sub)){hide(n);return;}
    live.add(n);
    fetchTile(n);
    if(n.tex&&!n.h)fetchHeight(n);   /* the height queue is short, so ask again until it answers */
    const d=cam.position.distanceTo(n.c);
    const show=()=>{if(n.mesh){n.mesh.visible=true;n.mesh.material.opacity=Math.min(1,(now-n.t0)/450);}};
    if(n.z<ZMAX&&n.span/d>.5){const ks=kids(n);
      /* descend at once instead of waiting for the four children: every level sits a few metres above
         its parent, so the coarse tile covers the ground until the finer one arrives */
      ks.slice().sort((a,b)=>cam.position.distanceTo(a.c)-cam.position.distanceTo(b.c)).forEach(fetchTile);
      if(ks.every(k=>done(k,sub))&&n.mesh)n.mesh.visible=false;else show();
      ks.forEach(k=>walk(k,cam,now,sub,alt));return;}
    show();
    if(n.kids)n.kids.forEach(hide);}

  const roots=[];for(let x=0;x<2**ZROOT;x++)for(let y=0;y<2**ZROOT;y++)roots.push(node(ZROOT,x,y));

  /* Height of the ground under a direction, in metres, from the deepest tile already loaded there.
     The camera uses it to stay above the terrain instead of sinking into a hillside. */
  function groundAt(dir){
    const th=Math.acos(Math.max(-1,Math.min(1,dir.y))),lat=90-th*180/Math.PI;
    let lon=Math.atan2(dir.z,-dir.x)*180/Math.PI-180;if(lon<-180)lon+=360;
    if(Math.abs(lat)>85)return 0;
    const yOf=z=>Math.floor((1-Math.asinh(Math.tan(lat*Math.PI/180))/Math.PI)/2*2**z);
    let best=0;
    for(let z=ZROOT;z<=ZMAX;z++){
      const n=nodes.get(z+'/'+Math.floor((lon+180)/360*2**z)+'/'+yOf(z));
      if(!n)break;
      if(n.h){const u=(lon-n.lon0)/(n.lon1-n.lon0),v=(lat-n.lat0)/(n.lat1-n.lat0),o=n.ho;
        const hx=Math.min(HN-1,Math.max(0,Math.round((o.ox+u*o.sub)*(HN-1)))),
          hy=Math.min(HN-1,Math.max(0,Math.round((o.oy+v*o.sub)*(HN-1))));
        best=n.h[hy*HN+hx];}}
    return best;}

  return {group,nodes,groundAt,
    update(cam,alt,now){if(alt>.25){group.visible=false;return;}
      group.visible=true;live.clear();
      const sub=cam.position.clone().normalize();
      horizon=R/(R+alt);                       /* a tile whose centre tips past this is behind the curve */
      cam.updateMatrixWorld();
      frustum.setFromProjectionMatrix(mat.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));
      const p=sub.clone().multiplyScalar(R);
      roots.slice().sort((a,b)=>a.c.distanceTo(p)-b.c.distanceTo(p)).forEach(r=>walk(r,cam,now,sub,alt));
      live.forEach(n=>n.seen=now);
      /* every kept tile holds a 256 px texture, so free what the camera has left behind rather than
         letting the set grow with the route taken through the valley. The node record itself stays:
         it is a few fields, and dropping it would orphan the children its parent still points at. */
      if(group.children.length>240)for(const n of nodes.values()){
        if(n.z>ZROOT&&!live.has(n)&&now-n.seen>8000&&n.mesh){
          group.remove(n.mesh);n.mesh.geometry.dispose();n.mesh.material.dispose();n.mesh=null;
          if(n.tex){n.tex.dispose();n.tex=null;}
          n.h=null;n.bad=false;n.tries=0;}}}};
}
