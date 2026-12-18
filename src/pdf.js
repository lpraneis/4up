import { PDFDocument } from "pdf-lib";
import { getGap, getPageSize } from "./config";

async function addSheets(output, pages) {
  const { height, pageSize, width } = getPageSize();

  const gap = getGap(); // Quarter-inch margins and gutters in PDF points.
  const cellWidth = (width - 3 * gap) / 2;
  const cellHeight = (height - 3 * gap) / 2;

  for (const page of pages) {
    const sheet = output.addPage(pageSize);
    if (!page.node.Contents()) continue; // Preserve blank sheets.

    const copy = await output.embedPage(page);
    const scale = Math.min(cellWidth / copy.width, cellHeight / copy.height);
    const left = gap + (cellWidth - copy.width * scale) / 2;
    const bottom = gap + (cellHeight - copy.height * scale) / 2;

    for (const x of [left, left + cellWidth + gap]) {
      for (const y of [bottom, bottom + cellHeight + gap]) {
        sheet.drawPage(copy, { x, y, xScale: scale, yScale: scale });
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
