import { Injectable } from "@angular/core";
import { debounceTime, firstValueFrom, Subject, switchMap, catchError, EMPTY } from "rxjs";
import { PatientPreferences } from "../models";
import { ApiService, dropNulls } from "./api.service";

type Prefs = Omit<PatientPreferences, "id">;

@Injectable({ providedIn: "root" })
export class PreferencesService {
  private cached?: Prefs;
  private save$ = new Subject<Prefs>();

  constructor(private api: ApiService) {
    // o painel de compatibilidade emite a cada mudança: agrupa antes de salvar
    this.save$
      .pipe(
        debounceTime(800),
        switchMap((p) => this.api.put("/me/preferences", p).pipe(catchError(() => EMPTY))),
      )
      .subscribe();
  }

  async load(): Promise<void> {
    try {
      this.cached = dropNulls(await firstValueFrom(this.api.get<Prefs>("/me/preferences")));
    } catch {
      this.cached = undefined;
    }
  }

  clear(): void {
    this.cached = undefined;
  }

  get(userId: string | null | undefined): PatientPreferences | undefined {
    return userId && this.cached ? { ...this.cached, id: userId } : undefined;
  }

  save(_userId: string, prefs: Prefs): void {
    this.cached = prefs;
    this.save$.next(prefs);
  }
}
