import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import { SessaoService } from '../servicos/sessao.service';

/**
 * Anexa `Authorization: Bearer <token>` aos pedidos para a API da Unagro.
 *
 * Só toca em pedidos para `environment.apiUrl` — outros pedidos que passem
 * pelo `HttpClient` (ex.: a API de tradução MyMemory, em `core/traducao/`)
 * nunca devem receber o token da sessão.
 *
 * O token só segue se ainda estiver no prazo (`tokenValido`). Um 401 da API a
 * um pedido que levou token quer dizer que ela já não o aceita (revogado ou
 * expirado no servidor): a sessão local termina, para não ficar "autenticada"
 * com um token morto.
 */
export const tokenInterceptor: HttpInterceptorFn = (req, next) => {
  if (!req.url.startsWith(environment.apiUrl)) return next(req);

  const sessao = inject(SessaoService);
  const token = sessao.tokenValido();
  if (!token) return next(req);

  return next(req.clone({ setHeaders: { Authorization: `Bearer ${token}` } })).pipe(
    catchError((erro: unknown) => {
      if (erro instanceof HttpErrorResponse && erro.status === 401) sessao.terminar();
      return throwError(() => erro);
    }),
  );
};
