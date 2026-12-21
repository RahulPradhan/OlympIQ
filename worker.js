const RENDER_URL = "https://olympiq-3h3u.onrender.com";

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === "/api" || url.pathname.startsWith("/api/")) {
      const target = new URL(url.pathname + url.search, RENDER_URL);
      const proxied = new Request(target, request);
      return fetch(proxied, { redirect: "manual" });
    }

    const assetRes = await env.ASSETS.fetch(request);
    const headers = new Headers(assetRes.headers);
    headers.set("Cross-Origin-Opener-Policy", "same-origin-allow-popups");
    return new Response(assetRes.body, {
      status: assetRes.status,
      statusText: assetRes.statusText,
      headers,
    });
  },

  async scheduled(controller, env, ctx) {
    ctx.waitUntil(fetch(`${RENDER_URL}/api/auth/config`).catch(() => {}));
  },
};
