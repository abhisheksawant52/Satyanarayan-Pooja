import * as T from 'three';

// A compact transparent scene travels with the pointer-controlled tray.
export function mount(host, reduced) {
  const renderer = new T.WebGLRenderer({alpha:true,antialias:true});
  renderer.setSize(510,378,false);
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(30,510/378,.1,40);
  camera.position.set(0,2.95,5.3);
  camera.lookAt(0,.43,0);
  const tray = new T.Group();
  scene.add(tray);
  // A warm studio reflection map keeps polished brass readable against the altar.
  const studio = document.createElement('canvas');
  studio.width=512; studio.height=256;
  const ctx=studio.getContext('2d');
  const gradient=ctx.createLinearGradient(0,0,0,256);
  for (const [at,color] of [[0,'#fff2cd'],[.32,'#b67444'],[.46,'#ffedb2'],[.52,'#3a100d'],[.8,'#cb7133'],[1,'#190709']])
    gradient.addColorStop(at,color);
  ctx.fillStyle=gradient; ctx.fillRect(0,0,512,256);
  ctx.fillStyle='#fffbea';
  for (const x of [28,139,270,443]) ctx.fillRect(x,40,22,130);
  const map=new T.CanvasTexture(studio);
  map.mapping=T.EquirectangularReflectionMapping;
  map.colorSpace=T.SRGBColorSpace;
  scene.environment=map;
  const brass = new T.MeshStandardMaterial({color:0xffbf58, metalness:.81,roughness:.25,side:T.DoubleSide});
  const edge = new T.MeshStandardMaterial({color:0xffd774, metalness:.72,roughness:.17});
  function mesh(geometry,material,x,y,z) {
    const object=new T.Mesh(geometry,material);
    object.position.set(x,y,z);
    tray.add(object);
    return object;
  }
  function turned(points,x=0,z=0) {
    return mesh(new T.LatheGeometry(points.map(p=>new T.Vector2(...p)),72),brass,x,0,z);
  }
  function rim(radius,y,width) {
    mesh(new T.TorusGeometry(radius,width,10,96),edge,0,y,0).rotation.x=Math.PI/2;
  }
  turned([[0,-.06],[1.29,-.06],[1.53,.04],[1.67,.2],[1.64,.23],[1.46,.1],[1.29,.045],[0,.045]]);
  rim(1.66,.21,.035); rim(1.53,.095,.018); rim(1.24,.055,.016);
  const matrix=new T.Object3D();
  function decorate(n,material,position) {
    const beads=new T.InstancedMesh(new T.SphereGeometry(1,10,8),material,n);
    for(let i=0;i<n;i++) {
      position(i,matrix);
      matrix.updateMatrix();
      beads.setMatrixAt(i,matrix.matrix);
    }
    tray.add(beads);
  }
  decorate(96,edge,(i,m)=>{
    const a=i*Math.PI/48;
    m.position.set(1.595*Math.cos(a),.182,1.595*Math.sin(a));
    m.scale.setScalar(.036);
  });
  for (const [x,z,color] of [[-.54,.78,0xc52221],[.54,.78,0xffa10a]]) {
    turned([[.24,.05],[.34,.31],[.32,.33],[.27,.18]],x,z);
    mesh(new T.ConeGeometry(.313,.15,40),new T.MeshStandardMaterial({color,roughness:1}),x,.377,z);
  }
  for (const side of [-1,1]) {
    decorate(50,new T.MeshStandardMaterial({color:side<0?0xff6410:0xffbe18}),(i,m)=>{
      const a=i*2.4,r=.3*Math.sqrt(i/50);
      m.position.set(side*1.11+r*Math.cos(a),.31-r*.48,.21+r*Math.sin(a));
      m.scale.set(.065,.105,.065);
      m.rotation.set(r*Math.sin(a)*4,a,-r*Math.cos(a)*4);
    });
  }
  const flames=[];
  const flare=document.createElement('canvas');
  flare.width=flare.height=96;
  const c=flare.getContext('2d'), glow=c.createRadialGradient(48,48,0,48,48,48);
  glow.addColorStop(0,'#ffed9f');glow.addColorStop(.3,'#ff8a2055');glow.addColorStop(1,'#ff670000');
  c.fillStyle=glow;c.fillRect(0,0,96,96);
  const halo=new T.SpriteMaterial({map:new T.CanvasTexture(flare),transparent:true,blending:T.AdditiveBlending,depthWrite:false});
  for(const x of [-.73,0,.73]){
    const z=x?-.48:-.22;
    const y=x?.44:.76;
    turned([[0,.05],[.27,.06],[.28,.11],[.11,.18],[.06,y-.14],[.28,y-.06],[.39,y+.09],[.36,y+.1],[0,y]],x,z);
    const flame=new T.Group();
    flame.position.set(x,y+.075,z);
    for(const [r,h,color] of [[.123,.6,0xff9811],[.08,.39,0xffffcb]]) {
      const shape=new T.LatheGeometry([[0,0],[r*.8,.04],[r,.14],[r*.8,h*.55],[0,h]].map(p=>new T.Vector2(...p)),24);
      const shell=new T.Mesh(shape,new T.MeshBasicMaterial({color,transparent:true,opacity:r>.1?.74:1,depthWrite:false}));
      shell.renderOrder=r>.1?1:2;
      flame.add(shell);
    }
    const aura=new T.Sprite(halo);
    aura.position.y=.23; aura.scale.set(1.25,1.4,1);
    flame.add(aura);
    const light=new T.PointLight(0xffa035,1,3);
    light.position.set(x,y+.27,z);
    tray.add(light,flame);
    flames.push({flame,light});
  }
  const key=new T.DirectionalLight(0xffefdd,2.2);
  key.position.set(-3,5,2);
  scene.add(key,new T.HemisphereLight(0xffefd3,0xa44723,1.2));
  host.append(renderer.domElement);
  renderer.domElement.addEventListener('webglcontextlost',()=>host.classList.remove('rendering'));
  let timer,active=false;
  function draw(){
    const t=performance.now()/1000;
    flames.forEach(({flame,light},i)=>{
      const jitter=reduced.matches?0:Math.sin(t*11+i*3)*.09+Math.sin(t*19+i)*.045;
      flame.scale.y=1+jitter;
      flame.rotation.z=jitter*.8;
      light.intensity=1.3+jitter*2;
    });
    renderer.render(scene,camera);
    if(active && !reduced.matches) timer=setTimeout(draw,50);
  }
  return {
    active(value){
      clearTimeout(timer);
      active=value;
      if(value){draw();host.classList.add('rendering');}
    },
    tilt(x){tray.rotation.z=-x*.065;tray.rotation.y=x*.21;if(reduced.matches)draw();}
  };
}
