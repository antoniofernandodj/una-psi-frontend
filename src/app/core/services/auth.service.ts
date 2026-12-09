import { Injectable } from "@angular/core";
import { BehaviorSubject, firstValueFrom, Observable } from "rxjs";
import { PsychologistProfile, Role, User } from "../models";
import { ApiService, apiError, dropNulls } from "./api.service";
import { PreferencesService } from "./preferences.service";
import { PresenceService } from "./presence.service";

export interface RegisterData {
  name: string;
  email: string;
  phone: string;
  password: string;
  role: Exclude<Role, "owner">;
  profile?: Omit<PsychologistProfile, "id">;
}

interface SessionResponse {
  token: string;
  user: User;
}

@Injectable({ providedIn: "root" })
export class AuthService {
  private user$ = new BehaviorSubject<User | null>(null);
  readonly currentUser$: Observable<User | null> = this.user$.asObservable();

  constructor(
    private api: ApiService,
    private prefs: PreferencesService,
    private presence: PresenceService,
  ) {
    this.api.unauthorized$.subscribe(() => this.clear());
  }

  get currentUser(): User | null {
    return this.user$.value;
  }

  /** APP_INITIALIZER: restaura a sessão salva antes das rotas (guards são síncronos). */
  async init(): Promise<void> {
    if (!this.api.token) return;
    try {
      await this.start(await firstValueFrom(this.api.get<User>("/auth/me")));
    } catch {
      this.clear();
    }
  }

  /** Retorna a mensagem de erro, ou null em caso de sucesso. */
  async login(email: string, password: string, remember: boolean): Promise<string | null> {
    try {
      const res = await firstValueFrom(this.api.post<SessionResponse>("/auth/login", { email: email.trim(), password, remember }));
      this.api.setToken(res.token, remember);
      await this.start(res.user);
      return null;
    } catch (e) {
      return apiError(e);
    }
  }

  /** Retorna a mensagem de erro, ou null em caso de sucesso. */
  async register(data: RegisterData, remember: boolean): Promise<string | null> {
    try {
      const res = await firstValueFrom(this.api.post<SessionResponse>("/auth/register", { ...data, remember }));
      this.api.setToken(res.token, remember);
      await this.start(res.user);
      return null;
    } catch (e) {
      return apiError(e);
    }
  }

  /** Retorna a mensagem de erro, ou null em caso de sucesso. */
  async forgotPassword(email: string): Promise<string | null> {
    try {
      await firstValueFrom(this.api.post("/auth/forgot-password", { email: email.trim() }));
      return null;
    } catch (e) {
      return apiError(e);
    }
  }

  /** A API encerra todas as sessões da conta, então a sessão local também é descartada. */
  async resetPassword(token: string, password: string): Promise<string | null> {
    try {
      await firstValueFrom(this.api.post("/auth/reset-password", { token, password }));
      this.clear();
      return null;
    } catch (e) {
      return apiError(e);
    }
  }

  async logout(): Promise<void> {
    if (this.api.token) await firstValueFrom(this.api.post("/auth/logout")).catch(() => {});
    this.clear();
  }

  /** Apaga a conta do usuário logado, seu perfil público e as solicitações recebidas. */
  async deleteAccount(): Promise<boolean> {
    const user = this.currentUser;
    if (!user || user.role === "owner") return false;
    const ok = await this.api.run(this.api.delete("/auth/me"));
    if (ok) this.clear();
    return ok;
  }

  async updateUser(patch: Partial<Pick<User, "name" | "phone">>): Promise<boolean> {
    try {
      const user = await firstValueFrom(this.api.patch<User>("/auth/me", patch));
      this.user$.next(dropNulls(user));
      return true;
    } catch (e) {
      return false;
    }
  }

  hasRole(role: Role): boolean {
    return this.currentUser?.role === role;
  }

  private async start(user: User): Promise<void> {
    if (user.role === "patient") await this.prefs.load();
    if (user.role === "psychologist") this.presence.resume();
    this.user$.next(dropNulls(user));
  }

  private clear(): void {
    this.api.setToken(null);
    this.presence.stop();
    this.prefs.clear();
    this.user$.next(null);
  }
}
