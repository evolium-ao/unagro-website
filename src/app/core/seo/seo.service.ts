import { DOCUMENT, Injectable, effect, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Meta, Title } from '@angular/platform-browser';
import { NavigationEnd, Router } from '@angular/router';
import { filter } from 'rxjs';
import { environment } from '../../../environments/environment';
import { MENU_PRINCIPAL } from '../../layout/cabecalho/menu.config';
import { EMAIL_INSTITUCIONAL, MORADA_INSTITUCIONAL } from '../dados/contactos-institucionais';
import { CaminhoDicionario } from '../traducao/dicionario';
import { TraducaoService } from '../traducao/traducao.service';

/** Nome da marca no título do separador e nas pré-visualizações das redes sociais. */
export const MARCA = 'AgroSophia';

/** Sigla da instituição — entra nos dados estruturados como nome alternativo. */
const SIGLA = 'UNAGRO';

/**
 * Imagem de partilha por omissão (Open Graph). Regras das redes sociais:
 * JPG ou PNG (nunca SVG), 1200×630 e menos de 300 KB — o WhatsApp ignora
 * imagens maiores e mostra o link sem pré-visualização.
 */
const IMAGEM_PADRAO = '/imagens/og-unagro.jpg';
const IMAGEM_PADRAO_LARGURA = '1200';
const IMAGEM_PADRAO_ALTURA = '630';

/** Logótipo usado no JSON-LD da organização (o Google mostra-o no painel de conhecimento). */
const LOGOTIPO = '/icone-512.png';

/** A meta descrição é cortada pelo Google a partir de ~160 caracteres. */
const LIMITE_DESCRICAO = 160;

/** Conteúdo de uma página de detalhe (notícia, curso, projecto) vindo da API. */
export interface ConteudoDinamicoSeo {
  titulo: string;
  /** Texto simples ou HTML; as tags são retiradas e o texto é cortado a 160 caracteres. */
  descricao?: string | null;
  /** Endereço relativo ou absoluto da imagem de capa. */
  imagem?: string | null;
  /** `article` para notícias; `website` (omissão) para o resto. */
  tipo?: 'website' | 'article';
  /** Data de publicação em ISO, para `article:published_time`. */
  dataPublicacao?: string | null;
}

@Injectable({ providedIn: 'root' })
export class SeoService {
  private readonly router = inject(Router);
  private readonly tituloDom = inject(Title);
  private readonly meta = inject(Meta);
  private readonly documento = inject(DOCUMENT);
  private readonly traducao = inject(TraducaoService);

  private tituloChaveAtual: CaminhoDicionario | null = null;
  private descricaoChaveAtual: CaminhoDicionario | null = null;
  private imagemAtual = IMAGEM_PADRAO;
  private indexarAtual = true;
  private dadosEstruturadosAtuais: object | null = null;
  private conteudoDinamico: ConteudoDinamicoSeo | null = null;

  constructor() {
    this.lerDadosDaRota();

    this.router.events
      .pipe(
        filter((evento): evento is NavigationEnd => evento instanceof NavigationEnd),
        takeUntilDestroyed(),
      )
      .subscribe(() => {
        this.conteudoDinamico = null;
        this.lerDadosDaRota();
        this.atualizar();
      });

    effect(() => {
      this.traducao.idioma();
      this.atualizar();
    });
  }

  /**
   * Sobrepõe o SEO estático da rota com o conteúdo da página (ex.: a notícia
   * aberta). Assim, ao partilhar o link, o WhatsApp/LinkedIn/Facebook mostram
   * o título, o resumo e a fotografia da própria notícia. `null` repõe o da rota.
   */
  definirConteudoDinamico(conteudo: ConteudoDinamicoSeo | null): void {
    this.conteudoDinamico = conteudo;
    this.atualizar();
  }

  /** Atalho para quem só tem o título (mantido para compatibilidade). */
  definirTituloDinamico(titulo: string | null): void {
    this.definirConteudoDinamico(titulo ? { titulo } : null);
  }

  private lerDadosDaRota(): void {
    let rota = this.router.routerState.root;
    while (rota.firstChild) {
      rota = rota.firstChild;
    }
    this.tituloChaveAtual = rota.snapshot.data['tituloChave'] ?? null;
    this.descricaoChaveAtual = rota.snapshot.data['descricaoChave'] ?? null;
    this.imagemAtual = rota.snapshot.data['imagem'] ?? IMAGEM_PADRAO;
    this.indexarAtual = rota.snapshot.data['indexar'] ?? true;
    this.dadosEstruturadosAtuais = rota.snapshot.data['dadosEstruturados'] ?? null;
  }

