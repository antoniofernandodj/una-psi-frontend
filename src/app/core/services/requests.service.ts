import { Injectable } from "@angular/core";
import { BehaviorSubject, catchError, EMPTY, map, merge, Observable, shareReplay, switchMap, timer } from "rxjs";
import { ContactRequest, RequestStatus } from "../models";
import { ApiService, dropNulls } from "./api.service";
import { DirectoryService } from "./directory.service";

export type ContactData = Pick<ContactRequest, "name" | "email" | "phone" | "preferredTime" | "message">;

const POLL_MS = 30_000;

@Injectable({ providedIn: "root" })
export class RequestsService {
  private refresh$ = new BehaviorSubject<void>(undefined);

  /** Caixa de entrada do psicólogo logado (atualizada a cada 30 s). */
  private readonly mine$: Observable<ContactRequest[]> = merge(this.refresh$, timer(POLL_MS, POLL_MS)).pipe(
    switchMap(() => this.api.get<ContactRequest[]>("/me/requests").pipe(catchError(() => EMPTY))),
    map((list) => list.map(dropNulls)),
    shareReplay({ bufferSize: 1, refCount: true }),
  );

  constructor(private api: ApiService, private directory: DirectoryService) {}

  forPsychologist$(_psychologistId: string): Observable<ContactRequest[]> {
    return this.mine$;
  }

  create(psychologistId: string, data: ContactData): Promise<boolean> {
    return this.api.run(this.api.post(`/psychologists/${psychologistId}/requests`, data));
  }

  /** `notes: null` apaga a anotação. */
  async update(id: string, patch: { status?: RequestStatus; notes?: string | null }): Promise<boolean> {
    const ok = await this.api.run(this.api.patch(`/requests/${id}`, patch));
    if (ok) {
      this.refresh$.next();
      if (patch.status) this.directory.refresh(); // tempo médio de resposta
    }
    return ok;
  }
}
