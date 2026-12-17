import { build } from "vite";
import react from "@vitejs/plugin-react";
import { cp, mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import assert from "node:assert/strict";

const repo = process.env.GITHUB_REPOSITORY?.split("/").pop() ?? "start-heart-porject";
assert.match(repo, /^[\w.-]+$/);
const base = "/" + repo;
const outDir = resolve("out", repo);
const assets = resolve("output/pages-assets");
await mkdir(assets, { recursive:true });
await cp("public/atlas", resolve(assets,"atlas"), { recursive:true });
await cp("public/favicon.svg", resolve(assets,"favicon.svg"));

// No D1 bindings, private registries, or payment services in the Pages build.
const response = await fetch("https://noctua-celestial-lab.yao1230.chatgpt.site/api/public/systems", {
  signal:AbortSignal.timeout(45000), redirect:"error"
});
assert.ok(response.ok, "Could not load public model catalogue: " + response.status);
const data = await response.json();
const pick = (obj, fields) => Object.fromEntries(fields.split(" ").map(k => [k,obj[k]]));
const systems = data.systems.filter(s => s.status === "published" && s.planets?.length).map(s => ({
  ...pick(s,"id designation displayName classification raHours decDeg distancePc starMass starRadius temperatureK luminosity ageByr metallicity confidence summary epochAt publishedAt"),
  planets:s.planets.map(p => ({
    ...pick(p,"id code displayName type massEarth radiusEarth periodDays semiMajorAu eccentricity equilibriumTemp epochAngleDeg orbitColor atmosphere state bioScore bioPrediction lifeSpeculation"),
    composition:p.composition.map(c => pick(c,"label value color"))
  }))
}));
for (const id of ["SYS-NX-TRI-052","SYS-NX-BIN-021","SYS-LC-2026"]) {
  assert.ok(systems.some(s => s.id === id), "Missing system: " + id);
}
const registryShowcase = data.registryShowcase.map(item =>
  pick(item,"sequence desiredName registryCode systemId systemDesignation planetId planetCode previewedAt recordType"));
assert.ok(registryShowcase.length >= 50);

await build({
  configFile:false, root:resolve("showcase"), publicDir:assets, base:base+"/",
  plugins:[react()], define:{__PAGES_BASE__:JSON.stringify(base)},
  build:{ outDir, emptyOutDir:true, chunkSizeWarningLimit:1000 }
});
await writeFile(resolve(outDir,"systems.json"),JSON.stringify({systems,registryShowcase}));
const html = await readFile(resolve(outDir,"index.html"),"utf8");
assert.ok(html.includes(base+"/assets/"));
for (const asset of await readdir(resolve(outDir,"assets"))) {
  if (!/\.(js|css)$/.test(asset)) continue;
  const bundle = await readFile(resolve(outDir,"assets",asset),"utf8");
  assert.ok(!/\/api\/|PROCEED TO PAYMENT|VERIFY & OPEN/.test(bundle), "Unexpected private flow in "+asset);
  assert.ok(bundle.includes(base+"/atlas/"), "Check texture base in "+asset);
}
for (const [route,title] of [["gift/lily-chen","Lilium Aeternum — NOCTUA"],["resources","Astronomy Institutions — NOCTUA"]]) {
  await mkdir(resolve(outDir,route),{recursive:true});
  await writeFile(resolve(outDir,route,"index.html"),html.replace(/<title>.*?<\/title>/,"<title>"+title+"</title>"));
}
console.log("Pages atlas:", systems.length, "systems,", systems.reduce((n,s) => n+s.planets.length,0), "planets.");
