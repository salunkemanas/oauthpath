// "Attempt" step: real HTTP requests from our server against the endpoints the
// research step claims. A provider's authorize endpoint that answers, or an OIDC
// discovery document that lists the same token URL, upgrades a claim from
// "documented" to "probed". Requests carry no credentials.

import { lookup } from "node:dns/promises";
import net from "node:net";

export interface ProbeResult {
  label: string;
  url: string;
  method: "GET" | "POST";
  ok: boolean; // endpoint exists and behaves like what it claims to be
  status?: number;
  detail: string;
}

export interface EndpointClaims {
  authorizeUrl?: string;
  tokenUrl?: string;
  docsUrl?: string;
  consoleUrl?: string;
}

function isPrivateIp(ip: string): boolean {
  if (net.isIPv4(ip)) {
    const [a, b] = ip.split(".").map(Number);
    return (
      a === 10 || a === 127 || a === 0 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 100 && b >= 64 && b <= 127)
    );
  }
  const l = ip.toLowerCase();
  return l === "::1" || l.startsWith("fc") || l.startsWith("fd") || l.startsWith("fe80") || l.startsWith("::ffff:");
}

/** Only public https hosts. Blocks SSRF into our own network. */
async function assertPublicHttps(raw: string): Promise<URL> {
  const u = new URL(raw);
  if (u.protocol !== "https:") throw new Error("only https URLs are probed");
  if (net.isIP(u.hostname) || u.hostname === "localhost" || !u.hostname.includes(".")) throw new Error("host not allowed");
  const addrs = await lookup(u.hostname, { all: true });
  if (addrs.some((a) => isPrivateIp(a.address))) throw new Error("host resolves to a private address");
  return u;
}

async function req(url: string, method: "GET" | "POST", body?: string) {
  await assertPublicHttps(url);
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 7000);
  try {
    const res = await fetch(url, {
      method,
      redirect: "manual",
      signal: ctrl.signal,
      headers: {
        "User-Agent": "OAuthPath-probe/1.0 (+endpoint liveness check; no credentials)",
        ...(body ? { "Content-Type": "application/x-www-form-urlencoded" } : {}),
        Accept: "application/json, text/html;q=0.9",
      },
      body,
    });
    const text = (await res.text()).slice(0, 4000);
    return { status: res.status, location: res.headers.get("location") ?? undefined, text, contentType: res.headers.get("content-type") ?? "" };
  } finally {
    clearTimeout(t);
  }
}

function clean(u?: string) {
  if (!u) return undefined;
  try {
    const x = new URL(u.trim());
    return x.protocol === "https:" ? x.toString() : undefined;
  } catch {
    return undefined;
  }
}

