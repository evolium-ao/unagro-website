import { TestBed } from '@angular/core/testing';
import { Sessao } from '../modelos/sessao.model';
import { SessaoService } from './sessao.service';

const CHAVE = 'unagro.sessao';
const SESSAO: Sessao = { token: 'token-de-teste', utilizador: { id: '1', nome: 'Teste', email: 't@x.ao' } };
const HORA = 60 * 60 * 1000;

/** Um serviço novo lê o armazenamento como numa nova visita ao site. */
function novoServico(): SessaoService {
  TestBed.resetTestingModule();
  return TestBed.inject(SessaoService);
}

describe('SessaoService', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-11T10:00:00Z'));
  });

  afterEach(() => vi.useRealTimers());

  it('com "Lembrar-me" a sessão sobrevive a uma nova visita dentro de 7 dias', () => {
    novoServico().guardar(SESSAO, true);
    vi.advanceTimersByTime(6 * 24 * HORA);

    expect(novoServico().tokenValido()).toBe('token-de-teste');
  });

  it('com "Lembrar-me" a sessão expira ao fim de 7 dias e sai do disco', () => {
    novoServico().guardar(SESSAO, true);
    vi.advanceTimersByTime(7 * 24 * HORA + 1);

    const servico = novoServico();
    expect(servico.autenticado()).toBe(false);
    expect(localStorage.getItem(CHAVE)).toBeNull();
  });

  it('sem "Lembrar-me" o token deixa de valer ao fim de 12 horas no mesmo separador', () => {
    const servico = novoServico();
    servico.guardar(SESSAO, false);
    vi.advanceTimersByTime(12 * HORA + 1);

    expect(servico.tokenValido()).toBeNull();
    expect(servico.autenticado()).toBe(false);
    expect(sessionStorage.getItem(CHAVE)).toBeNull();
  });

  it('descarta a sessão no formato antigo, sem prazo', () => {
    localStorage.setItem(CHAVE, JSON.stringify(SESSAO));

    expect(novoServico().autenticado()).toBe(false);
    expect(localStorage.getItem(CHAVE)).toBeNull();
  });

  it('terminar() apaga a sessão da memória e do disco', () => {
    const servico = novoServico();
    servico.guardar(SESSAO, true);
    servico.terminar();

    expect(servico.tokenValido()).toBeNull();
    expect(localStorage.getItem(CHAVE)).toBeNull();
  });
});
