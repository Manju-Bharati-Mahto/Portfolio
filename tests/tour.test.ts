import assert from "node:assert/strict";
import { test } from "node:test";
import { demoIds } from "../src/config/demos.ts";
import { portfolio } from "../src/config/portfolio.data.ts";
import { tourDemo, tourSteps, tourWelcome } from "../src/config/tour.ts";

test("the tour runs in the order a recruiter needs: work, a live demo, the rest, why, then goodbye", () => {
  assert.deepEqual(tourSteps().map((s) => s.id), ["projects", "demo", "media", "why", "finish"]);
});

test("every tour message is short enough to read at a glance", () => {
  for (const text of [tourWelcome(), ...tourSteps()]) {
    assert.ok(text.title.length > 0 && text.title.length <= 40, text.title);
    assert.ok(text.body.length > 0 && text.body.length <= 220, text.body);
    assert.doesNotMatch(text.body, /undefined|null/);
  }
  assert.ok(tourWelcome().title.includes(portfolio.name.split(" ")[0]));
});

test("the tour's demo is one that exists, and its step names it", () => {
  assert.ok(tourDemo() && demoIds.includes(tourDemo()!));
  const lead = portfolio.projects.find((p) => p.demo === tourDemo())!;
  assert.ok(tourSteps().find((s) => s.id === "demo")!.title.includes(lead.name));
});
