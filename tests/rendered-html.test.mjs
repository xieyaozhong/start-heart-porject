import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { access, readFile } from "node:fs/promises";
import test from "node:test";

test("defines the live public observatory and owner experience", async () => {
  const [page, layout, css, experience] = await Promise.all([
    readFile(new URL("../app/page.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/layout.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/globals.css", import.meta.url), "utf8"),
    readFile(new URL("../app/experience.css", import.meta.url), "utf8"),
  ]);
  assert.match(layout, /NOCTUA/);
  assert.match(page, /OrbitCanvas/);
  assert.match(page, /SolarSystemCanvas/);
  assert.match(page, /J2000 REAL-TIME APPROXIMATION/);
  assert.match(page, /daysSinceJ2000/);
  assert.match(page, /ORBIT_PREVIEW_DAYS_PER_SECOND = \.45/);
  assert.match(page, /1P \/ HALLEY/);
  assert.match(page, /halleyComet\.eccentricity/);
  assert.match(page, /const solarMoons/);
  assert.match(page, /Europa/);
  assert.match(page, /selectedMoon\.bioScore/);
  assert.match(page, /Live ephemeris position/);
  assert.doesNotMatch(page, /setLineDash\(\[5, 7\]\)/);
  assert.match(page, /bioPrediction/);
  assert.match(page, /HOLDER ACCESS/);
  assert.match(css, /\.orbit-canvas/);
  assert.match(css, /\.solar-canvas/);
  assert.match(css, /\.comet-orb/);
  assert.match(css, /\.speed-switch/);
  assert.match(css, /\.moon-picker/);
  assert.match(css, /\.moon-orb/);
  assert.match(experience, /\.observatory-credibility/);
  assert.match(experience, /:focus-visible/);
  assert.match(experience, /prefers-reduced-motion/);
  assert.match(layout, /<html lang="en">/);
  assert.match(layout, /og-v5\.png/);
  assert.doesNotMatch(`${page}\n${layout}`, /codex-preview|react-loading-skeleton/);
});

test("defines protected administration and scheduled inference", async () => {
  const [admin, auth, cron, schema, workflow] = await Promise.all([
    readFile(new URL("../app/admin/page.tsx", import.meta.url), "utf8"),
    readFile(new URL("../lib/admin-auth.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/api/cron/infer/route.ts", import.meta.url), "utf8"),
    readFile(new URL("../db/schema.ts", import.meta.url), "utf8"),
    readFile(new URL("../.github/workflows/scheduled-inference.yml", import.meta.url), "utf8"),
  ]);
  assert.match(admin, /run_inference/);
  assert.match(admin, /save_package/);
  assert.match(auth, /HttpOnly; Secure; SameSite=Strict/);
  assert.match(cron, /runInference/);
  assert.match(schema, /starSystems/);
  assert.match(workflow, /NOCTUA_CRON_SECRET/);
});

