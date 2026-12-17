// An orthographic ray through each pixel intersects the front of the unit sphere.
// Cache the surface coordinates and lighting while only the longitude changes.
export type Surface = { day: Uint8ClampedArray; night?: Uint8ClampedArray; clouds?: Uint8ClampedArray };
const tau = 2 * Math.PI;
export const globeNames: Record<string, string> = { earth: "earth_daymap", venus: "venus_atmosphere" };
export const startingLongitude = (id: string) => id === "earth" ? .258 : id === "jupiter" ? .22 : 0;

export function project(size: number, id: string, latitude: number) {
  const earth = id === "earth", sun = id === "sun", ringed = id === "saturn";
  const axis = ringed ? -.32 : id === "uranus" ? 1.42 : earth ? -.15 : -.07;
  const ca = Math.cos(axis), sa = Math.sin(axis), cl = Math.cos(latitude), sl = Math.sin(latitude);
  const pixels = size * size;
  const offset = new Int32Array(pixels), row = new Int32Array(pixels), lon = new Int32Array(pixels);
  const light = new Float32Array(pixels), scatter = new Float32Array(pixels);
  const glint = new Float32Array(pixels), dark = new Float32Array(pixels);
  const rgb = new Uint8ClampedArray(pixels * 4);
  let count = 0;
  for (let j=0; j<size; j++) for (let i=0; i<size; i++) {
    const x = (2*i+1)/size-1, y = 1-(2*j+1)/size;
    const d = 1-x*x-y*y;
    if (d < 0) continue;
    const z = Math.sqrt(d), u = ca*x-sa*y, v = sa*x+ca*y;
    const incidence = -.805*x+.445*y+.394*z;
    const arc = Math.max(0, Math.min(1, .48 + incidence*1.9));
    const shade = arc*arc*(3-2*arc);
    const k = count++;
    offset[k] = (j*size+i)*4;
    rgb[offset[k]+3] = Math.min(255, d*size*80);
    // All equirectangular source textures are 2048 x 1024.
    row[k] = Math.min(1023, Math.floor((.5-Math.asin(Math.max(-1,Math.min(1,v*cl+z*sl)))/Math.PI)*1024))*2048;
    lon[k] = Math.floor((.5+Math.atan2(u,z*cl-v*sl)/tau)*2048);
    light[k] = sun ? .86+.42*z : (earth ? .034 : .1)+shade*(.21+Math.sqrt(Math.max(0,incidence))*(earth?.81:1.03));
    dark[k] = (1-shade)*(.75+z*.48);
    scatter[k] = sun ? 0 : (earth ? .055*shade+Math.pow(1-z,3.6)*(.17+1.22*shade)+.19*(1-z)*shade : (.07+.27*shade)*Math.pow(1-z,4));
    glint[k] = earth ? Math.pow(Math.max(0,-.482*x+.267*y+.834*z),42) * 104 : 0;
  }
  return function render({day, night, clouds}: Surface, longitude: number, drift: number) {
    const spin = Math.floor(longitude*2048), wind = Math.floor(drift*2048);
    for (let k=0; k<count; k++) {
      const p = offset[k], t = lon[k]+spin, sample = (row[k]+(t & 2047))*4;
      const a = light[k], haze = scatter[k];
      const r = day[sample], g = day[sample+1], b = day[sample+2];
      if (earth && clouds && night) {
        const cloud = Math.min(1,clouds[(row[k]+((t+wind)&2047))*4]*.0053);
        const sea = b > r*1.48 && b > g*1.16;
        const lit = a*(1-cloud*.98), city = dark[k]*(1-cloud*.64);
        const white = cloud*a*234+(sea ? glint[k]*(1-cloud) : 0);
        rgb[p] = r*lit*.96 + white + night[sample]*city*1.76 + haze*61;
        rgb[p+1] = g*lit*(sea?1.36:1.04) + white*1.04 + night[sample+1]*city*1.47 + haze*150;
        rgb[p+2] = b*lit*(sea?1.47:1.08) + white*1.1 + night[sample+2]*city*.9 + haze*248 + 5;
      } else {
        rgb[p]=r*a+haze*115;
        rgb[p+1]=g*a+haze*162;
        rgb[p+2]=b*a+haze*220;
      }
    }
    return rgb;
  };
}
