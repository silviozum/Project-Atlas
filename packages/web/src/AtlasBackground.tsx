import { useEffect, useRef } from 'react';

export function AtlasBackground() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current!;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    const colors = getComputedStyle(canvas);
    const palette = ['--compute', '--entry', '--accent'].map(key => colors.getPropertyValue(key).trim());
    let width = 0, height = 0, frame = 0, last = 0;
    let mouseX = 0, mouseY = 0, active = false, strength = 0;

    function pointer(e: PointerEvent) {
      const box = canvas.getBoundingClientRect();
      mouseX = e.clientX - box.left;
      mouseY = e.clientY - box.top;
      active = mouseX >= 0 && mouseX <= width && mouseY >= 0 && mouseY <= height;
    }
    function leave() { active = false; }
    function release(e: PointerEvent) { if (e.pointerType !== 'mouse') leave(); }

    // Trace two bands of contours around the open space reserved for the wordmark.
    const draw = (now: number) => {
      if (!motion.matches) frame = requestAnimationFrame(draw);
      if (now && now - last < 30) return;
      last = now;
      const time = now / 1000;
      strength += ((active && !motion.matches ? 1 : 0) - strength) * 0.14;
      ctx.clearRect(0, 0, width, height);
      const radius = Math.min(175, width * 0.32);
      const depth = Math.max(0, Math.min(height * 0.38, height / 2 - 125));
      for (let side = 0; side < 2; side++) {
        for (let row = 0; row < 21; row++) {
          const v = row / 20;
          const color = palette[side ? 2 : row % 4 ? 0 : 1]!;
          ctx.fillStyle = ctx.strokeStyle = color;
          const dots: number[] = [];
          ctx.beginPath();
          for (let x = -60; x <= width + 72; x += 12) {
            const u = x / width;
            const wave = Math.sin(6 * u + v * 2.6 + time * 0.28 + side * 3)
              + 0.46 * Math.cos(10 * u - v * 3 - time * 0.2);
            const offset = depth * (v * 0.98 - 0.17 + wave * 0.18);
            const y = side ? height - offset : offset;
            const dx = x - mouseX, dy = y - mouseY;
            const distance = Math.hypot(dx, dy);
            const force = strength * Math.max(0, 1 - distance / radius) ** 2;
            const scale = force * 74 / Math.max(1, distance);
            const px = x + dx * scale, py = y + dy * scale;
            ctx.lineTo(px, py);
            if ((x / 12 + row) % 3 === 0) dots.push(px, py, force);
          }
          ctx.globalAlpha = (row % 5 ? 0.105 : 0.25) * (1 - v ** 4);
          ctx.lineWidth = 0.8;
          ctx.stroke();
          for (let i = 0; i < dots.length; i += 3) {
            const pulse = Math.max(0, Math.cos(dots[i]! / 120 + row * 1.8 - time * 0.65)) ** 18;
            const light = Math.min(1, pulse + dots[i + 2]! * 2);
            ctx.globalAlpha = (0.28 + light * 0.62) * (1 - v ** 4);
            ctx.beginPath();
            ctx.arc(dots[i]!, dots[i + 1]!, 1 + light * 1.5, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }
    };

    function resize() {
      cancelAnimationFrame(frame);
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      if (!width || !height) return;
      const ratio = Math.min(devicePixelRatio, 2);
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      ctx!.setTransform(ratio, 0, 0, ratio, 0, 0);
      strength = 0;
      draw(0);
    }
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    motion.addEventListener('change', resize);
    window.addEventListener('pointermove', pointer);
    window.addEventListener('pointerdown', pointer);
    window.addEventListener('pointerup', release);
    window.addEventListener('pointercancel', leave);
    document.addEventListener('pointerleave', leave);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      motion.removeEventListener('change', resize);
      window.removeEventListener('pointermove', pointer);
      window.removeEventListener('pointerdown', pointer);
      window.removeEventListener('pointerup', release);
      window.removeEventListener('pointercancel', leave);
      document.removeEventListener('pointerleave', leave);
    };
  }, []);

  return <canvas className="atlas-background" ref={ref} aria-hidden="true" />;
}
