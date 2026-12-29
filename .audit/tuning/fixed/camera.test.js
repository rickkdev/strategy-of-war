import test from "node:test";
import assert from "node:assert/strict";
import { projection, zoomAt } from "./camera.js";

test("the same castle stays under the cursor through changes in camera tilt", () => {
  for (const [w, h] of [
    [390, 844],
    [1440, 900],
  ]) {
    const start = projection(w, h, "hill", 1);
    const end = projection(w, h, "hill", 5 / start.scale);
    assert.ok(end.close && end.scaleY < end.scale);
    const x = 0.7 * w,
      y = 0.3 * h;
    const { dx, dy } = zoomAt(start, end, 32, -40, x, y);
    assert.ok(
      Math.abs(
        (x - start.centerX - 32) / start.scale -
          (x - end.centerX - dx) / end.scale,
      ) < 1e-8,
    );
    assert.ok(
      Math.abs(
        (y - start.centerY + 40) / start.scaleY -
          (y - end.centerY - dy) / end.scaleY,
      ) < 1e-8,
    );
  }
});
