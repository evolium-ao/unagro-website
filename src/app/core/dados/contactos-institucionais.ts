/**
 * Contactos oficiais da instituição — fonte única para o rodapé, a página de
 * candidaturas e o JSON-LD do SEO.
 *
 * Origem: rodapé do projecto `candidatura-Agrosophia`
 * (`src/app/layout/rodape-candidatura/rodape-candidatura.component.ts`), indicado
 * como correcto. A instituição ainda não tem telefone nem redes sociais públicos:
 * quando existirem, junte-os aqui e em `REDES_SOCIAIS_RODAPE`.
 */
export const EMAIL_INSTITUCIONAL = 'agrosophia@yahoo.com';

/** Sede: município de Icolo e Bengo, a 50 km de Luanda. */
export const SEDE_INSTITUCIONAL = {
  pt: 'Icolo e Bengo (50km de Luanda), República de Angola',
  en: 'Icolo e Bengo (50km from Luanda), Republic of Angola',
} as const;

/** Morada estruturada para o `PostalAddress` do JSON-LD. */
export const MORADA_INSTITUCIONAL = {
  localidade: 'Icolo e Bengo',
  regiao: 'Icolo e Bengo',
  pais: 'AO',
} as const;
