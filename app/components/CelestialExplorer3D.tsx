"use client";

import { planetProfile } from "./worldProfile";
import { worldBuilder } from "./planetMaterial";
import { atlasPath } from "./deployment";
import { eccentricityFor, orbitalPhase } from "./ephemeris";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";

export type ExplorerPlanet = {
  id: string;
  code: string;
  displayName: string | null;
  type: string;
  massEarth: number;
  radiusEarth: number;
  periodDays: number;
  semiMajorAu: number;
  eccentricity?: number;
  equilibriumTemp: number;
  epochAngleDeg: number;
  orbitColor: string;
  composition: { label: string; value: number; color: string }[];
  atmosphere: string;
  state: string;
  bioScore: number;
  bioPrediction: string;
  lifeSpeculation?: string;
};

export type ExplorerSystem = {
  id: string;
  designation: string;
  displayName: string | null;
  classification: string;
  distancePc: number;
  temperatureK: number;
  luminosity: number;
  epochAt: string;
  planets: ExplorerPlanet[];
};

export type ExplorerViewMode = "planet" | "system" | "star";

type Props = {
  system: ExplorerSystem;
  initialPlanetId: string;
  ownerLabel?: string;
  registryCode?: string;
  presentation?: "fullscreen" | "embedded";
  initialView?: ExplorerViewMode;
  onClose?: () => void;
  onSelectedPlanetChange?: (planet: ExplorerPlanet) => void;
  onViewChange?: (view: ExplorerViewMode) => void;
  selectionPanelId?: string;
};

const PREVIEW_DAYS_PER_SECOND = 0.45;

function orbitRadius(au: number) {
  return 1.15 + Math.log1p(Math.max(au, 0.02) * 7.5) * 1.48;
}

function createGlowTexture(color: THREE.ColorRepresentation) {
  const canvas = document.createElement("canvas");
  canvas.width = 192;
  canvas.height = 192;
  const context = canvas.getContext("2d");
  if (!context) return null;
  const parsed = new THREE.Color(color);
  const red = Math.round(parsed.r * 255);
  const green = Math.round(parsed.g * 255);
  const blue = Math.round(parsed.b * 255);
  const gradient = context.createRadialGradient(96, 96, 0, 96, 96, 96);
  gradient.addColorStop(0, `rgba(${red},${green},${blue},.95)`);
  gradient.addColorStop(.18, `rgba(${red},${green},${blue},.5)`);
  gradient.addColorStop(.48, `rgba(${red},${green},${blue},.13)`);
  gradient.addColorStop(1, `rgba(${red},${green},${blue},0)`);
  context.fillStyle = gradient;
  context.fillRect(0, 0, 192, 192);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function createStars(scene: THREE.Scene, lowPower: boolean) {
  const count = lowPower ? 520 : 1100;
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  for (let index = 0; index < count; index += 1) {
    const radius = 28 + Math.random() * 85;
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);
    positions[index * 3] = radius * Math.sin(phi) * Math.cos(theta);
    positions[index * 3 + 1] = radius * Math.cos(phi);
    positions[index * 3 + 2] = radius * Math.sin(phi) * Math.sin(theta);
    const tint = Math.random();
    colors[index * 3] = tint > 0.88 ? 0.62 : 0.9;
    colors[index * 3 + 1] = tint > 0.88 ? 0.79 : 0.94;
    colors[index * 3 + 2] = 1;
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  const material = new THREE.PointsMaterial({ size: lowPower ? 0.1 : 0.075, vertexColors: true, transparent: true, opacity: 0.82, sizeAttenuation: true });
  const stars = new THREE.Points(geometry, material);
  scene.add(stars);
  return stars;
}

function createStar(scene: THREE.Scene, photosphere: THREE.Texture, temperatureK: number, large = false, radiusScale = 1) {
  const warm = temperatureK < 5200;
  const color = warm ? 0xffa83d : temperatureK > 6800 ? 0x9fc9ff : temperatureK >= 6000 ? 0xffdf9d : 0xffbc56;
  const group = new THREE.Group();
  const stellarRadius = (large ? 1.55 : 0.42) * radiusScale;
  photosphere.wrapS = THREE.RepeatWrapping;
  const granulation={value:0};
  group.userData.granulation=granulation;
  const star = new THREE.Mesh(
    new THREE.SphereGeometry(stellarRadius, large ? 72 : 36, large ? 56 : 36),
    new THREE.ShaderMaterial({
      uniforms:{surface:{value:photosphere},hue:{value:new THREE.Color(color)},granulation},
      vertexShader:`
        varying vec2 tex; varying vec3 n; varying vec3 eye;
        void main(){tex=uv; n=normalMatrix*normal;vec4 p=modelViewMatrix*vec4(position,1.);eye=-p.xyz;gl_Position=projectionMatrix*p;}`,
      fragmentShader:`
        varying vec2 tex; varying vec3 n; varying vec3 eye;uniform sampler2D surface;uniform vec3 hue;uniform float granulation;
        void main(){
          float mu=max(0.,dot(normalize(n),normalize(eye)));
          vec2 uv=tex+vec2(granulation*.00072*sin(3.14159*tex.y),0.);
          float a=texture2D(surface,uv).g;
          float b=texture2D(surface,vec2(tex.x*3.-granulation*.0016,tex.y)).g;
          float cell=texture2D(surface,vec2(tex.x*9.,tex.y)).g;
          float heat=clamp(.61*a+.29*b+.14*cell,.0,1.);
          float limb=.38+.68*sqrt(mu);
          vec3 hot=mix(hue*.26,hue*1.24,smoothstep(.15,.76,heat));
          hot=mix(hot,vec3(1.,.98,.93),smoothstep(.55,.92,heat)*.93);
          gl_FragColor=vec4(hot*limb,1.);
          #include <colorspace_fragment>
        }`
    }),
  );
  // Distinct starting meridians prevent binary companions sharing the same spots.
  star.rotation.set(.12*Math.sin(temperatureK),temperatureK*.0031,.17*Math.cos(temperatureK));
  group.add(star);
  const glowTexture = createGlowTexture(color);
  if (glowTexture) {
    const flare = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture, color, transparent: true, opacity: large ? .62 : .5, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
    flare.scale.setScalar(stellarRadius * (large ? 6.8 : 7.8));
    flare.userData.ownedTexture = glowTexture;
    group.add(flare);
  }
  const light = new THREE.PointLight(color, large ? 75 : 42, large ? 55 : 32, 1.2);
  group.add(light);
  scene.add(group);
  return group;
}

function createBinaryOrbitPath(scene: THREE.Scene, radius: number, lowPower: boolean) {
  const segments = lowPower ? 48 : 72;
  const path = new THREE.LineLoop(
    new THREE.BufferGeometry().setFromPoints(Array.from({ length: segments }, (_, index) => {
      const angle = index / segments * Math.PI * 2;
      return new THREE.Vector3(Math.cos(angle) * radius, 0, Math.sin(angle) * radius * .38);
    })),
    new THREE.LineBasicMaterial({ color: 0xd99543, transparent: true, opacity: .28 }),
  );
  scene.add(path);
}

function createFigureEightOrbitPath(scene: THREE.Scene, radius: number, lowPower: boolean) {
  const segments = lowPower ? 72 : 120;
  const path = new THREE.LineLoop(
    new THREE.BufferGeometry().setFromPoints(Array.from({ length: segments }, (_, index) => {
      const phase = index / segments * Math.PI * 2;
      return new THREE.Vector3(Math.sin(phase) * radius, 0, Math.sin(phase) * Math.cos(phase) * radius * .58);
    })),
    new THREE.LineBasicMaterial({ color: 0x78bfd2, transparent: true, opacity: .34 }),
  );
  scene.add(path);
}

function createOrbitalDust(scene: THREE.Scene, radius: number, color: number, lowPower: boolean) {
  const count = lowPower ? 90 : 220;
  const positions = new Float32Array(count * 3);
  for (let index = 0; index < count; index += 1) {
    const phase = index / count * Math.PI * 2;
    const spread = ((index * 37) % 19) / 19 - .5;
    const particleRadius = radius * (1 + spread * .42);
    positions[index * 3] = Math.cos(phase) * particleRadius;
    positions[index * 3 + 1] = Math.sin(index * 2.17) * radius * .045;
    positions[index * 3 + 2] = Math.sin(phase) * particleRadius * .48;
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  const dust = new THREE.Points(geometry, new THREE.PointsMaterial({ color, size: lowPower ? .028 : .038, transparent: true, opacity: .48, depthWrite: false, blending: THREE.AdditiveBlending }));
  scene.add(dust);
  return dust;
}

function createNebulaShell(scene: THREE.Scene, large: boolean, lowPower: boolean) {
  const group = new THREE.Group();
  const radius = large ? 3.2 : 1.12;
  [0x5d8cff, 0x8d5fd3, 0x4fc8d5, 0x9bd7ff].forEach((color,index) => {
    const shell = new THREE.Mesh(new THREE.TorusGeometry(radius * (1 + index * .2), .035 + index * .01, 8, lowPower ? 64 : 112), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: .19 - index * .028, depthWrite: false, blending: THREE.AdditiveBlending }));
    shell.rotation.set(.55 + index * .35,.25 + index * .5,index * .7); group.add(shell);
  });
  const particleCount = lowPower ? 140 : 360;
  const positions = new Float32Array(particleCount * 3);
  const colors = new Float32Array(particleCount * 3);
  const palette = [new THREE.Color(0x6f9dff), new THREE.Color(0xa270e5), new THREE.Color(0x5dd4dc)];
  for (let index = 0; index < particleCount; index += 1) {
    const longitude = index * 2.3999632297;
    const vertical = 1 - 2 * ((index + .5) / particleCount);
    const radial = radius * (1.25 + ((index * 29) % 31) / 34);
    const horizontal = Math.sqrt(Math.max(0, 1 - vertical * vertical));
    positions[index * 3] = Math.cos(longitude) * horizontal * radial;
    positions[index * 3 + 1] = vertical * radial * .42;
    positions[index * 3 + 2] = Math.sin(longitude) * horizontal * radial;
    const tint = palette[index % palette.length];
    colors[index * 3] = tint.r; colors[index * 3 + 1] = tint.g; colors[index * 3 + 2] = tint.b;
  }
  const particleGeometry = new THREE.BufferGeometry();
  particleGeometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  particleGeometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  group.add(new THREE.Points(particleGeometry, new THREE.PointsMaterial({ size: large ? .055 : .026, vertexColors: true, transparent: true, opacity: .55, depthWrite: false, blending: THREE.AdditiveBlending })));
  scene.add(group); return group;
}

