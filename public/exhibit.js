import * as T from './studio-assets/three.js';
class RingExhibit extends HTMLElement {
 async connectedCallback(){
  const abort=new AbortController();this.stop=abort;
  try{
   const response=await fetch(this.dataset.src,{signal:abort.signal});if(!response.ok)throw Error();
   const object=new T.OBJLoader().parse(await response.text());if(abort.signal.aborted)return;
   const renderer=new T.WebGLRenderer({alpha:true,antialias:true});
   const clean=[];this.release=()=>clean.reverse().forEach(fn=>fn());
   clean.push(()=>renderer.dispose(),()=>renderer.domElement.remove());
   renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.35;
   const scene=new T.Scene(),camera=new T.PerspectiveCamera(34,1,.1,200),env=new T.RoomEnvironment(),gen=new T.PMREMGenerator(renderer),map=gen.fromScene(env,.04);
   env.dispose();gen.dispose();scene.environment=map.texture;clean.push(()=>map.dispose());
   const mat=new T.MeshStandardMaterial({color:0xd9b57d,metalness:1,roughness:.22,side:T.DoubleSide});
   object.traverse(m=>{if(m.isMesh){m.material.dispose?.();m.material=mat;clean.push(()=>m.geometry.dispose())}});clean.push(()=>mat.dispose());
   object.rotation.set(-.95,.25,-.38);scene.add(object);this.append(renderer.domElement);
   const controls=new T.OrbitControls(camera,renderer.domElement);controls.enableZoom=false;controls.enablePan=false;clean.push(()=>controls.dispose());
   const draw=()=>renderer.render(scene,camera);controls.addEventListener('change',draw);
   const resize=new ResizeObserver(()=>{const w=this.clientWidth,h=this.clientHeight;if(!w||!h)return;camera.aspect=w/h;camera.position.setLength(44/Math.min(1,w/h));camera.updateProjectionMatrix();renderer.setSize(w,h,false);draw()});camera.position.set(0,0,44);resize.observe(this);clean.push(()=>resize.disconnect());
   this.onpointermove=e=>{if(e.pointerType!=='mouse'||e.buttons||matchMedia('(prefers-reduced-motion: reduce)').matches)return;const r=this.getBoundingClientRect();object.rotation.y=.25+((e.clientX-r.left)/r.width-.5)*.6;object.rotation.x=-.95+((e.clientY-r.top)/r.height-.5)*.3;draw()};this.dataset.ready='true';
  }catch{if(!abort.signal.aborted)this.dispatchEvent(new Event('viewererror',{bubbles:true}));}
 }
 disconnectedCallback(){this.stop?.abort();this.release?.();this.onpointermove=null;}
}
if(!customElements.get('ring-exhibit'))customElements.define('ring-exhibit',RingExhibit);
