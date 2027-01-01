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
  readonly stage: Stage;
  readonly sound: Sound;
  readonly onMuteChange: (muted: boolean) => void;
  readonly bank: readonly Question[];
  readonly random?: () => number;
}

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
  readonly #options: AppOptions;
  #level: Level = "beginner";
  #game: GameState | null = null;

  public constructor(options: AppOptions) {
    this.#options = options;
    this.#view = findView();
    this.#bindEvents();
    renderLevels(this.#view, options.bank, this.#level);
    renderMute(this.#view, options.sound.muted);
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
    this.#options.stage.update(threat, cue);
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
    this.#options.sound.play(cue);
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
    const { sound, onMuteChange } = this.#options;
    sound.muted = !sound.muted;
    renderMute(this.#view, sound.muted);
    onMuteChange(sound.muted);
  }

  #onKey(event: KeyboardEvent): void {
    if (isPlainKey(event)) {
      [...this.#view.answers.querySelectorAll("button")]
        .find(
          (button) => button.getAttribute("aria-keyshortcuts") === event.key,
        )
        ?.click();
    }
  }
}

/**
 * Start the game on a page.
 * @param options - Scene, sound, questions, and an optional test seam.
 * @returns The running game.
 */
function startApp(options: AppOptions): App {
  return new App(options);
}

export type { Sound };
export { startApp };