function createPulsarFeatures(scene: THREE.Scene, large: boolean, lowPower: boolean) {
  const group = new THREE.Group();
  const length = large ? 8 : 3.2;
  const beamMaterial = new THREE.MeshBasicMaterial({ color: 0xaee5ff, transparent: true, opacity: .3, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending });
  const forwardBeam = new THREE.Mesh(new THREE.CylinderGeometry(.012, .22, length, lowPower ? 12 : 20, 1, true), beamMaterial);
  forwardBeam.position.y = length / 2; group.add(forwardBeam);
  const reverseBeam = forwardBeam.clone(); reverseBeam.position.y = -length / 2; reverseBeam.rotation.z = Math.PI; group.add(reverseBeam);
  [0, 1].forEach((index) => {
    const field = new THREE.Mesh(new THREE.TorusGeometry((large ? 2.3 : .82) * (1 + index * .38), .018, 8, lowPower ? 64 : 96), new THREE.MeshBasicMaterial({ color: index ? 0x967cff : 0x73bfff, transparent: true, opacity: .38 - index * .12, depthWrite: false, blending: THREE.AdditiveBlending }));
    field.rotation.set(1.12 + index * .34, index * .55, index * .28); group.add(field);
  });
  const sparkCount = lowPower ? 42 : 92;
  const sparkPositions = new Float32Array(sparkCount * 3);
  for (let index = 0; index < sparkCount; index += 1) {
    const phase = index / sparkCount * Math.PI * 8;
    const y = (index / (sparkCount - 1) - .5) * length * 1.8;
    const radius = (large ? .2 : .07) * (1 + Math.abs(y) / length);
    sparkPositions[index * 3] = Math.cos(phase) * radius;
    sparkPositions[index * 3 + 1] = y;
    sparkPositions[index * 3 + 2] = Math.sin(phase) * radius;
  }
  const sparkGeometry = new THREE.BufferGeometry(); sparkGeometry.setAttribute("position", new THREE.BufferAttribute(sparkPositions, 3));
  group.add(new THREE.Points(sparkGeometry, new THREE.PointsMaterial({ color: 0xd9f5ff, size: large ? .055 : .025, transparent: true, opacity: .78, depthWrite: false, blending: THREE.AdditiveBlending })));
  group.rotation.z = .72;
  scene.add(group); return group;
}

