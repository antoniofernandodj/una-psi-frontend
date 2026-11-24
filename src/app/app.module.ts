import { HttpClientModule } from "@angular/common/http";
import { APP_INITIALIZER, NgModule } from "@angular/core";
import { BrowserModule } from "@angular/platform-browser";

import { AppRoutingModule } from "./app-routing.module";
import { AppComponent } from "./app.component";
import { AuthService } from "./core/services/auth.service";
import { CatalogService } from "./core/services/catalog.service";
import { LogoutComponent } from "./features/logout.component";
import { SharedModule } from "./shared/shared.module";

/** Antes das rotas: carrega o catálogo (público) e restaura a sessão salva. */
const bootstrapData = (auth: AuthService, catalog: CatalogService) => () => Promise.all([catalog.load(), auth.init()]);

@NgModule({
  declarations: [AppComponent, LogoutComponent],
  imports: [BrowserModule, HttpClientModule, SharedModule, AppRoutingModule],
  providers: [{ provide: APP_INITIALIZER, useFactory: bootstrapData, deps: [AuthService, CatalogService], multi: true }],
  bootstrap: [AppComponent],
})
export class AppModule {}
