# TODO-OWASP — unagro-site

Gerado: 2026-12-11 · Reauditoria: 2026-12-11 (sem achados novos; 5 pendentes confirmadas no código) · Relatório: relatorio-unagro-site-owasp.pdf
Pendentes: 0 (Crítica 0 · Alta 0 · Média 0 · Baixa 0) · Resolvidas: 8

Resolver uma de cada vez com `/diagnostic-web-app tarefa`.

---

## [x] OWASP-001 · Alta · A03 Supply Chain — Pacotes Angular SSR com vulnerabilidades conhecidas (XSS, SSRF, open redirect, DoS)
- **Localização:** `package.json:20-22` (instalado `@angular/platform-server`, `@angular/router`, `@angular/ssr` 21.2.21)
- **Evidência:** `npm audit`: @angular/platform-server ≤ 21.2.24 (GHSA-v3p8-whq6-r5jg, GHSA-j3r3-mxqp-r2p4 XSS no SSR; GHSA-f6mr-pjwc-34m4 SSRF; GHSA-w739-gvwx-grc3 open redirect; GHSA-f67j-2jqw-jpq7 DoS); @angular/router (3× DoS no SSR); @angular/ssr (GHSA-7g7c-h8rr-7p6q)
- **Impacto:** Pacotes no caminho de cada pedido SSR: DoS do processo Node, redireccionamento para domínios externos, SSRF combinado com OWASP-002.
- **Recomendação:** `ng update @angular/core @angular/cli @angular/ssr` para versão > 21.2.24; voltar a correr `npm audit --omit=dev` e incluí-lo no build.
- **Resolvida:** 2026-12-11 — @angular/common, compiler, core, forms, platform-browser, platform-server, router e compiler-cli 21.2.21 → 21.2.27; @angular/ssr, build e cli 21.2.21 → 21.2.33. `npm audit --omit=dev` já não lista pacotes @angular; `npm run build` OK (14 rotas pré-renderizadas); `ng test` 20/20 OK (ficheiros: package.json, package-lock.json)

## [x] OWASP-002 · Média · A02 Configuração — Validação do Host desactivada no SSR (`allowedHosts: ["*"]`) com X-Forwarded-* aceites
- **Localização:** `angular.json:44-46` · `src/server.ts:13-16`
- **Evidência:** `"allowedHosts": ["*"]` · `new AngularNodeAppEngine({ trustProxyHeaders: true })`
- **Impacto:** O cliente impõe o host usado no SSR: SSRF, envenenamento de cache, links com domínio do atacante.
- **Recomendação:** Listar só os domínios reais (`agrosophia.ao`, `www.agrosophia.ao`) ou usar `NG_ALLOWED_HOSTS`; o proxy deve substituir `X-Forwarded-Host/Proto`.
- **Resolvida:** 2026-12-11 — `allowedHosts` restrito a `agrosophia.ao`, `*.agrosophia.ao`, `unagro.evofenix.it.ao` e `localhost` (healthcheck do Docker); `trustProxyHeaders` mantido e documentado (o X-Forwarded-Host passa a ser validado contra a lista). Verificado localmente: hosts permitidos → 200; `Host`/`X-Forwarded-Host` estranho → 400. Build e `ng test` 20/20 OK (ficheiros: angular.json, src/server.ts)

## [x] OWASP-003 · Média · A02 Configuração — Cabeçalhos de segurança HTTP em falta no servidor Express
- **Localização:** `src/server.ts:12-51`
- **Evidência:** `const app = express();` sem helmet/CSP/HSTS/X-Frame-Options/nosniff/Referrer-Policy; `x-powered-by: Express` activo
- **Impacto:** XSS sem segunda barreira (roubo do token), clickjacking, downgrade para HTTP, exposição da tecnologia.
- **Recomendação:** `helmet` (ou cabeçalhos no proxy) com CSP restritiva (self, Google Fonts, API, www.google.com para o mapa), HSTS, `frame-ancestors 'self'`, nosniff, Referrer-Policy; `app.disable('x-powered-by')`.
- **Resolvida:** 2026-12-11 — middleware sem dependências novas em `src/server.ts` com CSP aplicada (`default-src 'self'`, `connect-src` só API + MyMemory, `frame-src` Google Maps, `object-src 'none'`, `frame-ancestors 'self'`, `upgrade-insecure-requests` em produção), HSTS, X-Frame-Options, nosniff, Referrer-Policy, Permissions-Policy, COOP; `x-powered-by` desligado. Limite: `script-src 'unsafe-inline'` necessário pelos scripts inline do Angular nas rotas pré-renderizadas. Verificado no navegador (início, contactos com mapa, EN com MyMemory): 0 violações de CSP; build e `ng test` 20/20 OK (ficheiros: src/server.ts)

## [x] OWASP-004 · Média · A07 Autenticação — Token de sessão em localStorage/sessionStorage, sem expiração nem logout
- **Localização:** `src/app/core/servicos/sessao.service.ts:39-40`
- **Evidência:** `destino.setItem('unagro.sessao', JSON.stringify(sessao))`; `terminar()` (linha 46) nunca é chamado
- **Impacto:** Qualquer script na página lê o token; com "Lembrar-me" fica no disco indefinidamente, sem forma de terminar a sessão.
- **Recomendação:** Cookie `HttpOnly; Secure; SameSite` emitido pela API (Sanctum SPA); ou guardar expiração, criar acção de saída com `terminar()` + endpoint de logout que revogue o token; aplicar CSP (OWASP-003).
- **Resolvida:** 2026-12-11 — sessão guardada com prazo (7 dias com "Lembrar-me", 12 h sem); expirada, malformada ou no formato antigo é apagada ao ler; `tokenValido()` termina a sessão fora do prazo; o interceptor só envia token válido e termina a sessão num 401 da API; `sair()` revoga o token em `POST /v1/auth/utente/logout` e o botão "Sair" (só com sessão) limpa sempre a sessão local. 5 testes novos; `ng test` 25/25 e build OK. Pendente no backend: cookie HttpOnly/Sanctum SPA e expiração do token no servidor (ficheiros: sessao.service.ts, sessao.service.spec.ts, token.interceptor.ts, autenticacao.service.ts, barra-topo.component.ts)

