import { LEVELS } from "./config.ts";
import type { Level } from "./config.ts";
import { byId, make } from "./dom.ts";
import { currentRound, lastAnswerCorrect, outcome } from "./game.ts";
import type { GameState } from "./game.ts";
import type { Stat } from "./hud.ts";
import { iconText, makeIcon } from "./icons.ts";
import type { Question } from "./questions.ts";
import { setRichText } from "./text.ts";

type ScreenName = "start" | "question" | "end";

const LEVEL_NAMES: Record<Level, string> = {
  beginner: "Beginner",
  intermediate: "Intermediate",
  advanced: "Advanced",
};

/** Every element the game updates, looked up once. */
interface View {
  readonly screens: Readonly<Record<ScreenName, HTMLElement>>;
  readonly announcer: HTMLElement;
  readonly mute: HTMLButtonElement;
  readonly startForm: HTMLFormElement;
  readonly levelOptions: HTMLElement;
  readonly threat: Stat;
  readonly health: Stat;
  readonly progress: HTMLElement;
  readonly question: HTMLElement;
  readonly answers: HTMLOListElement;
  readonly feedback: HTMLElement;
  readonly verdict: HTMLElement;
  readonly rightAnswer: HTMLElement;
  readonly explanation: HTMLElement;
  readonly next: HTMLButtonElement;
  readonly nextLabel: HTMLElement;
  readonly result: HTMLElement;
  readonly summary: HTMLElement;
  readonly playAgain: HTMLButtonElement;
  readonly changeLevel: HTMLButtonElement;
  readonly review: HTMLElement;
  readonly reviewList: HTMLOListElement;
}

const elementById = (id: string) => byId(id, HTMLElement);
const buttonById = (id: string) => byId(id, HTMLButtonElement);

/**
 * @returns References to every element the game updates.
 */
function findView(): View {
  return {
    screens: {
      start: elementById("start-screen"),
      question: elementById("question-screen"),
      end: elementById("end-screen"),
    },
    announcer: elementById("announcer"),
    mute: buttonById("mute-toggle"),
    startForm: byId("start-form", HTMLFormElement),
    levelOptions: elementById("level-options"),
    threat: {
      meter: elementById("threat-meter"),
      value: elementById("threat-value"),
    },
    health: {
      meter: elementById("health-meter"),
      value: elementById("health-value"),
    },
    progress: elementById("progress"),
    question: elementById("question"),
    answers: byId("answers", HTMLOListElement),
    feedback: elementById("feedback"),
    verdict: elementById("verdict"),
    rightAnswer: elementById("right-answer"),
    explanation: elementById("explanation"),
    next: buttonById("next-button"),
    nextLabel: elementById("next-label"),
    result: elementById("result"),
    summary: elementById("summary"),
    playAgain: buttonById("play-again"),
    changeLevel: buttonById("change-level"),
    review: elementById("review"),
    reviewList: byId("review-list", HTMLOListElement),
  };
}

/**
 * Show one screen and hide the others.
 * @param view - The game view.
 * @param name - Screen to show.
 */
function showScreen(view: View, name: ScreenName): void {
  for (const [key, screen] of Object.entries(view.screens)) {
    screen.hidden = key !== name;
  }
}

/**
 * Show the speaker icon that matches the sound setting.
 * @param view - The game view.
 * @param muted - Whether sound is off.
 */
function renderMute(view: View, muted: boolean): void {
  view.mute.setAttribute("aria-pressed", String(muted));
  view.mute.replaceChildren(makeIcon(muted ? "soundOff" : "soundOn"));
}

function levelCard(level: Level, count: number) {
  const label = make("label", "level-card");
  const input = make("input", "level-input");
  input.type = "radio";
  input.name = "level";
  input.value = level;
  const name = make("span", "level-name", LEVEL_NAMES[level]);
  const total = make("span", "level-count", `${count} questions`);
  label.append(input, name, total);
  return { label, input };
}

/**
 * Fill the level picker with one radio card per level.
 * @param view - The game view.
 * @param bank - Every available question.
 * @param selected - Level to pre-select.
 */
function renderLevels(
  view: View,
  bank: readonly Question[],
  selected: Level,
): void {
  const cards = LEVELS.map((level) => {
    const count = bank.filter((question) => question.level === level).length;
    const { label, input } = levelCard(level, count);
    input.checked = level === selected;
    return label;
  });
  view.levelOptions.replaceChildren(...cards);
}