function createBlackHoleModel(scene: THREE.Scene, large: boolean, lowPower: boolean) {
  const group = new THREE.Group();
  const radius = large ? 1.28 : .34;
  group.add(new THREE.Mesh(new THREE.SphereGeometry(radius,40,40),new THREE.MeshBasicMaterial({ color:0x000000 })));
  const discGroup = new THREE.Group();
  const discColors = [0xffd080, 0xff8a43, 0xe4525a, 0x8740b6];
  discColors.forEach((color, index) => {
    const inner = radius * (1.32 + index * .48);
    const disc = new THREE.Mesh(new THREE.RingGeometry(inner, inner + radius * (.58 - index * .07), lowPower ? 64 : 128), new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide, transparent: true, opacity: .62 - index * .1, depthWrite: false, blending: THREE.AdditiveBlending }));
    disc.userData.baseOpacity = .62 - index * .1; discGroup.add(disc);
  });
  const particleCount = lowPower ? 80 : 190;
  const particlePositions = new Float32Array(particleCount * 3);
  for (let index = 0; index < particleCount; index += 1) {
    const phase = index / particleCount * Math.PI * 2;
    const particleRadius = radius * (1.42 + ((index * 17) % 53) / 25);
    particlePositions[index * 3] = Math.cos(phase) * particleRadius;
    particlePositions[index * 3 + 1] = Math.sin(index * 1.73) * radius * .035;
    particlePositions[index * 3 + 2] = Math.sin(phase) * particleRadius;
  }
  const particleGeometry = new THREE.BufferGeometry(); particleGeometry.setAttribute("position", new THREE.BufferAttribute(particlePositions, 3));
  discGroup.add(new THREE.Points(particleGeometry, new THREE.PointsMaterial({ color: 0xffc36c, size: large ? .055 : .022, transparent: true, opacity: .82, depthWrite: false, blending: THREE.AdditiveBlending })));
  discGroup.rotation.x = 1.28; group.add(discGroup);
  const lens = new THREE.Mesh(new THREE.TorusGeometry(radius * 1.12,.032,12,lowPower ? 64 : 112),new THREE.MeshBasicMaterial({ color:0xd293ff,transparent:true,opacity:.72,depthWrite:false,blending:THREE.AdditiveBlending }));
  lens.rotation.x = .72; group.add(lens);
  const jets = new THREE.Group();
  [-1, 1].forEach((direction) => {
    const jet = new THREE.Mesh(new THREE.ConeGeometry(radius * .18, radius * 4.8, lowPower ? 12 : 20, 1, true), new THREE.MeshBasicMaterial({ color: 0x9d76ff, transparent: true, opacity: .12, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }));
    jet.position.y = direction * radius * 2.55; if (direction < 0) jet.rotation.z = Math.PI; jets.add(jet);
  });
  jets.rotation.z = -.22; group.add(jets);
  group.userData.accretionDisc = discGroup; group.userData.lens = lens; group.userData.jets = jets;
  group.add(new THREE.PointLight(0xb469ff,large ? 38 : 20,large ? 28 : 14,1.4)); scene.add(group); return group;
}

