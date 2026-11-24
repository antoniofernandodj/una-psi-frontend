import { Injectable } from "@angular/core";
import { BehaviorSubject, catchError, EMPTY, map, merge, Observable, shareReplay, switchMap, timer } from "rxjs";
import { PsychologistProfile, User } from "../models";
import { ApiService, dropNulls } from "./api.service";

export interface DirectoryEntry {
  user: User;
  profile: PsychologistProfile;
  avgResponseMs?: number;
  online: boolean;
}

const POLL_MS = 30_000;

/** Lista pública de psicólogos vinda da API, atualizada periodicamente (status online). */
@Injectable({ providedIn: "root" })
export class DirectoryService {
  private refresh$ = new BehaviorSubject<void>(undefined);

  readonly items$: Observable<DirectoryEntry[]> = merge(this.refresh$, timer(POLL_MS, POLL_MS)).pipe(
    switchMap(() => this.api.get<DirectoryEntry[]>("/psychologists").pipe(catchError(() => EMPTY))),
    map((list) =>
      list.map((e) => {
        const profile = dropNulls(e.profile);
        return {
          user: dropNulls(e.user),
          profile: { ...profile, photo: this.api.asset(profile.photo), cover: this.api.asset(profile.cover) },
          avgResponseMs: e.avgResponseMs ?? undefined,
          online: !!e.online,
        };
      }),
    ),
    shareReplay({ bufferSize: 1, refCount: true }),
  );

  constructor(private api: ApiService) {}

  refresh(): void {
    this.refresh$.next();
  }
}
