import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// The dev server is started by server/index.ts, so the app and its API share one address.
export default defineConfig({ plugins: [react()], build: { chunkSizeWarningLimit: 900 } });
