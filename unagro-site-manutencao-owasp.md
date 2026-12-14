# Relatório de Manutenção de Segurança

_Manutenção baseada no OWASP Top 10:2025_

| | |
|---|---|
| **Projeto** | unagro-site (web-site-unagro) |
| **Data** | 2026-12-14 |
| **Período** | 2026-12-11 → 2026-12-14 |
| **Relatório de origem** | relatorio-unagro-site-owasp.pdf · TODO-OWASP.md |
| **Âmbito** | Vulnerabilidades do TODO-OWASP.md verificadas no código actual (angular.json, src/server.ts, serviços de sessão/autenticação, environments, index.html), versões instaladas (npm ls), npm audit --omit=dev e histórico git. Não inclui testes dinâmicos nem infraestrutura/proxy de produção. |

## Resumo

| 🟥 Crítica | 🟧 Alta | 🟨 Média | 🟩 Baixa |
|:---:|:---:|:---:|:---:|
| **0** resolvidas · 0 pendentes | **1** · 0 | **3** · 0 | **0** · 4 |

Resolvidas: 4 de 8 (50 %) · Pendentes: 4 · Regressões: 0

## Categorias OWASP afetadas

| Código | Categoria | Resolvidas | Pendentes |
|---|---|:---:|:---:|
| A01 | Falhas no Controlo de Acessos | - | - |
| A02 | Configuração de Segurança Incorreta | 2 | 1 |
| A03 | Falhas na Cadeia de Fornecimento de Software | 1 | 1 |
| A04 | Falhas Criptográficas | - | 1 |
| A05 | Injeção | - | - |
| A06 | Design Inseguro | - | - |
| A07 | Falhas de Autenticação | 1 | - |
| A08 | Falhas de Integridade de Software ou Dados | - | 1 |
| A09 | Falhas de Registo e Alertas de Segurança | - | - |
| A10 | Tratamento Incorreto de Condições Excecionais | - | - |

## Vulnerabilidades resolvidas

### 1. Pacotes Angular SSR com vulnerabilidades conhecidas (XSS, SSRF, open redirect, DoS) — 🟧 Alta

| | |
|---|---|
| **ID** | OWASP-001 |
| **Categoria** | A03 · Falhas na Cadeia de Fornecimento de Software |
| **Localização** | `package.json:20-22` |
| **Impacto (antes)** | DoS do processo Node, redireccionamento para domínios externos, XSS e SSRF no SSR. |
| **Correcção aplicada** | Pacotes `@angular` (common, compiler, core, forms, platform-browser, platform-server, router, compiler-cli) 21.2.21 → 21.2.27; `@angular/ssr`, build e cli 21.2.21 → 21.2.33. |
| **Ficheiros alterados** | `package.json`, `package-lock.json` |
| **Data / commit** | 2026-12-11 · `4593784` (commit de 2026-12-14) |
| **Verificação** | `npm ls`: @angular/core 21.2.27, @angular/platform-server 21.2.27, @angular/ssr 21.2.33. `npm audit --omit=dev` já não lista pacotes @angular. |

### 2. Validação do Host desactivada no SSR (`allowedHosts: ["*"]`) com X-Forwarded-* aceites — 🟨 Média

| | |
|---|---|
| **ID** | OWASP-002 |
| **Categoria** | A02 · Configuração de Segurança Incorreta |
| **Localização** | `angular.json:44-46` · `src/server.ts:13-16` |
| **Impacto (antes)** | O cliente impunha o host usado no SSR: SSRF, envenenamento de cache, links com domínio do atacante. |
| **Correcção aplicada** | `allowedHosts` restrito a `agrosophia.ao`, `*.agrosophia.ao`, `unagro.evofenix.it.ao` e `localhost`; `trustProxyHeaders` mantido e documentado (X-Forwarded-Host validado contra a lista). |
| **Ficheiros alterados** | `angular.json`, `src/server.ts` |
| **Data / commit** | 2026-12-11 · `4593784` (commit de 2026-12-14) |
| **Verificação** | `angular.json:45-50` com a lista restrita; `src/server.ts:57-62` documenta a validação. Teste local na correcção: host estranho → 400. |

