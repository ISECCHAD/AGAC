import { StrictMode } from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import "@fontsource-variable/inter/wght.css";
import "@fontsource-variable/manrope/wght.css";
import "@fontsource-variable/source-serif-4/wght.css";
// Arabic glyphs only: unicode-range means French and English pages never download it.
import "@fontsource-variable/noto-sans-arabic/wght.css";
import "@/styles/index.css";
import App from "./App";

const root = document.getElementById("root")!;
const app = <StrictMode><App /></StrictMode>;
// Pages pre-rendered at build time (scripts/prerender.mjs --body) already hold their HTML:
// React takes it over instead of rebuilding it, so text and images show before the JS runs.
if (root.hasChildNodes()) hydrateRoot(root, app);
else createRoot(root).render(app);
