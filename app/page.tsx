"use client";

import { FormEvent, useEffect, useMemo, useRef, useState } from "react";
import { projectedOrbit } from "./components/ephemeris";
import {planetProfile} from "./components/worldProfile";
import SiteHeader from "./components/SiteHeader";
import { atlasPath, pagesBase } from "./components/deployment";
import SolarGlobe, { Icon } from "./components/SolarGlobe";
import CelestialExplorer3D from "./components/CelestialExplorer3D";

type Composition = { label: string; value: number; color: string };
type Planet = {
  id: string; code: string; displayName: string | null; type: string; massEarth: number; radiusEarth: number;
  periodDays: number; semiMajorAu: number; eccentricity: number; equilibriumTemp: number; epochAngleDeg: number;
  orbitColor: string; composition: Composition[]; atmosphere: string; state: string; bioScore: number; bioPrediction: string; lifeSpeculation?: string;
};
type StarSystem = {
  id: string; designation: string; displayName: string | null; classification: string; raHours: number; decDeg: number;
  distancePc: number; starMass: number; starRadius: number; temperatureK: number; luminosity: number; ageByr: number;
  metallicity: number; confidence: number; summary: string; epochAt: string; publishedAt: string; planets: Planet[];
};
type NamingPackage = { id: string; name: string; priceUsd: number; priceTwd: number; description: string; features: string[] };
type Registry = {
  order: { registryCode: string; desiredName: string; ownerName: string; purchaserName: string; dedication: string; packageName: string };
  system: StarSystem;
  updates: { id: string; title: string; summary: string; observingNote: string; symbolicMeaning: string; publishedAt: string }[];
};
type ExplorerTarget = { view?:"planet"|"system"|"star"; system: StarSystem; planetId: string; ownerLabel?: string; registryCode?: string };
type RegistryShowcase = { sequence: number; desiredName: string; registryCode: string; systemId: string; systemDesignation: string; planetId: string; planetCode: string; previewedAt: string; recordType: string; sharingStatus: string };
type SolarBody = {
  id: string; name: string; english: string; type: string; au: number; periodDays: number; radiusEarth: number;
  color: string; accent: string; epochAngle: number; eccentricity: number; perihelionLongitude: number;
  temperature: string; moons: number; summary: string;
};
type SolarMoon = {
  id: string; parentId: string; name: string; english: string; type: string; radiusEarth: number;
  orbitalPeriodDays: number; orbitDistanceKm: number; epochAngle: number; color: string; accent: string;
  composition: string; state: string; bioScore: number; bioPrediction: string;
};

const ORBIT_PREVIEW_DAYS_PER_SECOND = .45;
const DEMO_OWNER_REGISTRY_CODE = "NOR-DEMO2026";

const solarBodies: SolarBody[] = [
  { id: "mercury", name: "Mercury", english: "MERCURY", type: "Terrestrial planet", au: .387, periodDays: 87.969, radiusEarth: .383, color: "#8f8b84", accent: "#d6d0c5", epochAngle: 252.2503235, eccentricity: .20563593, perihelionLongitude: 77.45779628, temperature: "−180 to 430°C", moons: 0, summary: "The innermost planet: an ancient, cratered world shaped by extreme day–night temperatures." },
  { id: "venus", name: "Venus", english: "VENUS", type: "Terrestrial planet", au: .723, periodDays: 224.701, radiusEarth: .949, color: "#c98643", accent: "#ffe0a1", epochAngle: 181.9790995, eccentricity: .00677672, perihelionLongitude: 131.60246718, temperature: "Approx. 465°C", moons: 0, summary: "A dense carbon-dioxide atmosphere drives the hottest surface conditions in the Solar System." },
  { id: "earth", name: "Earth", english: "EARTH", type: "Terrestrial planet", au: 1, periodDays: 365.256, radiusEarth: 1, color: "#2876a9", accent: "#80d5e8", epochAngle: 100.46457166, eccentricity: .01671123, perihelionLongitude: 102.93768193, temperature: "Average 15°C", moons: 1, summary: "Our home planet. Oceans cover more than two thirds of its surface, and it’s the only world known to support life." },
  { id: "mars", name: "Mars", english: "MARS", type: "Terrestrial planet", au: 1.524, periodDays: 686.98, radiusEarth: .532, color: "#a94d2f", accent: "#ef946c", epochAngle: -4.55343205, eccentricity: .0933941, perihelionLongitude: -23.94362959, temperature: "Average −63°C", moons: 2, summary: "A cold, arid world preserving valleys and minerals formed in the presence of ancient water." },
  { id: "jupiter", name: "Jupiter", english: "JUPITER", type: "Gas giant", au: 5.203, periodDays: 4332.589, radiusEarth: 11.21, color: "#b98b68", accent: "#f0d1a8", epochAngle: 34.39644051, eccentricity: .04838624, perihelionLongitude: 14.72847983, temperature: "Cloud tops approx. −110°C", moons: 101, summary: "The Solar System’s largest planet, defined by powerful magnetism and the Great Red Spot." },
  { id: "saturn", name: "Saturn", english: "SATURN", type: "Ringed gas giant", au: 9.537, periodDays: 10759.22, radiusEarth: 9.45, color: "#c7a56c", accent: "#ffe2a5", epochAngle: 49.95424423, eccentricity: .05386179, perihelionLongitude: 92.59887831, temperature: "Cloud tops approx. −140°C", moons: 274, summary: "An immense gas giant encircled by the Solar System’s most intricate icy ring structure." },
  { id: "uranus", name: "Uranus", english: "URANUS", type: "Ice giant", au: 19.19, periodDays: 30685.4, radiusEarth: 4.01, color: "#70b9bf", accent: "#c0f5ed", epochAngle: 313.23810451, eccentricity: .04725744, perihelionLongitude: 170.9542763, temperature: "Cloud tops approx. −195°C", moons: 28, summary: "A methane-blue ice giant rotating almost on its side relative to its orbital plane." },
  { id: "neptune", name: "Neptune", english: "NEPTUNE", type: "Ice giant", au: 30.07, periodDays: 60189, radiusEarth: 3.88, color: "#3559a8", accent: "#769cff", epochAngle: -55.12002969, eccentricity: .00859048, perihelionLongitude: 44.96476227, temperature: "Cloud tops approx. −200°C", moons: 16, summary: "The outermost major planet, with deep-blue clouds and the fastest winds in the Solar System." },
];

const solarMoons: SolarMoon[] = [
  { id: "moon", parentId: "earth", name: "The Moon", english: "THE MOON", type: "Rocky satellite", radiusEarth: .273, orbitalPeriodDays: 27.322, orbitDistanceKm: 384400, epochAngle: 218, color: "#aaa9a2", accent: "#eee9dc", composition: "Silicate crust · rocky mantle · iron-rich core", state: "Tidally locked · cratered highlands and ancient lava plains", bioScore: 2, bioPrediction: "No indigenous life is known; polar water ice may support future crewed activity." },
  { id: "phobos", parentId: "mars", name: "Phobos", english: "PHOBOS", type: "Irregular rocky satellite", radiusEarth: .00176, orbitalPeriodDays: .319, orbitDistanceKm: 9376, epochAngle: 61, color: "#77695b", accent: "#b7a28b", composition: "Porous rock · carbon-rich regolith candidate", state: "Extremely low orbit · slowly spiralling toward Mars", bioScore: 0, bioPrediction: "Without an atmosphere or stable liquid water, indigenous life is highly unlikely." },
  { id: "io", parentId: "jupiter", name: "Io", english: "IO", type: "Volcanic rocky satellite", radiusEarth: .286, orbitalPeriodDays: 1.769, orbitDistanceKm: 421700, epochAngle: 18, color: "#d9b04e", accent: "#fff0a0", composition: "Silicate rock · sulfur · sulfur dioxide", state: "The most volcanically active body in the Solar System", bioScore: 1, bioPrediction: "Intense radiation and continuous volcanism make known forms of life improbable." },
  { id: "europa", parentId: "jupiter", name: "Europa", english: "EUROPA", type: "Ice-shell ocean moon", radiusEarth: .245, orbitalPeriodDays: 3.551, orbitDistanceKm: 671100, epochAngle: 126, color: "#c8b48b", accent: "#eaf7ff", composition: "Water-ice shell · candidate saltwater ocean · rocky interior", state: "Tidal heating · fractured ice shell · strong evidence for a subsurface ocean", bioScore: 78, bioPrediction: "Its ocean may combine liquid water, chemical energy and water–rock interaction, making Europa a high-priority astrobiology target." },
  { id: "ganymede", parentId: "jupiter", name: "Ganymede", english: "GANYMEDE", type: "Large ice-rock satellite", radiusEarth: .413, orbitalPeriodDays: 7.155, orbitDistanceKm: 1070400, epochAngle: 224, color: "#8e8172", accent: "#c8d7dc", composition: "Water ice · silicate rock · metallic core", state: "Largest moon in the Solar System · intrinsic magnetic field · subsurface ocean", bioScore: 58, bioPrediction: "A deep ocean may contain habitable conditions, although ice thickness and energy sources remain uncertain." },
  { id: "callisto", parentId: "jupiter", name: "Callisto", english: "CALLISTO", type: "Ancient ice-rock satellite", radiusEarth: .378, orbitalPeriodDays: 16.689, orbitDistanceKm: 1882700, epochAngle: 314, color: "#615c55", accent: "#b9b4aa", composition: "Water ice · rock · candidate briny ocean", state: "Heavily cratered · comparatively low geological activity", bioScore: 43, bioPrediction: "A deep briny ocean may exist, but usable energy and material exchange appear limited." },
  { id: "enceladus", parentId: "saturn", name: "Enceladus", english: "ENCELADUS", type: "Plume-bearing ocean moon", radiusEarth: .0395, orbitalPeriodDays: 1.37, orbitDistanceKm: 238000, epochAngle: 81, color: "#dbe8e8", accent: "#ffffff", composition: "Water ice · salts · organics · rocky core", state: "Global subsurface ocean · south-polar ice and vapour plumes", bioScore: 82, bioPrediction: "Its plumes reveal water, heat and organic chemistry—making Enceladus one of the Solar System’s leading life-detection targets." },
  { id: "titan", parentId: "saturn", name: "Titan", english: "TITAN", type: "Atmosphere-rich icy moon", radiusEarth: .404, orbitalPeriodDays: 15.945, orbitDistanceKm: 1221870, epochAngle: 249, color: "#b77f34", accent: "#ffd58a", composition: "Nitrogen atmosphere · methane and ethane · water-ice crust", state: "Methane weather cycle · surface lakes and seas · candidate subsurface ocean", bioScore: 52, bioPrediction: "Both its surface chemistry and buried ocean are compelling, though life at such low temperatures remains highly speculative." },
  { id: "triton", parentId: "neptune", name: "Triton", english: "TRITON", type: "Retrograde icy satellite", radiusEarth: .212, orbitalPeriodDays: -5.877, orbitDistanceKm: 354800, epochAngle: 173, color: "#b7aca4", accent: "#d6f1f4", composition: "Nitrogen ice · methane ice · water ice and rock", state: "Retrograde orbit · likely a captured Kuiper Belt object", bioScore: 24, bioPrediction: "A deep ocean may persist, but temperature, energy sources and material exchange remain poorly constrained." },
];

const halleyComet = {
  id: "halley", name: "Halley’s Comet", english: "1P / HALLEY", type: "Periodic comet", periodDays: 76.1 * 365.25,
  perihelionAu: .5871, aphelionAu: 35.25, eccentricity: .967, nucleus: "Approx. 15 × 8 km",
  nextReturn: "2061", color: "#d9f7f3", accent: "#88dff2",
  summary: "A retrograde comet on a highly eccentric orbit. Near the Sun, sublimating ice forms dust and ion tails that stream away from the solar wind.",
};

const solarStar = { id:"sun", name:"Sun", type:"G-type main-sequence star", color:"#ffaf51", summary:"Our nearest star powers Earth’s climate and holds the planets in orbit with its gravity." };
const allBodies = [solarStar,...solarBodies,...solarMoons,halleyComet];
function UtcClock(){
  const [utc,setUtc]=useState("");
  useEffect(()=>{
    const refresh=()=>setUtc(new Date().toISOString().slice(11,19));
    refresh();
    const timer=setInterval(refresh,1000);
    return ()=>clearInterval(timer);
  },[]);
  return <time>{utc} UTC</time>;
}

