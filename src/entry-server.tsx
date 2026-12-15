/**
 * Build-time renderer (not shipped to browsers). scripts/prerender.mjs --body uses it to
 * write each public page's first-render HTML, which src/main.tsx then hydrates.
 * Effects never run here, so the HTML is exactly what React renders first in the browser.
 */
import { StrictMode } from "react";
// The web-stream build: it runs in Node 18+ and needs no Node-specific types.
import { renderToReadableStream } from "react-dom/server.browser";
import { StaticRouter } from "react-router";
import { AppRoutes } from "./App";
import { AuthProvider } from "@/lib/auth";
import { BASE } from "@/lib/base";

export async function render(url: string): Promise<string> {
  let failed: unknown = null;
  const stream = await renderToReadableStream(
    <StrictMode>
      <AuthProvider>
        <StaticRouter basename={BASE || undefined} location={BASE + url}>
          <AppRoutes />
        </StaticRouter>
      </AuthProvider>
    </StrictMode>,
    { onError(e) { failed = e; } },
  );
  // Wait for every lazy page so the HTML holds the page, not the loading state.
  await stream.allReady;
  const html = await new Response(stream).text();
  if (failed) throw failed;
  return html;
}
