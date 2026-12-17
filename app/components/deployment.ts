// The Worker runs at the origin root; GitHub Pages serves the atlas under a repository path.
declare const __PAGES_BASE__: string;
export const pagesBase = typeof __PAGES_BASE__ === "string" ? __PAGES_BASE__ : "";
export const atlasPath = pagesBase + "/atlas/";
export const labUrl = "https://noctua-celestial-lab.yao1230.chatgpt.site";
