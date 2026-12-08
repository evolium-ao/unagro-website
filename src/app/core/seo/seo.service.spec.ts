import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Meta, Title } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { TraducaoService } from '../traducao/traducao.service';
import { SeoService } from './seo.service';

@Component({ template: '' })
class PaginaTeste {}

describe('SeoService', () => {
  // O idioma escolhido fica no `localStorage`: sem isto o teste do inglês contaminava os seguintes.
  beforeEach(() => localStorage.clear());

  async function configurar() {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          {
            path: '',
            component: PaginaTeste,
            data: { tituloChave: 'rotas.inicio.titulo', descricaoChave: 'rotas.inicio.descricao' },
          },
          {
            path: 'formulario',
            component: PaginaTeste,
            data: {
              tituloChave: 'rotas.inicio.titulo',
              indexar: false,
              dadosEstruturados: { '@type': 'JobPosting', title: '</script>' },
            },
          },
        ]),
      ],
    });
    TestBed.inject(SeoService);
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/');
    return harness;
  }

  it('define o título e a meta descrição a partir dos dados da rota', async () => {
    await configurar();
    const title = TestBed.inject(Title);
    expect(title.getTitle()).toBe('Universidade de Agronegócio de Angola | AgroSophia');
  });

  it('atualiza o título quando o idioma muda', async () => {
    await configurar();
    const traducao = TestBed.inject(TraducaoService);
    const title = TestBed.inject(Title);

    traducao.definirIdioma('en');
    TestBed.flushEffects();
    expect(title.getTitle()).toBe('Angola Agribusiness University | AgroSophia');
  });

  it('escreve as tags Open Graph com endereços absolutos e o canónico', async () => {
    await configurar();
    const meta = TestBed.inject(Meta);
    expect(meta.getTag('property="og:title"')?.content).toBe('Universidade de Agronegócio de Angola | AgroSophia');
    expect(meta.getTag('property="og:image"')?.content).toMatch(/^https:\/\/.+\/imagens\/og-unagro\.jpg$/);
    expect(meta.getTag('property="og:image:type"')?.content).toBe('image/jpeg');
    expect(meta.getTag('property="og:description"')?.content.length).toBeGreaterThan(50);
    expect(meta.getTag('name="robots"')?.content).toBe('index, follow, max-image-preview:large');
    expect(document.head.querySelector('link[rel="canonical"]')?.getAttribute('href')).toMatch(/^https:\/\//);
    expect(document.head.querySelector('script#dados-estruturados')).toBeNull();
  });

  it('junta as palavras-chave da marca e da rota, sem repetidos', async () => {
    await configurar();
    const palavras = TestBed.inject(Meta).getTag('name="keywords"')!.content.split(', ');
    expect(palavras).toContain('UNAGRO');
    expect(palavras).toContain('cursos de agronegócio');
    expect(new Set(palavras).size).toBe(palavras.length);
  });

  it('escreve o JSON-LD da instituição com o menu do site', async () => {
    await configurar();
    const script = document.head.querySelector('script#dados-estruturados-site');
    const grafo = JSON.parse(script!.textContent!)['@graph'] as { '@type': string; url?: string }[];
    expect(grafo.some((no) => no['@type'] === 'CollegeOrUniversity')).toBe(true);
    expect(grafo.some((no) => no['@type'] === 'WebSite')).toBe(true);
    expect(grafo.filter((no) => no['@type'] === 'SiteNavigationElement').length).toBeGreaterThan(5);
  });

  it('usa o conteúdo dinâmico (notícia) no título, descrição e imagem de partilha', async () => {
    await configurar();
    const seo = TestBed.inject(SeoService);
    seo.definirConteudoDinamico({
      titulo: 'Nova estufa',
      descricao: `<p>${'Texto longo '.repeat(30)}</p>`,
      imagem: 'https://api.exemplo.ao/storage/capa.png',
      tipo: 'article',
    });
    const meta = TestBed.inject(Meta);
    expect(meta.getTag('property="og:title"')?.content).toBe('Nova estufa | AgroSophia');
    expect(meta.getTag('property="og:type"')?.content).toBe('article');
    expect(meta.getTag('property="og:image"')?.content).toBe('https://api.exemplo.ao/storage/capa.png');
    expect(meta.getTag('property="og:image:type"')?.content).toBe('image/png');
    expect(meta.getTag('property="og:image:width"')).toBeNull();
    const descricao = meta.getTag('name="description"')!.content;
    expect(descricao.length).toBeLessThanOrEqual(160);
    expect(descricao).not.toContain('<p>');
  });

  it('marca a rota como noindex e escreve o JSON-LD escapado', async () => {
    const harness = await configurar();
    await harness.navigateByUrl('/formulario');
    const meta = TestBed.inject(Meta);
    expect(meta.getTag('name="robots"')?.content).toBe('noindex, follow');
    const script = document.head.querySelector('script#dados-estruturados');
    expect(script?.textContent).not.toContain('</script>');
    expect(JSON.parse(script!.textContent!).title).toBe('</script>');
  });
});