const fallbackSystems: StarSystem[] = [{
  id: "SYS-NX-001", designation: "NOCTUA-X1", displayName: null, classification: "G8V yellow dwarf", raHours: 19.8464, decDeg: 8.8683,
  distancePc: 47.2, starMass: 0.91, starRadius: 0.94, temperatureK: 5480, luminosity: 0.72, ageByr: 5.1, metallicity: 0.08,
  confidence: 86, summary: "A model of four worlds orbiting a yellow dwarf.", epochAt: "2026-07-19T00:00:00.000Z", publishedAt: "2026-07-19T00:00:00.000Z",
  planets: [
    { id: "PL-NX-001-B", code: "NOCTUA-X1 b", displayName: null, type: "Lava terrestrial planet", massEarth: 1.7, radiusEarth: 1.19, periodDays: 8.42, semiMajorAu: .078, eccentricity: .03, equilibriumTemp: 982, epochAngleDeg: 34, orbitColor: "#d46b3c", composition: [{ label: "Silicates", value: 61, color: "#d97848" }, { label: "Iron–nickel core", value: 34, color: "#a8a9a7" }, { label: "Other", value: 5, color: "#617682" }], atmosphere: "Extremely thin sodium–oxygen exosphere", state: "Tidally locked · intense volcanic activity", bioScore: 1, bioPrediction: "Surface temperatures are too high for known forms of life." },
    { id: "PL-NX-001-C", code: "NOCTUA-X1 c", displayName: null, type: "Warm super-Earth", massEarth: 4.8, radiusEarth: 1.73, periodDays: 46.2, semiMajorAu: .244, eccentricity: .07, equilibriumTemp: 421, epochAngleDeg: 158, orbitColor: "#dfaa62", composition: [{ label: "Rocky mantle", value: 58, color: "#c58b5d" }, { label: "Metallic core", value: 26, color: "#a8a9a7" }, { label: "Water / ice", value: 16, color: "#6d9ec7" }], atmosphere: "Candidate nitrogen, carbon dioxide and water vapour", state: "High-pressure greenhouse · possible seasonal cycle", bioScore: 22, bioPrediction: "Temperate layers may exist high in the atmosphere, but no direct biosignature is known." },
    { id: "PL-NX-001-D", code: "NOCTUA-X1 d", displayName: null, type: "Habitable-zone ocean candidate", massEarth: 2.3, radiusEarth: 1.34, periodDays: 126.4, semiMajorAu: .478, eccentricity: .12, equilibriumTemp: 286, epochAngleDeg: 242, orbitColor: "#72b6c9", composition: [{ label: "Silicates", value: 43, color: "#bd8b63" }, { label: "Water / ice", value: 39, color: "#6ab6d5" }, { label: "Iron–nickel", value: 18, color: "#a8a9a7" }], atmosphere: "Candidate nitrogen, water vapour and trace methane", state: "Liquid-water conditions possible · stable model", bioScore: 61, bioPrediction: "Liquid water and usable energy gradients may coexist; spectroscopy is required to test for biosignatures." },
    { id: "PL-NX-001-E", code: "NOCTUA-X1 e", displayName: null, type: "Cold gas giant", massEarth: 128, radiusEarth: 9.2, periodDays: 682, semiMajorAu: 1.47, eccentricity: .19, equilibriumTemp: 163, epochAngleDeg: 306, orbitColor: "#9c8fc4", composition: [{ label: "Hydrogen / helium", value: 79, color: "#d3c6a4" }, { label: "Ices", value: 16, color: "#87a9c5" }, { label: "Heavy elements", value: 5, color: "#9a826f" }], atmosphere: "Hydrogen, helium and methane", state: "Stable outer cloud decks · large moons possible", bioScore: 8, bioPrediction: "The planet itself is inhospitable; large moons could preserve subsurface oceans." },
  ],
}];

const fallbackPackages: NamingPackage[] = [
  { id: "PKG-EXPLORER", name: "Explorer", priceUsd: 200, priceTwd: 6000, description: "A private memorial registry for one candidate planet", features: ["Digital naming certificate", "Live orbital animation", "Unique planetary designation"] },
  { id: "PKG-OBSERVER", name: "Observer", priceUsd: 300, priceTwd: 9000, description: "A star and its complete candidate planetary system", features: ["Unique stellar-system registry", "4K system animation", "Annual position update"] },
  { id: "PKG-ARCHIVIST", name: "Archivist", priceUsd: 500, priceTwd: 15000, description: "A complete archival record with bespoke presentation", features: ["Print-ready archival certificate", "Custom dedication and thank-you letter", "Research dossier and high-resolution celestial artwork"] },
];

function formatRa(hours: number) {
  const h = Math.floor(hours); const min = Math.floor((hours - h) * 60); const sec = (((hours - h) * 60 - min) * 60).toFixed(1);
  return `${String(h).padStart(2, "0")}h ${String(min).padStart(2, "0")}m ${sec}s`;
}

function formatDec(value: number) { return `${value >= 0 ? "+" : "−"}${Math.abs(value).toFixed(4)}°`; }

function describeSpeculativeLife(planet: Planet) {
  if (planet.lifeSpeculation) return planet.lifeSpeculation;
  if (planet.bioScore >= 55) return "Creative analogue: a water-rich biosphere could favour streamlined, fish-person-like amphibious beings. This is imaginative morphology, not evidence of intelligent life.";
  if (planet.equilibriumTemp > 500) return "Creative analogue: a heat-shielded, xenomorph-like armoured crawler might shelter below the surface. No actual creature is predicted or observed.";
  return "The least speculative possibility is microbial life. Any animal-like description is creative visualisation rather than an astronomical discovery.";
}

function seeded(index: number, salt: number) {
  const value = Math.sin(index * 91.733 + salt * 17.17) * 43758.5453;
  return value - Math.floor(value);
}

function paintStarField(ctx: CanvasRenderingContext2D, w: number, h: number, time: number, count = 150) {
  for (let index = 0; index < count; index += 1) {
    const x = seeded(index, 2) * w;
    const y = seeded(index, 7) * h;
    const size = .35 + seeded(index, 11) * 1.35;
    const twinkle = .28 + .52 * (.5 + .5 * Math.sin(time * .0012 + seeded(index, 13) * 12));
    ctx.fillStyle = `rgba(${index % 9 === 0 ? "181,211,255" : "225,238,244"},${twinkle})`;
    ctx.beginPath(); ctx.arc(x, y, size, 0, Math.PI * 2); ctx.fill();
    if (size > 1.35) {
      ctx.strokeStyle = `rgba(205,226,255,${twinkle * .3})`; ctx.lineWidth = .6;
      ctx.beginPath(); ctx.moveTo(x - 3.5, y); ctx.lineTo(x + 3.5, y); ctx.moveTo(x, y - 3.5); ctx.lineTo(x, y + 3.5); ctx.stroke();
    }
  }
}

function placeLabels(ctx:CanvasRenderingContext2D,width:number,height:number) {
  const taken:{x:number;y:number;width:number}[]=[];
  return (text:string,x:number,y:number,r:number,active:boolean)=>{
    ctx.font=(active?"600 ":"")+(width<500?"11px":"13px")+" Segoe UI, sans-serif";
    const w=Math.min(ctx.measureText(text).width,width-16);
    let left=Math.max(8,Math.min(width-w-8,x<width/2?x-r-w:x+r));
    if(left<x && left+w>x)left=Math.max(8,x-w/2);
    for(const shift of [-r,r+9,-r-19,r+28,-r-38,r+47,-r-57,r+66]){
      const baseline=y+shift;
      if(baseline<18||baseline>height-6||taken.some(t=>left<t.x+t.width+6&&left+w+6>t.x&&Math.abs(baseline-t.y)<17))continue;
      taken.push({x:left,y:baseline,width:w});
      ctx.save();
      ctx.textAlign="left";
      ctx.lineWidth=3;ctx.strokeStyle="#071024";ctx.strokeText(text,left,baseline,w);
      ctx.fillStyle=active?"#ffdda3":"#b2c8df";ctx.fillText(text,left,baseline,w);
      ctx.restore();break;
    }
  };
}

