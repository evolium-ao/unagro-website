import { isPlatformBrowser } from '@angular/common';
import { Injectable, PLATFORM_ID, computed, inject, signal } from '@angular/core';
import { Sessao } from '../modelos/sessao.model';

const CHAVE_ARMAZENAMENTO = 'unagro.sessao';

/**
 * A API não devolve a validade do token, por isso o site impõe a sua: um token
 * esquecido no disco (computador partilhado, token roubado) deixa de servir ao
 * fim deste prazo. Com "Lembrar-me" dura mais, sem ele só um dia de trabalho.
 */
const DURACAO_LEMBRAR_MS = 7 * 24 * 60 * 60 * 1000;
const DURACAO_SESSAO_MS = 12 * 60 * 60 * 1000;

/** O que fica no armazenamento: a sessão e o instante (ms) em que expira. */
interface SessaoGuardada {
  sessao: Sessao;
  expiraEm: number;
}

/**
 * Guarda quem está autenticado. Separado do `AutenticacaoService` de propósito:
 * aquele fala HTTP e não tem estado, este tem estado e não fala HTTP.
 *
 * O "Lembrar-me" do formulário de entrada é o que escolhe onde a sessão fica:
 * `localStorage` sobrevive a fechar o navegador, `sessionStorage` morre com o
 * separador. Nada disto existe no servidor, por isso todos os acessos passam
 * pelo `isPlatformBrowser` e por `try`/`catch` — em janela privada o próprio
 * acesso ao armazenamento pode lançar.
 */
@Injectable({ providedIn: 'root' })
export class SessaoService {
  private readonly ehNavegador = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly estado = signal<Sessao | null>(null);
  private expiraEm = 0;

  readonly sessao = this.estado.asReadonly();
  readonly autenticado = computed(() => this.estado() !== null);
  readonly token = computed(() => this.estado()?.token ?? null);
  readonly utilizador = computed(() => this.estado()?.utilizador ?? null);

  constructor() {
    const guardada = this.ler();
    this.expiraEm = guardada?.expiraEm ?? 0;
    this.estado.set(guardada?.sessao ?? null);
  }

  guardar(sessao: Sessao, lembrar: boolean): void {
    this.expiraEm = Date.now() + (lembrar ? DURACAO_LEMBRAR_MS : DURACAO_SESSAO_MS);
    this.estado.set(sessao);
    if (!this.ehNavegador) return;

    // Trocar de opção sem limpar o outro armazenamento deixaria duas sessões
    // em disco, e a leitura apanharia a mais antiga.
    this.apagarDoArmazenamento();
    try {
      const destino = lembrar ? localStorage : sessionStorage;
      const guardada: SessaoGuardada = { sessao, expiraEm: this.expiraEm };
      destino.setItem(CHAVE_ARMAZENAMENTO, JSON.stringify(guardada));
    } catch {
      // Sessão só em memória: dura o que durar o separador, mas o login vale.
    }
  }

  /**
   * O token a enviar à API, ou `null`. Passado o prazo, termina a sessão em vez
   * de o devolver — é o que impede um token velho de continuar a servir num
   * separador que ficou aberto.
   */
  tokenValido(): string | null {
    if (this.estado() && Date.now() >= this.expiraEm) this.terminar();
    return this.token();
  }

  terminar(): void {
    this.expiraEm = 0;
    this.estado.set(null);
    this.apagarDoArmazenamento();
  }

  /**
   * Lê a sessão do armazenamento. Expirada, no formato antigo (sem `expiraEm`)
   * ou malformada, é apagada e conta como sessão nenhuma.
   */
  private ler(): SessaoGuardada | null {
    if (!this.ehNavegador) return null;
    try {
      const cru =
        localStorage.getItem(CHAVE_ARMAZENAMENTO) ?? sessionStorage.getItem(CHAVE_ARMAZENAMENTO);
      if (!cru) return null;
      const guardada = JSON.parse(cru) as Partial<SessaoGuardada> | null;
      const valida =
        typeof guardada?.expiraEm === 'number' &&
        guardada.expiraEm > Date.now() &&
        typeof guardada.sessao?.token === 'string' &&
        guardada.sessao.token.length > 0;
      if (valida) return guardada as SessaoGuardada;
    } catch {
      // JSON inválido: cai no apagar abaixo.
    }
    this.apagarDoArmazenamento();
    return null;
  }

  private apagarDoArmazenamento(): void {
    if (!this.ehNavegador) return;
    try {
      localStorage.removeItem(CHAVE_ARMAZENAMENTO);
      sessionStorage.removeItem(CHAVE_ARMAZENAMENTO);
    } catch {
      // Nada a apagar se o armazenamento não está acessível.
    }
  }
}