### 3. Cabeçalhos de segurança HTTP em falta no servidor Express — 🟨 Média

| | |
|---|---|
| **ID** | OWASP-003 |
| **Categoria** | A02 · Configuração de Segurança Incorreta |
| **Localização** | `src/server.ts:12-51` |
| **Impacto (antes)** | XSS sem segunda barreira, clickjacking, downgrade para HTTP, exposição da tecnologia. |
| **Correcção aplicada** | Middleware sem dependências novas: CSP (`default-src 'self'`, `connect-src` só API + MyMemory, `frame-src` Google Maps, `object-src 'none'`, `frame-ancestors 'self'`), HSTS, X-Frame-Options, nosniff, Referrer-Policy, Permissions-Policy, COOP; `x-powered-by` desligado. Limite: `script-src 'unsafe-inline'`. |
| **Ficheiros alterados** | `src/server.ts` |
| **Data / commit** | 2026-12-11 · `4593784` (commit de 2026-12-14) |
| **Verificação** | `src/server.ts:14` `app.disable('x-powered-by')`; `:46-48` CSP, HSTS e X-Frame-Options aplicados. |

### 4. Token de sessão em localStorage/sessionStorage, sem expiração nem logout — 🟨 Média

| | |
|---|---|
| **ID** | OWASP-004 |
| **Categoria** | A07 · Falhas de Autenticação |
| **Localização** | `src/app/core/servicos/sessao.service.ts:39-40` |
| **Impacto (antes)** | Token legível por qualquer script; com "Lembrar-me" ficava no disco indefinidamente, sem forma de terminar a sessão. |
| **Correcção aplicada** | Sessão com prazo (7 dias com "Lembrar-me", 12 h sem); sessão expirada/malformada apagada ao ler; interceptor termina a sessão num 401; `sair()` revoga o token em `POST /v1/auth/utente/logout`; botão "Sair" na barra de topo. 5 testes novos. Pendente no backend: cookie HttpOnly e expiração no servidor. |
| **Ficheiros alterados** | `sessao.service.ts`, `sessao.service.spec.ts`, `token.interceptor.ts`, `autenticacao.service.ts`, `barra-topo.component.ts` |
| **Data / commit** | 2026-12-11 · `4593784` (commit de 2026-12-14) |
| **Verificação** | `sessao.service.ts:49` e `:71` (expiraEm e terminar fora do prazo); `token.interceptor.ts:28` (401 → terminar); `autenticacao.service.ts:30-31` (logout); `barra-topo.component.ts:110-117` (Sair). |

## Pendentes

| ID | Severidade | Categoria | Título | Localização |
|---|---|---|---|---|
| OWASP-005 | 🟩 Baixa | A02 | E-mail pessoal no bundle público e enviado ao serviço de tradução | `src/environments/environment.production.ts:12` |
| OWASP-006 | 🟩 Baixa | A03 | Dependências transitivas do Express e de ferramentas com avisos | `package.json:28` (express 5.2.1) |
| OWASP-007 | 🟩 Baixa | A04 | API de desenvolvimento acedida por HTTP sem TLS | `src/environments/environment.ts:16` |
| OWASP-008 | 🟩 Baixa | A08 | Folhas de estilo de CDN externo sem integridade verificável | `src/index.html:32-37` |

---
_Nota: relatório de manutenção baseado na análise do código, do TODO-OWASP.md e do histórico git. Não substitui testes dinâmicos nem prova a ausência de outras falhas. O OWASP Top 10 é um ponto de partida, não uma checklist de conformidade._

_Relatório de manutenção · OWASP Top 10:2025_