export async function probeEndpoints(claims: EndpointClaims): Promise<ProbeResult[]> {
  const out: ProbeResult[] = [];
  const authorizeUrl = clean(claims.authorizeUrl);
  const tokenUrl = clean(claims.tokenUrl);

  const tasks: Promise<void>[] = [];

  if (authorizeUrl) {
    tasks.push(
      (async () => {
        try {
          const r = await req(authorizeUrl, "GET");
          // Without client_id a real authorize endpoint typically answers 302 (to login/error), 400, 401 or an HTML error page.
          const ok = r.status !== 404 && r.status < 500;
          out.push({
            label: "Authorize endpoint",
            url: authorizeUrl,
            method: "GET",
            ok,
            status: r.status,
            detail: ok
              ? `Answered HTTP ${r.status}${r.location ? ` → redirects to ${new URL(r.location, authorizeUrl).host}` : ""} with no client_id, consistent with a live OAuth authorize endpoint.`
              : `HTTP ${r.status}: endpoint may be wrong or moved.`,
          });
        } catch (e) {
          out.push({ label: "Authorize endpoint", url: authorizeUrl, method: "GET", ok: false, detail: `Request failed: ${(e as Error).message}` });
        }
      })(),
    );
  }

  if (tokenUrl) {
    tasks.push(
      (async () => {
        try {
          const r = await req(tokenUrl, "POST", "grant_type=authorization_code&code=probe");
          const looksOAuth = /invalid_(client|request|grant)|unauthorized_client|unsupported_grant_type|error/i.test(r.text);
          if (r.status === 404 && r.contentType.includes("json")) {
            // GitHub answers unknown clients with 404 {"error":"Not Found"}: alive, but indistinguishable without a real client_id.
            out.push({
              label: "Token endpoint",
              url: tokenUrl,
              method: "POST",
              ok: false,
              status: 404,
              detail: "Inconclusive: answered 404 with a JSON error body. Some providers (e.g. GitHub) do this for unknown clients, so a real client_id is needed to confirm.",
            });
            return;
          }
          const ok = r.status !== 404 && r.status < 500;
          out.push({
            label: "Token endpoint",
            url: tokenUrl,
            method: "POST",
            ok,
            status: r.status,
            detail: ok
              ? `Answered HTTP ${r.status} to a dummy code exchange${looksOAuth ? " with an OAuth-style error body" : ""}, so the endpoint exists.`
              : `HTTP ${r.status}: endpoint may be wrong or moved.`,
          });
        } catch (e) {
          out.push({ label: "Token endpoint", url: tokenUrl, method: "POST", ok: false, detail: `Request failed: ${(e as Error).message}` });
        }
      })(),
    );
  }

  // OIDC discovery on the authorization server's origin (and token origin, if different).
  // Try the origin root and the first path segment (LinkedIn serves it under /oauth/).
  const bases = new Set<string>();
  for (const u of [authorizeUrl, tokenUrl].filter(Boolean) as string[]) {
    const x = new URL(u);
    bases.add(x.origin);
    const seg = x.pathname.split("/").filter(Boolean)[0];
    if (seg) bases.add(`${x.origin}/${seg}`);
  }
  const discoveryResults: ProbeResult[] = [];
  for (const base of bases) {
    const discovery = `${base}/.well-known/openid-configuration`;
    tasks.push(
      (async () => {
        try {
          const r = await req(discovery, "GET");
          if (r.status === 200 && r.contentType.includes("json")) {
            const d = JSON.parse(r.text) as { authorization_endpoint?: string; token_endpoint?: string; scopes_supported?: string[] };
            const match =
              (!authorizeUrl || d.authorization_endpoint === authorizeUrl) && (!tokenUrl || d.token_endpoint === tokenUrl);
            discoveryResults.push({
              label: "OIDC discovery",
              url: discovery,
              method: "GET",
              ok: true,
              status: 200,
              detail: `Found. authorization_endpoint=${d.authorization_endpoint ?? "n/a"}, token_endpoint=${d.token_endpoint ?? "n/a"}${
                match
                  ? " (matches research)"
                  : ". Differs from the OAuth endpoints in research: the provider may run 'Sign in with…' (OIDC) separately from API authorization (Slack does). Use the one your integration needs."
              }${d.scopes_supported?.length ? `; ${d.scopes_supported.length} scopes advertised` : ""}.`,
            });
          } else {
            discoveryResults.push({ label: "OIDC discovery", url: discovery, method: "GET", ok: false, status: r.status, detail: `No discovery document (HTTP ${r.status}).` });
          }
        } catch (e) {
          discoveryResults.push({ label: "OIDC discovery", url: discovery, method: "GET", ok: false, detail: `Request failed: ${(e as Error).message}` });
        }
      })(),
    );
  }

  // Report discovery once: the documents found, or a single "none found" line.
  const discoveryDone = Promise.all(tasks).then(() => {
    const found = discoveryResults.filter((d) => d.ok);
    if (found.length) out.push(...found);
    else if (discoveryResults.length)
      out.push({
        label: "OIDC discovery",
        url: discoveryResults.map((d) => d.url).join(" , "),
        method: "GET",
        ok: false,
        detail: "No OpenID discovery document at the usual locations. Normal for OAuth-only providers; endpoints rely on docs.",
      });
  });

  for (const [label, u] of [
    ["Docs page", clean(claims.docsUrl)],
    ["Developer console", clean(claims.consoleUrl)],
  ] as const) {
    if (!u) continue;
    tasks.push(
      (async () => {
        try {
          const r = await req(u, "GET");
          const ok = r.status < 400;
          const authWall = label === "Developer console" && [401, 403, 404].includes(r.status);
          out.push({
            label,
            url: u,
            method: "GET",
            ok,
            status: r.status,
            detail: ok
              ? `Reachable (HTTP ${r.status}).`
              : authWall
                ? `HTTP ${r.status} when signed out. Consoles often hide behind sign-in (GitHub returns 404), so this can't be checked without an account.`
                : `HTTP ${r.status}: link may be stale.`,
          });
        } catch (e) {
          out.push({ label, url: u, method: "GET", ok: false, detail: `Request failed: ${(e as Error).message}` });
        }
      })(),
    );
  }

  await Promise.all(tasks);
  await discoveryDone;
  return out;
}
