import { Injectable } from "@angular/core";
import { BehaviorSubject, catchError, EMPTY, map, merge, Observable, shareReplay, switchMap, timer } from "rxjs";
import { FutureInterest, InterestStatus } from "../models";
import { ApiService, dropNulls } from "./api.service";
import { ContactData } from "./requests.service";

const POLL_MS = 30_000;

@Injectable({ providedIn: "root" })
export class InterestsService {
  private refresh$ = new BehaviorSubject<void>(undefined);

  private readonly mine$: Observable<FutureInterest[]> = merge(this.refresh$, timer(POLL_MS, POLL_MS)).pipe(
    switchMap(() => this.api.get<FutureInterest[]>("/me/interests").pipe(catchError(() => EMPTY))),
    map((list) => list.map(dropNulls)),
    shareReplay({ bufferSize: 1, refCount: true }),
  );

  constructor(private api: ApiService) {}

  forPsychologist$(_psychologistId: string): Observable<FutureInterest[]> {
    return this.mine$;
  }

  create(psychologistId: string, data: ContactData): Promise<boolean> {
    return this.api.run(this.api.post(`/psychologists/${psychologistId}/interests`, data));
  }

  async setStatus(id: string, status: InterestStatus): Promise<boolean> {
    const ok = await this.api.run(this.api.patch(`/interests/${id}`, { status }));
    if (ok) this.refresh$.next();
    return ok;
  }

  async remove(id: string): Promise<boolean> {
    const ok = await this.api.run(this.api.delete(`/interests/${id}`));
    if (ok) this.refresh$.next();
    return ok;
  }
}
