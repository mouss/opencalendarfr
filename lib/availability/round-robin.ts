/**
 * Round-robin host selection (TEAM-005/006). Among the pool hosts free for the slot, pick:
 *
 * 1. the lowest weighted load — recent bookings ÷ weight — so bookings end up proportional to
 *    the weights over time;
 * 2. then the highest priority (the tiebreaker);
 * 3. then the fewest recent bookings;
 * 4. then the user id, so the choice is deterministic.
 *
 * The reason is a short sentence stored on the booking ("why did Alice get this?").
 */

export const PRIORITY_LABELS = ["la plus basse", "basse", "moyenne", "haute", "la plus haute"] as const;

export interface RoundRobinCandidate {
  readonly userId: string;
  readonly name: string;
  /** 1…1000, default 100. */
  readonly weight: number;
  /** 0 lowest … 4 highest. */
  readonly priority: number;
  /** Active bookings of this event type in the recent window. */
  readonly recentBookings: number;
}

export interface RoundRobinChoice {
  readonly userId: string;
  readonly reason: string;
}

const load = (c: RoundRobinCandidate) => c.recentBookings / Math.max(1, c.weight);

function compare(a: RoundRobinCandidate, b: RoundRobinCandidate): number {
  return load(a) - load(b) || b.priority - a.priority || a.recentBookings - b.recentBookings || (a.userId < b.userId ? -1 : a.userId > b.userId ? 1 : 0);
}

function explain(chosen: RoundRobinCandidate, runnerUp: RoundRobinCandidate | undefined, windowDays: number): string {
  const count = `${chosen.recentBookings} ${chosen.recentBookings > 1 ? "réservations" : "réservation"} au cours des ${windowDays} derniers jours`;
  if (!runnerUp) return `Seul hôte disponible (${count}).`;
  if (load(chosen) < load(runnerUp)) {
    return `Charge pondérée la plus faible : ${count} avec un poids de ${chosen.weight}, contre ${runnerUp.name} avec ${runnerUp.recentBookings} et un poids de ${runnerUp.weight}.`;
  }
  if (chosen.priority > runnerUp.priority) {
    return `Égalité de charge avec ${runnerUp.name} ; priorité plus élevée (${PRIORITY_LABELS[chosen.priority]} contre ${PRIORITY_LABELS[runnerUp.priority]}).`;
  }
  if (chosen.recentBookings < runnerUp.recentBookings) return `Égalité de charge et de priorité avec ${runnerUp.name} ; moins de réservations (${count}).`;
  return `Égalité avec ${runnerUp.name} sur la charge, la priorité et le nombre de réservations ; choisi dans un ordre fixe.`;
}

export function selectRoundRobinHost(candidates: readonly RoundRobinCandidate[], windowDays: number): RoundRobinChoice | null {
  if (!candidates.length) return null;
  const [chosen, runnerUp] = candidates.toSorted(compare);
  return { userId: chosen.userId, reason: explain(chosen, runnerUp, windowDays) };
}