  private atualizar(): void {
    const dinamico = this.conteudoDinamico;
    const tituloBase = dinamico?.titulo ?? (this.tituloChaveAtual ? this.traducao.t(this.tituloChaveAtual) : '');
    const titulo = tituloBase ? `${tituloBase} | ${MARCA}` : MARCA;
    this.tituloDom.setTitle(titulo);

    // O WhatsApp, o Facebook e o LinkedIn não correm JavaScript: estas tags só
    // lhes chegam porque a página é renderizada no servidor (ver `app.routes.server.ts`).
    const ingles = this.traducao.idioma() === 'en';
    const caminho = this.router.url.split(/[?#]/)[0];
    const url = this.urlAbsoluto(caminho);
    const imagemRelativa = dinamico?.imagem || this.imagemAtual;
    const imagem = this.urlAbsoluto(imagemRelativa);
    const descricao = this.descricaoAtual();
    this.documento.documentElement.lang = ingles ? 'en' : 'pt';

    this.meta.updateTag({ name: 'robots', content: this.indexarAtual ? 'index, follow, max-image-preview:large' : 'noindex, follow' });
    this.meta.updateTag({ name: 'keywords', content: this.palavrasChave() });
    this.meta.updateTag({ name: 'author', content: this.traducao.t('seo.nomeInstituicao') });
    this.definirCanonico(url);

    // Open Graph — Facebook, WhatsApp, LinkedIn, Instagram (mensagens), Telegram, Slack…
    this.propriedade('og:site_name', MARCA);
    this.propriedade('og:type', dinamico?.tipo ?? 'website');
    this.propriedade('og:locale', ingles ? 'en_GB' : 'pt_AO');
    // O idioma troca no mesmo URL (botão PT/EN), não por rota — por isso só um
    // `og:locale:alternate`, o outro dos dois que o site serve.
    this.propriedade('og:locale:alternate', ingles ? 'pt_AO' : 'en_GB');
    this.propriedade('og:title', titulo);
    this.propriedade('og:url', url);
    this.propriedade('og:image', imagem);
    this.propriedade('og:image:secure_url', imagem);
    this.propriedade('og:image:type', this.tipoImagem(imagem));
    this.propriedade('og:image:alt', titulo);
    if (imagemRelativa === IMAGEM_PADRAO) {
      this.propriedade('og:image:width', IMAGEM_PADRAO_LARGURA);
      this.propriedade('og:image:height', IMAGEM_PADRAO_ALTURA);
    } else {
      // Dimensões desconhecidas (imagem da API): melhor omitir do que mentir.
      this.meta.removeTag('property="og:image:width"');
      this.meta.removeTag('property="og:image:height"');
    }
    if (dinamico?.tipo === 'article' && dinamico.dataPublicacao) {
      this.propriedade('article:published_time', dinamico.dataPublicacao);
    } else {
      this.meta.removeTag('property="article:published_time"');
    }

    // X (Twitter) — também lido por alguns clientes de mensagens.
    this.meta.updateTag({ name: 'twitter:card', content: 'summary_large_image' });
    this.meta.updateTag({ name: 'twitter:title', content: titulo });
    this.meta.updateTag({ name: 'twitter:image', content: imagem });
    this.meta.updateTag({ name: 'twitter:image:alt', content: titulo });

    if (descricao) {
      this.meta.updateTag({ name: 'description', content: descricao });
      this.propriedade('og:description', descricao);
      this.meta.updateTag({ name: 'twitter:description', content: descricao });
    }

    this.definirScript('dados-estruturados-site', this.dadosEstruturadosSite());
    this.definirScript('dados-estruturados-navegacao', this.migalhas(caminho, tituloBase));
    this.definirScript('dados-estruturados', this.dadosEstruturadosAtuais);
  }

  private descricaoAtual(): string {
    const dinamica = this.conteudoDinamico?.descricao;
    if (dinamica) {
      return this.resumir(dinamica);
    }
    return this.descricaoChaveAtual ? this.traducao.t(this.descricaoChaveAtual) : '';
  }

  /** Palavras-chave da marca + as da rota (`rotas.<x>.palavrasChave`), sem repetidos. */
  private palavrasChave(): string {
    const base = this.traducao.t('seo.palavrasChaveBase');
    const chaveRota = this.descricaoChaveAtual?.replace(/\.descricao$/, '.palavrasChave') as
      | CaminhoDicionario
      | undefined;
    const daRota = chaveRota && chaveRota !== this.descricaoChaveAtual ? this.traducao.t(chaveRota) : '';
    const titulo = this.conteudoDinamico?.titulo ?? '';
    const termos = [titulo, daRota === chaveRota ? '' : daRota, base]
      .join(',')
      .split(',')
      .map((termo) => termo.trim())
      .filter(Boolean);
    return [...new Set(termos)].join(', ');
  }

  /**
   * JSON-LD da instituição e do site, presente em todas as páginas. É o sinal
   * que o Google usa para o painel de conhecimento e para os sitelinks (os
   * links do menu que aparecem por baixo do resultado principal).
   */
  private dadosEstruturadosSite(): object {
    const raiz = this.urlAbsoluto('/');
    const nome = this.traducao.t('seo.nomeInstituicao');
    return {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'CollegeOrUniversity',
          '@id': `${raiz}#organizacao`,
          name: nome,
          alternateName: [SIGLA, MARCA],
          url: raiz,
          logo: this.urlAbsoluto(LOGOTIPO),
          image: this.urlAbsoluto(IMAGEM_PADRAO),
          description: this.traducao.t('seo.descricaoInstituicao'),
          email: EMAIL_INSTITUCIONAL,
          address: {
            '@type': 'PostalAddress',
            addressLocality: MORADA_INSTITUCIONAL.localidade,
            addressRegion: MORADA_INSTITUCIONAL.regiao,
            addressCountry: MORADA_INSTITUCIONAL.pais,
          },
          contactPoint: {
            '@type': 'ContactPoint',
            contactType: 'customer support',
            email: EMAIL_INSTITUCIONAL,
            areaServed: 'AO',
            availableLanguage: ['Portuguese', 'English'],
          },
        },
        {
          '@type': 'WebSite',
          '@id': `${raiz}#site`,
          name: MARCA,
          alternateName: [SIGLA, nome],
          url: raiz,
          inLanguage: ['pt-AO', 'en'],
          publisher: { '@id': `${raiz}#organizacao` },
        },
        ...this.itensMenu().map((item) => ({
          '@type': 'SiteNavigationElement',
          name: item.nome,
          url: item.url,
        })),
      ],
    };
  }

