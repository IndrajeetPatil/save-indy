import type { SoundEffects } from "./audio.ts";
import { START_STAT } from "./config.ts";
import type { Level } from "./config.ts";
import { renderEnd } from "./end-view.ts";
import {
  answer,
  createGame,
  lastAnswerCorrect,
  nextQuestion,
  outcome,
} from "./game.ts";
import type { GameState } from "./game.ts";
import { renderStats } from "./hud.ts";
import type { Question } from "./questions.ts";
import type { AnswerCue, Cue } from "./scene/scene.ts";
import {
  findView,
  renderFeedback,
  renderLevels,
  renderMute,
  renderQuestion,
  selectedLevel,
  showScreen,
} from "./view.ts";
import type { View } from "./view.ts";

/** The parts of the scene the game drives; a stub can stand in for tests. */
interface Stage {
  readonly update: (threat: number, cue: Cue) => void;
}

/** The sound effects the game plays; a stub can stand in for tests. */
type Sound = Pick<SoundEffects, "muted" | "play">;

interface AppOptions {
  readonly root: Document;
  readonly stage: Stage;
  readonly sound: Sound;
  readonly onMuteChange: (muted: boolean) => void;
  readonly bank: readonly Question[];
  readonly random?: () => number;
}

/** Keys 1-4 pick the matching answer. */
const ANSWER_KEYS: readonly string[] = ["1", "2", "3", "4"];

/**
 * @param state - Game state right after an answer.
 * @returns The animation and sound that the answer deserves.
 */
function cueFor(state: GameState): AnswerCue {
  const result = outcome(state);
  if (result === "won" || result === "lost") {
    return result;
  }
  return lastAnswerCorrect(state) ? "correct" : "wrong";
}

/**
 * @param event - A key press.
 * @returns Whether it was pressed without a modifier, so it isn't a shortcut
 *   meant for the browser.
 */
function isPlainKey(event: KeyboardEvent): boolean {
  return !(event.altKey || event.ctrlKey || event.metaKey);
}

/**
 * The game controller: wires the view, the scene, and the sounds to the game
 * state as the player picks a level, answers, and plays again.
 */
class App {
  readonly #view: View;
  readonly #stage: Stage;
  readonly #sound: Sound;
  readonly #options: AppOptions;
  #level: Level = "beginner";
  #game: GameState | null = null;

  public constructor(options: AppOptions) {
    this.#options = options;
    this.#view = findView(options.root);
    this.#stage = options.stage;
    this.#sound = options.sound;
    this.#bindEvents();
    renderLevels(this.#view, options.bank, this.#level);
    renderMute(this.#view, this.#sound.muted);
    this.#reset();
  }

  #bindEvents(): void {
    const view = this.#view;
    view.startForm.addEventListener("submit", (event) => {
      event.preventDefault();
      this.#level = selectedLevel(view) ?? this.#level;
      this.#begin();
    });
    view.next.addEventListener("click", () => {
      this.#advance();
    });
    view.playAgain.addEventListener("click", () => {
      this.#begin();
    });
    view.changeLevel.addEventListener("click", () => {
      this.#reset();
      view.levelOptions.querySelector<HTMLInputElement>(":checked")?.focus();
    });
    view.mute.addEventListener("click", () => {
      this.#toggleMute();
    });
    // Single-key shortcuts only work while focus is inside the question, so
    // they never fire from other controls (WCAG 2.1.4).
    view.screens.question.addEventListener("keydown", (event) => {
      this.#onKey(event);
    });
  }

  #reset(): void {
    this.#game = null;
    showScreen(this.#view, "start");
    this.#showThreat(START_STAT, "reset");
  }

  #showThreat(threat: number, cue: Cue): void {
    renderStats(this.#view, threat);
    this.#stage.update(threat, cue);
  }

  #begin(): void {
    const game = createGame(
      this.#level,
      this.#options.bank,
      this.#options.random,
    );
    this.#game = game;
    showScreen(this.#view, "question");
    this.#showThreat(game.threat, "reset");
    this.#ask(game);
  }

  #ask(game: GameState): void {
    renderQuestion(this.#view, game, (choice) => {
      this.#choose(game, choice);
    });
    this.#view.question.focus();
  }

  #choose(asked: GameState, choice: string): void {
    const game = answer(asked, choice);
    this.#game = game;
    const cue = cueFor(game);
    this.#sound.play(cue);
    this.#showThreat(game.threat, cue);
    renderFeedback(this.#view, game);
    this.#view.next.focus();
  }

  #advance(): void {
    const game = this.#game;
    if (game === null) {
      return;
    }
    const result = outcome(game);
    if (result === "playing") {
      this.#game = nextQuestion(game);
      this.#ask(this.#game);
      return;
    }
    renderEnd(this.#view, game, result);
    showScreen(this.#view, "end");
    this.#view.result.focus();
  }

  #toggleMute(): void {
    this.#sound.muted = !this.#sound.muted;
    renderMute(this.#view, this.#sound.muted);
    this.#options.onMuteChange(this.#sound.muted);
  }

  #onKey(event: KeyboardEvent): void {
    const index = ANSWER_KEYS.indexOf(event.key);
    if (index === -1 || !isPlainKey(event)) {
      return;
    }
    [...this.#view.answers.querySelectorAll("button")][index]?.click();
  }
}

/**
 * Start the game on a page.
 * @param options - Document, scene, sound, and optional test seams.
 * @returns The running game.
 */
function startApp(options: AppOptions): App {
  return new App(options);
}

export type { Sound };
export { startApp };
