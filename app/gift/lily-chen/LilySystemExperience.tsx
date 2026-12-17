"use client";

import { useCallback, useRef, useState, type RefObject } from "react";
import CelestialExplorer3D, { type ExplorerPlanet, type ExplorerSystem, type ExplorerViewMode } from "../../components/CelestialExplorer3D";
import styles from "./lily.module.css";

type MorphologyVariant = "abiotic" | "pelagic" | "cryopelagic" | "cryomicrobial";

type LifeMorphologyModel = {
  variant: MorphologyVariant;
  name: string;
  modelClass: string;
  status: string;
  confidence: string;
  habitat: string;
  energy: string;
  scale: string;
  bodyPlan: string;
  locomotion: string;
  sensing: string;
  integument: string;
  rationale: string;
  limitation: string;
};

const lilySystem: ExplorerSystem = {
  id: "SYS-LC-2026",
  designation: "NOCTUA-LILY-0724",
  displayName: "Lilium Aeternum",
  classification: "F8V pearl-white main-sequence star",
  distancePc: 72.6,
  temperatureK: 6260,
  luminosity: 1.72,
  epochAt: "2026-07-21T00:00:00.000Z",
  planets: [
    {
      id: "PL-LC-2026-B",
      code: "NOCTUA-LILY-0724 b",
      displayName: null,
      type: "Rose-lit mineral terrestrial",
      massEarth: 1.5,
      radiusEarth: 1.12,
      periodDays: 22.8,
      semiMajorAu: 0.163,
      eccentricity: 0.04,
      equilibriumTemp: 720,
      epochAngleDeg: 31,
      orbitColor: "#d87a78",
      composition: [
        { label: "Silicates", value: 57, color: "#c98b72" },
        { label: "Iron-nickel core", value: 36, color: "#a7aaad" },
        { label: "Other", value: 7, color: "#7b6b78" },
      ],
      atmosphere: "Thin sodium and mineral-vapour exosphere candidate",
      state: "Tidally influenced · rose-lit volcanic plains",
      bioScore: 1,
      bioPrediction: "Surface temperatures are too high for known life.",
      lifeSpeculation: "The model favours a sterile mineral surface shaped by heat, volcanism and tidal stress.",
    },
    {
      id: "PL-LC-2026-C",
      code: "NOCTUA-LILY-0724 c",
      displayName: null,
      type: "Pearlescent ocean super-Earth",
      massEarth: 2.6,
      radiusEarth: 1.38,
      periodDays: 537.4,
      semiMajorAu: 1.34,
      eccentricity: 0.05,
      equilibriumTemp: 280,
      epochAngleDeg: 142,
      orbitColor: "#63b9cf",
      composition: [
        { label: "Water / ice", value: 43, color: "#6ec2d8" },
        { label: "Silicates", value: 39, color: "#b88e72" },
        { label: "Iron-nickel core", value: 18, color: "#a7aaad" },
      ],
      atmosphere: "Nitrogen, water vapour and trace carbon dioxide candidate",
      state: "Temperate ocean candidate · faint ring system",
      bioScore: 64,
      bioPrediction: "Persistent oceans, moderate irradiation and chemical gradients could support microbial or marine ecosystems; no biosignature has been observed.",
      lifeSpeculation: "Creative analogue: a water-rich biosphere could favour streamlined marine organisms with pressure-adapted senses. This is imaginative morphology, not observational evidence.",
    },
    {
      id: "PL-LC-2026-D",
      code: "NOCTUA-LILY-0724 d",
      displayName: null,
      type: "Lavender ringed gas giant",
      massEarth: 156,
      radiusEarth: 9.7,
      periodDays: 4335,
      semiMajorAu: 5.39,
      eccentricity: 0.12,
      equilibriumTemp: 139,
      epochAngleDeg: 238,
      orbitColor: "#9d8bc9",
      composition: [
        { label: "Hydrogen / helium", value: 81, color: "#d6cce0" },
        { label: "Water / ice", value: 13, color: "#86afc9" },
        { label: "Heavy elements", value: 6, color: "#8e788a" },
      ],
      atmosphere: "Hydrogen, helium and methane with high-altitude lavender haze",
      state: "Prominent rings · multiple moon candidates",
      bioScore: 8,
      bioPrediction: "The giant itself is inhospitable, while large icy moons could retain subsurface oceans.",
      lifeSpeculation: "Any biology would be more plausible inside a moon's buried ocean than within the giant planet itself.",
    },
    {
      id: "PL-LC-2026-E",
      code: "NOCTUA-LILY-0724 e",
      displayName: null,
      type: "Distant crystalline ice world",
      massEarth: 5.8,
      radiusEarth: 1.82,
      periodDays: 16620,
      semiMajorAu: 13.2,
      eccentricity: 0.18,
      equilibriumTemp: 89,
      epochAngleDeg: 319,
      orbitColor: "#8ba9c6",
      composition: [
        { label: "Water / ice", value: 58, color: "#91bdd3" },
        { label: "Silicates", value: 29, color: "#9d8575" },
        { label: "Iron-nickel core", value: 13, color: "#a7aaad" },
      ],
      atmosphere: "Seasonal nitrogen and methane frost candidate",
      state: "Cryogenic surface · long orbital seasons",
      bioScore: 3,
      bioPrediction: "Known surface life is unlikely; internal radiogenic heating remains unconstrained.",
      lifeSpeculation: "The least speculative possibility would be dormant chemistry or protected subsurface microbes, not complex surface life.",
    },
  ],
};

