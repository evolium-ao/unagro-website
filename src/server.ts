import {
  AngularNodeAppEngine,
  createNodeRequestHandler,
  isMainModule,
  writeResponseToNodeResponse,
} from '@angular/ssr/node';
import express from 'express';
import { join } from 'node:path';
import { environment } from './environments/environment';

const browserDistFolder = join(import.meta.dirname, '../browser');

const app = express();
app.disable('x-powered-by');

/**
 * Content-Security-Policy do site. Cada origem externa está aqui por uma razão:
 * a API (`environment.apiUrl`, por isso o ambiente de desenvolvimento também
 * funciona), a MyMemory (`TraducaoAutomaticaService`), o Google Fonts
 * (`index.html`) e o mapa do Google (`MapaGoogleComponent`). As imagens vêm em
 * URLs da API, daí `https:` no `img-src`. Um recurso externo novo tem de entrar
 * aqui, ou o navegador bloqueia-o.
 *
 * `script-src 'unsafe-inline'` é obrigatório: o Angular escreve scripts inline em
 * cada página (contrato do event replay, `__jsaction_bootstrap`) e as rotas
 * pré-renderizadas não permitem um nonce por pedido. Mesmo assim a política
 * impede scripts de outros domínios e o envio de dados para fora (`connect-src`).
 */
const CSP = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' data: https://fonts.gstatic.com",
  "img-src 'self' data: blob: https:",
  `connect-src 'self' ${new URL(environment.apiUrl).origin} https://api.mymemory.translated.net`,
  'frame-src https://www.google.com',
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'self'",
  ...(environment.producao ? ['upgrade-insecure-requests'] : []),
].join('; ');

/** Cabeçalhos de segurança em todas as respostas (estáticos e SSR). */
app.use((_req, res, next) => {
  res.setHeader('Content-Security-Policy', CSP);
  res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=()');
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
  next();
});
const angularApp = new AngularNodeAppEngine({
  // Atrás de proxy reverso: aceitar os cabeçalhos X-Forwarded-*. Seguro só porque
  // o `Host` e o `X-Forwarded-Host` são validados contra o `allowedHosts` do
  // `angular.json` (host fora da lista → 400). Nunca voltar a pôr "*" lá: outros
  // domínios (staging, novos) entram na lista ou na variável `NG_ALLOWED_HOSTS`.
  // Restringir a lista de cabeçalhos aqui faria cair em CSR sempre que o proxy
  // enviasse `X-Forwarded-For`.
  trustProxyHeaders: true,
});

/**
 * Example Express Rest API endpoints can be defined here.
 * Uncomment and define endpoints as necessary.
 *
 * Example:
 * ```ts
 * app.get('/api/{*splat}', (req, res) => {
 *   // Handle API request
 * });
 * ```
 */

/**
 * Serve static files from /browser
 */
app.use(
  express.static(browserDistFolder, {
    maxAge: '1y',
    index: false,
    redirect: false,
  }),
);

/**
 * Handle all other requests by rendering the Angular application.
 */
app.use((req, res, next) => {
  angularApp
    .handle(req)
    .then((response) =>
      response ? writeResponseToNodeResponse(response, res) : next(),
    )
    .catch(next);
});

/**
 * Start the server if this module is the main entry point, or it is ran via PM2.
 * The server listens on the port defined by the `PORT` environment variable, or defaults to 4000.
 */
if (isMainModule(import.meta.url) || process.env['pm_id']) {
  const port = process.env['PORT'] || 4000;
  app.listen(port, (error) => {
    if (error) {
      throw error;
    }

    console.log(`Node Express server listening on http://localhost:${port}`);
  });
}

/**
 * Request handler used by the Angular CLI (for dev-server and during build) or Firebase Cloud Functions.
 */
export const reqHandler = createNodeRequestHandler(app);
