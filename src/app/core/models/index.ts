export type Role = "patient" | "psychologist" | "owner";

export const ROLE_HOME: Record<Role, string> = {
  patient: "/paciente",
  psychologist: "/psicologo",
  owner: "/owner",
};

export interface Entity {
  id: string;
}

export interface User extends Entity {
  name: string;
  /** presente apenas para o próprio usuário */
  email?: string;
  phone: string;
  role: Role;
  createdAt: string;
  /** último acesso (login ou abertura da aplicação com sessão ativa) */
  lastSeenAt?: string;
}

/** Como o psicólogo aparece para os pacientes quanto ao status "online agora". */
export type OnlineVisibility = "auto" | "manual" | "hidden";

export const ONLINE_VISIBILITY_OPTIONS: { value: OnlineVisibility; label: string; hint: string }[] = [
  { value: "auto", label: "Automático — online sempre que meu painel estiver aberto", hint: "Você aparece online enquanto o painel estiver aberto e offline ao fechá-lo." },
  { value: "manual", label: "Manual — eu ligo e desligo pelo botão no painel", hint: "Use o botão Online/Offline no topo do painel quando quiser." },
  { value: "hidden", label: "Nunca mostrar que estou online", hint: "Os pacientes não verão seu status online; continuam vendo seu último acesso." },
];

export interface PsychologistProfile extends Entity {
  /** id do usuário (User.id) dono do perfil */
  id: string;
  crp: string;
  photo?: string;
  /** foto de fundo (capa) do perfil */
  cover?: string;
  approachIds: string[];
  specialtyIds: string[];
  sessionFee?: number;
  /** agenda lotada: não há vagas no momento; pacientes podem registrar interesse */
  agendaFull?: boolean;
  /** promoção ligada: a política é exibida em destaque na listagem e no perfil */
  promoActive?: boolean;
  /** descrição da política da promoção (ex.: "1ª sessão com 50% de desconto") */
  promoPolicy?: string;
  bio?: string;
  whatsapp?: string;
  instagram?: string;
  facebook?: string;
  linkedin?: string;
  substack?: string;
  youtube?: string;
  others?: string;
  /** preferência de visibilidade do status online (padrão: manual) */
  onlineVisibility?: OnlineVisibility;
}

export interface Approach extends Entity {
  name: string;
  description: string;
  active: boolean;
}

export interface Specialty extends Entity {
  name: string;
  category: string;
  keywords: string[];
  active: boolean;
  block?: number | null;
  position?: number | null;
}

export type RequestStatus = "new" | "contacted" | "scheduled" | "archived";

export interface ContactRequest extends Entity {
  psychologistId: string;
  patientId?: string;
  name: string;
  email: string;
  phone: string;
  preferredTime: string;
  message: string;
  status: RequestStatus;
  notes?: string;
  createdAt: string;
  /** quando o psicólogo saiu do status "novo" pela primeira vez */
  respondedAt?: string;
}

export type InterestStatus = "waiting" | "notified";

/** Interesse em vagas futuras de um psicólogo com agenda lotada. */
export interface FutureInterest extends Entity {
  psychologistId: string;
  patientId?: string;
  name: string;
  email: string;
  phone: string;
  preferredTime: string;
  message: string;
  status: InterestStatus;
  createdAt: string;
}

/** Preferências do paciente usadas para calcular a compatibilidade. */
export interface PatientPreferences extends Entity {
  /** id do usuário paciente */
  id: string;
  specialtyIds: string[];
  approachIds: string[];
  maxFee?: number;
}

/** Psicólogo já combinado com o usuário, pronto para exibição. */
export interface PsychologistView {
  user: User;
  profile: PsychologistProfile;
  approaches: Approach[];
  specialties: Specialty[];
  /** tempo médio (ms) entre receber e responder uma solicitação; indefinido sem histórico */
  avgResponseMs?: number;
  /** psicólogo marcou que está online agora (expira sozinho se ele fechar o painel) */
  online: boolean;
}

export interface SelectOption<T = string> {
  value: T;
  label: string;
}
