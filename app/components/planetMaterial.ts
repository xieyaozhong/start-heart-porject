import * as THREE from "three";
import { atlasPath } from "./deployment";
import type { ExplorerPlanet } from "./CelestialExplorer3D";
import { planetProfile, type WorldKind } from "./worldProfile";

const vertex = `
varying vec2 st;
varying vec3 eye, n, point, centre, axis;
void main(){
  vec4 p=modelViewMatrix*vec4(position,1.);
  st=uv;
  point=p.xyz;
  centre=modelViewMatrix[3].xyz;
  n=normalize(normalMatrix*normal);
  axis=normalize(normalMatrix[1]);
  eye=-p.xyz;
  gl_Position=projectionMatrix*p;
}
`;
const illumination=`
uniform vec3 source;
uniform vec3 secondary,third;
uniform float thirdLight;
uniform float fill;
varying vec2 st;
varying vec3 eye,n,point,centre,axis;
vec3 lightRay(vec3 star){
  return normalize((viewMatrix*vec4(star,1.)).xyz-centre);
}
float radiance(float mu){
  return sqrt(max(0.,mu))*.92+.06*smoothstep(-.1,.12,mu);
}
`;

// Colour ramps are in display space. Convert once when combining illumination.
const fragment=illumination+`
uniform sampler2D terrain,weather,ringMap;
uniform vec3 tint,sky;
uniform float wind,ringWidth,opacity,seed,air;
vec3 palette(vec3 a,vec3 b,vec3 c,float h){
  return mix(mix(a,b,smoothstep(.09,.6,h)),c,smoothstep(.55,.96,h));
}
vec3 relief(vec3 normal,float h){
  vec3 dx=dFdx(point),dy=dFdy(point);
  vec3 a=cross(dy,normal),b=cross(normal,dx);
  float det=dot(dx,a);
  vec3 grad=(dFdx(h)*a+dFdy(h)*b)*sign(det);
  return normalize(normal-grad/max(abs(det),.00000001));
}
float ringShade(vec3 L){
  if(ringWidth<.01)return 1.;
  vec3 local=normalize(point-centre);
  float den=dot(axis,L);
  float dist=-dot(axis,local)/((den<0.?-1.:1.)*max(.0001,abs(den)));
  float u=(length(local+dist*L)-1.2)/ringWidth;
  float mask=texture2D(ringMap,vec2(u,.5)).a;
  return 1.-opacity*mask*smoothstep(.01,.09,dist)*smoothstep(0.,.03,u)*(1.-smoothstep(.96,1.,u));
}
void main(){
  vec3 N=normalize(n),V=normalize(eye),L=lightRay(source),F=lightRay(secondary);
  float mu=dot(N,L),edge=1.-clamp(dot(V,N),0.,1.);
  vec2 uv=st+vec2(seed,0.);
  float lat=abs(st.y-.5)*2.;
  float seam=sin(st.x*6.2831853+seed*17.);
  uv.y+=.039*(seed-.5)*seam*sin(3.14159*st.y);
  #ifdef BANDS
    uv.x+=.006*sin(st.y*62.)*sin(wind*38.)+.03*sin(st.y*36.+seed*48.);
  #endif
  vec3 field=texture2D(terrain,uv).rgb;
  float h=field.r;
  float height=field.g;
  vec3 albedo=vec3(0.),emission=vec3(0.);
  float sparkle=0.,highCloud=0.,shade=1.;
  #ifdef OCEAN
    float land=smoothstep(.535,.565,h);
    float frost=smoothstep(.65,.86,lat+(field.b-.5)*.21);
    vec3 sea=palette(vec3(.013,.063,.17),vec3(.025,.30,.53),vec3(.26,.84,.84),h*1.58);
    vec3 ground=palette(vec3(.10,.22,.19),vec3(.38,.34,.20),vec3(.86,.82,.71),field.b*.36+height*.72);
    albedo=mix(mix(sea,ground,land),vec3(.87,.95,.98),frost);
    sparkle=(1.-land)*(1.-frost);
    N=relief(N,.009*height*land);
    vec2 w=st+vec2(wind+seed*.7,0.);
    float mask=texture2D(weather,w).r;
    highCloud=smoothstep(.08,.92,mask)*.92;
    shade-=.48*texture2D(weather,w+vec2(-.0025,.003)).r;
    albedo*=mix(vec3(1.),tint,.21);
  #endif
  #ifdef BANDS
    float wisps=texture2D(terrain,uv+vec2(.18+wind,0.)).b;
    albedo=palette(tint*.34,tint*.8+vec3(.105),mix(tint,vec3(1.,.974,.87),.85),h+.13*(wisps-.6));
  #endif
  #ifdef MAGMA
    albedo=palette(vec3(.085,.05,.085),tint*.52,vec3(.96,.71,.56),h*.95+height*.19);
    float fire=smoothstep(.06,.87,field.b);
    emission=mix(vec3(1.,.052,.004),vec3(1.,.68,.22),fire*fire)*fire*1.68;
    N=relief(N,.012*height-.004*fire);
  #endif
  #ifdef BASALT
    albedo=palette(tint*.2,tint*.72,mix(tint,vec3(1.),.68),h);
    N=relief(N,.014*height);
  #endif
  #ifdef ICE
    albedo=palette(vec3(.22,.34,.5),mix(tint,vec3(.8,.91,1.),.62),vec3(.99,.99,1.),h);
    albedo=mix(albedo,vec3(.10,.28,.48),field.b*.82);
    sparkle=.24;
    N=relief(N,.006*height-.003*field.b);
  #endif
  // Fade microrelief at grazing angles to keep the terminator continuous.
  float incidence=mix(mu,dot(N,L),smoothstep(.0,.38,mu));
  float direct=radiance(incidence)*ringShade(L);
  float indirect=fill*radiance(dot(N,F));
  vec3 lit=vec3(.99,.967,.936)*direct+vec3(1.,.71,.52)*indirect;
  if(thirdLight>0.)lit+=vec3(.14,.092,.07)*radiance(dot(N,lightRay(third)));
  vec3 diffuse=mix(albedo*shade,vec3(.982,.99,1.),highCloud);
  vec3 color=pow(diffuse,vec3(2.2))*(lit*1.48+vec3(.010,.014,.026));
  float spec=pow(max(0.,dot(normalize(L+V),N)),84.);
  color+=vec3(1.,.947,.85)*spec*direct*sparkle*(1.-highCloud)*.96+emission;
  float day=smoothstep(-.18,.48,mu)+fill*smoothstep(-.12,.48,dot(N,F));
  color+=sky*air*(.013*day+pow(edge,3.)*(.038+day*.70));
  gl_FragColor=vec4(color,1.);
  #include <colorspace_fragment>
}`;

