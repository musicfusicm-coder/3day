import assert from "node:assert/strict";
import test from "node:test";
import {
  inputScaleMillimeters,
  exportScaleFromMillimeters,
} from "../public/studio-assets/units.js";
test("one-inch source at 200% yields 50.8 mm in STL/3DM and 0.0508 m in GLB", () => {
  for (const [format, expected] of Object.entries({
    stl: 50.8,
    "3dm": 50.8,
    glb: 0.0508,
  })) {
    const size =
      inputScaleMillimeters(200, 25.4) * exportScaleFromMillimeters(format);
    assert.ok(Math.abs(size - expected) < 1e-10);
  }
});
