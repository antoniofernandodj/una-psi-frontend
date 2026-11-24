import { Injectable } from "@angular/core";
import { BehaviorSubject, firstValueFrom } from "rxjs";
import { OnlineVisibility } from "../models";
import { ApiService, apiError } from "./api.service";
import { StorageService } from "./storage.service";
import { ToastService } from "./toast.service";

const HEARTBEAT_MS = 30_000;

interface PresenceState {
  online: boolean;
  visibility: OnlineVisibility;
}

/**
 * Status "online" do psicólogo, conforme a preferência salva no perfil:
 * - auto: fica online sozinho enquanto o painel estiver aberto;
 * - manual: liga/desliga pelo botão (a escolha é lembrada neste navegador);
 * - hidden: nunca aparece online.
 * Online, o painel renova a presença na API a cada 30 s; se a aba fechar, a API o
 * marca offline sozinha em ~90 s. Com a aba oculta o heartbeat pausa (os 90 s do TTL
 * servem de carência para trocas rápidas de aba) e é retomado ao voltar para ela.
 */
@Injectable({ providedIn: "root" })
export class PresenceService {
  private readonly KEY = "unapsi.online";
  readonly online$ = new BehaviorSubject<boolean>(false);
  readonly visibility$ = new BehaviorSubject<OnlineVisibility>("manual");
  private timer?: ReturnType<typeof setInterval>;
  /** o heartbeat deve rodar (online), independentemente da aba estar visível */
  private active = false;

  constructor(private api: ApiService, private storage: StorageService, private toast: ToastService) {
    document.addEventListener("visibilitychange", () => this.onVisibilityChange());
  }

  /** Chamado ao iniciar a sessão de um psicólogo. */
  async resume(): Promise<void> {
    try {
      const state = await firstValueFrom(this.api.get<PresenceState>("/me/presence"));
      this.visibility$.next(state.visibility);
      this.online$.next(state.online);
      await this.applyVisibility(state.visibility);
    } catch {}
  }

  /** Aplica a preferência de visibilidade (no início da sessão e ao salvar o perfil). */
  async applyVisibility(visibility: OnlineVisibility): Promise<void> {
    this.visibility$.next(visibility);
    if (visibility === "hidden") {
      this.schedule(false);
      this.online$.next(false);
    } else if (visibility === "auto") {
      await this.set(true, false, false);
    } else if (this.storage.get<boolean>(this.KEY)) {
      await this.set(true, false);
    } else {
      this.schedule(this.online$.value);
    }
  }

  /** `remember`: guarda a escolha manual neste navegador (não se aplica ao modo automático). */
  async set(online: boolean, notify = true, remember = true): Promise<boolean> {
    let state: PresenceState;
    try {
      state = await firstValueFrom(this.api.put<PresenceState>("/me/presence", { online }));
    } catch (e) {
      if (notify) this.toast.error(apiError(e));
      return false;
    }
    if (remember) this.storage.set(this.KEY, online);
    this.visibility$.next(state.visibility);
    this.online$.next(state.online);
    this.schedule(state.online);
    return true;
  }

  /** Encerra o heartbeat local (logout). A API remove a presença no logout. */
  stop(): void {
    this.schedule(false);
    this.online$.next(false);
  }

  private schedule(on: boolean) {
    this.active = on;
    this.restartTimer();
  }

  private restartTimer() {
    clearInterval(this.timer);
    this.timer = undefined;
    if (this.active && !document.hidden) this.timer = setInterval(() => this.beat(), HEARTBEAT_MS);
  }

  private onVisibilityChange() {
    if (!this.active) return;
    if (!document.hidden) this.beat(); // volta à aba: renova na hora (pode ter expirado)
    this.restartTimer();
  }

  private beat() {
    this.api.put<PresenceState>("/me/presence", { online: true }).subscribe({
      next: (state) => {
        if (state.online !== this.online$.value) this.online$.next(state.online);
      },
      error: () => {},
    });
  }
}
