// About 470 dpi at the Jordan template's 76 pt size. Even an incompressible
// 500 x 500 RGBA PNG fits the existing 1 MiB brand image budget.
export const SEAL_CANVAS_SIZE = 500

// Both the settings preview and the PNG center the source inside the same square.
// Leave room for the outer corners of the two lines after the 20 degree rotation.
export function sealWatermarkLayout(width: number, height: number) {
  const side = Math.min(width, height)
  return {
    lineWidth: Math.round(side * 0.96),
    lineHeight: Math.round(side * 0.10),
    gap: Math.round(side * 0.025),
  }
}
