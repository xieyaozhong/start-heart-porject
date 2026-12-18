"use client";
import {useState, useEffect, useRef} from "react";
import {Icon} from "./SolarGlobe";
import {pagesBase,labUrl} from "./deployment";

export default function SiteHeader({onHolder, current="home"}: {onHolder?:()=>void;current?:"home"|"guide"|"resources"}) {
  const [section,setSection]=useState("solar-system");
  const [open,setOpen]=useState(false);
  const [more,setMore]=useState(false);
  const header=useRef<HTMLElement>(null);
  const home=current==="home" ? "" : pagesBase+"/";
  useEffect(()=>{
    const hide=(e:Event)=>{if(!header.current?.contains(e.target as Node)){setOpen(false);setMore(false);}};
    const escape=(e:KeyboardEvent)=>{if(e.key==="Escape"){setMore(false);setOpen(false);}};
    function update(){
      const active=["solar-system","observatory","universe-map","registry-archive","registry"].filter(id=>(document.getElementById(id)?.getBoundingClientRect().top??Infinity)<innerHeight*.4).pop();
      if(active)setSection(active);
    }
    document.addEventListener("pointerdown",hide);
    document.addEventListener("keydown",escape);
    if(!home)window.addEventListener("scroll",update,{passive:true});
    return ()=>{document.removeEventListener("pointerdown",hide);document.removeEventListener("keydown",escape);window.removeEventListener("scroll",update);};
  },[home]);
  const link=(id:string,title:string)=><a href={home+"#"+id} aria-current={!home && section===id?"location":undefined}>{title}</a>;
  return <header className="atlas-nav" ref={header} onClick={e=>{if((e.target as Element).closest("a")){setOpen(false);setMore(false);}}}>
    <a href={home||"#solar-system"} className="atlas-brand" aria-label="Noctua home">
      <svg width="44" height="44" viewBox="0 0 48 48" fill="none" aria-hidden="true">
        <circle cx="24" cy="24" r="16.4" stroke="currentColor" strokeWidth="1.25"/>
        <ellipse cx="24" cy="24" rx="25.5" ry="7.4" transform="rotate(-38 24 24)" stroke="currentColor" strokeWidth="1.3"/>
        <path fill="currentColor" d="M24 6Q25.4 22.4 37 24Q25.4 25.5 24 42Q22.6 25.5 11 24Q22.6 22.4 24 6Z"/>
        <circle fill="currentColor" cx="39" cy="9" r="2.3"/>
      </svg>NOCTUA</a>
    <nav className={open?"is-open":""} id="atlas-menu" aria-label="Main">
      {link("solar-system","Solar System")}{link("observatory","Candidate Systems")}{link("universe-map","Universe Map")}
      {pagesBase ? <a href={pagesBase+"/gift/lily-chen/"}>Lily System</a> : link("registry","Private Registry")}
      <div className="nav-more">
        <button aria-expanded={more} onClick={()=>setMore(!more)}>More <Icon name="down"/></button>
        <div hidden={!more && !open}>{link("registry-archive",pagesBase?"Illustrated Worlds":"Registry Archive")}{!pagesBase && <a aria-current={current==="guide"?"page":undefined} href="/guide">How It Works</a>}<a aria-current={current==="resources"?"page":undefined} href={pagesBase?pagesBase+"/resources/":"/resources"}>Institutions</a></div>
      </div>
    </nav>
    {pagesBase ? <a className="atlas-access" href={labUrl+"/#registry"}>Plans · USD</a> : onHolder ? <button className="atlas-access" onClick={()=>{setOpen(false);setMore(false);onHolder();}}><Icon name="key"/>Holder Access</button> : <a className="atlas-access" href="/?holder=open"><Icon name="key"/>Holder Access</a>}
    <button className="nav-toggle" onClick={()=>{setOpen(!open);setMore(false);}} aria-label="Navigation" aria-controls="atlas-menu" aria-expanded={open}><Icon name={open?"close":"menu"}/></button>
  </header>;
}
