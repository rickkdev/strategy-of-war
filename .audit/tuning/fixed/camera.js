export function projection(w, h, objective, zoom) {
  const mobile = w <= 850;
  const alert = objective === "conquest" ? 0 : mobile ? 80 : 68;
  const fit = Math.max(
    0.22,
    Math.min(
      (w - (mobile ? 10 : 170)) / 1140,
      (h - (mobile ? 202 : 164) - alert) / 674,
    ),
  );
  const scale = fit * zoom;
  const tilt = Math.max(0, Math.min(1, (scale - 1.5) / 2, zoom - 1));
  return {
    centerX: w / 2 + (mobile ? 0 : 56),
    centerY: h / 2 - (mobile ? 32 : 61) + alert / 2,
    scale,
    scaleY: scale * (1 - 0.3 * tilt),
    close: scale >= 1.8 && zoom > 1.25,
  };
}

export function zoomAt(view, next, dx, dy, x = view.centerX, y = view.centerY) {
  // Keep the map point under the cursor fixed as the viewing angle changes.
  return {
    dx: x - next.centerX - ((x - view.centerX - dx) * next.scale) / view.scale,
    dy:
      y - next.centerY - ((y - view.centerY - dy) * next.scaleY) / view.scaleY,
  };
}
