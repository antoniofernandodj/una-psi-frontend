import { NgModule } from "@angular/core";
import { RouterModule } from "@angular/router";
import { guestGuard } from "../../core/guards/role.guard";
import { SharedModule } from "../../shared/shared.module";
import { AuthHeroComponent } from "./auth-hero.component";
import { FeatureTileComponent } from "./feature-tile.component";
import { ForgotPasswordComponent } from "./forgot-password.component";
import { LoginComponent } from "./login.component";
import { RegisterComponent } from "./register.component";
import { ResetPasswordComponent } from "./reset-password.component";

@NgModule({
  declarations: [AuthHeroComponent, FeatureTileComponent, LoginComponent, RegisterComponent, ForgotPasswordComponent, ResetPasswordComponent],
  imports: [
    SharedModule,
    RouterModule.forChild([
      { path: "login", component: LoginComponent, canActivate: [guestGuard] },
      { path: "signin", component: RegisterComponent, canActivate: [guestGuard] },
      { path: "esqueci-senha", component: ForgotPasswordComponent, canActivate: [guestGuard] },
      // sem guestGuard: o link do e-mail precisa abrir mesmo com uma sessão ativa
      { path: "redefinir-senha", component: ResetPasswordComponent },
    ]),
  ],
})
export class AuthModule {}
