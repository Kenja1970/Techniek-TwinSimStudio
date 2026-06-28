import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Pan + zoom viewport for the Studio canvas.
 *
 * Screen <-> canvas mapping (transform-origin is the top-left, 0 0):
 *   screen = canvas * zoom + pan
 *   canvas = (screen - pan) / zoom
 *
 * Zooming is anchored at the cursor so the point under the pointer stays put.
 * Panning is driven by pointer events captured on the canvas background or with
 * the middle mouse button. The wheel listener is attached natively as
 * non-passive so it can call preventDefault and own the gesture.
 */

const MIN_ZOOM = 0.3;
const MAX_ZOOM = 2.5;
const WHEEL_SENSITIVITY = 0.0015; // per wheel delta unit (exponential)
const BUTTON_STEP = 1.2;
const NODE_W = 152;
const NODE_H = 92;
const FIT_PADDING = 64;

const clampZoom = (zoom) => Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, zoom));

export function useCanvasViewport(canvasRef) {
  const [view, setView] = useState({ zoom: 1, x: 0, y: 0 });
  const [isPanning, setIsPanning] = useState(false);
  const panRef = useRef(null);

  const zoomAt = useCallback((factor, cx, cy) => {
    setView((current) => {
      const zoom = clampZoom(current.zoom * factor);
      const ratio = zoom / current.zoom;
      return {
        zoom,
        x: cx - (cx - current.x) * ratio,
        y: cy - (cy - current.y) * ratio
      };
    });
  }, []);

  const centeredZoom = useCallback(
    (factor) => {
      const rect = canvasRef.current?.getBoundingClientRect();
      zoomAt(factor, (rect?.width || 0) / 2, (rect?.height || 0) / 2);
    },
    [zoomAt, canvasRef]
  );

  const zoomIn = useCallback(() => centeredZoom(BUTTON_STEP), [centeredZoom]);
  const zoomOut = useCallback(() => centeredZoom(1 / BUTTON_STEP), [centeredZoom]);
  const reset = useCallback(() => setView({ zoom: 1, x: 0, y: 0 }), []);

  // Ctrl/Cmd +/-/0 keyboard zoom (ignored while typing in form fields).
  useEffect(() => {
    const isTypingTarget = (target) => {
      const tag = target?.tagName?.toLowerCase();
      return tag === "input" || tag === "textarea" || tag === "select" || target?.isContentEditable;
    };
    const onKeyDown = (event) => {
      if (!event.ctrlKey && !event.metaKey) return;
      if (isTypingTarget(event.target)) return;
      if (event.key === "=" || event.key === "+") {
        event.preventDefault();
        zoomIn();
      } else if (event.key === "-" || event.key === "_") {
        event.preventDefault();
        zoomOut();
      } else if (event.key === "0") {
        event.preventDefault();
        reset();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [zoomIn, zoomOut, reset]);

  const fit = useCallback(
    (objects = []) => {
      const rect = canvasRef.current?.getBoundingClientRect();
      if (!rect || !objects.length) {
        setView({ zoom: 1, x: 0, y: 0 });
        return;
      }
      let minX = Infinity;
      let minY = Infinity;
      let maxX = -Infinity;
      let maxY = -Infinity;
      for (const object of objects) {
        const x = Number(object.x || 0);
        const y = Number(object.y || 0);
        minX = Math.min(minX, x);
        minY = Math.min(minY, y);
        maxX = Math.max(maxX, x + NODE_W);
        maxY = Math.max(maxY, y + NODE_H);
      }
      const contentW = Math.max(1, maxX - minX);
      const contentH = Math.max(1, maxY - minY);
      const zoom = clampZoom(
        Math.min((rect.width - FIT_PADDING * 2) / contentW, (rect.height - FIT_PADDING * 2) / contentH, 1)
      );
      setView({
        zoom,
        x: (rect.width - contentW * zoom) / 2 - minX * zoom,
        y: (rect.height - contentH * zoom) / 2 - minY * zoom
      });
    },
    [canvasRef]
  );

  // Native, non-passive wheel handler so preventDefault works in every browser.
  useEffect(() => {
    const element = canvasRef.current;
    if (!element) return undefined;
    const onWheel = (event) => {
      event.preventDefault();
      const rect = element.getBoundingClientRect();
      const factor = Math.exp(-event.deltaY * WHEEL_SENSITIVITY);
      zoomAt(factor, event.clientX - rect.left, event.clientY - rect.top);
    };
    element.addEventListener("wheel", onWheel, { passive: false });
    return () => element.removeEventListener("wheel", onWheel);
  }, [canvasRef, zoomAt]);

  const beginPan = useCallback((event) => {
    panRef.current = {
      startX: event.clientX,
      startY: event.clientY,
      originX: 0,
      originY: 0,
      moved: false
    };
    setView((current) => {
      panRef.current.originX = current.x;
      panRef.current.originY = current.y;
      return current;
    });
    setIsPanning(true);
  }, []);

  useEffect(() => {
    if (!isPanning) return undefined;
    const onMove = (event) => {
      const pan = panRef.current;
      if (!pan) return;
      const dx = event.clientX - pan.startX;
      const dy = event.clientY - pan.startY;
      if (Math.abs(dx) > 3 || Math.abs(dy) > 3) pan.moved = true;
      setView((current) => ({ ...current, x: pan.originX + dx, y: pan.originY + dy }));
    };
    const onUp = () => setIsPanning(false);
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };
  }, [isPanning]);

  const didPan = useCallback(() => Boolean(panRef.current?.moved), []);

  return { view, isPanning, beginPan, didPan, zoomIn, zoomOut, reset, fit };
}
