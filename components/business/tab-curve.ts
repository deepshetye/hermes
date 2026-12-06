// Selected-tab outline: a baseline that rises over the selected tab on S-curved
// sides. Copied from the Merch L0 tabs design.
export const TAB_ROW_PADDING = 0;
export const TAB_CURVE_STROKE = 1.5;

const TOP_MAX = 64;
const TOP_INSET = 20;
const SIDE_MAX = 44;
const SIDE_RATIO = 0.46;

export const tabCentre = (index: number, tabWidth: number) =>
  TAB_ROW_PADDING + index * tabWidth + tabWidth / 2;

export const tabCurvePath = (
  centreX: number,
  tabWidth: number,
  rowWidth: number,
  baseY: number,
) => {
  "worklet";
  const top = Math.min(TOP_MAX, tabWidth - TOP_INSET);
  const side = Math.min(SIDE_MAX, tabWidth * SIDE_RATIO);
  const left = centreX - top / 2;
  const right = centreX + top / 2;
  const peak = TAB_CURVE_STROKE / 2;
  return (
    `M0 ${baseY} H${left - side} ` +
    `C${left - side * 0.22} ${baseY} ${left - side * 0.62} ${peak} ${left} ${peak} ` +
    `H${right} ` +
    `C${right + side * 0.62} ${peak} ${right + side * 0.22} ${baseY} ${right + side} ${baseY} ` +
    `H${rowWidth}`
  );
};
