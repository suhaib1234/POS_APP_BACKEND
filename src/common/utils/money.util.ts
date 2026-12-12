/** Round to 2 decimal places — avoids floating-point drift in POS totals. */
export function roundMoney(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}
