/**
 * Cloudflare Pages Function: [[path]].js
 * 
 * Handles all routing for 404.foxus.pro ("DEAD AIR // 404.0")
 * 
 * Routing Rules:
 * 1. GET / and /index.html -> Serves public/index.html with HTTP 200.
 * 2. Existing static assets (/styles.css, /receiver.js, /audio/*, etc.) -> Serves normally.
 * 3. Any missing route (/lost, /a/b/c, /late-night/tape-04, etc.) -> Serves public/404.html with TRUE HTTP 404 status.
 */

export async function onRequest(context) {
  const { request, env } = context;
  const url = new URL(request.url);
  const pathname = url.pathname;

  // 1. Root and index.html explicitly serve the main Signal Archive page (HTTP 200)
  if (pathname === '/' || pathname === '/index.html') {
    if (env && env.ASSETS) {
      return env.ASSETS.fetch(request);
    }
    return context.next();
  }

  // 2. Check if the requested URL maps to a real static file in public/
  if (env && env.ASSETS) {
    const assetResponse = await env.ASSETS.fetch(request);
    // If the asset was found and is not a 404, return it (styles.css, receiver.js, audio, etc.)
    if (assetResponse.status !== 404) {
      return assetResponse;
    }

    // 3. Asset not found: Fetch 404.html from ASSETS and return with TRUE HTTP 404 status
    const notFoundUrl = new URL('/404.html', request.url);
    const notFoundResponse = await env.ASSETS.fetch(notFoundUrl);

    // Clone headers from 404.html response, ensure HTML content-type & station identification
    const headers = new Headers(notFoundResponse.headers);
    headers.set('content-type', 'text/html; charset=utf-8');
    headers.set('x-station-carrier', 'DEAD-AIR-404.0');
    headers.set('x-station-callsign', 'FOXUS-404');
    headers.set('cache-control', 'no-cache, no-store, must-revalidate');

    return new Response(notFoundResponse.body, {
      status: 404,
      statusText: 'Not Found',
      headers,
    });
  }

  // Fallback for local mock/harness environments without ASSETS binding
  try {
    const nextResponse = await context.next();
    if (nextResponse.status === 404) {
      return new Response(nextResponse.body, {
        status: 404,
        statusText: 'Not Found',
        headers: nextResponse.headers,
      });
    }
    return nextResponse;
  } catch (err) {
    return new Response('404 Dead Air Carrier Not Found', { status: 404 });
  }
}
