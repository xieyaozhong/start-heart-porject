// Build tileable, linear control maps for the planet shader (not RGB photographs).
// Microrelief and turbulence adapted from Solar System Scope's lunar, Martian
// and Jovian textures, CC BY 4.0. Run once using node scripts/render-relief.mjs.
import sharp from "sharp";
let seed = 81371;
const values = Float32Array.from({length:65536},()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)*2-1);
function mix(a,b,f){return a+(b-a)*f}
function ease(t){return t*t*(3-2*t)}
function noise(x,y,z){
  const i=Math.floor(x),j=Math.floor(y),k=Math.floor(z);
  const p=i+97*j+3319*k;
  const u=ease(x-i),v=ease(y-j),w=ease(z-k);
  const line=n=>mix(values[n&65535],values[(n+1)&65535],u);
  return mix(mix(line(p),line(p+97),v),mix(line(p+3319),line(p+3416),v),w);
}
function fbm(x,y,z,scale,steps=7){
  let sum=0,amp=.65;
  for(let n=0;n<steps;n++){
    sum+=noise(x*scale+8,y*scale,z*scale-15)*amp;
    amp*=.56;scale*=2.07;
  }
  return sum;
}
const clamp=n=>Math.max(0,Math.min(n,1));
const blend=(a,b,f)=>a.map((v,i)=>mix(v,b[i],clamp(f)));

const w=2048,h=w/2;
const read = key=>sharp("public/atlas/"+key+".jpg").grayscale().raw().toBuffer();
const [lunar,red,storm]=await Promise.all(["moon","mars","jupiter"].map(read));
const maps=Object.fromEntries(["ocean","basalt","ice","magma","bands"].map(name=>[name,Buffer.alloc(w*h*3)]));
const write=(map,p,a,b,c)=>{
  map[p]=Math.round(255*clamp(a));
  map[p+1]=Math.round(255*clamp(b));
  map[p+2]=Math.round(255*clamp(c));
};
function lookup(bytes,x,y){
  const u=Math.floor(x),v=Math.floor(y);
  const ix=u&(w-1),ix1=(u+1)&(w-1);
  const j=Math.min(h-2,Math.max(0,v))*w;
  return mix(mix(bytes[j+ix],bytes[j+ix1],x-u),mix(bytes[j+w+ix],bytes[j+w+ix1],x-u),y-v)/255;
}
for(let j=0;j<h;j++){
 const lat=(.5-(j+.5)/h)*Math.PI,y=Math.sin(lat),cos=Math.cos(lat);
 for(let i=0;i<w;i++){
  const lon=(i+.5)/w*Math.PI*2,x=cos*Math.cos(lon),z=cos*Math.sin(lon),p=(j*w+i)*3;
  const q=fbm(x,y,z,2.25), r=fbm(x+q*.22,y,z,5.2), s=fbm(x,y+r*.12,z+q*.2,17,6);
  const grit=fbm(x,y,z,154,3);
  const rim=lookup(lunar,i+550+q*18,j+cos*r*16);
  const rock=lookup(red,i+330+r*25,j+cos*q*15);
  const fault=fbm(x+r*.08,y+q*.11,z+s*.047,6.3,7)+grit*.011;
  const peaks=fbm(x+q*.14,y+r*.093,z+q*.2,3.6,8)+s*.138+rock*.12+grit*.021;
  const climate=clamp(.55+r*.57+grit*.04);
  // Continents, ridge heights, and climate. Clouds never enter the albedo map.
  const land=clamp(.37+peaks*.72+(rock-.5)*.18);
  write(maps.ocean,p,land,.4*land+.32*rock+.28*rim+.12*s,climate);
  write(maps.basalt,p,.46*rock+.54*rim+.15*q+.11*r,rock*.21+rim*.79,climate);
  const vents=Math.exp(-Math.abs(fault)*44)*clamp(.62+q*.8);
  const lava=clamp(vents+clamp(-peaks*1.4-.72)+Math.exp(-Math.abs(peaks+.315)*65)*.9);
  write(maps.magma,p,.5*rock+.5*rim+.22*q+.1*s,rock*.26+rim*.74,lava);
  const cracks=Math.exp(-Math.abs(fault)*56)*.85+Math.exp(-Math.abs(peaks-.06)*114)*.73;
  write(maps.ice,p,.55+.27*r+.24*q+.16*s+.45*(rim-.5),.56*rim+.44*rock-.2*cracks,cracks);

  const jets=Math.sin(y*54+.36*r)+.4*Math.sin(y*172+.7*s);
  const swirl=lookup(storm,i+620+q*51,j+cos*(3.8*r+1.3*s));
  const small=lookup(storm,i*2+140,j+cos*(58*q+16*s));
  const belt=clamp(.52+(swirl-.63)*1.47+(small-.63)*.65+.08*jets+.07*r);
  write(maps.bands,p,belt,swirl,small);
 }
}
for(const [name,bytes] of Object.entries(maps)){
 const surface=sharp(bytes,{raw:{width:w,height:h,channels:3}});
 await surface.clone().webp({quality:94,smartSubsample:true}).toFile("public/atlas/"+name+"-relief.webp");
 await surface.clone().resize(512).webp({quality:88}).toFile("public/atlas/"+name+"-orbit.webp");
}
await sharp("public/atlas/earth_clouds.jpg").resize(512).webp({quality:85}).toFile("public/atlas/weather-orbit.webp");

// Small, spherical atlas previews also serve as static low-power fallbacks.
const {project}=await import("../app/components/globe.ts");
for(const name of Object.keys(maps)){
  const day=await sharp("public/atlas/"+name+".webp").resize(w,h).ensureAlpha().raw().toBuffer();
  const pixels=project(480,name,.23)({day},.23,0);
  await sharp(Buffer.from(pixels),{raw:{width:480,height:480,channels:4}}).webp({quality:91}).toFile("public/atlas/"+name+"-preview.webp");
}
