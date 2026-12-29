import { MouseEvent, TouchEvent, useRef, useState } from "react";

function getTouchDistance(touches: React.TouchList) {
  const dx = touches[0].clientX - touches[1].clientX;
  const dy = touches[0].clientY - touches[1].clientY;
  return Math.hypot(dx, dy);
}

export function usePanZoom(
  containerRef: React.RefObject<HTMLDivElement | null>,
) {
  const [isPressed, setIsPressed] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const hasDraggedRef = useRef(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [scrollStart, setScrollStart] = useState({ left: 0, top: 0 });
  const [scale, setScale] = useState(1);
  const pinchStartRef = useRef<{ distance: number; scale: number } | null>(null);

  const handleZoomIn = () =>
    setScale((s) => Math.min(Number((s + 0.1).toFixed(2)), 2));
  const handleZoomOut = () =>
    setScale((s) => Math.max(Number((s - 0.1).toFixed(2)), 0.35));
  const handleResetZoom = () => setScale(1);

  const handleMouseDown = (e: MouseEvent<HTMLElement>) => {
    setIsPressed(true);
    hasDraggedRef.current = false;
    setDragStart({ x: e.pageX, y: e.pageY });
    if (containerRef.current) {
      setScrollStart({
        left: containerRef.current.scrollLeft,
        top: containerRef.current.scrollTop,
      });
    }
  };

  const handleMouseMove = (e: MouseEvent<HTMLElement>) => {
    if (!isPressed || !containerRef.current) return;

    const dx = e.pageX - dragStart.x;
    const dy = e.pageY - dragStart.y;

    if (!hasDraggedRef.current && (Math.abs(dx) > 5 || Math.abs(dy) > 5)) {
      setIsDragging(true);
      hasDraggedRef.current = true;
    }

    if (hasDraggedRef.current) {
      e.preventDefault();
      containerRef.current.scrollLeft = scrollStart.left - dx;
      containerRef.current.scrollTop = scrollStart.top - dy;
    }
  };

  const handleMouseUpOrLeave = () => {
    setIsPressed(false);
    setIsDragging(false);
    pinchStartRef.current = null;
  };

  const handleClickCapture = (e: MouseEvent<HTMLElement>) => {
    if (hasDraggedRef.current) {
      e.stopPropagation();
      e.preventDefault();
      hasDraggedRef.current = false;
    }
  };

  const handleTouchStart = (e: TouchEvent<HTMLElement>) => {
    if (e.touches.length === 2) {
      pinchStartRef.current = {
        distance: getTouchDistance(e.touches),
        scale,
      };
      setIsPressed(false);
      hasDraggedRef.current = true;
      return;
    }

    pinchStartRef.current = null;
    const touch = e.touches[0];
    if (!touch) return;
    setIsPressed(true);
    hasDraggedRef.current = false;
    setDragStart({ x: touch.pageX, y: touch.pageY });
    if (containerRef.current) {
      setScrollStart({
        left: containerRef.current.scrollLeft,
        top: containerRef.current.scrollTop,
      });
    }
  };

  const handleTouchMove = (e: TouchEvent<HTMLElement>) => {
    if (e.touches.length === 2 && pinchStartRef.current) {
      e.preventDefault();
      const currentDist = getTouchDistance(e.touches);
      if (pinchStartRef.current.distance > 0) {
        const nextScale =
          pinchStartRef.current.scale *
          (currentDist / pinchStartRef.current.distance);
        setScale(Math.max(0.35, Math.min(2, Number(nextScale.toFixed(2)))));
      }
      return;
    }

    const touch = e.touches[0];
    if (!isPressed || !touch || !containerRef.current) return;
    const dx = touch.pageX - dragStart.x;
    const dy = touch.pageY - dragStart.y;
    if (!hasDraggedRef.current && (Math.abs(dx) > 5 || Math.abs(dy) > 5)) {
      setIsDragging(true);
      hasDraggedRef.current = true;
    }
    if (hasDraggedRef.current) {
      e.preventDefault();
      containerRef.current.scrollLeft = scrollStart.left - dx;
      containerRef.current.scrollTop = scrollStart.top - dy;
    }
  };

  return {
    scale,
    setScale,
    isPressed,
    isDragging,
    handlers: {
      handleMouseDown,
      handleMouseMove,
      handleMouseUpOrLeave,
      handleClickCapture,
      handleTouchStart,
      handleTouchMove,
      handleZoomIn,
      handleZoomOut,
      handleResetZoom,
    },
  };
}
