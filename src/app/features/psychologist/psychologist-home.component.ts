import { Component } from "@angular/core";
import { combineLatest, filter, map, of, switchMap } from "rxjs";
import { ContactRequest, FutureInterest, OnlineVisibility } from "../../core/models";
import { AuthService } from "../../core/services/auth.service";
import { InterestsService } from "../../core/services/interests.service";
import { PresenceService } from "../../core/services/presence.service";
import { ToastService } from "../../core/services/toast.service";
import { PsychologistsService } from "../../core/services/psychologists.service";
import { RequestsService } from "../../core/services/requests.service";
import { TabItem } from "../../shared/components/tabs.component";

@Component({
  selector: "app-psychologist-home",
  template: `
    <div *ngIf="vm$ | async as vm" class="space-y-8">
      <app-card [padding]="false">
        <div *ngIf="vm.view.profile.cover" class="h-28 sm:h-36 rounded-t-2xl overflow-hidden">
          <img [src]="vm.view.profile.cover" alt="Foto de fundo do perfil" class="w-full h-full object-cover" />
        </div>
        <div class="p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div class="flex items-center gap-4">
            <app-avatar [src]="vm.view.profile.photo" [name]="vm.view.user.name" [size]="72" [online]="vm.online"></app-avatar>
            <div>
              <h1 class="text-headline-md">{{ vm.view.user.name }}</h1>
              <div class="flex flex-wrap items-center gap-2 mt-1">
                <app-badge tone="tertiary" icon="verified">CRP {{ vm.view.profile.crp }}</app-badge>
                <app-badge *ngIf="vm.view.profile.agendaFull" tone="warning" icon="event_busy">Agenda lotada</app-badge>
                <app-badge *ngIf="vm.view.profile.promoActive" tone="secondary" icon="local_offer">Promoção ativa</app-badge>
                <span class="text-body-sm text-on-surface-variant">{{ vm.approaches }}</span>
              </div>
              <app-activity-info class="block mt-1" [responseMs]="vm.view.avgResponseMs"></app-activity-info>
              <p *ngIf="vm.stale" class="flex items-center gap-1 text-label-sm text-error mt-1">
                <app-icon name="warning" [size]="14"></app-icon>
                {{ vm.stale }} {{ vm.stale === 1 ? "solicitação sem resposta há" : "solicitações sem resposta há" }} mais de 48h
              </p>
            </div>
          </div>
          <div class="flex flex-col sm:flex-row gap-3">
            <span
              *ngIf="vm.visibility === 'hidden'"
              class="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-label-lg bg-surface-container text-on-surface-variant ring-1 ring-outline-variant/40"
              title="Altere em Dados profissionais e perfil público → Status online"
            >
              <app-icon name="visibility_off" [size]="18"></app-icon> Status online oculto
            </span>
            <span
              *ngIf="vm.visibility === 'auto'"
              class="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-label-lg ring-1"
              [class]="vm.online ? 'bg-emerald-50 text-emerald-900 ring-emerald-300 dark:bg-emerald-950 dark:text-emerald-100 dark:ring-emerald-800' : 'bg-surface-container text-on-surface-variant ring-outline-variant/40'"
              title="Você fica online automaticamente enquanto o painel estiver aberto"
            >
              <span class="w-2.5 h-2.5 rounded-full" [class]="vm.online ? 'bg-emerald-500' : 'bg-outline'"></span>
              {{ vm.online ? "Online (automático)" : "Conectando..." }}
            </span>
            <button
              *ngIf="vm.visibility === 'manual'"
              type="button"
              role="switch"
              [attr.aria-checked]="vm.online"
              [disabled]="togglingOnline"
              (click)="toggleOnline(!vm.online)"
              class="inline-flex items-center gap-3 px-4 py-2.5 rounded-xl text-label-lg ring-1 transition-colors disabled:opacity-60"
              [class]="vm.online ? 'bg-emerald-50 text-emerald-900 ring-emerald-300 dark:bg-emerald-950 dark:text-emerald-100 dark:ring-emerald-800' : 'bg-surface-container text-on-surface-variant ring-outline-variant/40'"
              [title]="vm.online ? 'Pacientes veem que você está disponível agora' : 'Fique online para aparecer como disponível agora'"
            >
              <span class="relative w-10 h-6 rounded-full transition-colors" [class]="vm.online ? 'bg-emerald-500' : 'bg-outline'">
                <span class="absolute top-1 w-4 h-4 rounded-full bg-white shadow transition-all" [class]="vm.online ? 'left-5' : 'left-1'"></span>
              </span>
              {{ vm.online ? "Online agora" : "Offline" }}
            </button>
            <app-button variant="tonal" icon="visibility" [link]="['/paciente']" [queryParams]="{ p: vm.view.user.id }">Pré-visualizar perfil</app-button>
          </div>
        </div>
      </app-card>

      <div class="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <app-stat-card label="Novas solicitações" [value]="vm.counts.new" icon="person_add" tone="primary"></app-stat-card>
        <app-stat-card label="Em andamento" [value]="vm.counts.active" icon="groups" tone="secondary"></app-stat-card>
        <app-stat-card label="Lista de espera" [value]="vm.waiting" icon="hourglass_top" tone="secondary"></app-stat-card>
        <app-stat-card label="Total recebidas" [value]="vm.counts.total" icon="forum" tone="tertiary"></app-stat-card>
        <app-stat-card label="Perfil completo" [value]="vm.completeness + '%'" icon="account_circle" tone="neutral"></app-stat-card>
      </div>

      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <app-tabs [tabs]="vm.tabs" [active]="tab" (activeChange)="tab = $event"></app-tabs>
        <span class="inline-flex items-center gap-1 text-label-sm text-on-surface-variant">
          <app-icon name="lock" [size]="16"></app-icon> Ambiente seguro • Conformidade CFP
        </span>
      </div>

      <app-requests-inbox
        *ngIf="tab === 'requests'"
        [requests]="vm.requests"
        [psychologistName]="vm.view.user.name"
      ></app-requests-inbox>
      <app-interests-list
        *ngIf="tab === 'interests'"
        [interests]="vm.interests"
        [agendaFull]="!!vm.view.profile.agendaFull"
        [psychologistName]="vm.view.user.name"
      ></app-interests-list>
      <app-profile-editor *ngIf="tab === 'profile'" [user]="vm.view.user" [profileData]="vm.view.profile"></app-profile-editor>
    </div>
  `,
})
export class PsychologistHomeComponent {
  tab = "requests";