## [x] OWASP-005 · Baixa · A02 Configuração — E-mail pessoal no bundle público e enviado ao serviço de tradução
- **Localização:** `src/environments/environment.production.ts:12` · `src/app/core/traducao/traducao-automatica.service.ts:40`
- **Evidência:** `traducaoEmail: 'a****@evolium.ao'` · `parametros['de'] = environment.traducaoEmail`
- **Impacto:** Endereço de um colaborador legível por qualquer visitante (spam/phishing); quota MyMemory associada esgotável por terceiros.
- **Recomendação:** Endereço institucional genérico ou remover; idealmente traduzir no backend/servidor SSR.
- **Resolvida:** 2026-12-14 — e-mail removido (`traducaoEmail: ''`) nos dois environments, com comentário a explicar porquê; o serviço já ignora o valor vazio, por isso a MyMemory passa a usar a quota anónima por visitante. Nenhuma ocorrência do domínio do e-mail em `src/` nem em `dist/`; build OK (14 rotas pré-renderizadas); `ng test` 25/25 OK. Limite: o endereço continua no histórico git (ficheiros: environment.ts, environment.production.ts)

## [x] OWASP-006 · Baixa · A03 Supply Chain — Dependências transitivas do Express e de ferramentas com avisos
- **Localização:** `package.json:28` (express 5.2.1 → proxy-addr 2.0.7, body-parser 2.3.0, qs 6.15.3) · `@ng-icons/core → ajv → fast-uri 3.1.6`
- **Evidência:** `npm audit`: proxy-addr GHSA-jqcg-44mw-7w3h, body-parser GHSA-27r3-jxmh-p828, qs (2 avisos), fast-uri (7 avisos)
- **Impacto:** Baixo hoje (sem `trust proxy`, sem body parsers, fast-uri só em ferramentas); explorável se essas funcionalidades forem activadas.
- **Recomendação:** `npm update express` / `npm audit fix`; revisão periódica de dependências no CI.
- **Resolvida:** 2026-12-14 — express 5.2.1 → 5.3.0; proxy-addr 2.0.7 → 2.0.8, body-parser 2.3.0 → 2.4.0, qs 6.15.3 → 6.17.2, fast-uri 3.1.6 → 3.1.9 (sem saltos major). `npm audit --omit=dev` sem vulnerabilidades; os 4 pacotes já não aparecem no audit completo. `npm run build` OK (14 rotas pré-renderizadas); `ng test` 25/25 OK. Fora do âmbito: avisos restantes só em ferramentas de desenvolvimento (tar, undici, cross-spawn, vitest, hono, localtunnel/axios…) e os que exigem Angular 22 (ficheiros: package.json, package-lock.json)

## [x] OWASP-007 · Baixa · A04 Criptografia — API de desenvolvimento acedida por HTTP sem TLS
- **Localização:** `src/environments/environment.ts:16`
- **Evidência:** `apiUrl: 'http://192.168.1.252:8001/api'`
- **Impacto:** Credenciais de login e token Bearer em claro na rede local; IP interno exposto no repositório.
- **Recomendação:** HTTPS na API de desenvolvimento (ex.: mkcert) ou staging com TLS; contas de teste sem dados reais.
- **Resolvida:** 2026-12-14 — `apiUrl` de desenvolvimento passa para o staging HTTPS (`https://apiunagro.evofenix.it.ao/api`, que já responde 200 em `/candidaturas-docentes/areas`); IP interno retirado do `environment.ts`, com nota a exigir TLS num servidor local. Builds de produção e de desenvolvimento OK; `ng test` 25/25 OK. Limite: POST do `CandidaturaDocenteRequest` não verificado no staging; o IP ainda aparece em documentação interna (`.claude/`) e num comentário em `autenticacao.service.ts:38`, fora do bundle (ficheiros: environment.ts)

## [x] OWASP-008 · Baixa · A08 Integridade — Folhas de estilo de CDN externo sem integridade verificável
- **Localização:** `src/index.html:32-37`
- **Evidência:** `<link href="https://fonts.googleapis.com/css2?..." rel="stylesheet">` sem `integrity`
- **Impacto:** Dependência de conteúdo de terceiros não verificado; obriga a abrir a CSP a domínios externos (o CSS do Google Fonts não aceita SRI).
- **Recomendação:** Alojar as fontes localmente (woff2 em `public/` ou `@fontsource/*`).
- **Resolvida:** 2026-12-14 — Inter alojada no site com `@fontsource-variable/inter` 5.3.2 (opsz + itálico, importada em `styles.css`; família "Inter Variable" com "Inter" de reserva); removidas as `<link>` e `preconnect` do Google Fonts (Raleway e Quicksand não eram usadas); CSP sem `fonts.googleapis.com`/`fonts.gstatic.com` (`style-src`/`font-src` só `'self'`). Sem referências ao Google Fonts em `src/` nem `dist/`; 14 woff2 (694 KB, descarregados por subconjunto) no build; build OK (14 rotas) e `ng test` 25/25 OK (ficheiros: package.json, package-lock.json, src/styles.css, src/index.html, src/server.ts)
