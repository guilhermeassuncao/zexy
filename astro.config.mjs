import { defineConfig } from "astro/config";

export default defineConfig({
  site: "https://zexy.com.br",
  output: "static",
  trailingSlash: "always",
  devToolbar: { enabled: false },
});
