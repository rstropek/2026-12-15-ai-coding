import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach, beforeEach } from "vitest";
import { setReducedMotion } from "./browser";

beforeEach(() => {
  localStorage.clear();
  setReducedMotion(false);
  // jsdom has no layout, so there is nothing to scroll.
  Element.prototype.scrollIntoView = () => {};
});

afterEach(cleanup);
