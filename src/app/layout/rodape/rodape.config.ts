import { EMAIL_INSTITUCIONAL, SEDE_INSTITUCIONAL } from '../../core/dados/contactos-institucionais';
import { CaminhoDicionario } from '../../core/traducao/dicionario';

export interface ItemRodape {
  label: CaminhoDicionario;
  /** Sem destino o item aparece como texto — evita ligações para páginas que ainda não existem. */
  path?: string;
}

export interface ColunaRodape {
  titulo: CaminhoDicionario;
  itens: ItemRodape[];
}

export interface ContactoRodape {
  icone: string;
  valor: string;
  /** `tel:` ou `mailto:`; sem href o contacto aparece como texto. */
  href?: string;
}

export interface RedeSocialRodape {
  icone: string;
  nome: string;
  /** Sem URL o ícone aparece sem ser clicável. */
  url?: string;
}

export const COLUNAS_RODAPE: ColunaRodape[] = [
  {
    titulo: 'rodape.universidadeTitulo',
    itens: [
      { label: 'rodape.reitoria', path: '/sobre' },
      { label: 'rodape.departamentos', path: '/desenvolvimento' },
      { label: 'nav.hub', path: '/hub-unagro' },
      { label: 'nav.alumni', path: '/alumni' },
      { label: 'nav.eventos', path: '/eventos' },
    ],
  },
  {
    titulo: 'rodape.servicosTitulo',
    itens: [
      { label: 'rodape.portalEstudante', path: '/estudantes' },
      { label: 'rodape.processoAdmissao', path: '/candidaturas' },
      // O submenu "Candidaturas" do cabeçalho só existe depois de um clique (JS):
      // estes links no rodapé são o caminho que o Google segue até às duas páginas.
      { label: 'nav.candidaturasMenu.estudantes', path: '/candidaturas/estudantes' },
      { label: 'nav.candidaturasMenu.docentes', path: '/candidaturas/docentes' },
      { label: 'rodape.apoioEstudante', path: '/estudantes' },
      { label: 'nav.formacoes', path: '/formacoes' },
      { label: 'rodape.bolsasEstudo', path: '/candidaturas' },
    ],
  },
];

export const CONTACTOS_RODAPE: ContactoRodape[] = [
  // Sem telefone: a instituição ainda não tem um número público (ver contactos-institucionais.ts).
  { icone: 'map-pin', valor: SEDE_INSTITUCIONAL.pt },
  { icone: 'mail', valor: EMAIL_INSTITUCIONAL, href: `mailto:${EMAIL_INSTITUCIONAL}` },
];

export const REDES_SOCIAIS_RODAPE: RedeSocialRodape[] = [
  { icone: 'facebook', nome: 'Facebook' },
  { icone: 'instagram', nome: 'Instagram' },
  { icone: 'youtube', nome: 'YouTube' },
];

export const LEGAIS_RODAPE: ItemRodape[] = [
  { label: 'rodape.termosUso' },
  { label: 'rodape.privacidade' },
  { label: 'rodape.cookies' },
  { label: 'rodape.acessibilidade' },
];
