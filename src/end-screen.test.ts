import { describe, expect, test } from "vite-plus/test";

import {
  elementById,
  clickAnswer,
  continueGame,
  playToEnd,
  setup,
  start,
} from "./app.fixture.ts";
import { STEPS_TO_WIN } from "./config.ts";

describe("end screen", () => {
  test("celebrates a win", () => {
    const { stage, sound } = setup();
    start();

    playToEnd("right");

    expect(sound.play).toHaveBeenLastCalledWith("won");
    expect(stage.update).toHaveBeenCalledWith(0, "won");
    expect(document.activeElement).toBe(elementById("result"));
  });

  test("summarises a perfect round with nothing to revisit", () => {
    setup();
    start();

    playToEnd("right");

    expect({
      shown: elementById("end-screen").checkVisibility(),
      result: elementById("result").textContent,
      summary: elementById("summary").textContent,
      review: elementById("review").checkVisibility(),
    }).toStrictEqual({
      shown: true,
      result: "You saved Indy!",
      summary: "Beginner: 5/5 correct (100%)",
      review: false,
    });
  });

  test("lists the missed questions after a loss", () => {
    const { sound } = setup();
    start();

    playToEnd("wrong 1");

    expect(sound.play).toHaveBeenLastCalledWith("lost");
    expect(elementById("result").textContent).toBe("The snake got Indy!");
    expect(elementById("review").hidden).toBe(false);
    expect(elementById("review-list").children).toHaveLength(STEPS_TO_WIN);
    expect(elementById("review-list").textContent).toContain("Answer: right");
  });

  test("admits when the questions run out", () => {
    setup();
    start("advanced");

    for (const choice of ["right", "wrong 1", "right"]) {
      clickAnswer(choice);
      continueGame();
    }

    expect(elementById("result").textContent).toMatch(/^Out of questions/u);
  });

  test("plays the same level again", () => {
    const { stage } = setup();
    start();
    playToEnd("right");

    elementById("play-again").click();

    expect(elementById("question-screen").hidden).toBe(false);
    expect(elementById("progress").textContent).toBe(
      "Beginner · Q1 · correct: 0",
    );
    expect(stage.update).toHaveBeenLastCalledWith(50, "reset");
  });

  test("returns to the level picker", () => {
    setup();
    start();
    playToEnd("right");

    elementById("change-level").click();

    expect(elementById("start-screen").hidden).toBe(false);
    expect(document.activeElement).toBe(
      document.querySelector("input[value='beginner']"),
    );
  });
});