const halo=illumination+`
uniform vec3 sky;
uniform float air;
void main(){
  vec3 V=normalize(eye),N=normalize(n);
  float silhouette=clamp(dot(-N,V),0.,1.);
  float day=.03+smoothstep(-.24,.53,dot(N,lightRay(source)))+.33*fill;
  float density=smoothstep(.012,.265,silhouette);
  gl_FragColor=vec4(sky,air*day*density*density*.88);
  #include <colorspace_fragment>
}`;

const rings=illumination+`
uniform sampler2D ringMap;
uniform vec3 tint;
uniform float ringWidth,opacity;
void main(){
  vec3 p=normalize(point-centre)*(1.2+st.x*ringWidth);
  vec3 L=lightRay(source);
  float t=max(0.,-dot(p,L));
  float brightness=.16+.84*smoothstep(.92,1.05,length(p+t*L));
  vec4 dust=texture2D(ringMap,vec2(st.x,.5));
  vec3 bands=mix(vec3(.57),vec3(1.14),dust.r);
  gl_FragColor=vec4(pow(bands*mix(tint,vec3(1.),.64),vec3(2.2))*brightness,dust.a*opacity);
  #include <colorspace_fragment>
}`;

const skies: Record<WorldKind,number>={bands:0xc0baff,ice:0xa7d4ff,magma:0xf45931,ocean:0x488eff,basalt:0xffbb87};
const airDensity: Record<WorldKind,number>={bands:.4,ice:.48,magma:.38,ocean:1.12,basalt:.21};

