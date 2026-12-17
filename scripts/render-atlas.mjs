// Run with Node 22.13+ and --experimental-strip-types from the checkout.
import sharp from "sharp";
import {project, startingLongitude, globeNames} from "../app/components/globe.ts";
const read = file => sharp("public/atlas/"+file+".jpg").ensureAlpha().raw().toBuffer();
for (const id of ["sun","mercury","venus","earth","moon","mars","jupiter","saturn","uranus","neptune"]) {
  const day = await read(globeNames[id] ?? id);
  const surface = {day};
  if (id === "earth") {
    surface.night = await read("earth_nightmap");
    surface.clouds = await read("earth_clouds");
  }
  const width = id === "earth" ? 980 : 400;
  const pixels = project(width,id,.23)(surface,startingLongitude(id),0);
  const shot = sharp(Buffer.from(pixels),{raw:{width,height:width,channels:4}});
  if (id === "earth") await shot.clone().webp({quality:91}).toFile("public/atlas/first-light.webp");
  await shot.resize(144).webp({quality:93}).toFile("public/atlas/"+id+"-mini.webp");
}
