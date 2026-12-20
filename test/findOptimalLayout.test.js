import { PageSizes } from "pdf-lib";
import { describe, expect, test } from "vitest";
import { findOptimalLayout } from "../src/findOptimalLayout";

const { Letter } = PageSizes;

const toExpectation = ({ columns, pageSize, rows }) => [
  pageSize[0] > pageSize[1] ? "Landscape" : "Portrait",
  rows,
  columns,
];

describe("findOptimalLayout", () => {
  test("should suggest landscape for letter page size, two per sheet, and 5.5x8.5 copy", () => {
    expect(findOptimalLayout([5.5, 8.5], [8.5, 11], 2, 0)).toHaveProperty(
      "pageSize",
      [11, 8.5],
    );
  });

  test.each`
    title                                                       | copySize      | pagesPerSheet | expected
    ${"4 per page edge case max portrait 1x4"}                  | ${[1, 4]}     | ${4}          | ${["Portrait", 1, 4]}
    ${"4 per page edge case min landscape 1x4"}                 | ${[1.01, 4]}  | ${4}          | ${["Landscape", 1, 4]}
    ${"4 per page edge case max landscape 1x4"}                 | ${[0.99, 2]}  | ${4}          | ${["Landscape", 1, 4]}
    ${"4 per page edge case min portrait 2x2"}                  | ${[1, 2]}     | ${4}          | ${["Portrait", 2, 2]}
    ${"4 per page edge case max portrait 2x2"}                  | ${[1, 1]}     | ${4}          | ${["Portrait", 2, 2]}
    ${"4 per page edge case min landscape 2x2"}                 | ${[1.01, 1]}  | ${4}          | ${["Landscape", 2, 2]}
    ${"4 per page edge case max landscape 2x2"}                 | ${[1.99, 1]}  | ${4}          | ${["Landscape", 2, 2]}
    ${"4 per page edge case min portrait 4x1"}                  | ${[2, 1]}     | ${4}          | ${["Portrait", 4, 1]}
    ${"4 per page edge case max portrait 4x1"}                  | ${[4, 1]}     | ${4}          | ${["Portrait", 4, 1]}
    ${"4 per page edge case min landscape 4x1"}                 | ${[4.01, 1]}  | ${4}          | ${["Landscape", 4, 1]}
    ${"2 per sheet letter target and half letter copy 5.5x8.5"} | ${[5.5, 8.5]} | ${2}          | ${["Landscape", 1, 2]}
    ${"4 per page letter target and letter copy"}               | ${[8.5, 11]}  | ${4}          | ${["Portrait", 2, 2]}
    ${"4 per page letter target and landscape letter copy"}     | ${[11, 8.5]}  | ${4}          | ${["Landscape", 2, 2]}
  `(
    "should find the optimal layout for $title",
    ({ copySize, expected, pagesPerSheet }) =>
      expect(
        toExpectation(findOptimalLayout(copySize, Letter, pagesPerSheet, 0)),
      ).toEqual(expected),
  );

  test("should find the optimal layout for 18 gap, letter target, and letter copy", () =>
    expect(toExpectation(findOptimalLayout(Letter, Letter, 4, 18))).toEqual([
      "Portrait",
      2,
      2,
    ]));
});
