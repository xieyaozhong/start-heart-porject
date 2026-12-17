// Synthetic surface maps for NOCTUA's model candidates. Spherical sampling closes
// the longitude seam and collapses all polar longitudes to the same position.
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
const w=1536,h=w/2;
const surfaces=Object.fromEntries(["ocean","ice","magma","basalt","bands"].map(key=>[key,Buffer.alloc(w*h*3)]));
for(let j=0;j<h;j++){
 const lat=(.5-j/h)*Math.PI,y=Math.sin(lat);
 for(let i=0;i<w;i++){
  const lon=i/w*Math.PI*2,x=Math.cos(lat)*Math.cos(lon),z=Math.cos(lat)*Math.sin(lon);
  const q=fbm(x,y,z,3),r=fbm(x+q*.45,y,z,5),s=fbm(x,y+r*.4,z+q*.2,15);
  const m=fbm(x+q*.24,y+r*.2,z,3.4)+s*.13;
  const grit=fbm(x,y,z,175,3);
  const fractures=Math.abs(m-.034)+grit*.014;
  const dark=blend([12,9,15],[125,76,55],.29+r*.65+s*.31+grit*.14);
  const volcanic=blend(dark,[245,57,5],Math.exp(-fractures*28)+clamp(-m*1.8-.54));
  const sea=blend([4,28,56],[26,174,181],(.22+m)*2.75);
  const land=blend([37,82,67],[198,167,105],r*1.7+.28+s*.65);
  const ground=blend(sea,land,(m-.194)*100);
  const cloud=fbm(x+q*.38,y*1.5+s*.052,z+q*.23,8);
  const wave=y+.037*q+.025*r+.01*s;
  const jet=fbm(x*.55,wave*7,z*.55,10)+.32*Math.sin(wave*61);
  const pixels={
    ocean:blend(ground,[235,252,255],Math.max((Math.abs(y)+s*.08-.89)*12,cloud*1.6-.09)),
    ice:blend(blend([110,150,181],[235,244,252],.66+q*.49+s*.52+grit*.13),[30,68,111],.85*Math.exp(-fractures*69)),
    magma:blend(volcanic,[255,195,62],Math.exp(-fractures*122)+clamp(-m*1.6-.79)),
    basalt:blend([39,26,24],[225,194,152],.49+q*.47+r*.41+s*.23+grit*.16),
    bands:blend([64,45,64],[255,239,227],.57+.55*jet+.06*s+.07*grit),
  };
  for(const [key,color] of Object.entries(pixels))surfaces[key].set(color,(j*w+i)*3);
 }
}
for (const [key,bytes] of Object.entries(surfaces))await sharp(bytes,{raw:{width:w,height:h,channels:3}}).webp({quality:91}).toFile("public/atlas/"+key+".webp");
