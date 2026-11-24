import { Injectable } from "@angular/core";
import { combineLatest, map, Observable } from "rxjs";
import { PsychologistProfile, PsychologistView } from "../models";
import { ApiService } from "./api.service";
import { CatalogService } from "./catalog.service";
import { DirectoryService } from "./directory.service";

export interface PsychologistFilters {
  search: string;
  specialtyId: string;
  approachId: string;
  minFee: number | null;
  maxFee: number | null;
  includeNoFee: boolean;
  hideFullAgenda: boolean;
  onlyOnline: boolean;
}

export const EMPTY_FILTERS: PsychologistFilters = {
  search: "",
  specialtyId: "",
  approachId: "",
  minFee: null,
  maxFee: null,
  includeNoFee: true,
  hideFullAgenda: false,
  onlyOnline: false,
};

const norm = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

@Injectable({ providedIn: "root" })
export class PsychologistsService {
  readonly all$: Observable<PsychologistView[]> = combineLatest([this.directory.items$, this.catalog.approaches$, this.catalog.specialties$]).pipe(
    map(([entries, approaches, specialties]) =>
      entries
        .map(({ user, profile, avgResponseMs, online }) => ({
          user,
          profile,
          avgResponseMs,
          online,
          approaches: approaches.filter((a) => profile.approachIds.includes(a.id)),
          specialties: specialties.filter((s) => profile.specialtyIds.includes(s.id)),
        }))
        .sort((a, b) => a.user.name.localeCompare(b.user.name, "pt-BR")),
    ),
  );

  constructor(
    private api: ApiService,
    private directory: DirectoryService,
    private catalog: CatalogService,
  ) {}

  view$(id: string | null): Observable<PsychologistView | undefined> {
    return this.all$.pipe(map((list) => list.find((p) => p.user.id === id)));
  }

  filter(list: PsychologistView[], f: PsychologistFilters): PsychologistView[] {
    const q = norm(f.search.trim());
    return list.filter(({ user, profile, approaches, specialties, online }) => {
      if (f.onlyOnline && !online) return false;
      if (f.hideFullAgenda && profile.agendaFull) return false;
      if (f.specialtyId && !profile.specialtyIds.includes(f.specialtyId)) return false;
      if (f.approachId && !profile.approachIds.includes(f.approachId)) return false;
      if (q) {
        const haystack = norm(
          [user.name, profile.bio ?? "", ...approaches.map((a) => a.name), ...specialties.map((s) => s.name)].join(" "),
        );
        if (!haystack.includes(q)) return false;
      }
      const fee = profile.sessionFee;
      if (fee == null) return f.includeNoFee;
      if (f.minFee != null && fee < f.minFee) return false;
      if (f.maxFee != null && fee > f.maxFee) return false;
      return true;
    });
  }

  /** Foto/capa: data URL nova é enviada; a URL existente mantém a imagem; vazio remove. */
  async saveProfile(profile: PsychologistProfile): Promise<boolean> {
    const { id: _id, ...body } = profile;
    const ok = await this.api.run(this.api.put("/me/profile", body));
    if (ok) this.directory.refresh();
    return ok;
  }
}
