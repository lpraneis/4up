import { PDFDocument } from "pdf-lib";
import { getGap, getPageSize, getPagesPerSheet } from "./config";
import { findOptimalLayout } from "./findOptimalLayout";

async function addSheets(output, pages) {
  const { pageSize } = getPageSize();

  const gap = getGap(); // Quarter-inch margins and gutters in PDF points.
  const pagesPerSheet = getPagesPerSheet();

  for (const page of pages) {
    if (!page.node.Contents()) {
      // Preserve blank sheets.
      output.addPage(pageSize);
      continue;
    }

    const copy = await output.embedPage(page);
    const layout = findOptimalLayout(
      [copy.width, copy.height],
      pageSize,
      pagesPerSheet,
      gap,
    );

    const sheet = output.addPage(layout.pageSize);
    for (const x of layout.x) {
      for (const y of layout.y) {
        sheet.drawPage(copy, {
          x,
          y,
          xScale: layout.uniformScale,
          yScale: layout.uniformScale,
        });
      }
    }
  }
}

export async function fourUp(file, back) {
  const output = await PDFDocument.create();
  for (const inputFile of back ? [file, back] : [file]) {
    const source = await PDFDocument.load(await inputFile.arrayBuffer());
    const pages = source.getPages();
    if (back && pages.length !== 1) {
      throw new RangeError(inputFile.name + " must contain exactly one page.");
    }
    if (!pages.length) throw new Error("Empty PDF");
    await addSheets(output, pages);
  }

  return output.save();
}
