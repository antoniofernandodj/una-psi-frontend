import { Injectable } from "@angular/core";
import { BehaviorSubject, firstValueFrom, map, Observable } from "rxjs";
import { Approach, Specialty } from "../models";
import { ApiService } from "./api.service";
import { DirectoryService } from "./directory.service";

export type TaxonomyKind = "approach" | "specialty";

@Injectable({ providedIn: "root" })
export class CatalogService {
  private approachesSubj = new BehaviorSubject<Approach[]>([]);
  private specialtiesSubj = new BehaviorSubject<Specialty[]>([]);

  readonly approaches$ = this.approachesSubj.pipe(map((l) => this.byName(l)));
  readonly specialties$ = this.specialtiesSubj.pipe(map((l) => this.byBlock(l)));
  readonly activeApproaches$ = this.approaches$.pipe(map((l) => l.filter((a) => a.active)));
  readonly activeSpecialties$ = this.specialties$.pipe(map((l) => l.filter((s) => s.active)));

  /** Quantidade de psicólogos vinculados por id de abordagem/especialidade. */
  readonly usage$: Observable<{ approach: Map<string, number>; specialty: Map<string, number> }> = this.directory.items$.pipe(
    map((entries) => {
      const count = (ids: string[][]) => {
        const m = new Map<string, number>();
        ids.flat().forEach((id) => m.set(id, (m.get(id) ?? 0) + 1));
        return m;
      };
      return {
        approach: count(entries.map((e) => e.profile.approachIds)),
        specialty: count(entries.map((e) => e.profile.specialtyIds)),
      };
    }),
  );

  constructor(private api: ApiService, private directory: DirectoryService) {}

  /** APP_INITIALIZER: o catálogo é público e usado em toda a aplicação. */
  async load(): Promise<void> {
    try {
      const [approaches, specialties] = await Promise.all([
        firstValueFrom(this.api.get<Approach[]>("/approaches")),
        firstValueFrom(this.api.get<Specialty[]>("/specialties")),
      ]);
      this.approachesSubj.next(approaches);
      this.specialtiesSubj.next(specialties);
    } catch {}
  }

  async saveApproach(a: Omit<Approach, "id"> & { id?: string }): Promise<boolean> {
    const body = { name: a.name, description: a.description, active: a.active };
    const ok = await this.api.run(a.id ? this.api.put(`/approaches/${a.id}`, body) : this.api.post("/approaches", body));
    if (ok) await this.load();
    return ok;
  }

  async saveSpecialty(s: Omit<Specialty, "id"> & { id?: string }): Promise<boolean> {
    const body = { name: s.name, category: s.category, keywords: s.keywords ?? [], active: s.active };
    const ok = await this.api.run(s.id ? this.api.put(`/specialties/${s.id}`, body) : this.api.post("/specialties", body));
    if (ok) await this.load();
    return ok;
  }

  async removeApproach(id: string): Promise<boolean> {
    const ok = await this.api.run(this.api.delete(`/approaches/${id}`));
    if (ok) await this.load();
    return ok;
  }

  async removeSpecialty(id: string): Promise<boolean> {
    const ok = await this.api.run(this.api.delete(`/specialties/${id}`));
    if (ok) await this.load();
    return ok;
  }

  /** Ordem dos blocos; as sem bloco (criadas depois pelo owner) vão para o fim, por nome. */
  private byBlock(list: Specialty[]): Specialty[] {
    const key = (s: Specialty) => (s.block ?? 999) * 100 + (s.position ?? 99);
    return this.byName(list).sort((a, b) => key(a) - key(b));
  }

  private byName<T extends { name: string }>(list: T[]): T[] {
    return [...list].sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));
  }
}
