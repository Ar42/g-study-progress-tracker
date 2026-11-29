import { defineConfig, loadEnv, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

/**
 * Serves netlify/functions/*.mjs at /.netlify/functions/<name> during `yarn dev`,
 * so server auth and the sheet proxy work locally exactly as on Netlify.
 * Server-only env vars (no VITE_ prefix) are read from .env here and never
 * reach the browser bundle.
 */
function netlifyFunctionsDev(): Plugin {
  return {
    name: "netlify-functions-dev",
    apply: "serve",
    configureServer(server) {
      const env = loadEnv(server.config.mode, process.cwd(), "");
      for (const [k, v] of Object.entries(env)) if (!k.startsWith("VITE_") && process.env[k] === undefined) process.env[k] = v;

      server.middlewares.use(async (req, res, next) => {
        const match = /^\/\.netlify\/functions\/([a-z0-9-]+)/i.exec(req.url ?? "");
        if (!match) return next();
        try {
          const mod = (await server.ssrLoadModule(`/netlify/functions/${match[1]}.mjs`)) as {
            handler: (event: unknown) => Promise<{ statusCode: number; headers?: Record<string, string>; body?: string }>;
          };
          const chunks: Buffer[] = [];
          for await (const chunk of req) chunks.push(chunk as Buffer);
          const url = new URL(req.url ?? "/", "http://localhost");
          const result = await mod.handler({
            httpMethod: req.method,
            headers: req.headers,
            queryStringParameters: Object.fromEntries(url.searchParams),
            body: Buffer.concat(chunks).toString("utf8"),
          });
          res.statusCode = result.statusCode;
          for (const [k, v] of Object.entries(result.headers ?? {})) res.setHeader(k, v);
          res.end(result.body ?? "");
        } catch (e) {
          res.statusCode = 500;
          res.setHeader("Content-Type", "application/json");
          res.end(JSON.stringify({ status: "error", message: e instanceof Error ? e.message : String(e) }));
        }
      });
    },
  };
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss(), netlifyFunctionsDev()],
});
