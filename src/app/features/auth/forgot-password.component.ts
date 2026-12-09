import { Component } from "@angular/core";
import { FormBuilder, Validators } from "@angular/forms";
import { AuthService } from "../../core/services/auth.service";
import { CredentialsService } from "../../core/services/credentials.service";
import { ToastService } from "../../core/services/toast.service";

@Component({
  selector: "app-forgot-password",
  template: `
    <app-auth-hero subtitle="Enviaremos um link para você criar uma nova senha.">
      <app-card>
        <p *ngIf="sent; else request" class="text-body-sm text-on-surface-variant">
          Se houver uma conta com este e-mail, o link de redefinição chegará em instantes e valerá por 30 minutos.
          Confira também a caixa de spam.
        </p>
        <ng-template #request>
          <form [formGroup]="form" (ngSubmit)="submit()" class="space-y-5">
            <app-input formControlName="email" type="email" name="email" label="E-mail" icon="mail" placeholder="voce@email.com" autocomplete="username"></app-input>
            <app-button type="submit" icon="mail" [block]="true" size="lg" [disabled]="loading">{{ loading ? "Enviando..." : "Enviar link" }}</app-button>
          </form>
        </ng-template>
      </app-card>
      <p class="text-center text-body-sm text-on-surface-variant mt-6">
        <a routerLink="/login" class="text-primary font-semibold hover:underline">Voltar para o login</a>
      </p>
    </app-auth-hero>
  `,
})
export class ForgotPasswordComponent {
  form = this.fb.group({ email: [this.credentials.lastEmail, [Validators.required, Validators.email]] });
  loading = false;
  sent = false;

  constructor(
    private fb: FormBuilder,
    private credentials: CredentialsService,
    private auth: AuthService,
    private toast: ToastService,
  ) {}

  async submit() {
    if (this.form.invalid) return this.form.markAllAsTouched();
    this.loading = true;
    const error = await this.auth.forgotPassword(this.form.value.email!);
    this.loading = false;
    if (error) return this.toast.error(error);
    this.sent = true;
  }
}