/**
 * @param view - The game view.
 * @returns The level whose radio button is checked.
 */
function selectedLevel(view: View): Level | undefined {
  const picked = new FormData(view.startForm).get("level");
  return LEVELS.find((level) => level === picked);
}

function answerButton(choice: string, position: number) {
  const button = make("button", "answer");
  button.type = "button";
  button.dataset["choice"] = choice;
  button.setAttribute("aria-keyshortcuts", String(position));
  const key = make("span", "answer-key", String(position));
  key.setAttribute("aria-hidden", "true");
  const text = make("span", "answer-text");
  setRichText(text, choice);
  button.append(key, text);
  return button;
}

/**
 * Show the current question with a button per answer.
 * @param view - The game view.
 * @param state - Game state with an unanswered question.
 * @param onAnswer - Called with the picked answer.
 */
function renderQuestion(
  view: View,
  state: GameState,
  onAnswer: (choice: string) => void,
): void {
  const { question, answers } = currentRound(state);
  view.progress.replaceChildren(
    `${LEVEL_NAMES[state.level]} · Q${state.index + 1} · `,
    ...iconText({
      icon: "check",
      text: String(state.correct),
      hidden: "correct: ",
    }),
  );
  setRichText(view.question, question.prompt);
  const items = answers.map((choice, index) => {
    const item = make("li", "answer-item");
    const button = answerButton(choice, index + 1);
    button.addEventListener("click", () => {
      onAnswer(choice);
    });
    item.append(button);
    return item;
  });
  view.answers.replaceChildren(...items);
  view.feedback.hidden = true;
}

/** Icon and text that mark an answer without relying on colour. */
const MARKS = {
  correct: { icon: "check", label: " (right answer)", verdict: "Correct!" },
  wrong: { icon: "cross", label: " (your answer)", verdict: "Wrong!" },
} as const;

function markAnswer(button: HTMLButtonElement, mark: keyof typeof MARKS) {
  button.classList.add(`is-${mark}`);
  button
    .querySelector(".answer-key")
    ?.replaceChildren(makeIcon(MARKS[mark].icon));
  button.append(make("span", "visually-hidden", MARKS[mark].label));
}

function markAnswers(view: View, correct: string, choice: string | null) {
  for (const button of view.answers.querySelectorAll("button")) {
    const shown = button.dataset["choice"];
    button.disabled = true;
    if (shown === correct) {
      markAnswer(button, "correct");
    } else if (shown === choice) {
      markAnswer(button, "wrong");
    }
  }
}

// Screen readers hear the verdict, any revealed answer, and the explanation.
function announceFeedback(view: View, isCorrect: boolean): void {
  const { verdict, rightAnswer, explanation } = view;
  const reveal = isCorrect ? "" : ` ${rightAnswer.textContent}`;
  view.announcer.textContent = `${verdict.textContent}${reveal} ${explanation.textContent}`;
}

/**
 * Lock the answers, mark the right and wrong ones, explain, and announce it.
 * @param view - The game view.
 * @param state - Game state right after an answer.
 */
function renderFeedback(view: View, state: GameState): void {
  const { question } = currentRound(state);
  const isCorrect = lastAnswerCorrect(state);
  const mark = isCorrect ? "correct" : "wrong";
  markAnswers(view, question.correct, state.choice);
  view.verdict.replaceChildren(
    ...iconText({
      icon: MARKS[mark].icon,
      text: MARKS[mark].verdict,
    }),
  );
  view.verdict.dataset["result"] = mark;
  view.rightAnswer.replaceChildren(
    ...iconText({
      icon: "check",
      text: question.correct,
      hidden: "Right answer: ",
    }),
  );
  view.rightAnswer.hidden = isCorrect;
  setRichText(view.explanation, question.explanation);
  view.nextLabel.textContent =
    outcome(state) === "playing" ? "Next" : "Results";
  view.feedback.hidden = false;
  announceFeedback(view, isCorrect);
}

export type { View };
export { LEVEL_NAMES };
export {
  findView,
  renderFeedback,
  renderLevels,
  renderMute,
  renderQuestion,
  selectedLevel,
  showScreen,
};
