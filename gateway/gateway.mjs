import http from "node:http";
import net from "node:net";
import { pathToFileURL } from "node:url";

const PUBLIC_PORT = Number(process.env.PORT || 3000);
const WEB_HOST = "127.0.0.1";
const WEB_PORT = Number(process.env.WEB_INTERNAL_PORT || 3002);
const ADMIN_HOST = "127.0.0.1";
const ADMIN_PORT = Number(process.env.ADMIN_INTERNAL_PORT || 3001);
const BACKEND_HOST = "127.0.0.1";
const BACKEND_PORT = Number(process.env.BACKEND_INTERNAL_PORT || 4000);

export function pickTarget(url = "/") {
  const pathname = url.split("?")[0] || "/";
  if (
    pathname === "/api" ||
    pathname.startsWith("/api/") ||
    pathname === "/files" ||
    pathname.startsWith("/files/")
  ) {
    return { host: BACKEND_HOST, port: BACKEND_PORT };
  }
  if (pathname === "/admin" || pathname.startsWith("/admin/")) {
    return { host: ADMIN_HOST, port: ADMIN_PORT };
  }
  return { host: WEB_HOST, port: WEB_PORT };
}

export function startGateway() {
  const server = http.createServer((req, res) => {
    const target = pickTarget(req.url);
    const incomingHost = req.headers.host || `localhost:${PUBLIC_PORT}`;

    const headers = {
      ...req.headers,
      host: incomingHost,
      "x-forwarded-host": incomingHost,
      "x-forwarded-proto": "http",
    };

    const proxyReq = http.request(
      {
        hostname: target.host,
        port: target.port,
        path: req.url,
        method: req.method,
        headers,
      },
      (proxyRes) => {
        const outHeaders = { ...proxyRes.headers };
        if (typeof outHeaders.location === "string") {
          outHeaders.location = outHeaders.location.replace(
            /^https?:\/\/(127\.0\.0\.1|localhost):(3001|3002|4000)/i,
            `http://${incomingHost}`
          );
        }
        res.writeHead(proxyRes.statusCode || 502, outHeaders);
        proxyRes.pipe(res, { end: true });
      }
    );

    proxyReq.on("error", (err) => {
      if (!res.headersSent) {
        res.writeHead(502, { "Content-Type": "text/plain" });
      }
      res.end(`Gateway error proxying ${req.url}: ${err.message}`);
    });

    req.pipe(proxyReq, { end: true });
  });

  server.on("upgrade", (req, clientSocket, head) => {
    const target = pickTarget(req.url);
    const upstream = net.connect(target.port, target.host, () => {
      const headerLines = [`${req.method} ${req.url} HTTP/${req.httpVersion}`];
      for (let i = 0; i < req.rawHeaders.length; i += 2) {
        headerLines.push(`${req.rawHeaders[i]}: ${req.rawHeaders[i + 1]}`);
      }
      headerLines.push("", "");
      upstream.write(headerLines.join("\r\n"));
      if (head && head.length > 0) {
        upstream.write(head);
      }
      clientSocket.pipe(upstream);
      upstream.pipe(clientSocket);
    });

    upstream.on("error", () => clientSocket.destroy());
    clientSocket.on("error", () => upstream.destroy());
  });

  return new Promise((resolve) => {
    server.listen(PUBLIC_PORT, () => resolve(server));
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  startGateway().then(() => {
    console.log(`Gateway listening on http://localhost:${PUBLIC_PORT}`);
  });
}
