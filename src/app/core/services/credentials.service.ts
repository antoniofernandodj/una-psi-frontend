import { Injectable } from "@angular/core";

const EMAIL_KEY = "unapsi.lastEmail";

/**
 * Lembra os dados de login. O e-mail fica no localStorage; a senha vai para o
 * gerenciador de senhas do navegador, nunca para o armazenamento da aplicação.
 */
@Injectable({ providedIn: "root" })
export class CredentialsService {
  get lastEmail(): string {
    try {
      return localStorage.getItem(EMAIL_KEY) ?? "";
    } catch {
      return "";
    }
  }

  async save(email: string, password: string): Promise<void> {
    try {
      localStorage.setItem(EMAIL_KEY, email.trim());
      // Chrome/Edge; nos demais o próprio navegador oferece salvar ao enviar o formulário.
      const Credential = (window as any).PasswordCredential;
      if (Credential) await navigator.credentials.store(new Credential({ id: email.trim(), password }));
    } catch {}
  }
}
