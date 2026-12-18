import { Hono } from "hono";
import { getCookie, setCookie, deleteCookie } from "hono/cookie";
import { SignJWT, jwtVerify } from "jose";

type Env = {
  ASSETS: { fetch: (request: Request) => Promise<Response> };
  GOOGLE_CLIENT_ID: string;
  GOOGLE_CLIENT_SECRET: string;
  GOOGLE_REDIRECT_URI: string;
  CLIENT_URL: string;
  SESSION_SECRET: string;
};

const app = new Hono<{ Bindings: Env }>();

const SESSION_COOKIE = "olympiq_session";
const STATE_COOKIE = "oauth_state";
const SESSION_TTL = 60 * 60 * 24 * 7;

const key = (s: string) => new TextEncoder().encode(s);

app.get("/api/health", (c) => c.json({ ok: true }));

app.get("/api/auth/config", (c) => {
  if (!c.env.GOOGLE_CLIENT_ID) {
    return c.json({ error: "GOOGLE_CLIENT_ID is not configured on the server" }, 500);
  }
  return c.json({ clientId: c.env.GOOGLE_CLIENT_ID });
});

app.get("/api/auth/google", (c) => {
  const state = crypto.randomUUID();
  setCookie(c, STATE_COOKIE, state, {
    httpOnly: true, secure: true, sameSite: "Lax", path: "/", maxAge: 600,
  });
  const url = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  url.searchParams.set("client_id", c.env.GOOGLE_CLIENT_ID);
  url.searchParams.set("redirect_uri", c.env.GOOGLE_REDIRECT_URI);
  url.searchParams.set("response_type", "code");
  url.searchParams.set("scope", "openid email profile");
  url.searchParams.set("state", state);
  url.searchParams.set("prompt", "select_account");
  return c.redirect(url.toString());
});

app.get("/api/auth/google/callback", async (c) => {
  const code = c.req.query("code");
  const state = c.req.query("state");
  const expectedState = getCookie(c, STATE_COOKIE);

  if (!code || !state || !expectedState || state !== expectedState) {
    return c.json({ error: "invalid_state" }, 400);
  }
  deleteCookie(c, STATE_COOKIE, { path: "/" });

  const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: c.env.GOOGLE_CLIENT_ID,
      client_secret: c.env.GOOGLE_CLIENT_SECRET,
      redirect_uri: c.env.GOOGLE_REDIRECT_URI,
      grant_type: "authorization_code",
    }),
  });

  if (!tokenRes.ok) {
    return c.json({ error: "token_exchange_failed", detail: await tokenRes.text() }, 502);
  }

  const tokens = (await tokenRes.json()) as { access_token?: string };

  const userRes = await fetch("https://openidconnect.googleapis.com/v1/userinfo", {
    headers: { Authorization: `Bearer ${tokens.access_token}` },
  });

  if (!userRes.ok) return c.json({ error: "userinfo_failed" }, 502);

  const user = (await userRes.json()) as {
    sub: string; email?: string; name?: string; picture?: string;
  };

  const session = await new SignJWT({
    sub: user.sub, email: user.email, name: user.name, picture: user.picture,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${SESSION_TTL}s`)
    .sign(key(c.env.SESSION_SECRET));

  setCookie(c, SESSION_COOKIE, session, {
    httpOnly: true, secure: true, sameSite: "Lax", path: "/", maxAge: SESSION_TTL,
  });

  return c.redirect(c.env.CLIENT_URL || "/");
});

app.get("/api/auth/me", async (c) => {
  const token = getCookie(c, SESSION_COOKIE);
  if (!token) return c.json({ user: null }, 401);
  try {
    const { payload } = await jwtVerify(token, key(c.env.SESSION_SECRET));
    return c.json({ user: payload });
  } catch {
    return c.json({ user: null }, 401);
  }
});

app.post("/api/auth/logout", (c) => {
  deleteCookie(c, SESSION_COOKIE, { path: "/" });
  return c.json({ ok: true });
});

app.all("/api/*", (c) => c.json({ error: "not_found" }, 404));

app.get("*", (c) => c.env.ASSETS.fetch(c.req.raw));

export default app;