const lifeMorphologyModels: Record<string, LifeMorphologyModel> = {
  "PL-LC-2026-B": {
    variant: "abiotic",
    name: "Abiotic mineral control",
    modelClass: "Negative-result reference plate",
    status: "NO VIABLE SURFACE MORPHOLOGY",
    confidence: "High confidence in abiotic surface conditions",
    habitat: "No stable surface habitat favoured",
    energy: "Thermochemical disequilibrium only",
    scale: "Not applicable",
    bodyPlan: "No organism rendered",
    locomotion: "Not applicable",
    sensing: "Not applicable",
    integument: "Not applicable",
    rationale: "At 720 K, intense irradiation, a mineral-vapour exosphere and no stable surface liquid water exceed the limits of known macroscopic life.",
    limitation: "The plate deliberately shows fractured mineral terrain rather than inventing an organism.",
  },
  "PL-LC-2026-C": {
    variant: "pelagic",
    name: "Pelagic pressure-sensing swimmer",
    modelClass: "Conditional marine analogue",
    status: "CONSTRAINT-BASED MORPHOLOGY",
    confidence: "Moderate analogue confidence · low biological certainty",
    habitat: "Temperate upper ocean / twilight shelf",
    energy: "Photo-chemosynthetic symbiosis",
    scale: "0.8–2.0 m adult length",
    bodyPlan: "Bilateral fusiform body · four stabilising fins",
    locomotion: "Flexible-tail undulation",
    sensing: "Lateral pressure line · polarised-light band",
    integument: "Pearlescent mucosa · countershading",
    rationale: "A persistent ocean near 280 K, elevated gravity and low-light depth gradients favour a compact streamlined body rather than a humanoid or fish-person form.",
    limitation: "Shape is an environmental analogue, not a prediction of evolutionary history.",
  },
  "PL-LC-2026-D": {
    variant: "cryopelagic",
    name: "Cryopelagic filter drifter",
    modelClass: "Candidate-moon ocean concept",
    status: "SUBSURFACE HABITAT MODEL",
    confidence: "Low scenario confidence · host moon unconfirmed",
    habitat: "Buried ocean of a hypothetical icy moon",
    energy: "Hydrothermal redox chemistry · microbial symbiosis",
    scale: "15–60 cm expanded diameter",
    bodyPlan: "Six-radial soft body · translucent envelope",
    locomotion: "Slow pulsed propulsion",
    sensing: "Chemical-gradient and flow receptors",
    integument: "Gelatinous pressure-tolerant matrix",
    rationale: "The gas giant itself is not treated as habitable. This concept applies only to a possible moon with a protected internal ocean and active water-rock chemistry.",
    limitation: "No moon or subsurface ocean has been observed in this synthetic system.",
  },
  "PL-LC-2026-E": {
    variant: "cryomicrobial",
    name: "Sub-ice brine filament colony",
    modelClass: "Microscopic cryobrine analogue",
    status: "MICROSCOPIC CONCEPT · NOT TO SCALE",
    confidence: "Very low scenario confidence",
    habitat: "Transient subsurface brine fissure",
    energy: "Radiolysis / mineral redox gradients",
    scale: "10–500 μm colony aggregate",
    bodyPlan: "Branching filament colony with dormant cysts",
    locomotion: "No active surface locomotion",
    sensing: "Local chemical-gradient response",
    integument: "Antifreeze polymer matrix",
    rationale: "An 89 K exposed surface excludes known active life. Only protected, short-lived subsurface brines are considered, favouring microbial colonies rather than macrofauna.",
    limitation: "The rendering is microscopic and intentionally not shown at planetary scale.",
  },
};

