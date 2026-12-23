import "@fontsource/baloo-2/600.css";
import "@fontsource/baloo-2/800.css";
import { createRoot } from "react-dom/client";
import { App } from "./App";
import "./styles.css";

// iPadOS ignores the page's zoom setting, so stop pinch-zoom here.
document.addEventListener("gesturestart", (e) => e.preventDefault());
document.addEventListener("contextmenu", (e) => e.preventDefault());

createRoot(document.getElementById("root")!).render(<App />);
