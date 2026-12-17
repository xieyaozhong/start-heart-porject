"use client";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { globeNames, project, startingLongitude } from "./globe";
import { atlasPath } from "./deployment";

async function readTexture(file: string) {
  const image = new Image();
  image.src = atlasPath+file+".jpg";
  await image.decode();
  const surface = document.createElement("canvas");
  surface.width = 2048;
  surface.height = 1024;
  const ctx = surface.getContext("2d")!;
  ctx.drawImage(image, 0, 0, 2048, 1024);
  const data = ctx.getImageData(0,0,2048,1024).data;
  surface.width = 0;
  return data;
}

const paths = {
  pause:"M8 5v14M16 5v14", play:"M7 4l12 8-12 8Z",
  plus:"M5 12h14M12 5v14", minus:"M5 12h14",
  reset:"M4 4v6h6M4 10a8.3 8.3 0 1 1 2 8",
  expand:"M9 4H4v5M15 4h5v5M4 15v5h5M20 15v5h-5",
  close:"M6 6l12 12M18 6 6 18",
  key:"M6 10V8a6 6 0 0 1 12 0v2M4 10h16v11H4zM12 14v3",
  menu:"M3 6h18M3 12h18M3 18h18",
  rotate:"M5 15C-3 10 9 7 15 8s10 6 0 8H8m3-3-3 3 3 3M10 5a6 8 0 0 1 8 7M6 12a6 8 0 0 1 1-5",
  orbit:"M21.5 2.5c-4-4-23 15-19 19s23-15 19-19M5 13A7 7 0 0 1 16 6M8 18a7 7 0 0 0 11-7",
  globe:"M2 12a10 10 0 1 0 20 0 10 10 0 1 0-20 0M2 12h20M12 2c-6 6-6 14 0 20 6-6 6-14 0-20",
  down:"M6 9l6 6 6-6", moon:"M20 15a9 9 0 0 1-11-11 9 9 0 1 0 11 11z",
  time:"M3 12a9 9 0 1 0 18 0 9 9 0 1 0-18 0M12 6v6l4 2",
  radius:"M4 12a8 8 0 1 0 16 0 8 8 0 1 0-16 0M12 12l6-6m-6 6v.01",
  star:"M12 1Q13 11 22 12Q13 13 12 23Q11 13 2 12Q11 11 12 1Z",
};
export function Icon({name}: {name: keyof typeof paths}) {
  return <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={paths[name]}/></svg>;
}

