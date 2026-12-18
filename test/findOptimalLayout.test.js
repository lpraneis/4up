import { describe, expect, test } from "vitest";
import { findOptimalLayout } from "../src/findOptimalLayout";

describe("findOptimalLayout", () => {
  test("should suggest landscape for letter page size, two per sheet, and 5.5x8.5 copy", () => {
    expect(findOptimalLayout([5.5, 8.5], [8.5, 11], 2, 0)).toHaveProperty(
      "pageSize",
      [11, 8.5],
    );
  });
});