  vm$ = this.auth.currentUser$.pipe(
    switchMap((user) =>
      user
        ? combineLatest([
            this.psychologists.view$(user.id),
            this.requestsService.forPsychologist$(user.id),
            this.interestsService.forPsychologist$(user.id),
            this.presence.online$,
            this.presence.visibility$,
          ])
        : of([undefined, [], [], false, "manual"] as [undefined, ContactRequest[], FutureInterest[], boolean, OnlineVisibility]), // sessão encerrada (ex.: perfil apagado)
    ),
    filter(([view]) => !!view),
    map(([view, requests, interests, online, visibility]) => {
      const v = view!;
      const p = v.profile;
      const checks = [p.photo, p.crp, p.approachIds.length, p.specialtyIds.length, p.bio, p.sessionFee != null, p.whatsapp || p.instagram || p.linkedin];
      const newCount = requests.filter((r) => r.status === "new").length;
      const waiting = interests.filter((i) => i.status === "waiting").length;
      const stale = requests.filter((r) => r.status === "new" && Date.now() - Date.parse(r.createdAt) > 48 * 3_600_000).length;
      const tabs: TabItem[] = [
        { id: "requests", label: "Solicitações de pacientes", icon: "inbox", badge: newCount },
        { id: "interests", label: "Lista de espera", icon: "hourglass_top", badge: waiting },
        { id: "profile", label: "Dados profissionais e perfil público", icon: "account_box" },
      ];
      return {
        online,
        visibility,
        view: v,
        requests,
        interests,
        waiting,
        stale,
        tabs,
        approaches: v.approaches.map((a) => a.name).join(" • "),
        completeness: Math.round((checks.filter(Boolean).length / checks.length) * 100),
        counts: {
          new: newCount,
          active: requests.filter((r) => r.status === "contacted" || r.status === "scheduled").length,
          total: requests.length,
        },
      };
    }),
  );

  constructor(
    private auth: AuthService,
    private psychologists: PsychologistsService,
    private requestsService: RequestsService,
    private interestsService: InterestsService,
    private presence: PresenceService,
    private toast: ToastService,
  ) {}

  togglingOnline = false;

  async toggleOnline(online: boolean) {
    this.togglingOnline = true;
    const ok = await this.presence.set(online);
    this.togglingOnline = false;
    if (ok) this.toast.success(online ? "Você está online: pacientes veem que está disponível agora." : "Você está offline.");
  }
}
