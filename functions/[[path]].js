/**
 * Cloudflare Pages Function: [[path]].js
 * 
 * Handles routing for 404.foxus.pro ("DEAD AIR // 404.0" — FILE 04-A: "The Last Transmission")
 * 
 * Routing Rules:
 * 1. GET / and /index.html: Pass through to context.next() so public/index.html renders cleanly with HTTP 200.
 * 2. Real static assets (/styles.css, /receiver.js, /audio/*, /favicon.ico): Pass through to context.next().
 * 3. Any missing route (/weather/moon, /lost, /a/b/c): Fetches /404.html via context.env.ASSETS.fetch and
 *    returns its body with HTTP status 404 and content-type: text/html; charset=utf-8.
 */

export async function onRequest(context) {
  const { request, env } = context;
  const url = new URL(request.url);
  const pathname = url.pathname;

  // 1. Root and index.html pass through directly to serve public/index.html (HTTP 200)
  if (pathname === '/' || pathname === '/index.html') {
    return context.next();
  }

  // 2. Existing static files (/styles.css, /receiver.js, /audio/*, etc.) pass through directly
  const staticExtensions = [
    '.css', '.js', '.mjs', '.mp3', '.wav', '.ogg',
    '.png', '.jpg', '.jpeg', '.gif', '.svg', '.ico',
    '.woff', '.woff2', '.ttf', '.json', '.txt'
  ];
  const isStaticAsset = staticExtensions.some((ext) => pathname.toLowerCase().endsWith(ext)) || pathname.startsWith('/audio/');

  if (isStaticAsset) {
    return context.next();
  }

  // 3. For any other missing single or nested route (e.g. /weather/moon, /harbour-log/last-ferry, /lost):
  // Fetch /404.html from ASSETS and return with a TRUE HTTP 404 status code (never 200, never a redirect)
  if (env && env.ASSETS) {
    try {
      const notFoundRequest = new Request(new URL('/404.html', request.url));
      const notFoundResponse = await env.ASSETS.fetch(notFoundRequest);

      return new Response(notFoundResponse.body, {
        status: 404,
        statusText: 'Not Found',
        headers: {
          'content-type': 'text/html; charset=utf-8',
          'x-station-carrier': 'DEAD-AIR-404.0',
          'x-station-callsign': 'FOXUS-404',
          'cache-control': 'no-cache, no-store, must-revalidate',
        },
      });
    } catch (_) {
      // Fallback if asset fetch encounters an unexpected error
    }
  }

  // Fallback for local testing harnesses without env.ASSETS binding
  try {
    const nextResponse = await context.next();
    return new Response(nextResponse.body, {
      status: 404,
      statusText: 'Not Found',
      headers: {
        'content-type': 'text/html; charset=utf-8',
        'x-station-carrier': 'DEAD-AIR-404.0',
      },
    });
  } catch (_) {
    return new Response('404 Not Found - Dead Air Carrier', {
      status: 404,
      headers: { 'content-type': 'text/plain; charset=utf-8' },
    });
  }
}
