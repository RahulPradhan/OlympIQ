export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === "/api" || url.pathname.startsWith("/api/")) {
      // const target = new URL(url.pathname + url.search, "https://olympiq-api.onrender.com");
      const target = new URL(url.pathname + url.search, "https://olympiabee.onrender.com");


      const proxied = new Request(target, request);

      return fetch(proxied, { redirect: "manual" });
    }

    return env.ASSETS.fetch(request);
  }
};
