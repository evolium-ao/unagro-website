/**
 * Configuração do ambiente de desenvolvimento — é este o ficheiro que os
 * `import` referem. Em build de produção o Angular substitui-o por
 * `environment.production.ts` (ver `fileReplacements` no `angular.json`).
 */
export const environment = {
  producao: false,
  /**
   * Raiz da API da Unagro, **já com o `/api`** e sem barra no fim. Toda a
   * chamada HTTP do site passa por aqui, via `ApiService`.
   * Documentação interactiva dos endpoints: `/docs/api` na raiz do servidor
   * (o esquema OpenAPI em bruto está em `/docs/api.json`).
   *
   * Sempre HTTPS (OWASP-007): por HTTP o login e o token Bearer passam em claro
   * na rede. Para testar contra um servidor local, ele tem de ter TLS (ex.:
   * mkcert) e essa alteração não se commita.
   */
  apiUrl: 'https://apiunagro.evofenix.it.ao/api',
  /**
   * Endereço público do site, sem barra no fim — base dos links que se
   * partilham (SEO: canónico e Open Graph). É o de produção também aqui, para
   * o link partilhado nunca ser `localhost`.
   */
  siteUrl: 'https://agrosophia.ao',
  /**
   * E-mail opcional enviado à MyMemory (`api.mymemory.translated.net`) para
   * traduzir conteúdo vindo da API — ver `TraducaoAutomaticaService`. Sem
   * chave nenhuma, mas com este campo preenchido o limite diário de tradução
   * sobe de ~1000 para ~10000 palavras.
   *
   * Fica vazio (OWASP-005): a tradução corre no navegador, por isso o e-mail
   * ficaria legível no bundle público e a quota dele seria partilhada (e
   * esgotável) por todos os visitantes. Vazio, cada visitante usa a quota
   * anónima do próprio IP. Nunca pôr aqui um e-mail pessoal.
   */
  traducaoEmail: '',
};