function SolarSystemCanvas({ selectedId, onSelect, mode, speed, paused }: { selectedId: string; onSelect: (id: string) => void; mode: "live" | "animation"; speed: number; paused: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const positionsRef = useRef<{ id: string; x: number; y: number; radius: number }[]>([]);
  const simulationDaysRef = useRef(0);
  const previousTimeRef = useRef<number | null>(null);
  const selectRef = useRef(onSelect);
  selectRef.current = onSelect;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (mode === "live") simulationDaysRef.current = 0;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let frame = 0;
    let observer: ResizeObserver | null = null;
    let intersectionObserver: IntersectionObserver | null = null;
    let visible = true;
    let previousDrawAt = 0;
    const draw = (time: number) => {
      frame = requestAnimationFrame(draw);
      if (!visible || document.hidden || time - previousDrawAt < 1000 / 30) return;
      previousDrawAt = time;
      const rect = canvas.getBoundingClientRect();
      const ratio = Math.min(window.devicePixelRatio || 1, 1.35);
      if (canvas.width !== Math.round(rect.width * ratio) || canvas.height !== Math.round(rect.height * ratio)) {
        canvas.width = Math.round(rect.width * ratio); canvas.height = Math.round(rect.height * ratio);
      }
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      const previous = previousTimeRef.current ?? time;
      const deltaSeconds = Math.min((time - previous) / 1000, .1);
      previousTimeRef.current = time;
      if (mode === "animation" && !paused) simulationDaysRef.current += deltaSeconds * speed * ORBIT_PREVIEW_DAYS_PER_SECOND;

      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      const w = rect.width; const h = rect.height; const cx = w * .5; const cy = h * .45;
      ctx.clearRect(0,0,w,h);
      const label = placeLabels(ctx,w,h-52);

      const tilt = -.16; const flatten = .64; const maxOrbit = Math.min(w * .443, h * .594);
      const orbitRadius = (au: number) => 34 + Math.pow(au / 30.07, .24) * (maxOrbit - 34);
      const transformPoint = (angle: number, radius: number) => {
        const ox = Math.cos(angle) * radius; const oy = Math.sin(angle) * radius * flatten;
        return { x: cx + ox * Math.cos(tilt) - oy * Math.sin(tilt), y: cy + ox * Math.sin(tilt) + oy * Math.cos(tilt) };
      };
      const halleySemi = maxOrbit * .49;
      const halleyPeri = Math.max(27, maxOrbit * .105);
      const halleyFocus = halleySemi - halleyPeri;
      const halleyMinor = Math.sqrt(halleySemi ** 2 - halleyFocus ** 2) * .62;
      const halleyRotation = .54;
      const halleyPoint = (eccentricAnomaly: number) => {
        const localX = -halleyFocus + Math.cos(eccentricAnomaly) * halleySemi;
        const localY = Math.sin(eccentricAnomaly) * halleyMinor;
        return { x: cx + localX * Math.cos(halleyRotation) - localY * Math.sin(halleyRotation), y: cy + localX * Math.sin(halleyRotation) + localY * Math.cos(halleyRotation) };
      };
      const daysSinceHalleyPerihelion = (Date.now() - new Date("1986-02-09T00:00:00.000Z").getTime()) / 86400000 + simulationDaysRef.current;
      const halleyMeanAnomaly = ((daysSinceHalleyPerihelion / halleyComet.periodDays) * Math.PI * 2) % (Math.PI * 2);
      let halleyEccentricAnomaly = halleyMeanAnomaly;
      for (let iteration = 0; iteration < 8; iteration += 1) halleyEccentricAnomaly -= (halleyEccentricAnomaly - halleyComet.eccentricity * Math.sin(halleyEccentricAnomaly) - halleyMeanAnomaly) / (1 - halleyComet.eccentricity * Math.cos(halleyEccentricAnomaly));
      const halleyPosition = halleyPoint(-halleyEccentricAnomaly);

      const beltInner = orbitRadius(2.1); const beltOuter = orbitRadius(3.35);
      for (let index = 0; index < 180; index += 1) {
        const beltRadius = beltInner + seeded(index, 22) * (beltOuter - beltInner);
        const angle = seeded(index, 19) * Math.PI * 2 + simulationDaysRef.current * .00035;
        const dot = transformPoint(angle, beltRadius);
        ctx.fillStyle = `rgba(184,177,161,${.09 + seeded(index, 4) * .23})`;
        ctx.fillRect(dot.x, dot.y, .45 + seeded(index, 9), .45 + seeded(index, 9));
      }

      const traceOrbit=(body:SolarBody, radius:number, start:number, end:number) => {
        const steps = Math.ceil(36*(end-start));
        ctx.beginPath();
        for(let i=0;i<=steps;i++){
          const angle=start+(end-start)*i/steps;
          const e=body.eccentricity;
          const r=radius*(1-e*e)/(1+e*Math.cos(angle-body.perihelionLongitude*Math.PI/180));
          const p=transformPoint(angle,r);
          ctx.lineTo(p.x,p.y);
        }
        ctx.stroke();
      }
      solarBodies.forEach((body) => {
        const orbit = orbitRadius(body.au);
        ctx.strokeStyle = body.id === selectedId ? `${body.accent}8c` : "rgba(146,178,199,.16)";
        ctx.lineWidth = body.id === selectedId ? 1.45 : .7;
        traceOrbit(body,orbit,0,Math.PI*2);
      });
      const sunPulse = 1 + Math.sin((reduceMotion ? 0 : time) / 700) * .035;
      const corona = ctx.createRadialGradient(cx, cy, 3, cx, cy, 54 * sunPulse);
      corona.addColorStop(0, "rgba(255,248,201,1)"); corona.addColorStop(.2, "rgba(255,194,78,.9)"); corona.addColorStop(.48, "rgba(255,122,34,.25)"); corona.addColorStop(1, "rgba(255,104,20,0)");
      ctx.fillStyle = corona; ctx.beginPath(); ctx.arc(cx, cy, 54 * sunPulse, 0, Math.PI * 2); ctx.fill();
      ctx.save(); ctx.translate(cx, cy); ctx.rotate(time * .00003);
      for (let ray = 0; ray < 18; ray += 1) {
        ctx.rotate(Math.PI / 9); ctx.strokeStyle = `rgba(255,174,64,${.06 + (ray % 3) * .025})`;
        ctx.beginPath(); ctx.moveTo(22, 0); ctx.lineTo(34 + (ray % 4) * 5, 0); ctx.stroke();
      }
      ctx.restore();
      const sun = ctx.createRadialGradient(cx - 7, cy - 8, 2, cx, cy, 22);
      sun.addColorStop(0, "#fffce3"); sun.addColorStop(.36, "#ffe285"); sun.addColorStop(.74, "#ff9e32"); sun.addColorStop(1, "#d95718");
      ctx.fillStyle = sun; ctx.shadowColor = "#ffb53f"; ctx.shadowBlur = 26; ctx.beginPath(); ctx.arc(cx, cy, 19, 0, Math.PI * 2); ctx.fill(); ctx.shadowBlur = 0;
      ctx.fillStyle = "rgba(255,222,148,.72)";
      for (let spot = 0; spot < 7; spot += 1) { const a = time * .00012 + spot * 2.31; ctx.beginPath(); ctx.arc(cx + Math.cos(a) * (5 + spot % 3 * 3), cy + Math.sin(a * .77) * 9, .7 + spot % 2, 0, Math.PI * 2); ctx.fill(); }

      positionsRef.current = [{id:"sun",x:cx,y:cy,radius:20}];
      const observationTime = Date.now() + simulationDaysRef.current * 86400000;
      const daysSinceJ2000 = (observationTime - Date.parse("2000-01-01T12:00:00.000Z")) / 86400000;
      const selectedMoonBody = solarMoons.find((moon) => moon.id === selectedId);
      solarBodies.forEach((body, index) => {
        const bodyActive = body.id === selectedId || selectedMoonBody?.parentId === body.id;
        const orbit = orbitRadius(body.au);
        const meanLongitude = (body.epochAngle + daysSinceJ2000 / body.periodDays * 360) * Math.PI / 180;
        const perihelion = body.perihelionLongitude * Math.PI / 180;
        const meanAnomaly = meanLongitude - perihelion;
        let eccentricAnomaly = meanAnomaly;
        for (let iteration = 0; iteration < 7; iteration += 1) eccentricAnomaly -= (eccentricAnomaly - body.eccentricity * Math.sin(eccentricAnomaly) - meanAnomaly) / (1 - body.eccentricity * Math.cos(eccentricAnomaly));
        const trueAnomaly = 2 * Math.atan2(Math.sqrt(1 + body.eccentricity) * Math.sin(eccentricAnomaly / 2), Math.sqrt(1 - body.eccentricity) * Math.cos(eccentricAnomaly / 2));
        const angle = trueAnomaly + perihelion;
        const visualDistance = orbit * (1 - body.eccentricity * Math.cos(eccentricAnomaly));
        const point = transformPoint(angle, visualDistance);
        const radius = Math.max(3.3, Math.min(12.5, 3.1 + Math.log2(body.radiusEarth + 1) * 2.45));
        positionsRef.current.push({ id: body.id, x: point.x, y: point.y, radius: radius + 10 });

        ctx.strokeStyle = `${body.accent}${bodyActive ? "90" : "32"}`; ctx.lineWidth = bodyActive ? 2 : .8;
        traceOrbit(body,orbit,angle-(bodyActive?.72:.22),angle);

        if (body.id === "saturn" || body.id === "uranus") {
          ctx.save(); ctx.translate(point.x, point.y); ctx.rotate(body.id === "uranus" ? 1.12 : -.19);
          ctx.strokeStyle = body.id === "saturn" ? "rgba(229,205,154,.72)" : "rgba(161,222,221,.42)";
          ctx.lineWidth = body.id === "saturn" ? 3.2 : 1.4; ctx.beginPath(); ctx.ellipse(0, 0, radius * 1.9, radius * .48, 0, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
        }

        const sphere = ctx.createRadialGradient(point.x - radius * .4, point.y - radius * .42, radius * .08, point.x, point.y, radius * 1.1);
        sphere.addColorStop(0, body.accent); sphere.addColorStop(.48, body.color); sphere.addColorStop(1, "#07101a");
        ctx.fillStyle = sphere; ctx.shadowColor = body.accent; ctx.shadowBlur = bodyActive ? 22 : 7;
        ctx.beginPath(); ctx.arc(point.x, point.y, radius, 0, Math.PI * 2); ctx.fill(); ctx.shadowBlur = 0;

        if (body.radiusEarth > 3) {
          ctx.save(); ctx.beginPath(); ctx.arc(point.x, point.y, radius, 0, Math.PI * 2); ctx.clip();
          ctx.strokeStyle = "rgba(255,255,255,.2)"; ctx.lineWidth = Math.max(.7, radius * .1);
          for (let band = -2; band <= 2; band += 1) { ctx.beginPath(); ctx.moveTo(point.x - radius, point.y + band * radius * .3); ctx.lineTo(point.x + radius, point.y + band * radius * .3); ctx.stroke(); }
          ctx.restore();
        }
        const parentMoons = solarMoons.filter((moon) => moon.parentId === body.id);
        const farthestMoonKm = Math.max(1, ...parentMoons.map((moon) => moon.orbitDistanceKm));
        parentMoons.forEach((moon) => {
          const moonOrbit = radius + 7 + Math.pow(moon.orbitDistanceKm / farthestMoonKm, .36) * (body.radiusEarth > 3 ? 24 : 15);
          const moonAngle = (moon.epochAngle + daysSinceJ2000 / moon.orbitalPeriodDays * 360) * Math.PI / 180;
          const moonX = point.x + Math.cos(moonAngle) * moonOrbit;
          const moonY = point.y + Math.sin(moonAngle) * moonOrbit * .54;
          const moonRadius = Math.max(1.45, Math.min(3.5, 1.25 + Math.sqrt(moon.radiusEarth) * 3.4));
          const moonSelected = moon.id === selectedId;
          ctx.strokeStyle = moonSelected ? `${moon.accent}a8` : "rgba(181,205,216,.13)"; ctx.lineWidth = moonSelected ? 1.15 : .55;
          ctx.beginPath(); ctx.ellipse(point.x, point.y, moonOrbit, moonOrbit * .54, 0, 0, Math.PI * 2); ctx.stroke();
          const moonSphere = ctx.createRadialGradient(moonX - moonRadius * .4, moonY - moonRadius * .4, .2, moonX, moonY, moonRadius * 1.2);
          moonSphere.addColorStop(0, moon.accent); moonSphere.addColorStop(.5, moon.color); moonSphere.addColorStop(1, "#111820");
          ctx.fillStyle = moonSphere; ctx.shadowColor = moon.accent; ctx.shadowBlur = moonSelected ? 15 : 4;
          ctx.beginPath(); ctx.arc(moonX, moonY, moonRadius, 0, Math.PI * 2); ctx.fill(); ctx.shadowBlur = 0;
          if (moonSelected) { const pulse = moonRadius + 5 + Math.sin((reduceMotion ? 0 : time) / 250) * 1.5; ctx.strokeStyle = "rgba(241,249,250,.9)"; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(moonX, moonY, pulse, 0, Math.PI * 2); ctx.stroke(); }
          positionsRef.current.push({ id: moon.id, x: moonX, y: moonY, radius: Math.max(7, moonRadius + 5) });
          if (moonSelected || (bodyActive && w>570)) label(moon.name,moonX,moonY,moonRadius+5,moonSelected);
        });

        if (bodyActive) {
          const pulse = radius + 7 + Math.sin((reduceMotion ? 0 : time) / 260) * 2;
          ctx.strokeStyle = "rgba(236,247,255,.82)"; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(point.x, point.y, pulse, 0, Math.PI * 2); ctx.stroke();
          ctx.strokeStyle = `${body.accent}45`; ctx.beginPath(); ctx.arc(point.x, point.y, pulse + 5, 0, Math.PI * 2); ctx.stroke();
        }
        label(body.name,point.x,point.y,radius+7,bodyActive);
      });

      const cometDx = halleyPosition.x - cx; const cometDy = halleyPosition.y - cy;
      const cometDistance = Math.max(1, Math.hypot(cometDx, cometDy));
      const tailDirectionX = cometDx / cometDistance; const tailDirectionY = cometDy / cometDistance;
      const nearSunFactor = 1 - Math.min(1, cometDistance / (maxOrbit * 1.08));
      const ionTailLength = 30 + nearSunFactor * 82; const dustTailLength = 22 + nearSunFactor * 57;
      ctx.save(); ctx.lineCap = "round";
      for (let stream = 0; stream < 7; stream += 1) {
        const spread = (stream - 3) * (1.5 + nearSunFactor * 1.8);
        ctx.strokeStyle = `rgba(113,217,244,${.08 + nearSunFactor * .07})`; ctx.lineWidth = Math.max(.7, 3.2 - stream * .28);
        ctx.beginPath(); ctx.moveTo(halleyPosition.x, halleyPosition.y);
        ctx.quadraticCurveTo(halleyPosition.x + tailDirectionX * ionTailLength * .45 - tailDirectionY * spread, halleyPosition.y + tailDirectionY * ionTailLength * .45 + tailDirectionX * spread, halleyPosition.x + tailDirectionX * ionTailLength - tailDirectionY * spread * 2.2, halleyPosition.y + tailDirectionY * ionTailLength + tailDirectionX * spread * 2.2); ctx.stroke();
      }
      ctx.strokeStyle = `rgba(255,202,128,${.14 + nearSunFactor * .2})`; ctx.lineWidth = 5 + nearSunFactor * 7;
      ctx.beginPath(); ctx.moveTo(halleyPosition.x, halleyPosition.y);
      ctx.quadraticCurveTo(halleyPosition.x + tailDirectionX * dustTailLength * .42 + tailDirectionY * 8, halleyPosition.y + tailDirectionY * dustTailLength * .42 - tailDirectionX * 8, halleyPosition.x + tailDirectionX * dustTailLength + tailDirectionY * 17, halleyPosition.y + tailDirectionY * dustTailLength - tailDirectionX * 17); ctx.stroke();
      ctx.restore();
      const coma = ctx.createRadialGradient(halleyPosition.x - 1, halleyPosition.y - 1, 0, halleyPosition.x, halleyPosition.y, 12 + nearSunFactor * 7);
      coma.addColorStop(0, "rgba(255,255,236,1)"); coma.addColorStop(.18, "rgba(173,239,237,.92)"); coma.addColorStop(.5, "rgba(92,207,226,.28)"); coma.addColorStop(1, "rgba(62,173,213,0)");
      ctx.fillStyle = coma; ctx.beginPath(); ctx.arc(halleyPosition.x, halleyPosition.y, 12 + nearSunFactor * 7, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#27333a"; ctx.shadowColor = "#b8f7f1"; ctx.shadowBlur = 10; ctx.beginPath(); ctx.ellipse(halleyPosition.x, halleyPosition.y, 3.8, 2.4, -.45, 0, Math.PI * 2); ctx.fill(); ctx.shadowBlur = 0;
      if (selectedId === halleyComet.id) { const cometPulse = 12 + Math.sin((reduceMotion ? 0 : time) / 250) * 2; ctx.strokeStyle = "rgba(202,249,250,.85)"; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(halleyPosition.x, halleyPosition.y, cometPulse, 0, Math.PI * 2); ctx.stroke(); }
      positionsRef.current.push({ id: halleyComet.id, x: halleyPosition.x, y: halleyPosition.y, radius: 16 });
      label("1P / HALLEY",halleyPosition.x,halleyPosition.y,12,selectedId==="halley");
      if(mode==="animation"){
        ctx.fillStyle="#cbdaeb";ctx.font="12px Consolas,monospace";ctx.textAlign="center";
        ctx.fillText(new Date(observationTime).toISOString().slice(0,16).replace("T"," ")+" UTC",cx,h-65);
      }
    };
    observer = new ResizeObserver(() => undefined); observer.observe(canvas);
    intersectionObserver = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; }, { rootMargin: "120px" }); intersectionObserver.observe(canvas);
    frame = requestAnimationFrame(draw);
    const click = (event: MouseEvent) => {
      const rect = canvas.getBoundingClientRect(); const x = event.clientX - rect.left; const y = event.clientY - rect.top;
      const hit = [...positionsRef.current].reverse().find((position) => Math.hypot(position.x - x, position.y - y) <= position.radius);
      if (hit) selectRef.current(hit.id);
    };
    const move = (event: MouseEvent) => {
      const rect = canvas.getBoundingClientRect(); const x = event.clientX - rect.left; const y = event.clientY - rect.top;
      canvas.style.cursor = positionsRef.current.some((position) => Math.hypot(position.x - x, position.y - y) <= position.radius) ? "pointer" : "crosshair";
    };
    canvas.addEventListener("click", click); canvas.addEventListener("mousemove", move);
    return () => { cancelAnimationFrame(frame); observer?.disconnect(); intersectionObserver?.disconnect(); canvas.removeEventListener("click", click); canvas.removeEventListener("mousemove", move); };
  }, [selectedId, mode, speed, paused]);

  return <canvas ref={canvasRef} className="solar-canvas" aria-label="Live approximate positions of the Sun, eight planets, nine featured moons and Halley’s Comet; select a body to inspect it" />;
}