const initialLilyPlanet = lilySystem.planets.find((planet) => planet.id === "PL-LC-2026-C") ?? lilySystem.planets[0];

const lilyStarProfile = {
  code: "NOCTUA-LILY-0724 A",
  name: "Lilium Aeternum",
  modelClass: "F8 V yellow-white main-sequence star",
  massSolar: 1.11,
  radiusSolar: 1.12,
  distanceLy: 236.8,
  stellarState: "Core hydrogen-burning main-sequence prior",
  spectralBasis: "Temperature and luminosity-consistent F8 V template",
  equalFluxAu: Math.sqrt(lilySystem.luminosity),
  composition: [
    { label: "Hydrogen", value: 72, color: "#e7d6b1" },
    { label: "Helium", value: 26, color: "#c4b4d3" },
    { label: "Heavy elements", value: 2, color: "#86b9c7" },
  ],
};

function SpeculativeLifeModel({ model, planet }: { model: LifeMorphologyModel; planet: ExplorerPlanet }) {
  return (
    <figure className={`${styles.lifeModel} ${styles[model.variant]}`}>
      <div className={styles.lifeModelHeading}>
        <span>SCIENTIFIC MORPHOLOGY PLATE</span>
        <b>{model.status}</b>
      </div>
      <svg className={styles.lifeModelSvg} viewBox="0 0 340 190" role="img" aria-label={`${model.name}, a model-derived appearance hypothesis for ${planet.code}`}>
        <defs>
          <pattern id="lily-specimen-grid" width="17" height="17" patternUnits="userSpaceOnUse">
            <path d="M 17 0 L 0 0 0 17" fill="none" stroke="currentColor" strokeWidth="0.45" />
          </pattern>
          <radialGradient id="lily-specimen-glow">
            <stop offset="0" stopColor="currentColor" stopOpacity="0.22" />
            <stop offset="1" stopColor="currentColor" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect className={styles.lifeGrid} width="340" height="190" fill="url(#lily-specimen-grid)" />
        <circle className={styles.lifeScanGlow} cx="170" cy="91" r="82" fill="url(#lily-specimen-glow)" />
        <path className={styles.lifeAxis} d="M20 95H320M170 18V170" />
        <ellipse className={styles.lifeBoundary} cx="170" cy="95" rx="139" ry="72" />

        {model.variant === "abiotic" && (
          <g className={styles.abioticSpecimen}>
            <path d="M55 139L91 73l49 13 38-43 43 30 61 6 21 61H55Z" />
            <path d="M91 73l26 42 23-29 17 54m21-97 9 49 34-19-18 67m18-67 31 33 30-37" />
            <circle cx="170" cy="96" r="45" />
            <path d="M142 96h56M170 68v56" />
          </g>
        )}

        {model.variant === "pelagic" && (
          <g className={styles.lifeSpecimen}>
            <path className={styles.specimenFill} d="M47 99C76 54 145 47 211 77c29 13 45 5 76-16-10 26-11 48 2 76-29-17-49-24-79-8-65 34-135 18-163-30Z" />
            <path d="M113 64c7-25 24-38 42-43-3 18-1 32 9 43M111 133c8 22 26 32 45 35-5-16-3-29 8-40M184 69c12-20 29-28 47-27-8 16-10 28-3 39M183 134c12 18 30 24 48 21-8-13-10-24-3-36" />
            <path className={styles.sensoryLine} d="M74 96c39-17 87-18 138-2" />
            {[93, 111, 130, 149, 168, 187].map((x) => <circle className={styles.sensorNode} key={x} cx={x} cy={92 - Math.abs(140 - x) * 0.025} r="2.2" />)}
            <path d="M61 104c36 28 92 37 146 18M64 87c39-24 98-29 147-10" />
          </g>
        )}

        {model.variant === "cryopelagic" && (
          <g className={styles.lifeSpecimen}>
            <ellipse className={styles.specimenFill} cx="170" cy="94" rx="45" ry="39" />
            {[0, 60, 120, 180, 240, 300].map((rotation) => (
              <g key={rotation} transform={`rotate(${rotation} 170 94)`}>
                <path className={styles.specimenFill} d="M170 58C151 44 147 27 158 13c7 14 17 24 28 28 9 4 13 12 12 21Z" />
                <path d="M170 58c-3-17-8-31-12-45" />
              </g>
            ))}
            <circle cx="170" cy="94" r="23" />
            <circle cx="170" cy="94" r="9" />
            {[0, 60, 120, 180, 240, 300].map((rotation) => <circle className={styles.sensorNode} key={rotation} cx="170" cy="66" r="2.4" transform={`rotate(${rotation} 170 94)`} />)}
          </g>
        )}

        {model.variant === "cryomicrobial" && (
          <g className={styles.microbialSpecimen}>
            <path className={styles.brinePocket} d="M49 119c28-54 62-69 100-43 31 20 44-25 86-13 31 9 47 34 56 67-60 17-180 21-242-11Z" />
            <path d="M85 126c21-10 25-34 47-41m-17 47c20-18 43-18 58-44m-31 45c12-22 34-27 58-29m-7 28c17-10 29-25 38-46m-82 45c-4-19-16-34-34-46m62 46c-5-22 2-41 18-57" />
            {[{ x: 84, y: 125 }, { x: 113, y: 104 }, { x: 136, y: 83 }, { x: 147, y: 128 }, { x: 173, y: 89 }, { x: 195, y: 104 }, { x: 229, y: 85 }, { x: 178, y: 130 }].map((cell) => <circle className={styles.microbialCell} key={`${cell.x}-${cell.y}`} cx={cell.x} cy={cell.y} r="5" />)}
            <circle className={styles.dormantCyst} cx="231" cy="86" r="10" />
            <circle className={styles.dormantCyst} cx="136" cy="83" r="8" />
          </g>
        )}

        <g className={styles.lifeScale}>
          <path d="M24 166h58M24 161v10M82 161v10" />
          <text x="88" y="170">{model.scale}</text>
        </g>
        <text className={styles.lifePlateCode} x="316" y="170" textAnchor="end">{planet.id}</text>
      </svg>
      <figcaption>
        <strong>{model.name}</strong>
        <span>{model.modelClass}</span>
      </figcaption>
    </figure>
  );
}