// Give the shader a usable field on frame one. A slow CDN must never block
// the orbit clock, camera, or an unrelated planet's surface.
export function progressiveAtlas(file:string) {
  const ring=file==="saturn_ring_alpha.png";
  const canvas=document.createElement("canvas");
  canvas.width=128; canvas.height=64;
  const ctx=canvas.getContext("2d")!;
  const field=ctx.createImageData(128,64);
  for(let i=0;i<128*64;i++) {
    const x=i%128, y=i>>7;
    const wave=Math.sin(x*Math.PI/16+Math.sin(y*.3)*2)+Math.cos(y*.42+x*Math.PI/32);
    const h=file.startsWith("bands") ? Math.sin(y*1.07+.55*wave) : wave*.55;
    field.data.set([128+55*h,128+45*h,74+64*h,ring?140+80*Math.sin(x*.6):255],i*4);
  }
  ctx.putImageData(field,0,0);
  const tex:THREE.Texture=new THREE.CanvasTexture(canvas);
  let quality=0;
  const images:HTMLImageElement[]=[];
  const cancel=()=>{for(const image of images) image.onload=null;};
  const request=(name:string,level:number)=>{
    const img=new Image();
    img.decoding="async";
    img.onload=()=>{
      if(quality>=level)return;
      quality=level;
      // WebGL storage is immutable: release it before changing image dimensions.
      tex.removeEventListener("dispose",cancel);
      tex.dispose();
      tex.addEventListener("dispose",cancel);
      tex.image=img;
      tex.needsUpdate=true;
    };
    img.src=atlasPath+name;
    images.push(img);
  };
  if(file.endsWith("-relief.webp"))request(file.replace("-relief","-orbit"),1);
  if(file==="earth_clouds.jpg")request("weather-orbit.webp",1);
  request(file,2);
  tex.addEventListener("dispose",cancel);
  return tex;
}

export function worldBuilder(close:boolean, compact:boolean, companions:boolean, triple:boolean) {
  const pool=new Map<string,THREE.Texture>();
  const texture=(file:string)=>{
    let tex=pool.get(file);
    if(!tex) {
      tex=progressiveAtlas(file);
      tex.wrapS=file==="saturn_ring_alpha.png" ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
      tex.anisotropy=close ? 4 : 1;
      pool.set(file,tex);
    }
    return tex;
  };
  const source=new THREE.Vector3(-8,4.8,5.7);
  const secondary=new THREE.Vector3(7,-1,1.6);
  const third=new THREE.Vector3(-3,-6,-2);
  const weather={value:0};
  const create=(planet:ExplorerPlanet,radius:number)=>{
    const {kind,ringWidth,ringOpacity,seed}=planetProfile(planet);
    const terrain=texture(kind+(close?"-relief.webp":"-orbit.webp"));
    const sky=new THREE.Color(skies[kind]);
    const tint=new THREE.Color(planet.orbitColor).convertLinearToSRGB();
    const uniforms={
      terrain:{value:terrain},weather:{value:kind==="ocean"?texture(close?"earth_clouds.jpg":"weather-orbit.webp"):terrain},
      ringMap:{value:ringWidth?texture("saturn_ring_alpha.png"):terrain},
      seed:{value:seed},wind:weather,sky:{value:sky},tint:{value:tint},
      air:{value:airDensity[kind]},ringWidth:{value:ringWidth},opacity:{value:ringOpacity},
      source:{value:source},third:{value:third},thirdLight:{value:triple?1:0},secondary:{value:secondary},fill:{value:companions?.26:0},
    };
    const segments=close?(compact?80:128):32;
    const mesh=new THREE.Mesh(
      new THREE.SphereGeometry(radius,segments,segments*.75),
      new THREE.ShaderMaterial({uniforms,defines:{[kind.toUpperCase()]:1},vertexShader:vertex,fragmentShader:fragment})
    );
    mesh.rotation.set(ringWidth?.31:.06,0,-.31+seed*.13,"ZXY");
    if(close){
      const haze=new THREE.Mesh(new THREE.SphereGeometry(radius*1.038,segments,segments*.75),
        new THREE.ShaderMaterial({uniforms,vertexShader:vertex,fragmentShader:halo,transparent:true,
          side:THREE.BackSide,depthWrite:false,blending:THREE.AdditiveBlending}));
      mesh.add(haze);
    }
    if(ringWidth){
      const geo=new THREE.RingGeometry(radius*1.2,radius*(1.2+ringWidth),close?192:72);
      const pos=geo.attributes.position;
      for(let i=0;i<pos.count;i++)geo.attributes.uv.setXY(i,i<pos.count/2?0:1,.5);
      const ring=new THREE.Mesh(geo,new THREE.ShaderMaterial({uniforms,vertexShader:vertex,fragmentShader:rings,
        side:THREE.DoubleSide,depthWrite:false,transparent:true}));
      ring.rotation.x=Math.PI/2;
      mesh.add(ring);
    }
    return mesh;
  };
  return {
    create,source,secondary,third,
    advance(dt:number){weather.value+=dt*.002},
    dispose(){pool.forEach(t=>t.dispose());pool.clear();}
  };
}
