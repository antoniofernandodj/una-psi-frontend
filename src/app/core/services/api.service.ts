import { HttpClient, HttpErrorResponse, HttpHeaders } from "@angular/common/http";
import { Injectable } from "@angular/core";
import { catchError, firstValueFrom, Observable, Subject, throwError } from "rxjs";
import { API_URL } from "../config";
import { StorageService } from "./storage.service";
import { ToastService } from "./toast.service";

/** Mensagem amigável a partir de um erro HTTP da API. */
export function apiError(e: unknown): string {
  if (e instanceof HttpErrorResponse) {
    if (e.status === 0) return "Não foi possível conectar ao servidor. Verifique sua conexão.";
    if (typeof e.error?.error === "string") return e.error.error;
  }
  return "Algo deu errado. Tente novamente.";
}

/** Remove chaves nulas (a API usa null; o frontend trata campos ausentes como undefined). */
export function dropNulls<T extends object>(o: T): T {
  return Object.fromEntries(Object.entries(o).filter(([, v]) => v !== null)) as T;
}

@Injectable({ providedIn: "root" })
export class ApiService {
  private readonly TOKEN_KEY = "unapsi.token";
  /** Emite quando a API rejeita a sessão (401): o AuthService encerra a sessão local. */
  readonly unauthorized$ = new Subject<void>();

  constructor(private http: HttpClient, private storage: StorageService, private toast: ToastService) {}

  get token(): string | null {
    return this.storage.get<string>(this.TOKEN_KEY);
  }

  setToken(token: string | null, remember = true): void {
    if (token) this.storage.set(this.TOKEN_KEY, token, remember);
    else this.storage.remove(this.TOKEN_KEY);
  }

  /** Caminhos de mídia da API ("/api/...") viram URLs absolutas. */
  asset(path?: string | null): string | undefined {
    if (!path) return undefined;
    return path.startsWith("/") ? API_URL + path : path;
  }

  get<T>(path: string): Observable<T> { return this.wrap(this.http.get<T>(this.url(path), { headers: this.headers() })); }
  post<T>(path: string, body: unknown = {}): Observable<T> { return this.wrap(this.http.post<T>(this.url(path), body, { headers: this.headers() })); }
  put<T>(path: string, body: unknown): Observable<T> { return this.wrap(this.http.put<T>(this.url(path), body, { headers: this.headers() })); }
  patch<T>(path: string, body: unknown): Observable<T> { return this.wrap(this.http.patch<T>(this.url(path), body, { headers: this.headers() })); }
  delete<T = void>(path: string): Observable<T> { return this.wrap(this.http.delete<T>(this.url(path), { headers: this.headers() })); }

  /** Executa uma mutação; em caso de erro mostra o toast e devolve `false`. */
  async run(req: Observable<unknown>): Promise<boolean> {
    try {
      await firstValueFrom(req, { defaultValue: undefined });
      return true;
    } catch (e) {
      this.toast.error(apiError(e));
      return false;
    }
  }

  private url(path: string) { return `${API_URL}/api${path}`; }

  private headers(): HttpHeaders {
    const t = this.token;
    return t ? new HttpHeaders({ Authorization: `Bearer ${t}` }) : new HttpHeaders();
  }

  private wrap<T>(req: Observable<T>): Observable<T> {
    return req.pipe(
      catchError((e: unknown) => {
        if (e instanceof HttpErrorResponse && e.status === 401 && this.token) this.unauthorized$.next();
        return throwError(() => e);
      }),
    );
  }
}