function PlanetInformationCard({ planet, cardRef }: { planet: ExplorerPlanet; cardRef: RefObject<HTMLElement | null> }) {
  const model = lifeMorphologyModels[planet.id] ?? lifeMorphologyModels["PL-LC-2026-B"];
  return (
    <article ref={cardRef} id="lily-celestial-information" className={styles.planetInsightCard} aria-labelledby="lily-selected-planet-title">
      <header className={styles.planetCardHeader}>
        <div>
          <p>SELECTED WORLD / FULL DESIGNATION</p>
          <h3 id="lily-selected-planet-title">{planet.code}</h3>
          <span>{planet.type}</span>
        </div>
        <b>SYNTHETIC MODEL<br />NOT OBSERVED</b>
      </header>

      <div className={styles.planetMetrics}>
        <div><small>MASS</small><b>{planet.massEarth.toFixed(2)} M⊕</b></div>
        <div><small>RADIUS</small><b>{planet.radiusEarth.toFixed(2)} R⊕</b></div>
        <div><small>ORBIT</small><b>{planet.periodDays.toLocaleString("en-US")} d</b></div>
        <div><small>SEMI-MAJOR AXIS</small><b>{planet.semiMajorAu.toFixed(3)} AU</b></div>
        <div><small>EQ. TEMPERATURE</small><b>{planet.equilibriumTemp} K</b></div>
        <div><small>ECCENTRICITY</small><b>{(planet.eccentricity ?? 0).toFixed(2)}</b></div>
      </div>

      <section className={styles.environmentPanel} aria-label="Modelled planetary environment">
        <div><small>ATMOSPHERE</small><p>{planet.atmosphere}</p></div>
        <div><small>MODEL STATE</small><p>{planet.state}</p></div>
      </section>

      <section className={styles.compositionPanel} aria-label="Modelled bulk composition">
        <div className={styles.sectionLabel}><span>BULK COMPOSITION</span><b>MODEL PRIOR</b></div>
        {planet.composition.map((item) => (
          <div className={styles.compositionRow} key={item.label}>
            <span>{item.label}</span>
            <i><em style={{ width: `${item.value}%`, background: item.color }} /></i>
            <b>{item.value}%</b>
          </div>
        ))}
      </section>

      <SpeculativeLifeModel model={model} planet={planet} />

      <section className={styles.morphologyProfile} aria-label="Predicted morphology constraints">
        <div className={styles.sectionLabel}><span>MORPHOLOGY CONSTRAINTS</span><b>{model.confidence}</b></div>
        <dl>
          <div><dt>Host environment</dt><dd>{model.habitat}</dd></div>
          <div><dt>Energy strategy</dt><dd>{model.energy}</dd></div>
          <div><dt>Body plan</dt><dd>{model.bodyPlan}</dd></div>
          <div><dt>Locomotion</dt><dd>{model.locomotion}</dd></div>
          <div><dt>Sensory model</dt><dd>{model.sensing}</dd></div>
          <div><dt>Surface / matrix</dt><dd>{model.integument}</dd></div>
        </dl>
        <p>{model.rationale}</p>
        <small>{model.limitation}</small>
      </section>

      <footer className={styles.planetCardFooter}>
        <div><span>SCENARIO SUITABILITY INDEX</span><b>{planet.bioScore}<small>/100</small></b></div>
        <p>This index is not a probability of life. No biosignature has been observed. The morphology is an artist&apos;s scientific hypothesis constrained by the modelled environment.</p>
      </footer>
    </article>
  );
}

