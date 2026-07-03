export const minorToMajor = (minor: number) =>
  Number((Number(minor ?? 0) / 100).toFixed(2));