  /** Entradas do menu principal (e submenus com rota), com o texto no idioma actual. */
  private itensMenu(): { nome: string; url: string }[] {
    const itens: { nome: string; url: string }[] = [];
    for (const item of MENU_PRINCIPAL) {
      if (item.path) {
        itens.push({ nome: this.traducao.t(item.label), url: this.urlAbsoluto(item.path) });
      }
      for (const filho of item.children ?? []) {
        if (filho.path) {
          itens.push({ nome: this.traducao.t(filho.label), url: this.urlAbsoluto(filho.path) });
        }
      }
    }
    // O mesmo destino pode aparecer duas vezes (pai e "Mais informações").
    return itens.filter((item, i) => itens.findIndex((outro) => outro.url === item.url) === i);
  }

  /** `BreadcrumbList`: Início › secção › página. O Google mostra-o no lugar do URL. */
  private migalhas(caminho: string, tituloPagina: string): object | null {
    const segmentos = caminho.split('/').filter(Boolean);
    if (segmentos.length === 0 || !tituloPagina) {
      return null;
    }
    const itens = [{ nome: this.traducao.t('nav.inicio'), url: this.urlAbsoluto('/') }];
    if (segmentos.length > 1) {
      const pai = this.itensMenu().find((item) => item.url === this.urlAbsoluto(`/${segmentos[0]}`));
      if (pai) {
        itens.push(pai);
      }
    }
    itens.push({ nome: tituloPagina, url: this.urlAbsoluto(caminho) });
    return {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: itens.map((item, i) => ({
        '@type': 'ListItem',
        position: i + 1,
        name: item.nome,
        item: item.url,
      })),
    };
  }

  /** As tags Open Graph usam `property`, não `name`. */
  private propriedade(propriedade: string, content: string): void {
    this.meta.updateTag({ property: propriedade, content }, `property="${propriedade}"`);
  }

  /** As redes sociais só aceitam endereços absolutos — base no domínio público do site. */
  private urlAbsoluto(caminho: string): string {
    return new URL(caminho, environment.siteUrl).href;
  }

  private tipoImagem(url: string): string {
    const extensao = url.split(/[?#]/)[0].split('.').pop()?.toLowerCase();
    if (extensao === 'png') return 'image/png';
    if (extensao === 'webp') return 'image/webp';
    return 'image/jpeg';
  }

  /** Retira HTML, junta espaços e corta na última palavra antes do limite. */
  private resumir(texto: string): string {
    const limpo = texto
      .replace(/<[^>]*>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    if (limpo.length <= LIMITE_DESCRICAO) {
      return limpo;
    }
    const cortado = limpo.slice(0, LIMITE_DESCRICAO - 1);
    return `${cortado.slice(0, cortado.lastIndexOf(' ')).replace(/[,;:.\s]+$/, '')}…`;
  }

  /** Um `<script type="application/ld+json">` por id no `<head>`; sem dados, sai. */
  private definirScript(id: string, dados: object | null): void {
    let script = this.documento.head.querySelector<HTMLScriptElement>(`script#${id}`);
    if (!dados) {
      script?.remove();
      return;
    }
    if (!script) {
      script = this.documento.createElement('script');
      script.id = id;
      script.type = 'application/ld+json';
      this.documento.head.appendChild(script);
    }
    // `<` escapado: um `</script>` dentro do texto fecharia a tag antes do tempo.
    script.textContent = JSON.stringify(dados).replace(/</g, '\\u003c');
  }

  private definirCanonico(url: string): void {
    let link = this.documento.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!link) {
      link = this.documento.createElement('link');
      link.rel = 'canonical';
      this.documento.head.appendChild(link);
    }
    link.href = url;
  }
}
