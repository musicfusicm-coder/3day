export function inputScaleMillimeters(percent, millimetersPerUnit) {
  return (percent / 100) * millimetersPerUnit;
}
export function exportScaleFromMillimeters(format) {
  if (format === "glb") return 0.001;
  if (format === "stl" || format === "3dm") return 1;
  throw new RangeError("Unknown export format");
}