function StarInformationCard({ cardRef }: { cardRef: RefObject<HTMLElement | null> }) {
  return (
    <article ref={cardRef} id="lily-celestial-information" className={`${styles.planetInsightCard} ${styles.starInsightCard}`} aria-labelledby="lily-selected-star-title">
      <header className={styles.planetCardHeader}>
        <div>
          <p>PRIMARY STAR / FULL DESIGNATION</p>
          <h3 id="lily-selected-star-title">{lilyStarProfile.code}</h3>
          <span>{lilyStarProfile.modelClass}</span>
        </div>
        <b>SYNTHETIC STELLAR MODEL<br />NOT OBSERVED</b>
      </header>

      <div className={styles.planetMetrics}>
        <div><small>MASS PRIOR</small><b>{lilyStarProfile.massSolar.toFixed(2)} M☉</b></div>
        <div><small>RADIUS PRIOR</small><b>{lilyStarProfile.radiusSolar.toFixed(2)} R☉</b></div>
        <div><small>EFFECTIVE TEMP.</small><b>{lilySystem.temperatureK.toLocaleString("en-US")} K</b></div>
        <div><small>LUMINOSITY</small><b>{lilySystem.luminosity.toFixed(2)} L☉</b></div>
        <div><small>MODEL DISTANCE</small><b>{lilySystem.distancePc.toFixed(1)} pc</b></div>
        <div><small>DISTANCE CONV.</small><b>{lilyStarProfile.distanceLy.toFixed(1)} ly</b></div>
      </div>

      <section className={styles.environmentPanel} aria-label="Modelled stellar state">
        <div><small>EVOLUTIONARY STATE</small><p>{lilyStarProfile.stellarState}</p></div>
        <div><small>SPECTRAL BASIS</small><p>{lilyStarProfile.spectralBasis}</p></div>
      </section>

      <figure className={styles.starModel}>
        <div className={styles.lifeModelHeading}>
          <span>STELLAR STRUCTURE PLATE</span>
          <b>F8 V MODEL PRIOR</b>
        </div>
        <div className={styles.starModelStage} role="img" aria-label="Schematic yellow-white F8 V stellar model with photosphere and corona">
          <i className={styles.starOrbitOuter} />
          <i className={styles.starOrbitInner} />
          <span className={styles.starCorona} />
          <span className={styles.starPhotosphere} />
          <b>6,260 K</b>
          <small>YELLOW-WHITE PHOTOSPHERE / SCHEMATIC SCALE</small>
        </div>
        <figcaption><strong>{lilyStarProfile.name}</strong><span>PRIMARY STAR · MODEL-DERIVED</span></figcaption>
      </figure>

      <section className={styles.compositionPanel} aria-label="Assumed stellar bulk composition">
        <div className={styles.sectionLabel}><span>ASSUMED BULK COMPOSITION</span><b>F8 V TEMPLATE PRIOR</b></div>
        {lilyStarProfile.composition.map((item) => (
          <div className={styles.compositionRow} key={item.label}>
            <span>{item.label}</span>
            <i><em style={{ width: `${item.value}%`, background: item.color }} /></i>
            <b>{item.value}%</b>
          </div>
        ))}
      </section>

      <section className={`${styles.morphologyProfile} ${styles.stellarProfile}`} aria-label="Stellar model constraints">
        <div className={styles.sectionLabel}><span>STELLAR MODEL CONSTRAINTS</span><b>NO SPECTRUM ACQUIRED</b></div>
        <dl>
          <div><dt>Equal-flux radius</dt><dd>{lilyStarProfile.equalFluxAu.toFixed(2)} AU</dd></div>
          <div><dt>World c orbit</dt><dd>1.34 AU · near equal-flux distance</dd></div>
          <div><dt>Rotation period</dt><dd>Not established</dd></div>
          <div><dt>Magnetic activity</dt><dd>Not established</dd></div>
          <div><dt>Metallicity</dt><dd>Not established</dd></div>
          <div><dt>Catalogue cross-match</dt><dd>None · synthetic designation</dd></div>
        </dl>
        <p>The equal-flux distance is a radiation comparison only. It does not establish habitability, atmospheric retention or biological conditions on any planet.</p>
      </section>

      <footer className={styles.planetCardFooter}>
        <div><span>STELLAR MODEL CLASS</span><b>F8 V</b></div>
        <p>No catalogue cross-match has been established, and no stellar spectrum has been acquired. These values form a coherent system-design model, not an official astronomical name or discovery record.</p>
      </footer>
    </article>
  );
}

