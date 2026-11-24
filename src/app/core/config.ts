/**
 * URL base da API. Em produção aponta para o backend no rustploy; para usar um
 * backend local, defina `localStorage["unapsi.apiUrl"] = "http://localhost:3000"`.
 */
function resolveApiUrl(): string {
  try {
    const override = localStorage.getItem("unapsi.apiUrl");
    if (override) return override.replace(/\/$/, "");
  } catch {}
  return "https://psi.chiquitos.tech";
}

export const API_URL = resolveApiUrl();
