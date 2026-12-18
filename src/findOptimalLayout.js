export function findOptimalLayout(
  [copyWidth, copyHeight],
  [pageWidth, pageHeight],
  pagesPerSheet,
  gap,
) {
  let bestLayout;

  for (const [height, width] of [
    [pageHeight, pageWidth],
    [pageWidth, pageHeight],
  ]) {
    for (let columns = 1; columns <= pagesPerSheet; ++columns) {
      const rows = Math.ceil(pagesPerSheet / columns);

      const cellHeight = (height - gap * (rows + 1)) / rows;
      const cellWidth = (width - gap * (columns + 1)) / columns;

      if (cellWidth < 0 || cellHeight < 0) continue; // gap is too large for the space

      const scaleHeight = cellHeight / copyHeight;
      const scaleWidth = cellWidth / copyWidth;

      const uniformScale = Math.min(scaleHeight, scaleWidth);

      if (!bestLayout || uniformScale > bestLayout.uniformScale) {
        bestLayout = {
          cellHeight,
          cellWidth,
          columns,
          pageSize: [width, height],
          rows,
          uniformScale,
        };
      }
    }
  }

  return {
    ...bestLayout,
    // Assuming universal scale and centered layout, adding x and y placements
    x: Array(bestLayout.columns)
      .fill()
      .map(
        (_, i) =>
          (i + 1) * gap +
          i * bestLayout.cellWidth +
          (bestLayout.cellWidth - copyWidth * bestLayout.uniformScale) / 2,
      ),
    y: Array(bestLayout.rows)
      .fill()
      .map(
        (_, i) =>
          (i + 1) * gap +
          i * bestLayout.cellHeight +
          (bestLayout.cellHeight - copyHeight * bestLayout.uniformScale) / 2,
      ),
  };
}
