import { CanalContacto } from '../modelos/canal-contacto.model';
import { EMAIL_INSTITUCIONAL, SEDE_INSTITUCIONAL } from './contactos-institucionais';

/**
 * Contactos de admissão. Sem telefone: a instituição ainda não tem um número
 * público (ver `contactos-institucionais.ts`).
 */
export const CANAIS_CONTACTO_ADMISSOES_MOCK: CanalContacto[] = [
  {
    id: 'email',
    icone: 'mail',
    rotulo: { pt: 'Email', en: 'Email' },
    valor: { pt: EMAIL_INSTITUCIONAL, en: EMAIL_INSTITUCIONAL },
    detalhe: { pt: 'Contacto Institucional', en: 'Institutional Contact' },
  },
  {
    id: 'localizacao',
    icone: 'map-pin',
    rotulo: { pt: 'Localização', en: 'Location' },
    valor: { ...SEDE_INSTITUCIONAL },
    detalhe: { pt: 'Gabinete da Comissão Instaladora', en: 'Installation Committee Office' },
  },
];