function OrbitCanvas({ system, selectedId, onSelect, mode, ownerLabel, speed = 1, paused = false }: { system: StarSystem; selectedId: string; onSelect: (id: string) => void; mode: "live" | "animation"; ownerLabel?: string; speed?: number; paused?: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const positionsRef = useRef<{ id: string; x: number; y: number; radius: number }[]>([]);
  const simulationDaysRef = useRef(0);
  const previousTimeRef = useRef<number | null>(null);
  const selectRef = useRef(onSelect);
  const thumbnails=useMemo(()=>new Map<string,HTMLImageElement>(),[system]);
  useEffect(()=>{
    for (const planet of system.planets){
      const img=new Image();
      img.src=atlasPath+planetProfile(planet).kind+"-preview.webp";
      thumbnails.set(planet.id,img);
    }
  },[system,thumbnails]);
  const previewStart=useRef(0);
  selectRef.current = onSelect;

  useEffect(()=>{
    previewStart.current=Date.now();
    simulationDaysRef.current=0;
  },[mode,system.id]);
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let frame = 0;
    let observer: ResizeObserver | null = null;
    let intersectionObserver: IntersectionObserver | null = null;
    let visible = true;
    let previousDrawAt = 0;
    const draw = (time: number) => {
      frame = requestAnimationFrame(draw);
      if (!visible || document.hidden || time - previousDrawAt < 1000 / 30) return;
      previousDrawAt = time;
      const rect = canvas.getBoundingClientRect();
      const ratio = Math.min(window.devicePixelRatio || 1, 1.35);
      if (canvas.width !== Math.round(rect.width * ratio) || canvas.height !== Math.round(rect.height * ratio)) {
        canvas.width = Math.round(rect.width * ratio); canvas.height = Math.round(rect.height * ratio);
      }
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      const previous = previousTimeRef.current ?? time;
      const deltaSeconds = Math.min((time - previous) / 1000, .1);
      previousTimeRef.current = time;
      if (mode === "animation" && !paused) simulationDaysRef.current += deltaSeconds * speed * ORBIT_PREVIEW_DAYS_PER_SECOND;
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      const w = rect.width; const h = rect.height; const cx = w * .49; const cy = h * .5;
      const gradient = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.max(w, h) * .72);
      gradient.addColorStop(0, "#102b3c"); gradient.addColorStop(.42, "#071827"); gradient.addColorStop(1, "#02070d");
      ctx.fillStyle = gradient; ctx.fillRect(0, 0, w, h);
      paintStarField(ctx, w, h, reduceMotion ? 0 : time, Math.max(70, Math.floor(w * h / 5600)));
      const scan = ctx.createLinearGradient(0, 0, 0, h);
      scan.addColorStop(0, "rgba(80,151,188,.02)"); scan.addColorStop(.5, "rgba(80,151,188,.08)"); scan.addColorStop(.501, "rgba(80,151,188,.015)"); scan.addColorStop(1, "rgba(80,151,188,.02)");
      ctx.fillStyle = scan; ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = "rgba(135,174,194,.065)"; ctx.lineWidth = 1;
      const grid = 48;
      for (let x = cx % grid; x < w; x += grid) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
      for (let y = cy % grid; y < h; y += grid) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
      const maxOrbit = Math.min(w * .42, h * .57); const maxAu = Math.max(...system.planets.map((planet) => planet.semiMajorAu), 1);
      const binarySystem = system.id === "SYS-NX-BIN-021" || /binary/i.test(system.classification);
      const whiteDwarfSystem = system.id === "SYS-NX-WD-031" || /white dwarf/i.test(system.classification);
      const redGiantSystem = system.id === "SYS-NX-RG-044" || /red giant/i.test(system.classification);
      const tripleSystem = system.id === "SYS-NX-TRI-052" || /three-star|triple-star/i.test(system.classification);
      const blueGiantSystem = system.id === "SYS-NX-BG-061" || /blue supergiant/i.test(system.classification);
      const pulsarSystem = system.id === "SYS-NX-PSR-067" || /pulsar|neutron-star/i.test(system.classification);
      const blackHoleSystem = system.id === "SYS-NX-BH-073" || /black hole/i.test(system.classification);
      const doublePlanetSystem = system.id === "SYS-NX-DP-081" || /double-planet/i.test(system.classification);
      const binaryMotionSystem = binarySystem || blackHoleSystem;
      const habitableInner = 48 + Math.sqrt(Math.min(.8 * Math.sqrt(system.luminosity), maxAu) / maxAu) * (maxOrbit - 48);
      const habitableOuter = 48 + Math.sqrt(Math.min(1.5 * Math.sqrt(system.luminosity), maxAu) / maxAu) * (maxOrbit - 48);
      ctx.save(); ctx.strokeStyle = "rgba(78,183,142,.06)"; ctx.lineWidth = Math.max(4, (habitableOuter - habitableInner) * .55); ctx.beginPath();
      ctx.ellipse(cx, cy, (habitableInner + habitableOuter) * .5, (habitableInner + habitableOuter) * .28, -.18, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
      positionsRef.current = [];
      ctx.setLineDash([2, 6]);
      const modelTime=mode==="live" ? Date.now() : previewStart.current+simulationDaysRef.current*86400000;
      const elapsedDays=(modelTime-Date.parse(system.epochAt))/86400000;
      const tracks = system.planets.map((planet,index)=>{
        const ref=doublePlanetSystem && index<2 ? system.planets[0] : planet;
        const radius=48+Math.sqrt(ref.semiMajorAu/maxAu)*(maxOrbit-48);
        return projectedOrbit(ref,radius,elapsedDays,cx,cy);
      });
      system.planets.forEach((planet,index) => {
        if(doublePlanetSystem && index===1) return;
        const track=tracks[index];
        ctx.strokeStyle = planet.id === selectedId ? `${planet.orbitColor}aa` : "rgba(132,164,181,.2)";
        ctx.lineWidth = planet.id === selectedId ? 1.6 : .8; ctx.beginPath(); ctx.ellipse(track.ax, track.ay, track.radius, track.minor, track.tilt, 0, Math.PI * 2); ctx.stroke();
      });
      ctx.setLineDash([]);
      const starRadius = pulsarSystem ? 5 : whiteDwarfSystem ? 7 : blackHoleSystem ? 11 : blueGiantSystem ? 22 : redGiantSystem ? 24 : 9 + Math.min(system.starRadius, 1.8) * 5;
      const starPulse = 1 + Math.sin((reduceMotion ? 0 : time) / 680) * .045;
      const pairAngle = elapsedDays / (tripleSystem ? 18.6 : 9.4) * Math.PI*2;
      const primaryOrbitRadius = binaryMotionSystem ? starRadius * .84 : 0;
      const companionOrbitRadius = binaryMotionSystem ? starRadius * 1.16 : 0;
      const triplePoint = (phaseOffset: number) => { const phase = pairAngle + phaseOffset; return { x: cx + Math.sin(phase) * starRadius * 2.45, y: cy + Math.sin(phase) * Math.cos(phase) * starRadius * 1.45 }; };
      const triplePrimary = triplePoint(0); const tripleSecondary = triplePoint(Math.PI * 2 / 3); const tripleTertiary = triplePoint(Math.PI * 4 / 3);
      const primaryX = tripleSystem ? triplePrimary.x : cx - Math.cos(pairAngle) * primaryOrbitRadius;
      const primaryY = tripleSystem ? triplePrimary.y : cy - Math.sin(pairAngle) * primaryOrbitRadius * .46;
      const pairX = tripleSystem ? tripleSecondary.x : cx + Math.cos(pairAngle) * companionOrbitRadius;
      const pairY = tripleSystem ? tripleSecondary.y : cy + Math.sin(pairAngle) * companionOrbitRadius * .46;
      if (binaryMotionSystem) {
        ctx.save(); ctx.setLineDash([2,4]); ctx.strokeStyle = "rgba(243,168,77,.22)"; ctx.lineWidth = .7;
        ctx.beginPath(); ctx.ellipse(cx, cy, primaryOrbitRadius, primaryOrbitRadius * .46, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.beginPath(); ctx.ellipse(cx, cy, companionOrbitRadius, companionOrbitRadius * .46, 0, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
      }
      if (tripleSystem) {
        ctx.save(); ctx.setLineDash([2,4]); ctx.strokeStyle = "rgba(117,193,210,.25)"; ctx.lineWidth = .8; ctx.beginPath();
        for (let step = 0; step <= 96; step += 1) { const phase = step / 96 * Math.PI * 2; const x = cx + Math.sin(phase) * starRadius * 2.45; const y = cy + Math.sin(phase) * Math.cos(phase) * starRadius * 1.45; if (step === 0) ctx.moveTo(x,y); else ctx.lineTo(x,y); }
        ctx.stroke(); ctx.restore();
      }
      const corona = ctx.createRadialGradient(primaryX, primaryY, starRadius * .2, primaryX, primaryY, starRadius * 4.2 * starPulse);
      if (blackHoleSystem) { corona.addColorStop(0, "rgba(255,177,95,.48)"); corona.addColorStop(.25, "rgba(164,80,187,.28)"); corona.addColorStop(.62, "rgba(63,45,123,.14)"); corona.addColorStop(1, "rgba(20,12,43,0)"); }
      else if (pulsarSystem || whiteDwarfSystem || blueGiantSystem) { corona.addColorStop(0, "rgba(245,252,255,1)"); corona.addColorStop(.2, "rgba(155,210,255,.9)"); corona.addColorStop(.58, "rgba(81,145,255,.22)"); corona.addColorStop(1, "rgba(65,119,255,0)"); }
      else if (redGiantSystem) { corona.addColorStop(0, "rgba(255,217,166,1)"); corona.addColorStop(.26, "rgba(231,105,44,.82)"); corona.addColorStop(.65, "rgba(180,46,22,.2)"); corona.addColorStop(1, "rgba(130,28,17,0)"); }
      else { corona.addColorStop(0, "rgba(255,246,194,1)"); corona.addColorStop(.24, "rgba(255,190,75,.78)"); corona.addColorStop(.6, "rgba(255,117,34,.16)"); corona.addColorStop(1, "rgba(255,102,24,0)"); }
      ctx.fillStyle = corona; ctx.beginPath(); ctx.arc(primaryX, primaryY, starRadius * 4.2 * starPulse, 0, Math.PI * 2); ctx.fill();
      ctx.save(); ctx.translate(primaryX, primaryY); ctx.rotate(time * .00005);
      for (let ray = 0; ray < 14; ray += 1) { ctx.rotate(Math.PI / 7); ctx.strokeStyle = "rgba(255,181,74,.11)"; ctx.beginPath(); ctx.moveTo(starRadius * 1.25, 0); ctx.lineTo(starRadius * (1.8 + ray % 3 * .25), 0); ctx.stroke(); }
      ctx.restore();
      const stellarSurface = ctx.createRadialGradient(primaryX - starRadius * .35, primaryY - starRadius * .38, 1, primaryX, primaryY, starRadius);
      if (blackHoleSystem) { stellarSurface.addColorStop(0, "#15101b"); stellarSurface.addColorStop(.5, "#07070a"); stellarSurface.addColorStop(1, "#000000"); }
      else if (pulsarSystem || whiteDwarfSystem || blueGiantSystem) { stellarSurface.addColorStop(0, "#ffffff"); stellarSurface.addColorStop(.45, "#dff4ff"); stellarSurface.addColorStop(.8, "#8bc5ff"); stellarSurface.addColorStop(1, "#3d6fd8"); }
      else if (redGiantSystem) { stellarSurface.addColorStop(0, "#ffe2af"); stellarSurface.addColorStop(.38, "#e87a3b"); stellarSurface.addColorStop(.77, "#ad3a22"); stellarSurface.addColorStop(1, "#641d18"); }
      else { stellarSurface.addColorStop(0, "#fffde3"); stellarSurface.addColorStop(.42, "#ffe18a"); stellarSurface.addColorStop(.78, "#ff9d35"); stellarSurface.addColorStop(1, "#ce4b18"); }
      ctx.shadowColor = blackHoleSystem ? "#9d55c2" : pulsarSystem || whiteDwarfSystem || blueGiantSystem ? "#9ed4ff" : redGiantSystem ? "#e76536" : "#ffd37a"; ctx.shadowBlur = pulsarSystem || whiteDwarfSystem ? 34 : redGiantSystem || blueGiantSystem ? 30 : 26; ctx.fillStyle = stellarSurface; ctx.beginPath(); ctx.arc(primaryX, primaryY, starRadius, 0, Math.PI * 2); ctx.fill(); ctx.shadowBlur = 0;
      ctx.fillStyle = "rgba(180,83,34,.26)";
      for (let spot = 0; spot < 5; spot += 1) { const spotAngle = (reduceMotion ? 0 : time) * .00011 + spot * 1.71; ctx.beginPath(); ctx.arc(primaryX + Math.cos(spotAngle) * starRadius * .48, primaryY + Math.sin(spotAngle * .83) * starRadius * .42, .7 + spot % 2, 0, Math.PI * 2); ctx.fill(); }
      const drawAdditionalStar = (x: number, y: number, radius: number, cool = false) => {
        const pairCorona = ctx.createRadialGradient(x, y, 0, x, y, radius * 4.4);
        pairCorona.addColorStop(0, cool ? "rgba(231,247,255,1)" : "rgba(255,239,196,1)"); pairCorona.addColorStop(.25, cool ? "rgba(111,181,255,.72)" : "rgba(255,151,55,.7)"); pairCorona.addColorStop(1, cool ? "rgba(64,112,255,0)" : "rgba(255,91,25,0)");
        ctx.fillStyle = pairCorona; ctx.beginPath(); ctx.arc(x, y, radius * 4.4, 0, Math.PI * 2); ctx.fill();
        const pairSurface = ctx.createRadialGradient(x - radius * .3, y - radius * .3, 1, x, y, radius);
        pairSurface.addColorStop(0, cool ? "#ffffff" : "#fff8d7"); pairSurface.addColorStop(.46, cool ? "#b7ddff" : "#ffbd61"); pairSurface.addColorStop(1, cool ? "#4879d0" : "#b9441d");
        ctx.shadowColor = cool ? "#79b8ff" : "#ff9f48"; ctx.shadowBlur = 19; ctx.fillStyle = pairSurface; ctx.beginPath(); ctx.arc(x, y, radius, 0, Math.PI * 2); ctx.fill(); ctx.shadowBlur = 0;
      };
      if (binaryMotionSystem || tripleSystem) drawAdditionalStar(pairX, pairY, starRadius * .72, false);
      if (tripleSystem) drawAdditionalStar(tripleTertiary.x, tripleTertiary.y, starRadius * .62, true);
      if (blueGiantSystem) {
        ctx.save(); ctx.globalCompositeOperation = "screen"; ctx.translate(cx, cy);
        for (let shell = 0; shell < 4; shell += 1) {
          ctx.save(); ctx.rotate(-.28 + shell * .28 + (reduceMotion ? 0 : time) * (.000012 + shell * .000003));
          ctx.setLineDash([3 + shell, 8 + shell * 2]); ctx.lineDashOffset = reduceMotion ? 0 : -time * .008 * (shell % 2 ? -1 : 1);
          ctx.strokeStyle = ["rgba(104,167,255,.34)", "rgba(152,99,226,.24)", "rgba(79,205,214,.22)", "rgba(183,221,255,.15)"][shell];
          ctx.lineWidth = 7 - shell; ctx.beginPath(); ctx.ellipse(0, 0, starRadius * (2.25 + shell * .62), starRadius * (1.02 + shell * .31), 0, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
        }
        for (let knot = 0; knot < 26; knot += 1) {
          const phase = knot * 2.39996 + (reduceMotion ? 0 : time) * .000035;
          const radial = starRadius * (2.1 + (knot % 7) * .34);
          const x = Math.cos(phase) * radial; const y = Math.sin(phase) * radial * .44;
          ctx.fillStyle = knot % 3 === 0 ? "rgba(154,111,238,.48)" : "rgba(103,195,255,.44)";
          ctx.shadowColor = knot % 3 === 0 ? "#925fe3" : "#69c8ff"; ctx.shadowBlur = 8; ctx.beginPath(); ctx.arc(x, y, .7 + knot % 3 * .4, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore(); ctx.shadowBlur = 0;
      }
      if (pulsarSystem) {
        const beamAngle = (reduceMotion ? 0 : time) * .0024;
        ctx.save(); ctx.translate(primaryX, primaryY); ctx.rotate(beamAngle); ctx.globalCompositeOperation = "screen";
        const beam = ctx.createLinearGradient(-starRadius * 12, 0, starRadius * 12, 0);
        beam.addColorStop(0, "transparent"); beam.addColorStop(.34, "rgba(76,151,255,.08)"); beam.addColorStop(.48, "rgba(126,205,255,.76)"); beam.addColorStop(.5, "#ffffff"); beam.addColorStop(.52, "rgba(126,205,255,.76)"); beam.addColorStop(.66, "rgba(76,151,255,.08)"); beam.addColorStop(1, "transparent");
        [10, 4, 1.3].forEach((width, index) => { ctx.strokeStyle = beam; ctx.globalAlpha = .18 + index * .28; ctx.lineWidth = width; ctx.beginPath(); ctx.moveTo(-starRadius * 12, 0); ctx.lineTo(starRadius * 12, 0); ctx.stroke(); });
        ctx.globalAlpha = 1;
        for (let particle = 0; particle < 16; particle += 1) {
          const distance = (((reduceMotion ? 0 : time) * .045 + particle * starRadius * 1.7) % (starRadius * 20)) - starRadius * 10;
          ctx.fillStyle = "rgba(219,247,255,.75)"; ctx.beginPath(); ctx.arc(distance, Math.sin(particle * 2.1) * 2.4, .45 + particle % 3 * .2, 0, Math.PI * 2); ctx.fill();
        }
        ctx.strokeStyle = "rgba(137,205,255,.4)"; ctx.lineWidth = 1;
        [1, 1.7, 2.45].forEach((scale, index) => { ctx.beginPath(); ctx.ellipse(0, 0, starRadius * 3.4 * scale, starRadius * 1.1 * scale, index * .36, 0, Math.PI * 2); ctx.stroke(); });
        ctx.restore();
      }
      if (blackHoleSystem) {
        ctx.save(); ctx.translate(primaryX, primaryY); ctx.rotate(-.24); ctx.globalCompositeOperation = "screen";
        const discColors = ["rgba(255,223,153,.86)", "rgba(255,155,78,.76)", "rgba(226,76,91,.58)", "rgba(185,104,233,.42)"];
        discColors.forEach((color, index) => {
          ctx.setLineDash([4 + index * 2, 3 + index]); ctx.lineDashOffset = reduceMotion ? 0 : -time * (.012 + index * .006);
          ctx.strokeStyle = color; ctx.lineWidth = 4.8 - index * .85; ctx.beginPath(); ctx.ellipse(0, 0, starRadius * (1.6 + index * .34), starRadius * (.31 + index * .1), 0, 0, Math.PI * 2); ctx.stroke();
        });
        ctx.setLineDash([]);
        for (let particle = 0; particle < 30; particle += 1) {
          const phase = particle * 2.39996 + (reduceMotion ? 0 : time) * (.00042 + (particle % 4) * .00008);
          const radial = starRadius * (1.55 + (particle % 9) * .15);
          ctx.fillStyle = particle % 4 === 0 ? "#f3b0ff" : particle % 3 === 0 ? "#fff0b6" : "#ff8f52";
          ctx.shadowColor = ctx.fillStyle; ctx.shadowBlur = 7; ctx.beginPath(); ctx.arc(Math.cos(phase) * radial, Math.sin(phase) * radial * .24, .45 + particle % 3 * .22, 0, Math.PI * 2); ctx.fill();
        }
        ctx.shadowBlur = 0; ctx.strokeStyle = "rgba(211,151,255,.68)"; ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.arc(0, 0, starRadius * 1.13, -.95, .95); ctx.stroke(); ctx.beginPath(); ctx.arc(0, 0, starRadius * 1.13, Math.PI - .95, Math.PI + .95); ctx.stroke();
        ctx.fillStyle = "#000"; ctx.beginPath(); ctx.arc(0, 0, starRadius * .86, 0, Math.PI * 2); ctx.fill(); ctx.restore();
      }
      ctx.fillStyle = "rgba(237,229,203,.7)"; ctx.font = "7px ui-monospace, monospace"; ctx.textAlign = "center";
      ctx.fillText(`${system.id} / ${system.designation}${tripleSystem ? " / STARS A+B+C" : blackHoleSystem ? " / BLACK HOLE + DONOR STAR" : binarySystem ? " / STARS A+B" : pulsarSystem ? " / PULSAR" : blueGiantSystem ? " / BLUE SUPERGIANT" : whiteDwarfSystem ? " / WHITE DWARF" : redGiantSystem ? " / RED GIANT" : doublePlanetSystem ? " / DOUBLE-PLANET HOST" : " / STAR A"}`, cx, cy - starRadius - 22);
      if (binarySystem) { ctx.fillStyle = "rgba(243,168,77,.58)"; ctx.font = "6px ui-monospace, monospace"; ctx.fillText("MUTUAL BARYCENTRIC ORBIT / 9.4 DAYS", cx, cy + starRadius + 27); }
      if (tripleSystem) { ctx.fillStyle = "rgba(117,193,210,.62)"; ctx.font = "6px ui-monospace, monospace"; ctx.fillText("THREE-BODY FIGURE-EIGHT CHOREOGRAPHY / SCHEMATIC", cx, cy + starRadius + 27); }
      if (doublePlanetSystem) { ctx.fillStyle = "rgba(117,216,192,.62)"; ctx.font = "6px ui-monospace, monospace"; ctx.fillText("TWIN WORLDS / SHARED PLANETARY BARYCENTRE", cx, cy + starRadius + 27); }
      ctx.textAlign = "start";
      const label=placeLabels(ctx,w,h-24);
      const doublePlanetPairPositions: { x: number; y: number }[] = [];
      system.planets.forEach((planet, index) => {
        const track=tracks[index];
        const {angle}=track;
        let {x,y}=track;
        if (doublePlanetSystem && index < 2) {
          const {x:baryX,y:baryY}=track;
          const mutualDays = elapsedDays;
          const mutualAngle = mutualDays / 6.4 * Math.PI * 2 + index * Math.PI;
          x = baryX + Math.cos(mutualAngle) * 13;
          y = baryY + Math.sin(mutualAngle) * 6;
          if (index === 0) { ctx.save(); ctx.setLineDash([2,3]); ctx.strokeStyle = "rgba(117,216,192,.48)"; ctx.lineWidth = .8; ctx.beginPath(); ctx.ellipse(baryX,baryY,13,6,0,0,Math.PI*2); ctx.stroke(); ctx.restore(); }
          doublePlanetPairPositions.push({ x, y });
          if (doublePlanetPairPositions.length === 2) {
            const [first, second] = doublePlanetPairPositions;
            const bridge = ctx.createLinearGradient(first.x, first.y, second.x, second.y);
            bridge.addColorStop(0, "rgba(77,189,207,.12)"); bridge.addColorStop(.5, "rgba(207,255,242,.78)"); bridge.addColorStop(1, "rgba(218,151,87,.12)");
            ctx.save(); ctx.globalCompositeOperation = "screen"; ctx.strokeStyle = bridge; ctx.lineWidth = 1.4; ctx.shadowColor = "#9af5df"; ctx.shadowBlur = 9; ctx.beginPath(); ctx.moveTo(first.x, first.y); ctx.lineTo(second.x, second.y); ctx.stroke(); ctx.restore();
          }
        }
        const radius = Math.min(doublePlanetSystem?10:17, (w<480?6:8) + Math.log2(planet.radiusEarth + 1) * 2.6);
        const gaseousPlanet = /gas|giant|neptune|jovian/i.test(planet.type);
        const oceanPlanet = /ocean|water/i.test(planet.type) || planet.composition.some((item) => /water/i.test(item.label) && item.value >= 30);
        const moltenPlanet = /lava|molten|hot/i.test(planet.type) || planet.equilibriumTemp > 650;
        positionsRef.current.push({ id: planet.id, x, y, radius: radius + 7 });
        ctx.strokeStyle = `${planet.orbitColor}${planet.id === selectedId ? "9c" : "35"}`; ctx.lineWidth = planet.id === selectedId ? 1.8 : .7;
        ctx.beginPath(); ctx.ellipse(track.ax, track.ay, track.radius, track.minor, track.tilt, angle - (planet.id === selectedId ? .82 : .24), angle); ctx.stroke();
        if (gaseousPlanet && planet.radiusEarth > 6) { ctx.save(); ctx.translate(x, y); ctx.rotate(-.22); ctx.strokeStyle = `${planet.orbitColor}72`; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.ellipse(0, 0, radius * 1.8, radius * .48, 0, 0, Math.PI * 2); ctx.stroke(); ctx.restore(); }
        const preview=thumbnails.get(planet.id);
        if(preview?.complete && preview.naturalWidth){
          ctx.drawImage(preview,x-radius,y-radius,radius*2,radius*2);
        }else{
        const sphere = ctx.createRadialGradient(x - radius * .42, y - radius * .42, radius * .06, x, y, radius * 1.18);
        sphere.addColorStop(0, "#f5f0df"); sphere.addColorStop(.28, planet.orbitColor); sphere.addColorStop(1, "#06101a");
        ctx.fillStyle = sphere; ctx.shadowColor = planet.orbitColor; ctx.shadowBlur = planet.id === selectedId ? 22 : 8;
        ctx.beginPath(); ctx.arc(x, y, radius, 0, Math.PI * 2); ctx.fill(); ctx.shadowBlur = 0;
        if (gaseousPlanet) { ctx.save(); ctx.beginPath(); ctx.arc(x, y, radius, 0, Math.PI * 2); ctx.clip(); ctx.strokeStyle = "rgba(255,255,255,.21)"; for (let band = -2; band <= 2; band += 1) { ctx.beginPath(); ctx.moveTo(x - radius, y + band * radius * .28); ctx.lineTo(x + radius, y + band * radius * .28); ctx.stroke(); } ctx.restore(); }
        if (oceanPlanet && !gaseousPlanet) { ctx.save(); ctx.beginPath(); ctx.arc(x, y, radius, 0, Math.PI * 2); ctx.clip(); ctx.fillStyle = "rgba(42,111,86,.72)"; ctx.beginPath(); ctx.ellipse(x - radius * .18, y + radius * .08, radius * .34, radius * .18, -.35, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = "rgba(235,249,255,.46)"; ctx.lineWidth = .75; ctx.beginPath(); ctx.arc(x, y - radius * .12, radius * .78, .15, 2.7); ctx.stroke(); ctx.restore(); }
        if (moltenPlanet && !gaseousPlanet) { ctx.save(); ctx.beginPath(); ctx.arc(x, y, radius, 0, Math.PI * 2); ctx.clip(); ctx.strokeStyle = "rgba(255,140,52,.88)"; ctx.lineWidth = .7; for (let crack = 0; crack < 3; crack += 1) { ctx.beginPath(); ctx.moveTo(x - radius, y - radius * .45 + crack * radius * .42); ctx.lineTo(x - radius * .2, y + radius * (.1 + crack * .11)); ctx.lineTo(x + radius, y - radius * (.28 - crack * .18)); ctx.stroke(); } ctx.restore(); }
        }
        if (planet.radiusEarth > 4) { const moonAngle = (reduceMotion ? 0 : time) * .0012 + index; ctx.fillStyle = "#c9d4d5"; ctx.beginPath(); ctx.arc(x + Math.cos(moonAngle) * (radius + 5), y + Math.sin(moonAngle) * (radius + 5), 1.1, 0, Math.PI * 2); ctx.fill(); }
        if (planet.id === selectedId) { ctx.strokeStyle = "rgba(255,255,255,.76)"; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(x, y, radius + 7 + Math.sin((reduceMotion ? 0 : time) / 250) * 2, 0, Math.PI * 2); ctx.stroke(); }
        if (doublePlanetSystem && index < 2) {
          ctx.save(); ctx.globalCompositeOperation = "screen"; ctx.strokeStyle = index === 0 ? "rgba(86,211,230,.36)" : "rgba(235,174,106,.32)"; ctx.lineWidth = 2;
          for (let wake = 1; wake <= 3; wake += 1) { ctx.globalAlpha = .38 / wake; ctx.beginPath(); ctx.arc(x, y, radius + 4 + wake * 3 + Math.sin((reduceMotion ? 0 : time) * .002 + wake) * 1.5, 0, Math.PI * 2); ctx.stroke(); }
          ctx.restore();
        }
        const completePlanetLabel = ownerLabel && index === 0 ? `${ownerLabel} / ${planet.id} / ${planet.code}` : `${planet.id} / ${planet.code}`;
        label(completePlanetLabel,x,y,radius+10,planet.id===selectedId);
      });
      ctx.fillStyle = "rgba(148,179,194,.46)"; ctx.font = "9px ui-monospace, monospace"; ctx.fillText(`${mode==="live"?"MODEL AT":"PREVIEW"} · ${new Date(modelTime).toISOString().slice(0, 19)} UTC`, 18, h - 18);
    };
    observer = new ResizeObserver(() => undefined); observer.observe(canvas);
    intersectionObserver = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; }, { rootMargin: "120px" }); intersectionObserver.observe(canvas);
    frame = requestAnimationFrame(draw);
    const click = (event: MouseEvent) => {
      const rect = canvas.getBoundingClientRect(); const x = event.clientX - rect.left; const y = event.clientY - rect.top;
      const hit = positionsRef.current.find((position) => Math.hypot(position.x - x, position.y - y) <= position.radius);
      if (hit) selectRef.current(hit.id);
    };
    const move = (event: MouseEvent) => {
      const rect = canvas.getBoundingClientRect(); const x = event.clientX - rect.left; const y = event.clientY - rect.top;
      canvas.style.cursor = positionsRef.current.some((position) => Math.hypot(position.x - x, position.y - y) <= position.radius) ? "pointer" : "crosshair";
    };
    canvas.addEventListener("click", click); canvas.addEventListener("mousemove", move);
    return () => { cancelAnimationFrame(frame); observer?.disconnect(); intersectionObserver?.disconnect(); canvas.removeEventListener("click", click); canvas.removeEventListener("mousemove", move); };
  }, [system, selectedId, mode, ownerLabel, speed, paused]);

  return <canvas ref={canvasRef} className="orbit-canvas" aria-label={`${system.designation} live orbital map; select a planet for details`} />;
}

function UniverseOverview({ systems, onOpen }: { systems: StarSystem[]; onOpen: (system: StarSystem) => void }) {
  const [selectedMapId, setSelectedMapId] = useState<string | null>(null);
  const selected = systems.find((item) => item.id === selectedMapId) ?? systems.find((item) => item.id === "SYS-NX-BIN-021") ?? systems[0];
  const maxDistance = Math.max(25, Math.ceil(Math.max(...systems.map((item) => item.distancePc), 25) / 25) * 25);
  const rings = [.25, .5, .75, 1];

  return <section className="universe-overview" id="universe-map">
    <header className="universe-overview-head"><div><p className="eyebrow">LOCAL COSMIC OVERVIEW / SUN-CENTRED</p><h2>Where these systems sit<br /><em>within our local stellar neighbourhood.</em></h2></div><p>Radial distance is scaled from the Solar System in parsecs. Direction follows right ascension; declination is shown in the selected system record.</p></header>
    <div className="universe-overview-grid">
      <div className="universe-distance-map" role="group" aria-label={`Schematic Sun-centred distance map showing ${systems.length} model candidate systems out to ${maxDistance} parsecs`}>
        {rings.map((ring) => <i className="universe-range-ring" key={ring} style={{ "--ring-size": `${ring * 84}%` } as React.CSSProperties}><span>{Math.round(maxDistance * ring)} pc</span></i>)}
        <div className="solar-origin"><i /><b>SOLAR SYSTEM</b><small>0 pc / reference origin</small></div>
        {systems.map((item) => {
          const angle = item.raHours / 24 * Math.PI * 2 - Math.PI / 2;
          const radial = item.distancePc / maxDistance * 42;
          const x = 50 + Math.cos(angle) * radial;
          const y = 50 + Math.sin(angle) * radial;
          const binary = item.id === "SYS-NX-BIN-021" || /binary/i.test(item.classification);
          const triple = item.id === "SYS-NX-TRI-052" || /three-star|triple-star/i.test(item.classification);
          const whiteDwarf = item.id === "SYS-NX-WD-031" || /white dwarf/i.test(item.classification);
          const redGiant = item.id === "SYS-NX-RG-044" || /red giant/i.test(item.classification);
          const blueGiant = item.id === "SYS-NX-BG-061" || /blue supergiant/i.test(item.classification);
          const pulsar = item.id === "SYS-NX-PSR-067" || /pulsar|neutron-star/i.test(item.classification);
          const blackHole = item.id === "SYS-NX-BH-073" || /black hole/i.test(item.classification);
          const doublePlanet = item.id === "SYS-NX-DP-081" || /double-planet/i.test(item.classification);
          const stellarMark = triple ? "triple-star-mark" : blackHole ? "black-hole-mark" : binary ? "binary-star-mark" : pulsar ? "pulsar-mark" : blueGiant ? "blue-giant-mark" : whiteDwarf ? "white-dwarf-mark" : redGiant ? "red-giant-mark" : doublePlanet ? "double-planet-mark" : "single-star-mark";
          const style = { "--map-x": `${x}%`, "--map-y": `${y}%` } as React.CSSProperties;
          return <div className={item.id === selected.id ? "universe-system-point active" : "universe-system-point"} style={style} key={item.id}>
            <svg className="distance-ray" aria-hidden="true"><line x1="50%" y1="50%" x2={`${x}%`} y2={`${y}%`} /></svg>
            <button type="button" onClick={() => setSelectedMapId(item.id)} aria-pressed={item.id === selected.id} aria-label={`Select ${item.id}, ${item.designation}, ${item.distancePc.toFixed(1)} parsecs from the Solar System`}><i className={stellarMark} /><b>{item.id}</b><small>{item.designation} · {item.distancePc.toFixed(1)} pc</small></button>
          </div>;
        })}
      </div>
      <aside className="universe-distance-record">
        <label className="map-choose">Compare distances<select aria-label="Choose a system to compare" value={selected.id} onChange={e=>setSelectedMapId(e.target.value)}>{systems.map(s=><option key={s.id} value={s.id}>{s.designation}</option>)}</select></label>
        {(selected.id === "SYS-NX-BIN-021" || /binary/i.test(selected.classification)) && <span className="binary-system-badge">BINARY STAR PAIR / A+B</span>}
        {(selected.id === "SYS-NX-TRI-052" || /three-star|triple-star/i.test(selected.classification)) && <span className="binary-system-badge triple">THREE-STAR CHOREOGRAPHY / A+B+C</span>}
        {(selected.id === "SYS-NX-WD-031" || /white dwarf/i.test(selected.classification)) && <span className="binary-system-badge white-dwarf">WHITE DWARF REMNANT</span>}
        {(selected.id === "SYS-NX-RG-044" || /red giant/i.test(selected.classification)) && <span className="binary-system-badge red-giant">RED GIANT STAR</span>}
        {(selected.id === "SYS-NX-BG-061" || /blue supergiant/i.test(selected.classification)) && <span className="binary-system-badge blue-giant">BLUE SUPERGIANT NEBULA</span>}
        {(selected.id === "SYS-NX-PSR-067" || /pulsar|neutron-star/i.test(selected.classification)) && <span className="binary-system-badge pulsar">MILLISECOND PULSAR</span>}
        {(selected.id === "SYS-NX-BH-073" || /black hole/i.test(selected.classification)) && <span className="binary-system-badge black-hole">BLACK HOLE BINARY</span>}
        {(selected.id === "SYS-NX-DP-081" || /double-planet/i.test(selected.classification)) && <span className="binary-system-badge double-planet">MUTUAL-ORBIT DOUBLE PLANET</span>}
        <h3>{selected.designation}</h3><code>{selected.id} / {selected.designation}</code>
        <div><span><small>FROM THE SUN</small><b>{selected.distancePc.toFixed(1)} pc</b></span><span><small>LIGHT-TRAVEL DISTANCE</small><b>{(selected.distancePc * 3.26156).toFixed(1)} ly</b></span><span><small>RIGHT ASCENSION</small><b>{formatRa(selected.raHours)}</b></span><span><small>DECLINATION</small><b>{formatDec(selected.decDeg)}</b></span></div>
        <p className="universe-record-copy">{selected.classification}. The map is a schematic comparison of model-candidate distances, not a claim of confirmed discovery.</p>
        <button type="button" onClick={() => onOpen(selected)}>OPEN LIVE ORBITAL SYSTEM</button>
      </aside>
    </div>
  </section>;
}

export default function Home() {
  const [systems, setSystems] = useState<StarSystem[]>(fallbackSystems);
  const [packages, setPackages] = useState<NamingPackage[]>(fallbackPackages);
  const [solarPlanetId, setSolarPlanetId] = useState("earth");
  const [solarMode, setSolarMode] = useState<"live" | "animation">("live");
  const [solarSpeed, setSolarSpeed] = useState(1);
  const [solarPaused, setSolarPaused] = useState(false);
  const [skyMap,setSkyMap]=useState(false);
  const [focus,setFocus]=useState<"planet"|"system"|"star">("planet");
  const [systemId, setSystemId] = useState(fallbackSystems[0].id);
  const [planetId, setPlanetId] = useState(fallbackSystems[0].planets[2].id);
  const [mode, setMode] = useState<"live" | "animation">("live");
  const [systemSpeed, setSystemSpeed] = useState(1);
  const [systemPaused, setSystemPaused] = useState(false);
  const [orderPlan, setOrderPlan] = useState<NamingPackage | null>(null);
  const [orderError,setOrderError]=useState("");
  const [checkoutMode,setCheckoutMode]=useState<"live"|"sandbox"|"offline">("offline");
  const [orderBusy, setOrderBusy] = useState(false);
  const [registryOpen, setRegistryOpen] = useState(false);
  const [registryCode, setRegistryCode] = useState("");
  const [registry, setRegistry] = useState<Registry | null>(null);
  const [registryError, setRegistryError] = useState("");
  const [explorerTarget, setExplorerTarget] = useState<ExplorerTarget | null>(null);
  const [registryShowcase, setRegistryShowcase] = useState<RegistryShowcase[]>([]);

  useEffect(() => {
    fetch(pagesBase ? pagesBase+"/systems.json" : "/api/public/systems").then((response) => response.ok ? response.json() : Promise.reject()).then((data) => {
      if (data.systems?.length) { setSystems(data.systems); setSystemId(data.systems[0].id); setPlanetId((data.systems[0].planets.find((p:Planet)=>planetProfile(p).kind==="ocean")??data.systems[0].planets[0])?.id ?? ""); }
      if (data.packages?.length) setPackages(data.packages);
      setCheckoutMode(data.payment?.mode??"offline");
      if (data.registryShowcase?.length >= 50) setRegistryShowcase(data.registryShowcase);
    }).catch(() => undefined);
    if (pagesBase) return;
    if(new URLSearchParams(location.search).get("holder")==="open")setRegistryOpen(true);
    const holderCode = new URLSearchParams(window.location.search).get("registry")?.trim().toUpperCase();
    if (holderCode) fetch(`/api/public/registry?code=${encodeURIComponent(holderCode)}`).then(async (response) => ({ response, data: await response.json() })).then(({ response, data }) => {
      if (response.ok) { setRegistryCode(holderCode); setRegistry(data.registry); setRegistryOpen(true); }
    }).catch(() => undefined);
  }, []);

  const system = useMemo(() => systems.find((item) => item.id === systemId) ?? systems[0], [systems, systemId]);
  const planet = useMemo(() => system.planets.find((item) => item.id === planetId) ?? system.planets[0], [system, planetId]);
  const selectedMoon = useMemo(() => solarMoons.find((item) => item.id === solarPlanetId), [solarPlanetId]);
  const solarPlanet = useMemo(() => solarBodies.find((item) => item.id === solarPlanetId) ?? solarBodies.find((item) => item.id === selectedMoon?.parentId) ?? solarBodies[2], [solarPlanetId, selectedMoon]);
  const isHalleySelected = solarPlanetId === halleyComet.id;
  const sun = solarPlanetId==="sun";
  const body = selectedMoon ?? (isHalleySelected ? halleyComet : sun ? solarStar : solarPlanet);
  const [orbit,setOrbit]=useState(false);
  const [detail,setDetail]=useState(false);
  const [archiveLimit,setArchiveLimit]=useState(6);
  const strip=useRef<HTMLDivElement>(null);
  const canFocus=!isHalleySelected && (!selectedMoon || selectedMoon.id==="moon");
  const relatedMoons=selectedMoon || sun || isHalleySelected ? [] : solarMoons.filter(m=>m.parentId===body.id);
  const facts: [React.ComponentProps<typeof Icon>["name"],string,string][] = selectedMoon ? [
    ["globe","Parent planet",solarPlanet.name],["time","Orbital period",Math.abs(selectedMoon.orbitalPeriodDays)+" days"+(selectedMoon.orbitalPeriodDays<0?" · retrograde":"")],
    ["orbit","Mean distance",selectedMoon.orbitDistanceKm.toLocaleString("en-US")+" km"],["radius","Radius",selectedMoon.radiusEarth+" R⊕"]
  ] : isHalleySelected ? [
    ["orbit","Perihelion",halleyComet.perihelionAu+" AU"],["orbit","Aphelion",halleyComet.aphelionAu+" AU"],["time","Orbital period","76.1 years"],["time","Next return",halleyComet.nextReturn]
  ] : sun ? [
    ["star","Spectral type","G2 V"],["radius","Radius","695,700 km"],["orbit","Planets","8"],["globe","Surface","5,772 K"]
  ] : [
    ["orbit","Mean distance",solarPlanet.au+" AU"],["time","Orbital period",solarPlanet.periodDays.toLocaleString("en-US",{maximumFractionDigits:2})+" days"],
    ["radius","Radius",solarPlanet.radiusEarth+" R⊕"],["moon","Known moons",String(solarPlanet.moons)]
  ];
  function selectSolar(id:string) {
    setSolarPlanetId(id);
    if(id==="halley" || solarMoons.some(m=>m.id===id && m.id!=="moon"))setOrbit(true);
  }
  function chooseThumbnail(id:string) {
    selectSolar(id);
    const stage=strip.current?.closest(".atlas")?.querySelector(".atlas-stage");
    if(stage && stage.getBoundingClientRect().top < -80)
      stage.scrollIntoView({block:"start",behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"instant":"smooth"});
  }
  function stepSolar(by:number) {
    chooseThumbnail(allBodies[(allBodies.indexOf(body)+by+allBodies.length)%allBodies.length].id);
  }
  useEffect(()=>{
    const row=strip.current;
    const active=row?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if(!row || !active)return;
    row.scrollTo({left:active.offsetLeft-(row.clientWidth-active.offsetWidth)/2,behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"instant":"smooth"});
  },[solarPlanetId]);
  useEffect(()=>{

    const close=(e:KeyboardEvent)=>{if(e.key==="Escape"&&!explorerTarget&&!orderBusy){setOrderPlan(null);setRegistryOpen(false);}};
    window.addEventListener("keydown",close);
    return ()=>window.removeEventListener("keydown",close);
  },[explorerTarget,orderBusy]);

  function chooseSystem(next: StarSystem) { setFocus("planet"); setMode("live"); setSystemPaused(false); setSystemId(next.id); setPlanetId(next.planets[0]?.id ?? ""); document.getElementById("observatory")?.scrollIntoView({ behavior: "smooth" }); }

  async function submitOrder(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if(!orderPlan || orderBusy || checkoutMode==="offline")return;
    setOrderBusy(true);
    setOrderError("");
    const form=new FormData(event.currentTarget);
    try {
      const response=await fetch("/api/orders",{
        method:"POST",headers:{"Content-Type":"application/json"},signal:AbortSignal.timeout(28000),
        body:JSON.stringify({...Object.fromEntries(form),lifetimeConsent:form.has("lifetimeConsent"),
          packageId:orderPlan.id,priceUsd:orderPlan.priceUsd,systemId:system.id,planetId:planet.id})
      });
      const data=await response.json();
      if(!response.ok || !data.checkoutUrl) {
        setOrderError(data.error || "Checkout is unavailable. Please try again later.");
        return;
      }
      const expected=checkoutMode==="live"?"https://www.paypal.com":"https://www.sandbox.paypal.com";
      if(new URL(data.checkoutUrl).origin!==expected)throw new Error();
      // Back returns to the cookie-bound order instead of resubmitting the form.
      window.history.replaceState(null,"","/payment/result?order="+encodeURIComponent(data.orderId));
      window.location.assign(data.checkoutUrl);
    }catch{
      setOrderError("Unable to open PayPal. Check your connection and try again.");
    }finally{setOrderBusy(false);}
  }

  async function loadRegistry(code: string) {
    setRegistryError(""); setRegistry(null);
    const response = await fetch(`/api/public/registry?code=${encodeURIComponent(code)}`); const data = await response.json();
    if (!response.ok) return setRegistryError(data.error ?? "Registry lookup failed.");
    setRegistry(data.registry);
  }

  async function lookupRegistry(event: FormEvent) {
    event.preventDefault();
    await loadRegistry(registryCode);
  }

  async function openDemoRegistry() {
    setRegistryCode(DEMO_OWNER_REGISTRY_CODE);
    await loadRegistry(DEMO_OWNER_REGISTRY_CODE);
  }

  function openShowcasePlanet(entry: RegistryShowcase) {
    const targetSystem = systems.find((item) => item.id === entry.systemId);
    const targetPlanet = targetSystem?.planets.find((item) => item.id === entry.planetId);
    if (!targetSystem || !targetPlanet) return;
    setExplorerTarget({ system: targetSystem, planetId: targetPlanet.id });
  }

  return (
    <main className="public-site">
      <SiteHeader onHolder={()=>setRegistryOpen(true)} />
      <section id="solar-system" className="atlas" aria-label="Solar System">
        <div className="atlas-bar">
          <div className="atlas-switch" role="group" aria-label="Solar System view">
            <button aria-pressed={!orbit} onClick={()=>{setOrbit(false); if(!canFocus) setSolarPlanetId(solarPlanet.id);}}><Icon name="globe"/>Planet view</button>
            <button aria-pressed={orbit} onClick={()=>setOrbit(true)}><Icon name="orbit"/>Orbit view</button>
          </div>
          <div className="atlas-clock" title="Live ephemeris position · J2000 approximation"><i/> {solarMode==="animation" && orbit ? "Preview" : "Live"} <UtcClock/></div>
        </div>
        <div className="atlas-stage">
          <div className="atlas-copy" aria-live="polite">
            <div className="atlas-kicker"><span/>{selectedMoon ? "Moon of "+solarPlanet.name : isHalleySelected ? "1P / Halley" : sun ? "Solar System" : "Planet "+String(solarBodies.indexOf(solarPlanet)+1).padStart(2,"0")+" / Solar System"}</div>
            <h1 className={body.name.length>7?"long-title":""}>{body.name}</h1>
            <p className="atlas-type">{body.type}</p>
            <p className="atlas-summary">{selectedMoon ? selectedMoon.state+"." : isHalleySelected ? halleyComet.summary : sun ? solarStar.summary : solarPlanet.summary}</p>
            <dl className="atlas-facts">
              {facts.map(([icon,label,value])=><div key={label}><dt><Icon name={icon}/>{label}</dt><dd>{value}</dd></div>)}
            </dl>
            <button className="atlas-detail" onClick={()=>setDetail(true)}><Icon name="star"/>View details</button>
          </div>
          {!orbit && canFocus ? <SolarGlobe key={body.id} id={body.id} name={body.name} onMoon={()=>selectSolar("moon")} /> :
            <div className="atlas-orbits">
              <SolarSystemCanvas selectedId={solarPlanetId} onSelect={selectSolar} mode={solarMode} speed={solarSpeed} paused={solarPaused}/>
              <div className="orbit-controls">
                <button aria-pressed={solarMode==="live"} onClick={()=>{setSolarMode("live");setSolarPaused(false);}}>Live</button>
                <button aria-pressed={solarMode==="animation"} onClick={()=>{setSolarMode("animation");setSolarPaused(false);}}>Preview</button>
                {solarMode==="animation" && <>{[1,6,24].map(value=><button key={value} aria-pressed={solarSpeed===value} onClick={()=>setSolarSpeed(value)}>{value}×</button>)}<button onClick={()=>setSolarPaused(!solarPaused)} aria-label={solarPaused?"Resume":"Pause"}><Icon name={solarPaused?"play":"pause"}/></button></>}
              </div>
            </div>}
        </div>
        <div className="atlas-rail" role="group" aria-label="Choose a Solar System body">
          <button className="rail-step" aria-label="Previous body" onClick={()=>stepSolar(-1)}><Icon name="down"/></button>
          <div className="atlas-thumbs" ref={strip}>
            {allBodies.map(item=><button key={item.id} data-body={item.id} title={"parentId" in item ? "Moon of "+solarBodies.find(b=>b.id===item.parentId)?.name:item.name} aria-pressed={body.id===item.id} onClick={()=>chooseThumbnail(item.id)}>
              <i style={{"--tone":item.color,backgroundImage:("parentId" in item && item.id!=="moon")||item.id==="halley"?undefined:"url("+atlasPath+item.id+"-mini.webp)"} as React.CSSProperties} />
              {item.id==="moon"?"Moon":item.id==="halley"?"Halley":item.name}
            </button>)}
          </div>
          <button className="rail-step" aria-label="Next body" onClick={()=>stepSolar(1)}><Icon name="down"/></button>
        </div>
      </section>
      {detail && <dialog className="atlas-dialog" ref={el=>{if(el && !el.open)el.showModal();}} onClose={()=>setDetail(false)} onClick={e=>{if(e.target===e.currentTarget)e.currentTarget.close();}}>
        <article>
          <button aria-label="Close details" className="modal-close" onClick={()=>setDetail(false)}><Icon name="close"/></button>
          <div className="atlas-kicker">{body.type}</div>
          <h2>{body.name}</h2>
          <p>{selectedMoon ? selectedMoon.composition+". "+selectedMoon.state+"." : isHalleySelected ? halleyComet.summary : sun ? solarStar.summary : solarPlanet.summary}</p>
          <dl className="atlas-facts">{facts.map(([icon,label,value])=><div key={label}><dt><Icon name={icon}/>{label}</dt><dd>{value}</dd></div>)}</dl>
          {selectedMoon ? <p>{selectedMoon.bioPrediction} <small>Illustrative astrobiology score {selectedMoon.bioScore}/100</small></p> : isHalleySelected ? <p>Nucleus · {halleyComet.nucleus}</p> : !sun && <p>Temperature · {solarPlanet.temperature}</p>}
          {relatedMoons.length>0 && <div className="atlas-moons"><h3>Featured moons</h3>{relatedMoons.map(m=><button key={m.id} onClick={()=>{selectSolar(m.id);setDetail(false);}}>{m.name}</button>)}</div>}
          <small>J2000 REAL-TIME APPROXIMATION · Orbit distances are compressed. Surface lighting and rotation are illustrative. Moon orbits are enlarged.</small>
          <p className="atlas-source">Maps adapted from <a href="https://www.solarsystemscope.com/textures/">Solar System Scope</a> · <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a></p>
        </article>
      </dialog>}

      <section className="observatory" id="observatory">
        <div className="observatory-head">
          <div><p className="eyebrow">Model candidate · {system.id}</p><h1>{system.displayName ?? system.designation}</h1><code className="complete-designation">FULL DESIGNATION · {system.id} / {system.designation}</code><p>{system.summary}</p><p className="model-note">These systems are simulations. Their properties and possible life forms are speculative.</p></div>
          <div className="system-tools"><label>System<select value={system.id} onChange={e=>chooseSystem(systems.find(s=>s.id===e.target.value)??system)}>{systems.map(s=><option key={s.id} value={s.id}>{s.designation}</option>)}</select></label><div className="system-coordinates"><span>RA <b>{formatRa(system.raHours)}</b></span><span>DEC <b>{formatDec(system.decDeg)}</b></span><span>DIST <b>{system.distancePc.toFixed(1)} pc</b></span></div></div>
        </div>
        <div className="observatory-grid">
          <article className="system-viewport">
            <div className="candidate-mode">
              <div className="atlas-switch" role="group" aria-label="Candidate view">
                <button aria-pressed={!skyMap} onClick={()=>{setSkyMap(false);setFocus("planet")}}><Icon name="globe"/>3D view</button>
                <button aria-pressed={skyMap} onClick={()=>setSkyMap(true)}><Icon name="orbit"/>Orbit map</button>
              </div>
              <button className="candidate-expand" aria-label="Full candidate view" onClick={()=>setExplorerTarget({system,planetId:planet.id,view:skyMap?"system":focus})}><Icon name="expand"/></button>
            </div>
            {!skyMap ? <div className="candidate-stage">
              <CelestialExplorer3D key={system.id} presentation="embedded" system={system} initialPlanetId={planet.id}
                onViewChange={setFocus} onSelectedPlanetChange={p=>setPlanetId(p.id)}
                selectionPanelId="candidate-inspector"/>
            </div> : <>
            <div className="viewport-toolbar"><div><i /> LIVE POSITION <span>{system.planets.length} PLANETS</span></div><div className="viewport-actions"><div className="mode-switch"><button className={mode === "live" ? "active" : ""} onClick={() => { setMode("live"); setSystemPaused(false); }}>LIVE POSITION</button><button className={mode === "animation" ? "active" : ""} onClick={() => setMode("animation")}>ORBIT PREVIEW</button></div>{mode === "animation" && <div className="speed-switch">{[1, 6, 24].map((value) => <button key={value} className={systemSpeed === value ? "active" : ""} aria-pressed={systemSpeed === value} onClick={() => setSystemSpeed(value)}>{value}×</button>)}<button className={systemPaused ? "active" : ""} aria-pressed={systemPaused} onClick={() => setSystemPaused((value) => !value)}>{systemPaused ? "RESUME" : "PAUSE"}</button></div>}</div></div>
            <OrbitCanvas system={system} selectedId={planet.id} onSelect={setPlanetId} mode={mode} speed={systemSpeed} paused={systemPaused} />
            <div className="planet-tabs">{system.planets.map(p=><button key={p.id} aria-pressed={planet.id===p.id} onClick={()=>setPlanetId(p.id)}><i style={{background:p.orbitColor}}/>{p.code}</button>)}</div>
            <div className="viewport-foot"><span>FIELD OF VIEW: APPROX. {Math.max(...system.planets.map((item) => item.semiMajorAu)).toFixed(2)} AU</span><span>SLOW PREVIEW · 1× = 0.45 SIMULATED DAYS / SEC</span></div>
            </>}
          </article>
          <aside className="planet-inspector" id="candidate-inspector">
            {!skyMap && focus==="star" ? <>
              <div className="inspector-title"><div><p>STELLAR MODEL / {system.id}</p><h2>{system.designation}</h2><small>{system.classification}</small></div></div>
              <div className="planet-metrics">
                <div><span>Mass</span><b>{system.starMass} M☉</b></div><div><span>Radius</span><b>{system.starRadius} R☉</b></div>
                <div><span>Temperature</span><b>{system.temperatureK.toLocaleString("en-US")} K</b></div>
                <div><span>Luminosity</span><b>{system.luminosity} L☉</b></div>
              </div>
              <div className="data-block compact"><p>MODEL DESCRIPTION</p><small>{system.summary}</small></div>
            </> : <>
            <button className="open-3d-explorer" onClick={() => setExplorerTarget({system,planetId:planet.id})}><span>{planet.code}</span><b>OPEN 3D VIEW</b></button>
            <div className="inspector-title"><span style={{ background: planet.orbitColor }} /><div><p>SELECTED BODY / {planet.id}</p><h2>{planet.displayName ?? planet.code}</h2><code>{system.id} / {system.designation} / {planet.id} / {planet.code}</code><small>{planet.type}</small></div></div>
            <div className="planet-metrics"><div><span>Mass</span><b>{planet.massEarth.toFixed(2)} M⊕</b></div><div><span>Radius</span><b>{planet.radiusEarth.toFixed(2)} R⊕</b></div><div><span>Orbital period</span><b>{planet.periodDays.toFixed(2)} days</b></div><div><span>Equilibrium temp.</span><b>{planet.equilibriumTemp} K</b></div></div>
            <div className="data-block"><p>PRIMARY COMPOSITION</p>{planet.composition.map((item) => <div className="composition" key={item.label}><span>{item.label}</span><i><b style={{ width: `${item.value}%`, background: item.color }} /></i><strong>{item.value}%</strong></div>)}</div>
            <div className="data-block compact"><p>ATMOSPHERE & STATE</p><b>{planet.atmosphere}</b><small>{planet.state}</small></div>
            <div className="bio-card"><div><span>ASTROBIOLOGY FORECAST</span><b>{planet.bioScore}%</b></div><i><b style={{ width: `${planet.bioScore}%` }} /></i><p>{planet.bioPrediction}</p></div>
            <div className="life-form-card"><span>SPECULATIVE LIFE MORPHOLOGY</span><p>{describeSpeculativeLife(planet)}</p><small>Creative environmental analogy only · not an observed organism or biosignature.</small></div>
            </>}
          </aside>
        </div>
      </section>

      <section className="discoveries" id="discoveries">
        <div className="section-title"><div><p className="eyebrow">PUBLISHED SYSTEMS</p><h2>Recently released candidates</h2></div><span>{pagesBase ? "PUBLIC MODEL CATALOGUE · STATIC EDITION" : "REVIEWED BEFORE PUBLICATION · LIVE DATA"}</span></div>
        <div className="system-list">
          {systems.map((item, index) => <button key={item.id} className={item.id === system.id ? "system-row active" : "system-row"} onClick={() => chooseSystem(item)}><span className="system-index">{String(index + 1).padStart(2, "0")}</span><span><b>{item.designation}</b><small>{item.classification}</small></span><span><b>{item.planets.length}</b><small>PLANET CANDIDATES</small></span><span><b>{item.confidence}%</b><small>MODEL CONFIDENCE</small></span><span><b>{item.distancePc.toFixed(1)} pc</b><small>{item.publishedAt ? new Date(item.publishedAt).toLocaleDateString("en-GB") : "PENDING"}</small></span><span>OPEN SYSTEM</span></button>)}
        </div>
      </section>

      <UniverseOverview systems={systems} onOpen={chooseSystem} />

      <section className="registry-showcase" id="registry-archive">
        <div className="registry-showcase-head">
          <div><p className="eyebrow">HOLDER STORY PREVIEW / 50 ILLUSTRATIONS</p><h2>Promises imagined<br /><em>in their own orbit.</em></h2></div>
          <div><b>{String(registryShowcase.length || 50).padStart(2, "0")}</b><span>ILLUSTRATIVE HOLDER STORIES</span><p>These profiles preview how a consented holder story can appear. Verified customer stories are published only after explicit permission. We thank every future participant who chooses to share their commitment and joy.</p></div>
        </div>
        <div className="registry-showcase-grid" aria-label="Fifty illustrative celestial holder stories with interactive planet previews">
          {registryShowcase.slice(0,archiveLimit).map((entry) => {
            const previewAvailable = systems.some((item) => item.id === entry.systemId && item.planets.some((candidate) => candidate.id === entry.planetId));
            return <article key={entry.registryCode}>
            <span>{String(entry.sequence).padStart(2, "0")}</span>
            <button
              className="registry-planet-preview"
              type="button"
              disabled={!previewAvailable}
              onClick={() => openShowcasePlanet(entry)}
              aria-label={`Preview ${entry.desiredName}, ${entry.planetCode}, in the 3D celestial explorer`}
              style={{ "--preview-hue": `${(entry.sequence * 47 + 176) % 360}`, "--preview-tilt": `${-22 + (entry.sequence % 7) * 7}deg` } as React.CSSProperties}
            ><i className="registry-preview-planet" data-variant={entry.sequence % 4} /><small>OPEN 3D</small></button>
            <div className="registry-name"><h3>{entry.desiredName}</h3><code>{entry.registryCode}</code><em>{entry.recordType}</em></div>
            <div className="registry-designation"><small>COMPLETE SYSTEM</small><b>{entry.systemId} / {entry.systemDesignation}</b><small>PREVIEW BODY</small><b>{entry.planetId} / {entry.planetCode}</b></div>
            <time dateTime={entry.previewedAt}>{new Date(entry.previewedAt).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" })}</time>
          </article>})}
        </div>
        {registryShowcase.length>6 && <button className="archive-more" aria-expanded={archiveLimit>6} onClick={()=>setArchiveLimit(archiveLimit>6?6:registryShowcase.length)}>{archiveLimit>6?"Show fewer stories":"Browse all "+registryShowcase.length+" stories"}</button>}
      </section>

      {!pagesBase && <section className="registry-section" id="registry">
        <div className="registry-copy"><p className="eyebrow">ONE LIFE / ONE PRIVATE REGISTRY</p><h2>Place a name<br /><em>into lasting orbit.</em></h2><p>Each person may purchase only once in their lifetime, for someone who truly matters. The giver and recipient share one stellar-system number, a personalised certificate, a dedicated 3D animation and every future research update.</p><a className="registry-guide-link" href="/guide">DISCOVER HOW THE ONE-LIFE REGISTRY WORKS</a><button onClick={() => setRegistryOpen(true)}>HAVE A REGISTRY NUMBER? OPEN YOUR SYSTEM</button><p className="checkout-note" role="status">{checkoutMode==="live"?"One-time payments in USD via PayPal.":checkoutMode==="sandbox"?"PayPal sandbox · Test payments only. No funds will be collected.":"PayPal · USD checkout is not yet available. You can still explore the plans."}</p></div>
        <div className="package-list">{packages.map((item, index) => <article key={item.id} className={index === 1 ? "package-card featured" : "package-card"}><div><span>{item.name}</span>{index === 1 && <i>RECOMMENDED</i>}</div><h3>US$ {item.priceUsd.toLocaleString()}</h3><p>{item.description}</p><ul>{item.features.map((feature) => <li key={feature}>＋ {feature}</li>)}</ul><button disabled={checkoutMode==="offline"} onClick={() => { setOrderPlan(item); setOrderError(""); setOrderBusy(false); }}>{checkoutMode==="offline"?"Checkout unavailable":checkoutMode==="sandbox"?"Test with PayPal":"Select plan · PayPal"}</button></article>)}</div>
      </section>}

      <footer><div className="brand"><span className="brand-sigil small">N</span><span><b>NOCTUA</b><small>CELESTIAL RESEARCH LAB</small></span></div><p>Model outputs are provided for education, research hypotheses and private memorial use. Private registry names are not official IAU designations.</p><div className="footer-links"><a href="https://www.solarsystemscope.com/textures/">Maps by Solar System Scope</a><a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0 · adapted</a>{!pagesBase && <a href="/guide">How it works</a>}<a href={pagesBase ? pagesBase+"/resources/" : "/resources"}>Astronomy institutions</a></div></footer>

      {!pagesBase && orderPlan && <div className="modal-shell" onMouseDown={() => !orderBusy && setOrderPlan(null)}><section className="order-modal gift-order-modal" onMouseDown={(event) => event.stopPropagation()}><button className="modal-close" disabled={orderBusy} onClick={() => setOrderPlan(null)}>×</button><form onSubmit={submitOrder}><p className="eyebrow">ONE LIFE / ONE CELESTIAL GIFT</p><h2>{orderPlan.name} Plan · US$ {orderPlan.priceUsd.toLocaleString()}</h2><div className="lifetime-order-note"><b>ONE PURCHASE, FOR A LIFETIME</b><span>Every purchaser may create one NOCTUA registry in their lifetime—reserved for someone who truly matters.</span></div><div className="order-target"><span>REGISTRY TARGET</span><b>{system.designation} · {planet.code.split(" ").at(-1)}</b></div><label>Memorial name<input name="desiredName" required maxLength={40} placeholder="e.g. Asteria" /></label><div className="gift-field-grid"><label>Your full name<input name="purchaserName" required maxLength={60} autoComplete="name" /></label><label>Your email<input name="email" required type="email" autoComplete="email" /></label><label>Recipient’s full name<input name="ownerName" required maxLength={60} /></label><label>Recipient’s email<input name="recipientEmail" required type="email" /></label></div><label>Dedication<textarea name="dedication" maxLength={240} rows={3} placeholder="A sentence to preserve for the person receiving this star" /></label><label className="lifetime-confirm"><input name="lifetimeConsent" required type="checkbox" /><span>I understand that I may purchase only once in my lifetime, and that this registry is a private symbolic gift rather than an official IAU designation.</span></label><div className="secure-payment"><div><span>SECURE CHECKOUT</span><b>PayPal</b></div><p>{checkoutMode==="sandbox"?"Sandbox · No real charge":"One-time USD payment"}</p><small>Review and authorize the payment on PayPal. NOCTUA never receives your card details.</small></div>{orderError && <p role="alert" className="form-error">{orderError}</p>}<button className="primary-action" type="submit" disabled={orderBusy}>{orderBusy ? "PREPARING SECURE CHECKOUT…" : `CONTINUE TO PAYPAL · US$ ${orderPlan.priceUsd.toLocaleString()}`}</button><p className="payment-terms">Your contribution supports continued modelling and research updates for the registered system.</p></form></section></div>}

      {!pagesBase && registryOpen && <div className="modal-shell" onMouseDown={() => setRegistryOpen(false)}><section className={registry ? "owner-modal active" : "owner-modal"} onMouseDown={(event) => event.stopPropagation()}><button className="modal-close" onClick={() => { setRegistryOpen(false); setRegistry(null); }}>×</button>{!registry ? <form onSubmit={lookupRegistry}><p className="eyebrow">HOLDER ACCESS</p><h2>Open your private system</h2><p>Enter the NOCTUA registry number shared with both the purchaser and recipient after payment confirmation.</p><div className="demo-owner-account"><div><span>DEMO HOLDER ACCOUNT</span><b>Asteria Noctua</b><small>Example holder · Starlight archive</small></div><code>{DEMO_OWNER_REGISTRY_CODE}</code><button type="button" onClick={openDemoRegistry}>OPEN DEMO SYSTEM</button></div><div className="owner-account-divider"><span>OR USE A HOLDER REGISTRY NUMBER</span></div><label>Registry number<input value={registryCode} onChange={(event) => setRegistryCode(event.target.value.toUpperCase())} required placeholder="NOR-XXXXXXXX" /></label>{registryError && <span className="form-error">{registryError}</span>}<button className="primary-action" type="submit">VERIFY & OPEN</button></form> : <div className="owner-experience"><div className="owner-sky"><OrbitCanvas system={registry.system} selectedId={registry.system.planets[0].id} onSelect={() => undefined} mode="animation" ownerLabel={registry.order.desiredName} /></div><div className="owner-certificate"><p>NOCTUA PRIVATE REGISTRY</p><h2>{registry.order.desiredName}</h2><span>GIFTED BY {registry.order.purchaserName} · FOR {registry.order.ownerName}</span><div><small>UNIQUE STELLAR-SYSTEM REGISTRY</small><b>{registry.order.registryCode}</b><small>SCIENTIFIC DESIGNATION</small><b>{registry.system.designation}</b></div>{registry.order.dedication && <blockquote>“{registry.order.dedication}”</blockquote>}<div className="holder-update-feed"><div className="holder-update-head"><span>RESEARCH UPDATE ARCHIVE</span><a href={`/guide?system=${encodeURIComponent(registry.system.id)}`}>VIEWING GUIDE</a></div>{registry.updates.length ? registry.updates.slice(0, 3).map((update) => <article key={update.id}><small>{new Date(update.publishedAt).toLocaleDateString("en-GB")}</small><b>{update.title}</b><p>{update.summary}</p><em>{update.symbolicMeaning}</em></article>) : <p className="holder-update-empty">New progress will appear here for both the purchaser and recipient.</p>}</div><button className="owner-3d-button" onClick={() => setExplorerTarget({ system: registry.system, planetId: registry.system.planets[0].id, ownerLabel: registry.order.desiredName, registryCode: registry.order.registryCode })}>OPEN PRIVATE SYSTEM IN 3D</button><button onClick={() => { setRegistry(null); setRegistryCode(""); }}>BACK TO LOOKUP</button></div></div>}</section></div>}

      {explorerTarget && <CelestialExplorer3D system={explorerTarget.system} initialView={explorerTarget.view} initialPlanetId={explorerTarget.planetId} ownerLabel={explorerTarget.ownerLabel} registryCode={explorerTarget.registryCode} onClose={() => setExplorerTarget(null)} />}
    </main>
  );
}
