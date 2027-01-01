import { describe, expect, test } from "vite-plus/test";

import {
  answers,
  elementById,
  clickAnswer,
  continueGame,
  press,
  setup,
  start,
} from "./app.fixture.ts";
import { LEVELS } from "./config.ts";
import { QUESTIONS } from "./questions.ts";

describe("start screen", () => {
  test("offers every level with its question count", () => {
    setup();

    const levels = [...document.querySelectorAll(".level-card")].map(
      (card) => card.textContent,
    );

    expect(levels).toStrictEqual([
      expect.stringContaining("12 questions"),
      expect.stringContaining("0 questions"),
      expect.stringContaining("3 questions"),
    ]);
    expect(elementById("start-screen").hidden).toBe(false);
  });

  test("counts the real question bank", () => {
    setup(QUESTIONS);

    const counts = [...document.querySelectorAll(".level-count")].map(
      (count) => count.textContent,
    );

    expect(counts).toStrictEqual(
      LEVELS.map(
        (level) =>
          `${QUESTIONS.filter((question) => question.level === level).length} questions`,
      ),
    );
  });

  test("keeps the current level when none is picked", () => {
    setup();
    for (const input of document.querySelectorAll<HTMLInputElement>(
      "input[name='level']",
    )) {
      input.checked = false;
    }

    start();

    expect(elementById("progress").textContent).toContain("Beginner");
  });

  test("ignores the continue button before a game starts", () => {
    const { stage } = setup();
    stage.update.mockClear();

    continueGame();

    expect(elementById("start-screen").hidden).toBe(false);
    expect(stage.update).not.toHaveBeenCalled();
  });

  test("starts the chosen level and focuses the question", () => {
    const { stage } = setup();

    start("advanced");

    expect(elementById("question-screen").hidden).toBe(false);
    expect(elementById("progress").textContent).toContain("Advanced");
    expect(document.activeElement).toBe(elementById("question"));
    expect(elementById("question").querySelector("code")?.textContent).toMatch(
      /^5/u,
    );
    expect(stage.update).toHaveBeenLastCalledWith(50, "reset");
  });
});

describe("answering", () => {
  test("a right answer cracks the whip and updates the stats", () => {
    const { stage, sound } = setup();
    start();

    clickAnswer("right");

    expect(sound.play).toHaveBeenCalledExactlyOnceWith("correct");
    expect(stage.update).toHaveBeenLastCalledWith(40, "correct");
    expect({
      threat: elementById("threat-meter").getAttribute("aria-valuenow"),
      health: elementById("health-meter").getAttribute("aria-valuenow"),
    }).toStrictEqual({ threat: "40", health: "60" });
  });

  test("an answer locks the choices and explains", () => {
    setup();
    start();

    clickAnswer("right");

    expect({
      verdict: elementById("verdict").textContent.startsWith("Correct!"),
      explanation: elementById("explanation").textContent,
      announced: elementById("announcer").textContent.endsWith("It is 0."),
    }).toStrictEqual({
      verdict: true,
      explanation: "It is 0.",
      announced: true,
    });
    expect(answers().every((button) => button.disabled)).toBe(true);
    expect(document.activeElement).toBe(elementById("next-button"));
  });

  test("a wrong answer lets the snake lunge and shows the right answer", () => {
    const { stage, sound } = setup();
    start();

    clickAnswer("wrong 2");

    expect(sound.play).toHaveBeenCalledExactlyOnceWith("wrong");
    expect(stage.update).toHaveBeenLastCalledWith(60, "wrong");
    expect(document.querySelector(".is-wrong")?.textContent).toContain(
      "wrong 2",
    );
    expect(document.querySelector(".is-correct")?.textContent).toContain(
      "right",
    );
  });

  test("number keys pick answers while focus is in the question", () => {
    const { sound } = setup();
    start();
    press("1", { ctrlKey: true });
    press("x");

    expect(sound.play).not.toHaveBeenCalled();

    press("1");

    expect(sound.play).toHaveBeenCalledExactlyOnceWith("correct");
  });

  test("number keys do nothing while focus is elsewhere", () => {
    const { sound } = setup();
    press("1");
    start();
    elementById("mute-toggle").focus();

    press("1");

    expect(sound.play).not.toHaveBeenCalled();
    expect(elementById("feedback").hidden).toBe(true);
  });

  test("names the right answer after a miss, not just by colour", () => {
    setup();
    start();

    clickAnswer("wrong 2");

    expect({
      reveal: elementById("right-answer").textContent,
      revealShown: elementById("right-answer").hidden,
      right: document.querySelector(".is-correct")?.textContent,
      wrong: document.querySelector(".is-wrong")?.textContent,
      announced: elementById("announcer").textContent.includes(
        "Right answer: right",
      ),
    }).toStrictEqual({
      reveal: "Right answer: right",
      revealShown: false,
      right: "right (right answer)",
      wrong: "wrong 2 (your answer)",
      announced: true,
    });
  });

  test("keeps the reveal hidden after a right answer", () => {
    setup();
    start();

    clickAnswer("right");

    expect(elementById("right-answer").hidden).toBe(true);
  });

  test("moves on to the next question", () => {
    setup();
    start();
    clickAnswer("right");

    continueGame();

    expect(elementById("progress").textContent).toBe(
      "Beginner · Q2 · correct: 1",
    );
    expect(elementById("feedback").hidden).toBe(true);
    expect(answers().some((button) => button.disabled)).toBe(false);
  });
});

describe("sound toggle", () => {
  test("shows the speaker icon that matches the setting", () => {
    setup();
    const mute = elementById("mute-toggle");
    const iconPath = () => mute.querySelector("path")?.getAttribute("d");
    const soundOn = iconPath();

    mute.click();

    expect(iconPath()).not.toBe(soundOn);
    expect(document.querySelector("[data-icon]")).toBeNull();
  });

  test("mutes and unmutes, remembering the choice", () => {
    const { sound, onMuteChange } = setup();
    const mute = elementById("mute-toggle");

    mute.click();

    expect(sound.muted).toBe(true);
    expect(mute.getAttribute("aria-pressed")).toBe("true");
    expect(onMuteChange).toHaveBeenLastCalledWith(true);

    mute.click();

    expect(mute.getAttribute("aria-pressed")).toBe("false");
    expect(onMuteChange).toHaveBeenLastCalledWith(false);
  });
});
