export type ScenarioId =
  | "vermuk_rescue"
  | "wa_flow_bo"
  | "post_kyc_rdn"
  | "guardrail_dos";

export type InspectorTabId = "agent" | "capi" | "roi";

export type RoiScenarioKey = "conservative" | "base" | "optimistic";

export type GuardrailVerdict =
  | "allowed"
  | "ojk_blocked"
  | "off_topic_blocked"
  | "turn_limit_reached"
  | "opt_out_confirmed";

export interface ChatBubble {
  id: string;
  sender: "sima" | "user" | "system";
  text: string;
  timestamp: string;
  templateTag?: string;
  guardrail?: GuardrailVerdict;
  labMenus?: string[];
  deepLinkUrl?: string;
  deepLinkExpiresAt?: string;
  deepLinkNonce?: string;
  checklist?: string[];
}

export interface CapiEventLog {
  id: string;
  eventName: string;
  timestamp: string;
  statusCode: 200 | 403 | 429;
  channel: "Meta CAPI" | "1ENGAGE Webhook" | "OJK Guardrail" | "UU PDP Audit";
  maskedUser: string;
  summary: string;
  payload: Record<string, unknown>;
}

export interface AgentTicketState {
  ticketId: string;
  agentName: string;
  agentRole: string;
  slaTarget: string;
  customerName: string;
  maskedPhone: string;
  kycStep: string;
  issueCode: string;
  status: "MENUNGGU_AKSI" | "CDD_TERJADWAL" | "SELESAI_TERVERIFIKASI" | "WARM_HANDOFF";
  rmCode?: string;
  marketingOptIn: boolean;
  pojkRetention: string;
  aiSummary: string[];
  scheduledSlot?: string;
}

export interface ScenarioDefinition {
  id: ScenarioId;
  shortLabel: string;
  title: string;
  persona: string;
  guidebookRef: string;
  vocStat: string;
  objective: string;
  initialMessages: ChatBubble[];
  initialTicket: AgentTicketState;
  initialCapi: CapiEventLog;
}

export interface RoiScenarioMetrics {
  key: RoiScenarioKey;
  label: string;
  upliftLabel: string;
  cohortInstallsPerMonth: number;
  adSpendPerMonthRp: number;
  approvedPerMonth: number;
  approvedRatePct: number;
  transactingPerMonth: number;
  firstTradeRatePct: number;
  incrementalTransactingPerYear: number;
  cacMediaRp: number;
  cacMediaDeltaPct: number;
  cacLoadedRp: number;
  cacLoadedDeltaPct: number;
  opexPerMonthJt: number;
  opexBreakdownJt: {
    mba: number;
    utility: number;
    marketing: number;
    opsCloud: number;
  };
  capexOneTimeJt: number;
  totalCostYear1Jt: number;
  avoidedAdSpendJt: number;
  brokerageAumJt: number;
  csRmSavingsJt: number;
  hardCashJt: number;
  hardCashCoveragePct: number;
  totalValueYear1Jt: number;
  netBenefitYear1Jt: number;
  roiPct: number;
  paybackMonths: number;
}

export interface ToastItem {
  id: string;
  tone: "emerald" | "crimson" | "amber" | "obsidian";
  title: string;
  detail: string;
}
