export interface Approval {
  item_path: string;
  content_hash: string;
  approved_on: string;
}
export type PlanStep =
  | { path: string; action: 'publish'; file: string; date: string }
  | { path: string; action: 'skip'; reason: string };
export function reviewHash(text: string): string;
export function statusOf(text: string): string | null;
export function publishSource(text: string, approvedOn: string): string;
export function planApprovals(contentDir: string, approvals: readonly Approval[]): PlanStep[];
export function applyPlan(plan: readonly PlanStep[]): number;