test("publishes a directory of official global astronomy organizations", async () => {
  const [page, resources, css] = await Promise.all([
    readFile(new URL("../app/page.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/resources/page.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/globals.css", import.meta.url), "utf8"),
  ]);
  assert.ok(page.includes('href={pagesBase ? pagesBase+"/resources/" : "/resources"}'));
  assert.match(resources, /NASA/);
  assert.match(resources, /https:\/\/science\.nasa\.gov\/universe\//);
  assert.match(resources, /https:\/\/www\.iau\.org\//);
  assert.match(resources, /https:\/\/www\.asiaa\.sinica\.edu\.tw\//);
  assert.match(resources, /target="_blank"/);
  assert.match(resources, /rel="noreferrer noopener"/);
  assert.match(css, /\.resource-grid/);
});

test("keeps every customer-facing interface in English", async () => {
  const files = await Promise.all([
    "../app/page.tsx",
    "../app/resources/page.tsx",
    "../app/guide/page.tsx",
    "../app/payment/result/page.tsx",
    "../app/gift/lily-chen/page.tsx",
    "../app/layout.tsx",
    "../app/components/CelestialExplorer3D.tsx",
    "../app/api/orders/route.ts",
    "../app/api/orders/status/route.ts",
    "../app/api/payments/ecpay/checkout/route.ts",
    "../app/api/public/registry/route.ts",
    "../app/api/public/systems/route.ts",
    "../lib/ecpay.ts",
  ].map((path) => readFile(new URL(path, import.meta.url), "utf8")));
  assert.doesNotMatch(files.join("\n"), /[\p{Script=Han}]/u);
});

test("explains discovery, one-life gifting, continued research, and local sky windows", async () => {
  const [guide, page, resources, orderRoute, schema, migration, universe, admin, adminRoute] = await Promise.all([
    readFile(new URL("../app/guide/page.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/page.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/resources/page.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/api/orders/route.ts", import.meta.url), "utf8"),
    readFile(new URL("../db/schema.ts", import.meta.url), "utf8"),
    readFile(new URL("../drizzle/0003_public_bruce_banner.sql", import.meta.url), "utf8"),
    readFile(new URL("../lib/universe.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/admin/page.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/api/admin/control/route.ts", import.meta.url), "utf8"),
  ]);
  assert.match(guide, /Each purchaser email may complete one NOCTUA registry in a lifetime/);
  assert.match(guide, /calculateSkyWindow/);
  assert.match(guide, /navigator\.geolocation/);
  assert.match(guide, /model-derived and may be too faint or unconfirmed/);
  assert.match(orderRoute, /LIFETIME_LIMIT_REACHED/);
  assert.match(orderRoute, /notInArray/);
  assert.match(orderRoute, /recipientEmail/);
  assert.match(schema, /researchUpdates/);
  assert.match(migration, /CREATE TABLE `research_updates`/);
  assert.match(migration, /`purchaser_name`/);
  assert.match(universe, /publishResearchUpdate/);
  assert.match(admin, /publish_update/);
  assert.match(adminRoute, /publishResearchUpdate/);
  assert.doesNotMatch(page, /href="\/admin"/);
  assert.doesNotMatch(resources, /href="\/admin"/);
});

test("seeds and exposes a one-click demo holder account", async () => {
  const [page, universe, css] = await Promise.all([
    readFile(new URL("../app/page.tsx", import.meta.url), "utf8"),
    readFile(new URL("../lib/universe.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/globals.css", import.meta.url), "utf8"),
  ]);
  assert.match(page, /DEMO_OWNER_REGISTRY_CODE = "NOR-DEMO2026"/);
  assert.match(page, /openDemoRegistry/);
  assert.match(page, /OPEN DEMO SYSTEM/);
  assert.match(universe, /id: "ORD-DEMO-OWNER"/);
  assert.match(universe, /registryCode: "NOR-DEMO2026"/);
  assert.match(universe, /namingOrders\)\.values\(demoOwnerOrder\)\.onConflictDoNothing/);
  assert.match(css, /\.demo-owner-account/);
});

test("creates Lily Chen's USD Archivist dedication and downloadable English portfolio", async () => {
  const [page, gift, giftExperience, giftCss, explorer, universe, pricing, admin, checkout, resultPage, portfolioScript, bookScript] = await Promise.all([
    readFile(new URL("../app/page.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/gift/lily-chen/page.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/gift/lily-chen/LilySystemExperience.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/gift/lily-chen/lily.module.css", import.meta.url), "utf8"),
    readFile(new URL("../app/components/CelestialExplorer3D.tsx", import.meta.url), "utf8"),
    readFile(new URL("../lib/universe.ts", import.meta.url), "utf8"),
    readFile(new URL("../lib/pricing.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/admin/page.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/api/payments/ecpay/checkout/route.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/payment/result/page.tsx", import.meta.url), "utf8"),
    readFile(new URL("../scripts/generate_lily_portfolio.py", import.meta.url), "utf8"),
    readFile(new URL("../scripts/generate_lily_keepsake_book.py", import.meta.url), "utf8"),
  ]);
  assert.match(page, /priceUsd: 200/);
  assert.match(page, /priceUsd: 300/);
  assert.match(page, /priceUsd: 500/);
  assert.match(page, /US\$/);
  assert.match(pricing, /USD_PRICING_RATE_TWD = 30/);
  assert.match(admin, /售價（USD）/);
  assert.match(checkout, /fixed 30:1 catalog basis/);
  assert.match(resultPage, /amountUsd/);
  assert.match(universe, /SYS-LC-2026/);
  assert.match(universe, /NOCTUA-LILY-0724/);
  assert.match(universe, /starMass: 1\.11, starRadius: 1\.12, temperatureK: 6260, luminosity: 1\.72/);
  assert.match(universe, /registryCode: "NOCTUA-LILY-0724"/);
  assert.match(universe, /ownerName: "Lily Chen"/);
  assert.match(universe, /purchaserName: "Xie Yao Zhong"/);
  assert.match(universe, /packageName: "Archivist"/);
  assert.match(universe, /amountTwd: 500 \* USD_PRICING_RATE_TWD/);
  assert.match(gift, /For Lily Chen/);
  assert.match(gift, /PRIVATE ARCHIVIST EDITION · US\$500/);
  assert.match(gift, /Download the complete portfolio/);
  assert.match(gift, /Celestial dedication certificate/);
  assert.match(gift, /A5 celestial keepsake book/);
  assert.match(gift, /LilySystemExperience/);
  assert.match(giftExperience, /presentation="embedded"/);
  assert.match(giftExperience, /initialView="system"/);
  assert.match(giftExperience, /PL-LC-2026-C/);
  assert.match(giftExperience, /NOCTUA-LILY-0724 d/);
  assert.match(giftExperience, /type LifeMorphologyModel/);
  assert.match(giftExperience, /function SpeculativeLifeModel/);
  assert.match(giftExperience, /className=\{styles\.planetInsightCard\}/);
  assert.match(giftExperience, /aria-live="polite"/);
  assert.match(giftExperience, /handleSelectedPlanetChange/);
  assert.match(giftExperience, /function StarInformationCard/);
  assert.match(giftExperience, /activeView === "star"/);
  assert.match(giftExperience, /NOCTUA-LILY-0724 A/);
  assert.match(giftExperience, /F8 V yellow-white main-sequence star/);
  assert.match(giftExperience, /Math\.sqrt\(lilySystem\.luminosity\)/);
  assert.match(giftExperience, /No catalogue cross-match has been established/);
  assert.match(giftExperience, /radiusSolar: 1\.12/);
  assert.match(giftExperience, /DISTANCE CONV\./);
  assert.match(giftExperience, /lily-celestial-information/);
  assert.match(giftExperience, /scrollIntoView/);
  assert.match(giftExperience, /max-width: 900px/);
  assert.match(giftExperience, /SYNTHETIC MODEL/);
  assert.match(giftExperience, /This index is not a probability of life/);
  assert.match(giftExperience, /Pelagic pressure-sensing swimmer/);
  assert.match(giftExperience, /Cryopelagic filter drifter/);
  assert.match(giftExperience, /Sub-ice brine filament colony/);
  assert.match(giftExperience, /No organism rendered/);
  assert.match(giftExperience, /hypothetical icy moon/);
  assert.equal((giftExperience.match(/"PL-LC-2026-[B-E]": \{/g) ?? []).length, 4);
  assert.match(explorer, /IntersectionObserver/);
  assert.match(explorer, /prefers-reduced-motion: reduce/);
  assert.match(explorer, /Math\.sqrt\(1 - eccentricity \* eccentricity\)/);
  assert.match(explorer, /isLilyOcean/);
  assert.match(explorer, /isLilyGiant/);
  assert.match(explorer, /onSelectedPlanetChange/);
  assert.match(explorer, /export type ExplorerViewMode/);
  assert.match(explorer, /onViewChange/);
  assert.match(explorer, /aria-pressed=\{view === mode\}/);
  assert.match(explorer, /aria-pressed=\{selected\.id === planet\.id\}/);
  assert.match(explorer, /aria-controls=\{selectionPanelId\}/);
  assert.doesNotMatch(gift, /NOCTUA-LILIUM-0721|NOR-LILY2026/);
  assert.match(gift, /SCIENTIFIC INTEGRITY/);
  assert.match(giftCss, /\.hero/);
  assert.match(giftCss, /\.modelStage/);
  assert.match(giftCss, /celestial-explorer--embedded/);
  assert.match(giftCss, /\.planetInsightCard/);
  assert.match(giftCss, /\.lifeModelSvg/);
  assert.match(giftCss, /\.starInsightCard/);
  assert.match(giftCss, /\.starModelStage/);
  assert.match(giftCss, /stellarBreath/);
  assert.match(giftCss, /@media\(max-width:720px\)/);
  assert.match(giftCss, /grid-template-columns:minmax\(0,1fr\) clamp\(340px,30vw,410px\)/);
  assert.match(giftCss, /\.planetInsightCard\{position:relative;inset:auto;[\s\S]*?grid-area:card/);
  assert.match(giftCss, /@media\(max-width:900px\)\{\.hero\{grid-template-areas:"model" "card" "copy" "meta"/);
  assert.match(giftCss, /\.planetInsightCard\{height:auto;max-height:none;margin-top:18px;overflow:visible\}/);
  assert.match(portfolioScript, /PRIVATE COMMEMORATIVE/);
  assert.match(portfolioScript, /NOCTUA PRIVATE ARCHIVE AUTHENTICATION/);
  assert.match(portfolioScript, /Noctua Archive Office/);
  assert.match(portfolioScript, /Noctua Celestial Lab/);
  assert.match(portfolioScript, /Institutional marks are typographic archive marks/);
  assert.match(portfolioScript, /def draw_private_archive_seal/);
  assert.match(portfolioScript, /CERTIFICATE_NUMBER = REGISTRY/);
  assert.match(portfolioScript, /fontName=ASSOCIATION_SCRIPT/);
  assert.match(portfolioScript, /singular expression of devotion/);
  assert.match(portfolioScript, /internal authority of the NOCTUA Private/);
  assert.match(portfolioScript, /continuing research with no planned end date/);
  assert.match(portfolioScript, /each meaningful development with professional care/);
  assert.match(portfolioScript, /CELESTIAL PORTRAIT \/ COMMEMORATIVE ARTWORK/);
  assert.match(portfolioScript, /ARCHIVE SERIES/);
  assert.match(portfolioScript, /STEWARDSHIP PLEDGE/);
  assert.match(portfolioScript, /CONTINUING \/ NO PLANNED END/);
  assert.match(portfolioScript, /external scientific accreditation/);
  assert.match(portfolioScript, /COLLECTOR COPY 01 \/ 01/);
  assert.match(portfolioScript, /ONE OF ONE/);
  assert.match(portfolioScript, /PRIVATE REGISTRY/);
  assert.match(portfolioScript, /MODEL SYSTEM/);
  assert.match(portfolioScript, /RECIPIENT/);
  assert.match(portfolioScript, /\["Radius", "1\.12 R_sun", "Stefan-Boltzmann-consistent prior"\]/);
  assert.match(bookScript, /One giver\. One recipient\. One lifetime\./);
  assert.match(bookScript, /\("RADIUS", "1\.12 R_sun"\)/);
  assert.match(bookScript, /golden-angle low-discrepancy/);
  assert.match(bookScript, /ERROR_CORRECT_H/);
  assert.match(bookScript, /pages\) != 20/);
  assert.match(bookScript, /f"\{DESIGNATION\} b"/);
  assert.match(bookScript, /f"\{DESIGNATION\} e"/);
  await Promise.all([
    "../public/gifts/lily-chen/lilium-aeternum-artist-impression.jpg",
    "../public/gifts/lily-chen/book/world-b-rose-mineral.png",
    "../public/gifts/lily-chen/book/world-c-pearl-ocean.png",
    "../public/gifts/lily-chen/book/world-d-lavender-giant.png",
    "../public/gifts/lily-chen/book/world-e-crystalline-ice.png",
    "../public/gifts/lily-chen/Lily_Chen_Archivist_Portfolio.pdf",
    "../public/gifts/lily-chen/Lily_Chen_Lilium_Aeternum_Keepsake_Book.pdf",
    "../public/gifts/lily-chen/Lily_Chen_Celestial_Dedication_Certificate.pdf",
    "../public/gifts/lily-chen/Lily_Chen_Thank_You_Letter.pdf",
    "../public/gifts/lily-chen/Lily_Chen_Lilium_Aeternum_Research_Dossier.pdf",
    "../public/gifts/lily-chen/Lily_Chen_Birthday_Blessing_from_Xie_Yao_Zhong.pdf",
  ].map((path) => access(new URL(path, import.meta.url))));
});

test("publishes fifty transparent holder-story previews and speculative life morphology", async () => {
  const [page, universe, explorer, experience] = await Promise.all([
    readFile(new URL("../app/page.tsx", import.meta.url), "utf8"),
    readFile(new URL("../lib/universe.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/components/CelestialExplorer3D.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/experience.css", import.meta.url), "utf8"),
  ]);
  assert.match(page, /HOLDER STORY PREVIEW \/ 50 ILLUSTRATIONS/);
  assert.match(page, /Verified customer stories are published only after explicit permission/);
  assert.match(page, /openShowcasePlanet/);
  assert.match(page, /registry-planet-preview/);
  assert.match(page, /FULL DESIGNATION/);
  assert.match(page, /SPECULATIVE LIFE MORPHOLOGY/);
  assert.match(universe, /"Our Quiet Cosmos"/);
  const showcaseBlock = universe.match(/const showcaseNames = \[([\s\S]*?)\];/)?.[1] ?? "";
  assert.equal(showcaseBlock.match(/"[^"]+"/g)?.length, 50);
  assert.match(universe, /fish-person-like/);
  assert.match(universe, /xenomorph-like/);
  assert.match(universe, /registryShowcase/);
  assert.match(universe, /Preview only — not a verified customer record/);
  assert.match(explorer, /explorer-model-code/);
  assert.match(experience, /\.registry-showcase-grid/);
  assert.match(experience, /\.registry-preview-planet/);
});

test("adds a binary-star candidate, complete orbital labels, and a Sun-centred distance map", async () => {
  const [page, universe, explorer, experience] = await Promise.all([
    readFile(new URL("../app/page.tsx", import.meta.url), "utf8"),
    readFile(new URL("../lib/universe.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/components/CelestialExplorer3D.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/experience.css", import.meta.url), "utf8"),
  ]);
  assert.match(universe, /SYS-NX-BIN-021/);
  assert.match(universe, /NOCTUA-GEMINI-21/);
  assert.match(universe, /G2V \+ K1V binary star system/);
  assert.match(universe, /Circumbinary orbit/);
  assert.match(page, /function UniverseOverview/);
  assert.match(page, /SUN-CENTRED/);
  assert.match(page, /LIGHT-TRAVEL DISTANCE/);
  assert.match(page, /completePlanetLabel/);
  assert.match(page, /STARS A\+B/);
  assert.match(page, /MUTUAL BARYCENTRIC ORBIT/);
  assert.match(page, /primaryOrbitRadius/);
  assert.match(page, /oceanPlanet/);
  assert.match(page, /moltenPlanet/);
  assert.match(explorer, /companionStarGroup/);
  assert.match(explorer, /createBinaryOrbitPath/);
  assert.match(explorer, /primarySeparation/);
  assert.match(explorer, /MUTUAL BARYCENTRIC ORBIT/);
  assert.match(explorer, /worlds\.create\(selected,1\.62\)/);
  assert.match(explorer, /worlds\.create\(planet,bodySize\)/);
  assert.match(experience, /\.universe-distance-map/);
  assert.match(experience, /\.binary-star-mark/);
});

test("adds white-dwarf, red-giant, and three-body stellar architectures", async () => {
  const [page, universe, explorer, experience] = await Promise.all([
    readFile(new URL("../app/page.tsx", import.meta.url), "utf8"),
    readFile(new URL("../lib/universe.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/components/CelestialExplorer3D.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/experience.css", import.meta.url), "utf8"),
  ]);
  assert.match(universe, /SYS-NX-WD-031/);
  assert.match(universe, /DA white dwarf remnant/);
  assert.match(universe, /SYS-NX-RG-044/);
  assert.match(universe, /K2 III red giant/);
  assert.match(universe, /SYS-NX-TRI-052/);
  assert.match(universe, /Three-star figure-eight choreography/);
  assert.match(page, /whiteDwarfSystem/);
  assert.match(page, /redGiantSystem/);
  assert.match(page, /triplePoint/);
  assert.match(page, /THREE-BODY FIGURE-EIGHT CHOREOGRAPHY/);
  assert.match(explorer, /createFigureEightOrbitPath/);
  assert.match(explorer, /tertiaryStarGroup/);
  assert.match(explorer, /placeOnFigureEight/);
  assert.match(experience, /\.white-dwarf-mark/);
  assert.match(experience, /\.red-giant-mark/);
  assert.match(experience, /\.triple-star-mark/);
});

test("derives candidate coordinates and adds four exotic stellar models", async () => {
  const [page, universe, explorer, experience] = await Promise.all([
    readFile(new URL("../app/page.tsx", import.meta.url), "utf8"),
    readFile(new URL("../lib/universe.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/components/CelestialExplorer3D.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/experience.css", import.meta.url), "utf8"),
  ]);
  assert.match(universe, /function modelledSkyPosition/);
  assert.match(universe, /goldenAngle/);
  assert.match(universe, /blueGiantModelPosition/);
  assert.match(universe, /pulsarModelPosition/);
  assert.match(universe, /blackHoleModelPosition/);
  assert.match(universe, /doublePlanetModelPosition/);
  assert.match(universe, /SYS-NX-BG-061/);
  assert.match(universe, /SYS-NX-PSR-067/);
  assert.match(universe, /SYS-NX-BH-073/);
  assert.match(universe, /SYS-NX-DP-081/);
  assert.match(universe, /blackHole \? "Stellar-mass black hole/);
  assert.match(page, /blueGiantSystem/);
  assert.match(page, /pulsarSystem/);
  assert.match(page, /blackHoleSystem/);
  assert.match(page, /doublePlanetSystem/);
  assert.match(page, /SHARED PLANETARY BARYCENTRE/);
  assert.match(explorer, /createNebulaShell/);
  assert.match(explorer, /createPulsarFeatures/);
  assert.match(explorer, /createBlackHoleModel/);
  assert.match(explorer, /createOrbitalDust/);
  assert.match(explorer, /accretionDisc/);
  assert.match(explorer, /mutualOrbitGroup/);
  assert.match(explorer, /doublePlanetBridge/);
  assert.match(explorer, /isDoublePlanetSystem/);
  assert.match(page, /doublePlanetPairPositions/);
  assert.match(page, /globalCompositeOperation = "screen"/);
  assert.match(experience, /\.blue-giant-mark/);
  assert.match(experience, /\.pulsar-mark/);
  assert.match(experience, /\.black-hole-mark/);
  assert.match(experience, /\.double-planet-mark/);
});

test("ships the immersive WebGL celestial explorer", async () => {
  const [page, explorer, css, packageJson] = await Promise.all([
    readFile(new URL("../app/page.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/components/CelestialExplorer3D.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/globals.css", import.meta.url), "utf8"),
    readFile(new URL("../package.json", import.meta.url), "utf8"),
  ]);
  assert.match(page, /CelestialExplorer3D/);
  assert.match(page, /import CelestialExplorer3D from/);
  assert.match(page, /OPEN 3D VIEW/);
  assert.match(page, /OPEN PRIVATE SYSTEM IN 3D/);
  assert.match(explorer, /OrbitControls/);
  assert.match(explorer, /WebGLRenderer/);
  assert.match(explorer, /HABITABLE ZONE/);
  assert.match(explorer, /DRAG TO ROTATE/);
  assert.match(explorer, /webglcontextlost/);
  assert.match(explorer, /LOADING 3D MODEL/);
  assert.match(explorer, /targetFrameMs = lowPower \? 1000 \/ 30 : 1000 \/ 50/);
  assert.match(explorer, /systemMeshesRef/);
  assert.match(page, /IntersectionObserver/);
  assert.match(page, /devicePixelRatio \|\| 1, 1\.35/);
  assert.match(css, /\.celestial-explorer/);
  assert.match(css, /explorerNebulaDrift/);
  assert.match(packageJson, /"three"/);
});

test("integrates signed ECPay checkout and verified payment callbacks", async () => {
  const [page, orderRoute, checkout, notify, gateway, schema, migration, resultPage] = await Promise.all([
    readFile(new URL("../app/page.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/api/orders/route.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/api/payments/ecpay/checkout/route.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/api/payments/ecpay/notify/route.ts", import.meta.url), "utf8"),
    readFile(new URL("../lib/ecpay.ts", import.meta.url), "utf8"),
    readFile(new URL("../db/schema.ts", import.meta.url), "utf8"),
    readFile(new URL("../drizzle/0002_chemical_network.sql", import.meta.url), "utf8"),
    readFile(new URL("../app/payment/result/page.tsx", import.meta.url), "utf8"),
  ]);
  assert.match(page, /<b>PayPal<\/b>/);
  assert.match(page, /window\.location\.assign\(data\.checkoutUrl\)/);
  assert.doesNotMatch(page, /name="card|credit card number|security code/i);
  assert.match(orderRoute, /paymentTradeNo/);
  assert.match(orderRoute, /paymentToken/);
  assert.match(checkout, /method=\"post\"/);
  assert.match(checkout, /CONTINUE TO ECPAY/);
  assert.doesNotMatch(checkout, /getElementById\('ecpay'\)\.submit/);
  assert.match(gateway, /payment-stage\.ecpay\.com\.tw/);
  assert.match(notify, /"1\|OK"/);
  assert.match(gateway, /SHA-256/);
  assert.match(gateway, /expected !== values\.CheckMacValue/);
  assert.match(gateway, /Number\(values\.TradeAmt\) === order\.amountTwd/);
  assert.match(gateway, /status = "test_paid"/);
  assert.match(schema, /paymentTradeId/);
  assert.match(migration, /naming_orders_payment_trade_no_unique/);
  assert.match(resultPage, /simulated transaction/);
});

test("matches ECPay's official SHA-256 CheckMacValue vector", () => {
  const parameters = { TradeDesc: "促銷方案", PaymentType: "aio", MerchantTradeDate: "2023/03/12 15:30:23", MerchantTradeNo: "ecpay20230312153023", MerchantID: "3002607", ReturnURL: "https://www.ecpay.com.tw/receive.php", ItemName: "Apple iphone 15", TotalAmount: "30000", ChoosePayment: "ALL", EncryptType: "1" };
  const content = Object.keys(parameters).sort((left, right) => left.toLowerCase().localeCompare(right.toLowerCase())).map((key) => `${key}=${parameters[key]}`).join("&");
  const encoded = encodeURIComponent(`HashKey=pwFHCqoQZGmho4w6&${content}&HashIV=EkRm7iFT261dpevs`).replace(/%20/g, "+").replace(/~/g, "%7E").replace(/'/g, "%27").toLowerCase();
  const actual = createHash("sha256").update(encoded).digest("hex").toUpperCase();
  assert.equal(actual, "6C51C9E6888DE861FD62FB1DD17029FC742634498FD813DC43D4243B5685B840");
});

test("ships the social preview and no ChatGPT authentication helper", async () => {
  await access(new URL("../public/og-v5.png", import.meta.url));
  const packageJson = await readFile(new URL("../package.json", import.meta.url), "utf8");
  assert.doesNotMatch(packageJson, /react-loading-skeleton/);
  await assert.rejects(access(new URL("../app/chatgpt-auth.ts", import.meta.url)));
});

test("serves the rotating atlas and synthetic explorer maps",async()=>{
  const {project}=await import("../app/components/globe.ts");
  const colors=new Uint8ClampedArray(2048*1024*4);
  for(let p=0;p<colors.length;p+=4) colors[p]=(p/4>>3)%256;
  const render=project(60,"mars",0);
  const initial=render({day:colors},0,0).slice();
  assert.equal(initial[3],0);
  assert.equal(initial[(30*60+30)*4+3],255);
  assert.notDeepEqual(render({day:colors},.25,0),initial);
  assert.deepEqual(render({day:colors},1,0),initial);
  for(const key of ["sun","moon","mercury","venus","earth","mars","jupiter","saturn","uranus","neptune"]){
    await access(new URL("../public/atlas/"+key+"-mini.webp",import.meta.url));
    await access(new URL("../public/atlas/"+({earth:"earth_daymap",venus:"venus_atmosphere"}[key]??key)+".jpg",import.meta.url));
  }
  for(const file of ["magma.webp","ice.webp","bands.webp","ocean.webp","basalt.webp","earth_nightmap.jpg","earth_clouds.jpg","saturn_ring_alpha.png","first-light.webp"])await access(new URL("../public/atlas/"+file,import.meta.url));
});

test("the projected orbit follows the 3D phase and closes after a period", async()=>{
  const {orbitalPhase,projectedOrbit}=await import("../app/components/ephemeris.ts");
  const elements={periodDays:23,epochAngleDeg:0,eccentricity:.37};
  for(const days of [-108.4,0,4,11.5,23,520.6]){
    const phase=orbitalPhase(elements,days);
    const mean=(days/elements.periodDays)%1 * 2*Math.PI;
    assert.ok(Math.abs(phase-elements.eccentricity*Math.sin(phase)-mean)<1e-9);
    const p=projectedOrbit(elements,100,days,0,0);
    const q=projectedOrbit(elements,100,days+elements.periodDays,0,0);
    assert.ok(Math.hypot(p.x-q.x,p.y-q.y)<1e-8);
    assert.ok(Math.abs(p.angle-phase)<1e-10);
    if(days===0 || days===11.5) assert.ok(Math.abs(Math.hypot(p.x,p.y)-(days===0?63:137))<1e-8);
  }
});

test("keeps planet materials consistent between Lily, public and compact views",async()=>{
  const {planetProfile}=await import("../app/components/worldProfile.ts");
  const world=(id,type,equilibriumTemp,state="")=>({id,type,equilibriumTemp,state,orbitColor:"#77c1d0",composition:[]});
  const lily=[
    world("PL-LC-2026-B","Rose-lit mineral terrestrial",720),
    world("PL-LC-2026-C","Pearlescent ocean super-Earth",280,"faint ring system"),
    world("PL-LC-2026-D","Lavender ringed gas giant",139,"Prominent rings"),
    world("PL-LC-2026-E","Distant crystalline ice world",89),
  ].map(planetProfile);
  assert.deepEqual(lily.map(p=>p.kind),["magma","ocean","bands","ice"]);
  assert.equal(planetProfile(world("PL-LC-2026-C","Habitable-zone ocean candidate",280)).ringWidth,lily[1].ringWidth);
  assert.ok(lily[2].ringWidth>lily[1].ringWidth && lily[1].ringWidth>0);
  assert.equal(planetProfile(world("hot","Hot gas giant",990)).kind,"bands");
  assert.equal(planetProfile(world("desert","Desert double planet",338)).kind,"basalt");
  assert.equal(new Set(lily.map(p=>p.seed)).size,4);
  for(const key of ["magma","ice","bands","ocean","basalt"]){
    for(const mode of ["relief","preview","orbit"]){
      await access(new URL("../public/atlas/"+key+"-"+mode+".webp",import.meta.url));
    }
  }
  await access(new URL("../public/atlas/weather-orbit.webp",import.meta.url));
});
