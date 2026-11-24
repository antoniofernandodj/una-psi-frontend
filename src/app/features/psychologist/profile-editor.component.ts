import { Component, Input, OnInit } from "@angular/core";
import { Router } from "@angular/router";
import { FormBuilder, Validators } from "@angular/forms";
import { ONLINE_VISIBILITY_OPTIONS, OnlineVisibility, PsychologistProfile, User } from "../../core/models";
import { PresenceService } from "../../core/services/presence.service";
import { AuthService } from "../../core/services/auth.service";
import { PsychologistsService } from "../../core/services/psychologists.service";
import { ToastService } from "../../core/services/toast.service";
import { maskPhone, onlyDigits } from "../../core/utils/masks";
import { buildProfileGroup, profileFromGroup } from "../../core/utils/profile-form";
import { phoneValidator } from "../../core/utils/validators";

@Component({
  selector: "app-profile-editor",
  template: `
    <div class="space-y-6">
    <form (ngSubmit)="save()" class="space-y-6">
      <app-card>
        <app-section-title [step]="1" title="Dados pessoais"></app-section-title>
        <div [formGroup]="account" class="grid grid-cols-1 md:grid-cols-2 gap-6">
          <app-input formControlName="name" label="Nome completo" icon="person"></app-input>
          <app-input formControlName="phone" type="tel" label="Telefone" icon="call" mask="phone" [maxlength]="15"></app-input>
        </div>
      </app-card>

      <app-card>
        <app-section-title [step]="2" tone="secondary" title="Perfil público"></app-section-title>
        <app-profile-fields [group]="profile" [name]="account.controls.name.value ?? ''"></app-profile-fields>
      </app-card>

      <app-card>
        <app-section-title [step]="3" title="Status online"></app-section-title>
        <div [formGroup]="profile" class="space-y-2 max-w-2xl">
          <app-select
            formControlName="onlineVisibility"
            label="Quando os pacientes podem ver que estou online?"
            [options]="visibilityOptions"
          ></app-select>
          <p class="flex items-start gap-1.5 text-body-sm text-on-surface-variant">
            <app-icon name="info" [size]="16" class="mt-0.5"></app-icon>{{ visibilityHint }}
          </p>
        </div>
      </app-card>

      <div class="flex justify-end">
        <app-button type="submit" size="lg" icon="save" [disabled]="saving">{{ saving ? "Salvando..." : "Salvar alterações" }}</app-button>
      </div>
    </form>

    <app-card>
      <app-section-title title="Apagar perfil" icon="warning"></app-section-title>
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <p class="text-body-sm text-on-surface-variant max-w-xl">
          Remove definitivamente sua conta, seu perfil público e todas as solicitações de contato recebidas. Esta ação não pode ser desfeita.
        </p>
        <app-button variant="danger" icon="delete_forever" (click)="confirmingDelete = true">Apagar meu perfil</app-button>
      </div>
    </app-card>
    </div>

    <app-modal [open]="confirmingDelete" title="Apagar perfil?" icon="warning" (closed)="confirmingDelete = false">
      <p class="text-body-md text-on-surface-variant">
        Seu perfil deixará de aparecer para os pacientes e suas solicitações serão excluídas. Não será possível recuperar esses dados.
      </p>
      <div class="flex justify-end gap-3 mt-5">
        <app-button variant="tonal" (click)="confirmingDelete = false">Cancelar</app-button>
        <app-button variant="danger" icon="delete_forever" (click)="deleteProfile()">Sim, apagar</app-button>
      </div>
    </app-modal>
  `,
})
export class ProfileEditorComponent implements OnInit {
  @Input() user!: User;
  @Input() profileData!: PsychologistProfile;

  account = this.fb.group({
    name: ["", [Validators.required, Validators.minLength(3)]],
    phone: ["", [Validators.required, phoneValidator]],
  });
  profile = buildProfileGroup(this.fb);
  confirmingDelete = false;
  visibilityOptions = ONLINE_VISIBILITY_OPTIONS.map(({ value, label }) => ({ value, label }));

  get visibilityHint() {
    const v = this.profile.get("onlineVisibility")?.value;
    return ONLINE_VISIBILITY_OPTIONS.find((o) => o.value === v)?.hint ?? "";
  }

  constructor(
    private fb: FormBuilder,
    private auth: AuthService,
    private service: PsychologistsService,
    private toast: ToastService,
    private router: Router,
    private presence: PresenceService,
  ) {}

  ngOnInit() {
    this.account.setValue({ name: this.user.name, phone: maskPhone(this.user.phone) });
    this.profile = buildProfileGroup(this.fb, this.profileData);
  }

  async deleteProfile() {
    this.confirmingDelete = false;
    if (!(await this.auth.deleteAccount())) return;
    this.router.navigate(["/"]);
    this.toast.success("Perfil apagado.");
  }

  saving = false;

  async save() {
    this.account.markAllAsTouched();
    this.profile.markAllAsTouched();
    if (this.account.invalid || this.profile.invalid) return this.toast.error("Revise os campos destacados.");

    this.saving = true;
    const userOk = await this.auth.updateUser({ name: this.account.value.name!.trim(), phone: onlyDigits(this.account.value.phone) });
    const data = profileFromGroup(this.profile);
    const profileOk = await this.service.saveProfile({ ...data, id: this.user.id });
    if (profileOk && data.onlineVisibility !== this.presence.visibility$.value) {
      await this.presence.applyVisibility(data.onlineVisibility as OnlineVisibility);
    }
    this.saving = false;
    if (userOk && profileOk) this.toast.success("Perfil atualizado com sucesso!");
    else if (!userOk) this.toast.error("Não foi possível salvar os dados pessoais.");
  }
}
