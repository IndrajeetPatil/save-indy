import { MAX_STAT } from "./config.ts";

type StatState = "good" | "warn" | "bad";

/** A labelled meter and the number shown beside it. */
interface Stat {
  readonly meter: HTMLElement;
  readonly value: HTMLElement;
}

/** Above "high" a stat counts as high; at or below "low", low. */
const HIGH = 70;
const LOW = 40;

type Band = "low" | "mid" | "high";

const THREAT_STATES: Record<Band, StatState> = {
  low: "good",
  mid: "warn",
  high: "bad",
};
const HEALTH_STATES: Record<Band, StatState> = {
  low: "bad",
  mid: "warn",
  high: "good",
};

function band(value: number): Band {
  if (value > HIGH) {
    return "high";
  }
  return value <= LOW ? "low" : "mid";
}

function renderStat(
  stat: Stat,
  value: number,
  states: Readonly<Record<Band, StatState>>,
): void {
  stat.meter.setAttribute("aria-valuenow", String(value));
  stat.meter.dataset["state"] = states[band(value)];
  stat.meter.style.setProperty("--fill", `${value}%`);
  stat.value.textContent = String(value);
}

/**
 * Show the threat, and the health it leaves Indy.
 * @param stats - The threat and health meters.
 * @param threat - Threat on the 0-100 scale.
 */
function renderStats(
  stats: { readonly threat: Stat; readonly health: Stat },
  threat: number,
): void {
  renderStat(stats.threat, threat, THREAT_STATES);
  renderStat(stats.health, MAX_STAT - threat, HEALTH_STATES);
}

export type { Stat };
export { renderStats };
