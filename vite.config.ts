import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
// Publishes public/ with every results file projected (withheld names
// redacted): docs/public-data-privacy.md.
import { publicDataPlugin } from "./scripts/lib/vitePublicData.mjs";

export default defineConfig({
  plugins: [react(), publicDataPlugin()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
});
