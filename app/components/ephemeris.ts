// Relative phase is independent of the display's compressed radial scale.
type Elements = { epochAngleDeg:number; periodDays:number; eccentricity?:number };

export function eccentricityFor(orbit:Elements) {
  return Math.min(Math.max(orbit.eccentricity ?? 0, 0), .72);
}

export function orbitalPhase(orbit:Elements, days:number) {
  const e = eccentricityFor(orbit);
  const mean = (orbit.epochAngleDeg/360 + days/ orbit.periodDays) % 1 * Math.PI * 2;
  let angle = mean;
  for(let i=0;i<10;i++) {
    const correction=(angle-e*Math.sin(angle)-mean)/(1-e*Math.cos(angle));
    angle-=correction;
    if(Math.abs(correction)<1e-10) break;
  }
  return angle;
}

export function projectedOrbit(orbit:Elements, radius:number, elapsedDays:number, cx:number, cy:number) {
  const e = eccentricityFor(orbit), angle = orbitalPhase(orbit, elapsedDays);
  const tilt = -.18, c = Math.cos(tilt), s = Math.sin(tilt);
  const ax = cx - c*radius*e, ay = cy - s*radius*e;
  const minor = radius * Math.sqrt(1-e*e) * .56;
  const u = radius*Math.cos(angle), v=minor*Math.sin(angle);
  return {ax, ay, radius, minor, tilt, angle, x:ax+c*u-s*v, y:ay+s*u+c*v};
}
