type World = {
  id:string; type:string; state:string; orbitColor:string; equilibriumTemp:number;
  composition:{label:string;value:number}[];
};
export type WorldKind = "bands"|"ice"|"magma"|"basalt"|"ocean";

export function planetProfile(world:World) {
  const {id,type,equilibriumTemp:kelvin}=world;
  const gas=/gas|giant|neptune|jovian|巨行星|海王星/i.test(type);
  const ice=/ice|frozen|crystalline|冰質|冰凍/i.test(type) || kelvin<145;
  const oceanic=/ocean|water|海洋/i.test(type) || world.composition.some(c=>/water|水/i.test(c.label)&&c.value>=30);
  const molten=/lava|molten|mineral terrestrial|熔岩/i.test(type) || kelvin>650;
  const kind:WorldKind=gas?"bands":ice?"ice":molten?"magma":oceanic?"ocean":"basalt";
  const faint=/faint ring/i.test(world.state)||id==="PL-LC-2026-C";
  const broadRing = /ringed|prominent rings/i.test(type+" "+world.state);
  const ringWidth = faint ? .33 : broadRing ? .81 : gas && !/neptune|海王星/i.test(type) ? .54 : 0;
  const seed=Array.from(id).reduce((h,c)=>Math.imul(h^c.charCodeAt(0),16777619)>>>0,2166136261)/4294967296;
  return {kind,ringWidth,seed,ringOpacity:faint ? .33 : broadRing ? .92 : .56};
}
