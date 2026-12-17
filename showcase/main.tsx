import { createRoot } from "react-dom/client";
import "../app/globals.css";
import "../app/experience.css";
import "../app/atlas.css";
import { pagesBase } from "../app/components/deployment";
import Home from "../app/page";
import Resources from "../app/resources/page";
import Lily from "./Lily";

const path = location.pathname.slice(pagesBase.length).replace(/(\/index\.html|\/)$/, "");
const Page = path === "/gift/lily-chen" ? Lily : path === "/resources" ? Resources : Home;
createRoot(document.getElementById("atlas")!).render(<Page />);
if (location.hash) requestAnimationFrame(() => {
  document.getElementById(location.hash.slice(1))?.scrollIntoView({behavior:"instant"});
});