export default function LilySystemExperience() {
  const [selectedPlanet, setSelectedPlanet] = useState<ExplorerPlanet>(initialLilyPlanet);
  const [activeView, setActiveView] = useState<ExplorerViewMode>("system");
  const cardRef = useRef<HTMLElement>(null);
  const receivedInitialSelection = useRef(false);
  const scrollModelIntoView = useCallback(() => {
    if (!window.matchMedia("(max-width: 900px)").matches) return;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.requestAnimationFrame(() => window.requestAnimationFrame(() => {
      document.getElementById("lily-system-model")?.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth", block: "start" });
    }));
  }, []);
  const handleSelectedPlanetChange = useCallback((planet: ExplorerPlanet) => {
    setSelectedPlanet(planet);
    if (!receivedInitialSelection.current) {
      receivedInitialSelection.current = true;
      return;
    }
    scrollModelIntoView();
  }, [scrollModelIntoView]);
  const handleViewChange = useCallback((view: ExplorerViewMode) => {
    setActiveView(view);
  }, []);

  return (
    <>
      <div className={styles.modelStage} id="lily-system-model">
        <CelestialExplorer3D
          system={lilySystem}
          initialPlanetId="PL-LC-2026-C"
          initialView="system"
          presentation="embedded"
          ownerLabel="Lilium Aeternum"
          registryCode="NOCTUA-LILY-0724"
          onSelectedPlanetChange={handleSelectedPlanetChange}
          onViewChange={handleViewChange}
          selectionPanelId="lily-celestial-information"
        />
        <div className={styles.modelStatus} aria-hidden="true">
          <i />
          <span>ORBITAL SIMULATION</span>
          <b>SELECT A WORLD · DRAG TO ORBIT</b>
        </div>
      </div>
      <span className={styles.cardAnnouncer} aria-live="polite" aria-atomic="true">{activeView === "star" ? `${lilyStarProfile.code} stellar information displayed` : `${selectedPlanet.code} planetary information displayed`}</span>
      {activeView === "star" ? <StarInformationCard cardRef={cardRef} /> : <PlanetInformationCard planet={selectedPlanet} cardRef={cardRef} />}
    </>
  );
}