export default function SolarGlobe({id, name, onMoon}: {id:string; name:string; onMoon:()=>void}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const motion = useRef({spin:startingLongitude(id), tilt:.23, paused:false, dirty:true, drag:false, lastX:0});
  const [paused, setPaused] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [expanded, setExpanded] = useState(false);
  const [fallback, setFallback] = useState(false);
  const earth = id === "earth";

  useEffect(()=>{
    if (!expanded) return;
    const escape = (e: KeyboardEvent) => { if(e.key === "Escape") setExpanded(false); };
    document.addEventListener("keydown",escape);
    return ()=>document.removeEventListener("keydown",escape);
  },[expanded]);

  useEffect(()=>{
    const el = canvas.current!;
    const state = motion.current;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    state.paused = reduced;
    setPaused(reduced);
    let frame = 0, visible = true, disposed = false;
    const visibility = new IntersectionObserver(([e]) => { visible = e.isIntersecting; });
    visibility.observe(el);
    async function init() {
      const [day,night,clouds] = await Promise.all([readTexture(globeNames[id] ?? id),earth ? readTexture("earth_nightmap") : undefined,earth ? readTexture("earth_clouds") : undefined]);
      if (disposed) return;
      const surface = {day,night,clouds};
      const ctx = el.getContext("2d")!;
      const dim = Math.min(innerWidth < 720 ? 520 : 800, Math.max(350,Math.ceil(el.offsetWidth*Math.min(devicePixelRatio,1.65))));
      el.width = el.height = dim;
      let tilt = state.tilt;
      let draw = project(dim,id,tilt);
      let prior = 0, wind=0;
      const tick = (t:number) => {
        frame=requestAnimationFrame(tick);
        if (!visible || document.hidden || (!state.dirty && (state.paused || state.drag || t-prior<40))) return;
        const dt = Math.min(.08,(t-prior)/1000);
        prior=t;
        if (!state.paused && !state.drag) {
          state.spin += (id==="venus" ? -1 : 1)*dt*.0048;
          wind+=dt*.0017;
        }
        if (state.tilt!==tilt) {
          tilt=state.tilt;
          draw=project(dim,id,tilt);
        }
        ctx.putImageData(new ImageData(draw(surface,state.spin,wind),dim,dim),0,0);
        state.dirty=false;
      };
      tick(performance.now());
    }
    init().catch(()=>{if (!disposed) setFallback(true);});
    return ()=>{disposed=true;cancelAnimationFrame(frame);visibility.disconnect();};
  },[id,earth]);

  const aim = (delta:number, tilt=0) => {
    motion.current.spin+=delta;
    motion.current.tilt=Math.max(-1.45,Math.min(1.45,motion.current.tilt+tilt));
    motion.current.dirty=true;
  };
  const pause = () => {motion.current.paused=!paused; setPaused(!paused);};
  const reset = () => {Object.assign(motion.current,{spin:startingLongitude(id),tilt:.23,dirty:true});setZoom(1);};
  return <div className={"globe-window"+(expanded?" expanded":"")} data-world={id}>
    <div className="globe-space" style={{"--zoom":zoom} as CSSProperties}>
      {earth && <div className="satellite-orbit">
        <button type="button" className="luna" onClick={onMoon} aria-label="Explore the Moon"><span>Moon</span></button>
      </div>}
      <div className="globe-disc">
        {id==="saturn" && <i className="saturn-rings"/>}
        <canvas ref={canvas} aria-label={name+" surface model. Use left and right keys to rotate, up and down to change latitude."} tabIndex={0}
          style={{backgroundImage:"url("+atlasPath+(earth?"first-light":id+"-mini")+".webp)"}}
          onPointerDown={e=>{if(!e.isPrimary || e.button!==0)return;
            e.currentTarget.setPointerCapture(e.pointerId);
            motion.current.lastX=e.clientX;
            motion.current.drag=true;}}
          onLostPointerCapture={()=>{motion.current.drag=false;}}
          onPointerMove={e=>{
            if(!motion.current.drag || !e.currentTarget.hasPointerCapture(e.pointerId)) return;
            aim((motion.current.lastX-e.clientX)/e.currentTarget.getBoundingClientRect().width*.36);
            motion.current.lastX=e.clientX;
          }}
          onKeyDown={e=>{
            if(e.key.startsWith("Arrow")){e.preventDefault();aim(e.key==="ArrowLeft"?-.04:e.key==="ArrowRight"?.04:0,e.key==="ArrowUp"?.12:e.key==="ArrowDown"?-.12:0);}
          }} />
        {id==="saturn" && <i className="saturn-rings near"/>}
      </div>
    </div>
    <div className="globe-tools">
      <button title={expanded?"Exit full view":"Full view"} aria-label={expanded?"Exit full view":"Full view"} onClick={()=>setExpanded(!expanded)}><Icon name={expanded?"close":"expand"}/></button>
      <button title="Zoom in" aria-label="Zoom in" disabled={zoom>=1.5} onClick={()=>setZoom(zoom+.25)}><Icon name="plus"/></button>
      <button title="Zoom out" aria-label="Zoom out" disabled={zoom<=.5} onClick={()=>setZoom(zoom-.25)}><Icon name="minus"/></button>
      <button title="Reset view" aria-label="Reset view" onClick={reset}><Icon name="reset"/></button>
    </div>
    <div className="globe-hint">{fallback ? "Static preview" : <><button onClick={pause} title={paused?"Resume rotation":"Pause rotation"} aria-label={paused?"Resume rotation":"Pause rotation"}><Icon name={paused?"play":"pause"}/></button><span/>Drag to rotate</>}</div>
  </div>;
}
