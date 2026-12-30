import type { Facts } from "./facts";

export type InsuredValue = {
  stated: number | null;
  /** The locations added together. */
  scheduleTotal: number | null;
  /** True when the two figures differ and nobody has resolved it. */
  conflict: boolean;
  /** The figure that sets authority. */
  forAuthority: number | null;
};

/**
 * Compares the stated total with the locations. Until a person resolves a
 * difference, the higher figure sets authority.
 */
export function compareInsuredValue(
  facts: Facts,
  resolved: number | null = null,
): InsuredValue {
  const stated = facts.insuredValue;
  const known = facts.buildings.flatMap((b) => b.value ?? []);
  const knownTotal = known.reduce((sum, value) => sum + value, 0);
  const allKnown = known.length > 0 && known.length === facts.buildings.length;
  const scheduleTotal = allKnown ? knownTotal : null;

  if (resolved !== null) {
    return { stated, scheduleTotal, conflict: false, forAuthority: resolved };
  }
  return {
    stated,
    scheduleTotal,
    conflict:
      stated !== null && scheduleTotal !== null && stated !== scheduleTotal,
    // If some locations have no value, the known ones are still a minimum.
    forAuthority: Math.max(stated ?? 0, knownTotal) || null,
  };
}
