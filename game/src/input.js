// Mouse and keyboard input: bed picking, hover tooltip, tool keys.
// One job: turn player gestures into game callbacks.

import { BED_COUNT, bedRect } from './garden.js';

export function bedAtPoint(x, y) {
  for (let i = 0; i < BED_COUNT; i++) {
    const r = bedRect(i);
    if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return i;
  }
  return -1;
}

export function canvasPoint(canvas, event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * canvas.width,
    y: ((event.clientY - rect.top) / rect.height) * canvas.height,
    clientX: event.clientX,
    clientY: event.clientY,
  };
}

export function attachInput(canvas, tooltip, handlers) {
  canvas.addEventListener('mousemove', (event) => {
    const p = canvasPoint(canvas, event);
    const bed = bedAtPoint(p.x, p.y);
    handlers.onHover(bed);
    if (bed >= 0) {
      tooltip.textContent = handlers.tooltipText(bed);
      tooltip.style.display = 'block';
      tooltip.style.left = `${event.clientX + 14}px`;
      tooltip.style.top = `${event.clientY + 16}px`;
    } else {
      tooltip.style.display = 'none';
    }
  });
  canvas.addEventListener('mouseleave', () => {
    handlers.onHover(-1);
    tooltip.style.display = 'none';
  });
  canvas.addEventListener('click', (event) => {
    const p = canvasPoint(canvas, event);
    const bed = bedAtPoint(p.x, p.y);
    if (bed >= 0) handlers.onBed(bed);
  });
  window.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    if (key >= '1' && key <= '5') handlers.onSeedKey(Number(key) - 1);
    else if (key === 'w') handlers.onTool('water');
    else if (key === 'h') handlers.onTool('harvest');
    else if (key === ' ') {
      event.preventDefault();
      handlers.onEndDay();
    } else if (key === 'r') handlers.onRestart();
    else if (key === 'm') handlers.onMute();
    else if (key === 'enter') handlers.onConfirm();
  });
}
