import { Component } from "@angular/core";
import { FormBuilder, Validators } from "@angular/forms";
import { ActivatedRoute, Router } from "@angular/router";
import { AuthService } from "../../core/services/auth.service";
import { ToastService } from "../../core/services/toast.service";
import { matchesControl, strongPassword } from "../../core/utils/validators";

@Component({
  selector: "app-reset-password",
  template: `
    <app-auth-hero subtitle="Crie uma nova senha para a sua conta.">
      <app-card>
        <form *ngIf="token; else invalid" [formGroup]="form" (ngSubmit)="submit()" class="space-y-5">
          <app-input formControlName="password" type="password" name="password" label="Nova senha" icon="lock" placeholder="Mínimo 8 caracteres" autocomplete="new-password">
            <app-password-meter [value]="form.controls.password.value ?? ''"></app-password-meter>
          </app-input>
          <app-input formControlName="confirmPassword" type="password" label="Confirmar senha" icon="lock" placeholder="Repita a senha" autocomplete="new-password"></app-input>
          <app-button type="submit" icon="lock" [block]="true" size="lg" [disabled]="loading">{{ loading ? "Salvando..." : "Redefinir senha" }}</app-button>
        </form>
        <ng-template #invalid>
          <p class="text-body-sm text-on-surface-variant">Link incompleto. Solicite um novo.</p>
        </ng-template>
      </app-card>
      <p class="text-center text-body-sm text-on-surface-variant mt-6">
        <a routerLink="/esqueci-senha" class="text-primary font-semibold hover:underline">Solicitar novo link</a>
      </p>
    </app-auth-hero>
  `,
})
export class ResetPasswordComponent {
  token = this.route.snapshot.queryParamMap.get("token");
  form = this.fb.group({
    password: ["", [Validators.required, strongPassword]],
    confirmPassword: ["", [Validators.required, matchesControl("password")]],
  });
  loading = false;

  constructor(
    private fb: FormBuilder,
    private route: ActivatedRoute,
    private router: Router,
    private auth: AuthService,
    private toast: ToastService,
  ) {
    this.form.controls.password.valueChanges.subscribe(() => this.form.controls.confirmPassword.updateValueAndValidity());
  }

  async submit() {
    if (this.form.invalid) return this.form.markAllAsTouched();
    this.loading = true;
    const error = await this.auth.resetPassword(this.token!, this.form.value.password!);
    this.loading = false;
    if (error) return this.toast.error(error);
    this.toast.success("Senha redefinida! Entre com a nova senha.");
    this.router.navigate(["/login"]);
  }
}