export default function CelestialExplorer3D({ system, initialPlanetId, ownerLabel, registryCode, presentation = "fullscreen", initialView = "planet", onClose, onSelectedPlanetChange, onViewChange, selectionPanelId }: Props) {
  const mountRef = useRef<HTMLDivElement>(null);
  const list=useRef<HTMLDivElement>(null);
  const reframe=useRef<((zoom:number)=>void)|null>(null);
  const speedRef = useRef(1);
  const modelClock = useRef({id:"",days:0});
  const pausedRef = useRef(false);
  const [view, setView] = useState<ExplorerViewMode>(initialView);
  const [selectedId, setSelectedId] = useState(initialPlanetId);
  const [speed, setSpeed] = useState(1);
  const [paused, setPaused] = useState(false);
  const [showHabitable, setShowHabitable] = useState(true);
  const [webglError, setWebglError] = useState(false);
  const [modelReady, setModelReady] = useState(false);
  const systemMeshesRef = useRef(new Map<string, THREE.Mesh>());
  const systemOrbitsRef = useRef(new Map<string, THREE.LineLoop>());
  const habitableZoneRef = useRef<THREE.Mesh | null>(null);
  const embedded = presentation === "embedded";
  const [visible,setVisible]=useState(!embedded);
  useEffect(()=>{
    if(!embedded || !mountRef.current)return;
    const lazy=new IntersectionObserver(([entry])=>{
      if(entry.isIntersecting){setVisible(true);lazy.disconnect();}
    },{rootMargin:"240px"});
    lazy.observe(mountRef.current);
    return ()=>lazy.disconnect();
  },[embedded]);
  useEffect(()=>{
    const row=list.current;
    const current=row?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if(row && current)row.scrollTo({left:current.offsetLeft-(row.clientWidth-current.offsetWidth)/2,behavior:"instant"});
  },[view,selectedId]);

  const selected = useMemo(() => system.planets.find((planet) => planet.id === selectedId) ?? system.planets[0], [selectedId, system]);
  const isBinarySystem = system.id === "SYS-NX-BIN-021" || /binary/i.test(system.classification);
  const isWhiteDwarfSystem = system.id === "SYS-NX-WD-031" || /white dwarf/i.test(system.classification);
  const isRedGiantSystem = system.id === "SYS-NX-RG-044" || /red giant/i.test(system.classification);
  const isTripleSystem = system.id === "SYS-NX-TRI-052" || /three-star|triple-star/i.test(system.classification);
  const isBlueGiantSystem = system.id === "SYS-NX-BG-061" || /blue supergiant/i.test(system.classification);
  const isPulsarSystem = system.id === "SYS-NX-PSR-067" || /pulsar|neutron-star/i.test(system.classification);
  const isBlackHoleSystem = system.id === "SYS-NX-BH-073" || /black hole/i.test(system.classification);
  const isDoublePlanetSystem = system.id === "SYS-NX-DP-081" || /double-planet/i.test(system.classification);
  const isLilySystem = system.id === "SYS-LC-2026" || system.designation === "NOCTUA-LILY-0724";
  useEffect(() => {
    if (selected) onSelectedPlanetChange?.(selected);
  }, [onSelectedPlanetChange, selected]);
  useEffect(() => {
    onViewChange?.(view);
  }, [onViewChange, view]);
  useEffect(() => { speedRef.current = speed; }, [speed]);
  useEffect(() => { pausedRef.current = paused; }, [paused]);
  useEffect(() => {
    systemMeshesRef.current.forEach((mesh, planetId) => {
      const active = planetId === selectedId;
      mesh.scale.setScalar(active ? 1.24 : 1);
      const halo = mesh.userData.visualHalo as THREE.Mesh | undefined;
      if (halo?.material instanceof THREE.MeshBasicMaterial) halo.material.opacity = active ? .16 : .04;
      const orbit = systemOrbitsRef.current.get(planetId);
      if (orbit?.material instanceof THREE.LineBasicMaterial) {
        orbit.material.color.set(active ? 0xffc778 : 0x49616d);
        orbit.material.opacity = active ? .74 : .28;
      }
    });
  }, [selectedId]);

  useEffect(() => {
    if (habitableZoneRef.current) habitableZoneRef.current.visible = showHabitable;
  }, [showHabitable]);

  useEffect(() => {
    if (embedded || !onClose) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => { document.body.style.overflow = previousOverflow; window.removeEventListener("keydown", onKey); };
  }, [embedded, onClose]);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount || !selected || !visible) return;
    setWebglError(false);
    setModelReady(false);
    systemMeshesRef.current.clear();
    systemOrbitsRef.current.clear();
    habitableZoneRef.current = null;
    const compact = window.matchMedia("(max-width: 720px)").matches;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if(reduceMotion && !pausedRef.current) {pausedRef.current=true;setPaused(true);}
    const memory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 8;
    const lowPower = compact || navigator.hardwareConcurrency <= 4 || memory <= 4;
    const binarySystem = isBinarySystem || isBlackHoleSystem;
    const tripleSystem = isTripleSystem;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: !lowPower, alpha: true, powerPreference: "high-performance" });
    } catch {
      queueMicrotask(() => setWebglError(true));
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, lowPower ? 1.55 : 1.8));
    renderer.setSize(mount.clientWidth, mount.clientHeight);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    mount.replaceChildren(renderer.domElement);
    const onContextLost = (event: Event) => { event.preventDefault(); setModelReady(false); setWebglError(true); };
    const onContextRestored = () => { setWebglError(false); setModelReady(true); };
    renderer.domElement.addEventListener("webglcontextlost", onContextLost);
    renderer.domElement.addEventListener("webglcontextrestored", onContextRestored);

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x02070c, view === "system" ? 0.011 : 0.018);
    const camera = new THREE.PerspectiveCamera(42, mount.clientWidth / mount.clientHeight, 0.05, 180);
    const stars = createStars(scene, lowPower);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.055;
    controls.enablePan = false;
    controls.zoomToCursor = false;
    controls.rotateSpeed = 0.48;
    controls.zoomSpeed = 0.72;
    renderer.domElement.style.touchAction = embedded ? "pan-y" : "none";

    const ambient = new THREE.AmbientLight(0x5f7690, 0.42);
    scene.add(ambient);

    let animationFrame = 0;
    let firstFrame = true;
    if(modelClock.current.id!==system.id) {
      modelClock.current={id:system.id,days:(Date.now()-Date.parse(system.epochAt))/86400000};
    }
    const clock=modelClock.current;

    const planetObjects: { data: ExplorerPlanet; mesh: THREE.Mesh; radius: number; semiMinor: number; eccentricity: number }[] = [];
    let featured: THREE.Mesh | undefined;
    let starGroup: THREE.Group | undefined;
    let companionStarGroup: THREE.Group | undefined;
    let tertiaryStarGroup: THREE.Group | undefined;
    let nebulaGroup: THREE.Group | undefined;
    let pulsarFeatureGroup: THREE.Group | undefined;
    let orbitalDust: THREE.Points | undefined;
    let mutualOrbitGroup: THREE.Group | undefined;
    let doublePlanetBridge: THREE.Line | undefined;
    const manager=new THREE.LoadingManager();
    let alive=true, pending=false, failed=false;
    const fallback=()=>{
      if(alive){failed=true;setWebglError(true);}
    };
    manager.onStart=()=>{pending=true};
    manager.onLoad=()=>{pending=false};
    manager.onError=fallback;
    renderer.debug.onShaderError=fallback;
    const photosphere=view==="planet"?null:new THREE.TextureLoader(manager).load(atlasPath+"sun.jpg");
    const worlds=worldBuilder(view==="planet",lowPower,binarySystem||tripleSystem,tripleSystem,manager);
    const timeout=window.setTimeout(()=>{if(pending)fallback()},15000);

    if (view === "planet") {
      camera.position.set(0, 0.12, compact ? 6.4 : 5.15);
      controls.minDistance = 2.7;
      controls.maxDistance = 10;
      featured=worlds.create(selected,1.62);
      scene.add(featured);
    }

    if (view === "system") {
      camera.position.set(compact ? 0 : 1.5, compact ? 10.1 : embedded ? 8.8 : 8.2, compact ? 12.6 : embedded ? 11.5 : 10.7);
      controls.target.set(embedded && !compact ? -1.15 : 0, 0, 0);
      controls.minDistance = 5;
      controls.maxDistance = 28;
      controls.maxPolarAngle = Math.PI * 0.76;
      starGroup = isBlackHoleSystem ? createBlackHoleModel(scene, false, lowPower) : createStar(scene, photosphere!, system.temperatureK, false, isPulsarSystem ? .2 : isWhiteDwarfSystem ? .44 : isBlueGiantSystem ? 1.75 : isRedGiantSystem ? 1.7 : 1);
      if (isBlueGiantSystem) nebulaGroup = createNebulaShell(scene, false, lowPower);
      if (isPulsarSystem) pulsarFeatureGroup = createPulsarFeatures(scene, false, lowPower);
      if (isBlueGiantSystem || isPulsarSystem || isBlackHoleSystem || isDoublePlanetSystem || isLilySystem) {
        orbitalDust = createOrbitalDust(scene, isBlueGiantSystem ? 4.2 : isBlackHoleSystem ? 2.35 : isLilySystem ? 5.15 : 3.1, isBlackHoleSystem ? 0xff9857 : isLilySystem ? 0xe8b7c1 : isDoublePlanetSystem ? 0x76e1ca : 0x78bfff, lowPower);
      }
      if (binarySystem) {
        companionStarGroup = createStar(scene, photosphere!, isBlackHoleSystem ? 4650 : Math.max(3900, system.temperatureK - 1250), false, .76);
        createBinaryOrbitPath(scene, .42, lowPower);
        createBinaryOrbitPath(scene, .62, lowPower);
      }
      if (tripleSystem) {
        companionStarGroup = createStar(scene, photosphere!, Math.max(4100, system.temperatureK - 900), false, .82);
        tertiaryStarGroup = createStar(scene, photosphere!, Math.max(3900, system.temperatureK - 1550), false, .64);
        createFigureEightOrbitPath(scene, 1.18, lowPower);
      }
      const innerAu = Math.sqrt(Math.max(system.luminosity, 0.05) / 1.1);
      const outerAu = Math.sqrt(Math.max(system.luminosity, 0.05) / 0.53);
      const inner = orbitRadius(innerAu);
      const outer = orbitRadius(outerAu);
      const zone = new THREE.Mesh(
        new THREE.RingGeometry(inner, outer, lowPower ? 64 : 96),
        new THREE.MeshBasicMaterial({ color: isLilySystem ? 0x73d7cf : 0x4fd7af, side: THREE.DoubleSide, transparent: true, opacity: isLilySystem ? 0.07 : 0.095, depthWrite: false, blending: THREE.AdditiveBlending }),
      );
      zone.rotation.x = -Math.PI / 2;
      zone.visible = showHabitable;
      scene.add(zone);
      habitableZoneRef.current = zone;
      system.planets.forEach((planet, planetIndex) => {
        const reference = isDoublePlanetSystem && planetIndex<2 ? system.planets[0] : planet;
        const radius = orbitRadius(reference.semiMajorAu);
        const eccentricity = eccentricityFor(reference);
        const semiMinor = radius * Math.sqrt(1 - eccentricity * eccentricity);
        const segments = lowPower ? 72 : 128;
        const path = new THREE.LineLoop(
          new THREE.BufferGeometry().setFromPoints(Array.from({ length: segments }, (_, index) => {
            const angle = index / segments * Math.PI * 2;
            return new THREE.Vector3(radius * (Math.cos(angle) - eccentricity), 0, Math.sin(angle) * semiMinor);
          })),
          new THREE.LineBasicMaterial({ color: planet.id === selectedId ? 0xffbf68 : 0x49616d, transparent: true, opacity: planet.id === selectedId ? 0.7 : 0.34 }),
        );
        scene.add(path);
        systemOrbitsRef.current.set(planet.id, path);
        const bodySize = isDoublePlanetSystem && planetIndex<2 ? .211 : Math.min(.276 + Math.sqrt(planet.radiusEarth) * .065,.57);
        const mesh=worlds.create(planet,bodySize);
        mesh.userData.planetId = planet.id;
        mesh.userData.rotationSpeed = .08 + ((planetIndex * 17) % 9) * .008;
        const halo = new THREE.Mesh(
          new THREE.SphereGeometry(bodySize * 1.3, lowPower ? 12 : 18, lowPower ? 12 : 18),
          new THREE.MeshBasicMaterial({ color: planet.orbitColor, transparent: true, opacity: planet.id === selectedId ? .12 : .045, side: THREE.BackSide, depthWrite: false, blending: THREE.AdditiveBlending }),
        );
        halo.userData.baseScale = 1; mesh.userData.visualHalo = halo; mesh.add(halo);
        const isLilyOcean = isLilySystem && planet.id.endsWith("-C");
        const isLilyGiant = isLilySystem && planet.id.endsWith("-D");
        if (isLilyOcean) halo.material.color.set(0xbceeff);
        if (isLilyGiant) {
          const moonGroup = new THREE.Group();
          [1.18, 1.48, 1.78].forEach((moonScale, moonIndex) => {
            const moon = new THREE.Mesh(new THREE.SphereGeometry(bodySize * (.075 + moonIndex * .012), 10, 10), new THREE.MeshBasicMaterial({ color: moonIndex === 1 ? 0xd9e8ed : 0xb9a9c8 }));
            moon.position.set(bodySize * moonScale, 0, moonIndex * bodySize * .12);
            moonGroup.add(moon);
          });
          moonGroup.rotation.x = .12;
          mesh.userData.moonGroup = moonGroup;
          mesh.add(moonGroup);
        }
        if (planet.id === selectedId) mesh.scale.setScalar(1.24);
        scene.add(mesh);
        systemMeshesRef.current.set(planet.id, mesh);
        planetObjects.push({ data: planet, mesh, radius, semiMinor, eccentricity });
      });
      if (isDoublePlanetSystem && system.planets.length >= 2) {
        mutualOrbitGroup = new THREE.Group();
        const loop = new THREE.LineLoop(
          new THREE.BufferGeometry().setFromPoints(Array.from({ length: lowPower ? 48 : 80 }, (_, index) => {
            const phase = index / (lowPower ? 48 : 80) * Math.PI * 2;
            return new THREE.Vector3(Math.cos(phase) * .34, 0, Math.sin(phase) * .34);
          })),
          new THREE.LineBasicMaterial({ color: 0x79e4c9, transparent: true, opacity: .52, blending: THREE.AdditiveBlending }),
        );
        mutualOrbitGroup.add(loop); scene.add(mutualOrbitGroup);
        const bridgeGeometry = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]);
        doublePlanetBridge = new THREE.Line(bridgeGeometry, new THREE.LineBasicMaterial({ color: 0xb7fff0, transparent: true, opacity: .38, blending: THREE.AdditiveBlending }));
        scene.add(doublePlanetBridge);
      }
    }

    if (view === "star") {
      camera.position.set(0, 0.1, compact ? 7.2 : 6.1);
      controls.minDistance = 3.8;
      controls.maxDistance = 13;
      starGroup = isBlackHoleSystem ? createBlackHoleModel(scene, true, lowPower) : createStar(scene, photosphere!, system.temperatureK, true, isPulsarSystem ? .34 : isWhiteDwarfSystem ? .62 : isBlueGiantSystem ? 1.35 : isRedGiantSystem ? 1.28 : 1);
      if (isBlueGiantSystem) nebulaGroup = createNebulaShell(scene, true, lowPower);
      if (isPulsarSystem) pulsarFeatureGroup = createPulsarFeatures(scene, true, lowPower);
      if (isBlueGiantSystem || isPulsarSystem || isBlackHoleSystem) orbitalDust = createOrbitalDust(scene, isBlueGiantSystem ? 5.1 : isBlackHoleSystem ? 3.85 : 3.2, isBlackHoleSystem ? 0xff9c5b : 0x83caff, lowPower);
      if (binarySystem) {
        companionStarGroup = createStar(scene, photosphere!, isBlackHoleSystem ? 4650 : Math.max(3900, system.temperatureK - 1250), true, .76);
        createBinaryOrbitPath(scene, 1.32, lowPower);
        createBinaryOrbitPath(scene, 1.92, lowPower);
      }
      if (tripleSystem) {
        companionStarGroup = createStar(scene, photosphere!, Math.max(4100, system.temperatureK - 900), true, .78);
        tertiaryStarGroup = createStar(scene, photosphere!, Math.max(3900, system.temperatureK - 1550), true, .58);
        createFigureEightOrbitPath(scene, 3.05, lowPower);
      }

    }

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    const onClick = (event: MouseEvent) => {
      if (view !== "system") return;
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hit = raycaster.intersectObjects(planetObjects.map((item) => item.mesh), false)[0];
      const id = hit?.object.userData.planetId as string | undefined;
      if (id) {setSelectedId(id);if(embedded)setView("planet");}
    };
    renderer.domElement.addEventListener("click", onClick);

    const frameModel = () => {
      const aspect=Math.max(.1,camera.aspect);
      const ring=planetProfile(selected).ringWidth;
      const extent = view==="system" ? Math.max(...system.planets.map(p=>orbitRadius(p.semiMajorAu)*(1+(p.eccentricity??0))))+.42 :
        view==="star" ? tripleSystem ? 4.7 : binarySystem ? 3.8 : isBlueGiantSystem || isRedGiantSystem ? 2.68 : 2.04 :
        ring ? 1.62*(1.2+ring)*1.08 : 1.88;
      const widthFactor = view==="system" ? 1.36 : view==="star" && (tripleSystem || binarySystem) ? 1.56 :
        view==="planet" && ring ? extent/1.94 : 1;
      const distance = Math.hypot(extent / (.38*Math.min(aspect,widthFactor)),extent);
      controls.target.set(0,0,0);
      controls.maxDistance=Math.max(controls.maxDistance,distance*1.6);
      camera.position.setLength(distance);
    };
    frameModel();
    const defaultDirection=camera.position.clone().normalize();
    reframe.current=(zoom)=>{
      if(!zoom){
        camera.position.copy(defaultDirection);
        frameModel();
      }else camera.position.setLength(THREE.MathUtils.clamp(camera.position.length()*zoom,controls.minDistance,controls.maxDistance));
      controls.update();
    };
    const onResize = () => {
      if (!mount.clientWidth || !mount.clientHeight) return;
      const ratio=mount.clientWidth/mount.clientHeight;
      if(Math.abs(ratio-camera.aspect)>.05){camera.aspect=ratio;frameModel();}
      camera.aspect=ratio;
      camera.updateProjectionMatrix();
      renderer.setSize(mount.clientWidth, mount.clientHeight);
    };
    const observer = new ResizeObserver(onResize);
    observer.observe(mount);
    let sceneVisible = true;
    const visibilityObserver = new IntersectionObserver(([entry]) => { sceneVisible = entry.isIntersecting; }, { rootMargin: "180px" });
    visibilityObserver.observe(mount);

    let previousFrameAt = 0;
    const targetFrameMs = lowPower ? 1000 / 30 : 1000 / 50;
    const animate = (frameAt = 0) => {
      animationFrame = requestAnimationFrame(animate);
      if(failed){cancelAnimationFrame(animationFrame);return;}
      if (pending || !sceneVisible || document.hidden || frameAt - previousFrameAt < targetFrameMs) return;
      const delta = Math.min((frameAt-previousFrameAt)/1000,0.05);
      previousFrameAt = frameAt;
      const autoMotion = !pausedRef.current;
      if (autoMotion && view!=="planet") clock.days += delta * PREVIEW_DAYS_PER_SECOND * speedRef.current;
      const simulationDays=clock.days;
      if (autoMotion) stars.rotation.y += delta * 0.002;
      if (autoMotion) worlds.advance(delta);
      if (autoMotion && featured) featured.rotation.y += delta*.039;

      if (autoMotion) {
        for(const star of [starGroup,companionStarGroup,tertiaryStarGroup]){
          if(star?.userData.granulation) star.userData.granulation.value+=delta;
        }
        if(starGroup) starGroup.rotation.y+=delta*.029;
      }
      if (autoMotion && companionStarGroup) companionStarGroup.rotation.y -= delta * 0.028;
      if (autoMotion && nebulaGroup) { nebulaGroup.rotation.y += delta * .011; nebulaGroup.rotation.z -= delta * .004; nebulaGroup.scale.setScalar(1 + Math.sin(frameAt * .00035) * .025); }
      if (autoMotion && pulsarFeatureGroup) { pulsarFeatureGroup.rotation.z += delta * 2.4; pulsarFeatureGroup.rotation.y = Math.sin(frameAt * .0012) * .12; }
      if (autoMotion && orbitalDust) { orbitalDust.rotation.y += delta * (isBlackHoleSystem ? .22 : isLilySystem ? .014 : .028); orbitalDust.rotation.z += delta * .004; }
      if (autoMotion && isBlackHoleSystem && starGroup) {
        const accretionDisc = starGroup.userData.accretionDisc as THREE.Group | undefined;
        const lens = starGroup.userData.lens as THREE.Mesh | undefined;
        const jets = starGroup.userData.jets as THREE.Group | undefined;
        if (accretionDisc) {
          accretionDisc.rotation.z += delta * .32;
          accretionDisc.children.forEach((child, index) => {
            if (child instanceof THREE.Mesh && child.material instanceof THREE.MeshBasicMaterial) child.material.opacity = Number(child.userData.baseOpacity ?? .4) * (.88 + Math.sin(frameAt * .0014 + index) * .12);
          });
        }
        if (lens) lens.rotation.y += delta * .13;
        if (jets) jets.scale.y = 1 + Math.sin(frameAt * .002) * .07;
      }
      if (tripleSystem && starGroup && companionStarGroup && tertiaryStarGroup) {
        const choreographyPhase = simulationDays / 18.6 * Math.PI * 2;
        const choreographyRadius = view === "star" ? 3.05 : 1.18;
        const placeOnFigureEight = (group: THREE.Group, phaseOffset: number) => { const phase = choreographyPhase + phaseOffset; group.position.set(Math.sin(phase) * choreographyRadius, 0, Math.sin(phase) * Math.cos(phase) * choreographyRadius * .58); };
        placeOnFigureEight(starGroup, 0);
        placeOnFigureEight(companionStarGroup, Math.PI * 2 / 3);
        placeOnFigureEight(tertiaryStarGroup, Math.PI * 4 / 3);
        if (autoMotion) tertiaryStarGroup.rotation.y += delta * .023;
      } else if (starGroup && companionStarGroup) {
        const pairAngle = simulationDays / 9.4 * Math.PI * 2;
        const primarySeparation = view === "star" ? 1.32 : .42;
        const companionSeparation = view === "star" ? 1.92 : .62;
        starGroup.position.set(Math.cos(pairAngle) * -primarySeparation, 0, Math.sin(pairAngle) * -primarySeparation * .38);
        companionStarGroup.position.set(Math.cos(pairAngle) * companionSeparation, 0, Math.sin(pairAngle) * companionSeparation * .38);
      }
      if (view === "system") {
        if(tertiaryStarGroup) worlds.third.copy(tertiaryStarGroup.position);
        if(starGroup) worlds.source.copy(starGroup.position);
        if(companionStarGroup) worlds.secondary.copy(companionStarGroup.position);
        let doubleBarycentre: THREE.Vector3 | undefined;
        planetObjects.forEach(({ data, mesh, radius, semiMinor, eccentricity }, index) => {
          const shared = isDoublePlanetSystem && index < 2;
          const eccentricAnomaly = orbitalPhase(shared ? system.planets[0] : data, simulationDays);
          if (shared) {
            const mutualAngle = (simulationDays / 6.4) * Math.PI * 2 + index * Math.PI;
            doubleBarycentre = new THREE.Vector3(radius * (Math.cos(eccentricAnomaly) - eccentricity), 0, Math.sin(eccentricAnomaly) * semiMinor);
            mesh.position.set(doubleBarycentre.x + Math.cos(mutualAngle) * .34, 0, doubleBarycentre.z + Math.sin(mutualAngle) * .34);
          } else mesh.position.set(radius * (Math.cos(eccentricAnomaly) - eccentricity), 0, Math.sin(eccentricAnomaly) * semiMinor);
          if (autoMotion) mesh.rotation.y += delta * Number(mesh.userData.rotationSpeed ?? .18);
          const moonGroup = mesh.userData.moonGroup as THREE.Group | undefined;
          if (autoMotion && moonGroup) moonGroup.rotation.y += delta * .28;
          const visualHalo = mesh.userData.visualHalo as THREE.Mesh | undefined;
          if (visualHalo) visualHalo.scale.setScalar(autoMotion ? 1 + Math.sin(frameAt * .002 + index) * .08 : 1);
        });
        if (mutualOrbitGroup && doubleBarycentre) { mutualOrbitGroup.position.copy(doubleBarycentre); if (autoMotion) mutualOrbitGroup.rotation.y += delta * .12; }
        if (doublePlanetBridge && planetObjects.length >= 2) {
          const positionAttribute = doublePlanetBridge.geometry.getAttribute("position") as THREE.BufferAttribute;
          positionAttribute.setXYZ(0, planetObjects[0].mesh.position.x, planetObjects[0].mesh.position.y, planetObjects[0].mesh.position.z);
          positionAttribute.setXYZ(1, planetObjects[1].mesh.position.x, planetObjects[1].mesh.position.y, planetObjects[1].mesh.position.z);
          positionAttribute.needsUpdate = true;
        }
      }
      controls.update();
      renderer.render(scene, camera);
      if (firstFrame && !failed) { firstFrame = false; setModelReady(true); }
    };
    animate();

    return () => {
      alive=false;
      window.clearTimeout(timeout);
      cancelAnimationFrame(animationFrame);
      observer.disconnect();
      visibilityObserver.disconnect();
      renderer.domElement.removeEventListener("click", onClick);
      renderer.domElement.removeEventListener("webglcontextlost", onContextLost);
      renderer.domElement.removeEventListener("webglcontextrestored", onContextRestored);
      reframe.current=null;
      controls.dispose();

      scene.traverse((object) => {
        if (object instanceof THREE.Mesh || object instanceof THREE.Line || object instanceof THREE.Points || object instanceof THREE.Sprite) {
          object.userData.ownedTexture?.dispose();
          object.geometry?.dispose();
          const materials = Array.isArray(object.material) ? object.material : [object.material];
          materials.forEach((material) => {
            if (!material) return;
            if ("map" in material && material.map instanceof THREE.Texture) material.map.dispose();
            material.dispose();
          });
        }
      });
      systemMeshesRef.current.clear();
      systemOrbitsRef.current.clear();
      habitableZoneRef.current = null;
      photosphere?.dispose();
      worlds.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      renderer.domElement.remove();
    };
  }, [embedded, visible, system, view, view === 'planet' ? selectedId : null]);

  if (!selected) return null;
  const ownerName = ownerLabel ?? selected.displayName;

  return (
    <section className={`celestial-explorer${embedded ? " celestial-explorer--embedded" : ""}`} data-view={view} role={embedded ? "region" : "dialog"} aria-modal={embedded ? undefined : true} aria-label={`${system.designation} 3D celestial explorer`}>
      <div className="explorer-webgl">
        <div className="sky-mount" style={{visibility:webglError?"hidden":"visible"}} ref={mountRef} />
        {webglError && <div className="static-world">
          <img src={atlasPath+(view==="star"?"sun-mini.webp":planetProfile(selected).kind+"-preview.webp")} alt={view==="star" ? "Stellar illustration" : selected.code+" surface illustration"}/>
          <span>Static preview · 3D unavailable</span>
        </div>}
        {modelReady && !webglError && <div className="model-zoom">
          <button title="Zoom in" aria-label="Zoom in" onClick={()=>reframe.current?.(.8)}>+</button>
          <button title="Zoom out" aria-label="Zoom out" onClick={()=>reframe.current?.(1.25)}>−</button>
          <button title="Reset view" aria-label="Reset view" onClick={()=>reframe.current?.(0)}>⟲</button>
        </div>}
      </div>
      {!modelReady && !webglError && <div className="explorer-model-loading"><span>N</span><b>LOADING 3D MODEL…</b></div>}
      <header className="explorer-header">
        <a className="explorer-brand" href={embedded ? "/" : "#top"} onClick={embedded ? undefined : (event) => { event.preventDefault(); onClose?.(); }}><span>N</span><b>NOCTUA</b></a>
        <nav aria-label="3D viewing mode">
          {(["planet", "system", "star"] as ExplorerViewMode[]).map((mode) => <button key={mode} type="button" className={view === mode ? "active" : ""} aria-pressed={view === mode} aria-controls={selectionPanelId} onClick={() => setView(mode)}>{mode === "planet" ? "PLANET" : mode === "system" ? "SYSTEM" : "STAR"}</button>)}
        </nav>
        {!embedded && onClose && <button className="explorer-close" onClick={onClose} aria-label="Close the 3D explorer">CLOSE ×</button>}
      </header>

      <aside className="explorer-info">
        <p>{ownerLabel ? "PRIVATE REGISTERED SYSTEM" : "MODEL CANDIDATE / INTERACTIVE 3D"}</p>
        {ownerLabel && <span className="explorer-owner">HOLDER’S PRIVATE NAME · {ownerLabel}</span>}
        <h1>{view === "planet" ? (ownerName ?? selected.code) : (system.displayName ?? system.designation)}</h1>
        <div className="explorer-subtitle"><span>{view === "planet" ? selected.type : system.classification}</span><i /> <span>{system.distancePc.toFixed(1)} pc</span></div>
        <code className="explorer-model-code">{view === "planet" ? `${system.id} / ${system.designation} / ${selected.id} / ${selected.code}` : `${system.id} / ${system.designation}`}</code>
        {isBinarySystem && view !== "planet" && <span className="explorer-binary-note">MUTUAL BARYCENTRIC ORBIT · 9.4-DAY STELLAR PERIOD</span>}
        {isTripleSystem && view !== "planet" && <span className="explorer-binary-note triple">THREE-BODY FIGURE-EIGHT CHOREOGRAPHY · SCHEMATIC MODEL</span>}
        {isWhiteDwarfSystem && view !== "planet" && <span className="explorer-stellar-note white-dwarf">WHITE DWARF · HOT COMPACT STELLAR REMNANT</span>}
        {isRedGiantSystem && view !== "planet" && <span className="explorer-stellar-note red-giant">RED GIANT · EXPANDED EVOLVED STAR</span>}
        {isBlueGiantSystem && view !== "planet" && <span className="explorer-stellar-note blue-giant">BLUE SUPERGIANT · IONISED WIND NEBULA</span>}
        {isPulsarSystem && view !== "planet" && <span className="explorer-stellar-note pulsar">PULSAR · ROTATING LIGHTHOUSE BEAMS</span>}
        {isBlackHoleSystem && view !== "planet" && <span className="explorer-stellar-note black-hole">BLACK HOLE BINARY · ACCRETION DISC MODEL</span>}
        {isDoublePlanetSystem && view === "system" && <span className="explorer-stellar-note double-planet">DOUBLE PLANET · 6.4-DAY MUTUAL ORBIT</span>}
        {view === "planet" ? <>
          <div className="explorer-metrics"><div><small>MASS</small><b>{selected.massEarth.toFixed(2)} M⊕</b></div><div><small>RADIUS</small><b>{selected.radiusEarth.toFixed(2)} R⊕</b></div><div><small>TEMPERATURE</small><b>{selected.equilibriumTemp} K</b></div><div><small>ASTROBIOLOGY</small><b>{selected.bioScore}%</b></div></div>
          <p className="explorer-description">{selected.atmosphere} · {selected.state}. {selected.bioPrediction}</p>
          <p className="explorer-life-speculation"><b>SPECULATIVE LIFE MORPHOLOGY</b>{selected.lifeSpeculation ?? "No complex morphology is favoured by the current model. Any creature analogy is imaginative visualisation, not observational evidence."}</p>
        </> : <p className="explorer-description">{view === "system" ? `Orbital simulation of ${system.planets.length} candidate planets. At 1×, one second represents 0.45 days.` : `Surface temperature approximately ${system.temperatureK.toLocaleString()} K, with ${system.luminosity.toFixed(2)} times the Sun’s luminosity.`}</p>}
        {registryCode && <code className="explorer-registry">PRIVATE SYSTEM REGISTRY {registryCode}</code>}
      </aside>

      {view !== "star" && <div ref={list} className="explorer-planet-list" role="group" aria-label="Select a candidate planet">{system.planets.map((planet) => <button key={planet.id} type="button" className={selected.id === planet.id ? "active" : ""} aria-pressed={selected.id === planet.id} aria-controls={selectionPanelId} aria-label={`Show information for ${planet.code}`} onClick={() => {setSelectedId(planet.id);if(embedded)setView("planet");}}><i className="world-icon" style={{backgroundImage:`url(${atlasPath}${planetProfile(planet).kind}-preview.webp)`}}/><span><b>{planet.displayName ?? planet.code}</b><small>{planet.id}</small></span></button>)}</div>}

      <div className="explorer-controls">
        <div hidden={webglError}><span>DRAG TO ROTATE</span><span>SCROLL / PINCH TO ZOOM</span><span>{view === "system" ? "SELECT A PLANET" : "FREE OBSERVATION"}</span></div>
        {!webglError && view!=="system" && <div className="explorer-time"><button onClick={()=>setPaused(!paused)}>{paused?"RESUME":"PAUSE"}</button></div>}
        {!webglError && view === "system" && <div className="explorer-time"><button className={showHabitable ? "active" : ""} onClick={() => setShowHabitable((value) => !value)}>HABITABLE ZONE</button>{[0.2, 1, 10, 50].map((value) => <button key={value} className={speed === value ? "active" : ""} onClick={() => { setSpeed(value); setPaused(false); }}>{value}×</button>)}<button className={paused ? "active" : ""} onClick={() => setPaused((value) => !value)}>{paused ? "RESUME" : "PAUSE"}</button></div>}
      </div>
      <div className="explorer-vignette" aria-hidden="true" />
    </section>
  );
}
