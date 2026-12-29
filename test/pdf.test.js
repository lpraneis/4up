import { inflateSync } from "node:zlib";
import { PDFDocument, PDFName } from "pdf-lib";
import { beforeEach, describe, expect, test, vitest } from "vitest";
import { fourUp } from "../src/pdf.js";

let mockLocalStorageMap = {};

global.localStorage = {
  getItem: vitest.fn().mockImplementation((key) => mockLocalStorageMap[key]),
  setItem: vitest.fn().mockImplementation((key, value) => {
    mockLocalStorageMap[key] = value;
  }),
};

async function pdf(...labels) {
  const doc = await PDFDocument.create();
  for (const label of labels) {
    const page = doc.addPage([300, 300]);
    if (label) page.drawText(label);
  }
  return new File([await doc.save()], "sample.pdf");
}

function streamText(stream) {
  return inflateSync(stream.contents).toString();
}

describe("pdf", () => {
  beforeEach(() => {
    mockLocalStorageMap = {};
    global.window = {
      location: {
        search: "",
      },
    };
  });

  test("centers four copies of a square on Letter and keeps blank pages", async () => {
    const doc = await PDFDocument.load(await fourUp(await pdf("A", null)));
    expect(doc.getPageCount()).toBe(2);
    const [sheet, blank] = doc.getPages();
    expect(sheet.getSize()).toEqual({ width: 612, height: 792 });
    expect(blank.node.Contents()).toBeUndefined();
    const commands = streamText(sheet.node.Contents().lookup(0));
    expect(commands.match(/ Do/g)).toHaveLength(4);
    for (const x of [18, 315]) {
      for (const y of [63, 450]) {
        expect(commands).toContain(`1 0 0 1 ${x} ${y} cm`);
      }
    }
  });

  test("prints the front before the back", async () => {
    const bytes = await fourUp(await pdf("A"), await pdf("B"));
    const doc = await PDFDocument.load(bytes);
    expect(doc.getPageCount()).toBe(2);
    for (const [index, sheet] of doc.getPages().entries()) {
      const copies = sheet.node.Resources().lookup(PDFName.of("XObject"));
      expect(copies.keys()).toHaveLength(4);
      for (const key of copies.keys()) {
        expect(streamText(copies.lookup(key))).toContain(
          index === 0 ? "<41>" : "<42>",
        );
      }
    }
  });

  test("rejects multiple pages on either side", async () => {
    const single = await pdf("A");
    const multi = await pdf("A", "B");
    await expect(fourUp(single, multi)).rejects.toThrow("exactly one page");
    await expect(fourUp(multi, single)).rejects.toThrow("exactly one page");
  });

  test("rejects invalid PDFs", async () => {
    await expect(fourUp(new File(["invalid"], "bad.pdf"))).rejects.toThrow();
  });

  describe("given out of bounds numeric config", () => {
    test.each(["0", "-1"])("falls back to 4 copies per sheet when pagesPerSheet is %s", async (pagesPerSheet) => {
      mockLocalStorageMap = { pagesPerSheet };
      const doc = await PDFDocument.load(await fourUp(await pdf("A")));
      const [sheet] = doc.getPages();
      expect(sheet.getSize()).toEqual({ width: 612, height: 792 });
      expect(streamText(sheet.node.Contents().lookup(0)).match(/ Do/g)).toHaveLength(4);
    });

    test("falls back to the default gap when gap is not a number", async () => {
      mockLocalStorageMap = { gap: "abc" };
      const doc = await PDFDocument.load(await fourUp(await pdf("A")));
      const [sheet] = doc.getPages();
      expect(sheet.getSize()).toEqual({ width: 612, height: 792 });
      expect(streamText(sheet.node.Contents().lookup(0)).match(/ Do/g)).toHaveLength(4);
    });
  });

  describe("given local storage configured A4 paper", () => {
    beforeEach(() => {
      localStorage.setItem("pageSizeName", "A4");
    });

    test("centers four copies of a square on A4", async () => {
      const doc = await PDFDocument.load(await fourUp(await pdf("A")));
      expect(doc.getPageCount()).toBe(1);
      const [sheet] = doc.getPages();
      expect(sheet.getSize()).toEqual({ width: 595.28, height: 841.89 });
      const commands = streamText(sheet.node.Contents().lookup(0));
      expect(commands.match(/ Do/g)).toHaveLength(4);
      for (const x of [18, 306.64]) {
        for (const y of [79.6525, 491.59749999999997]) {
          expect(commands).toContain(`1 0 0 1 ${x} ${y} cm`);
        }
      }
    });

    test("a query parameter should override the local storage", async () => {
      window.location.search = "?pageSizeName=A3";
      const doc = await PDFDocument.load(await fourUp(await pdf("A")));
      expect(doc.getPageCount()).toBe(1);
      const [sheet] = doc.getPages();
      expect(sheet.getSize()).toEqual({ width: 841.89, height: 1190.55 });
      const commands = streamText(sheet.node.Contents().lookup(0));
      expect(commands.match(/ Do/g)).toHaveLength(4);
      for (const x of [18, 429.945]) {
        for (const y of [105.16499999999999, 691.4399999999999]) {
          expect(commands).toContain(`1 0 0 1 ${x} ${y} cm`);
        }
      }
    });
  });
});
