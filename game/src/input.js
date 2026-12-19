// Keyboard and mouse flight controls, translated into one input snapshot per frame.
export class FlightInput {
  constructor(canvas, onAction) {
    this.keys = new Set();
    this.mouseActive = false;
    this.mousePitch = 0;
    this.mouseRoll = 0;
    this.onAction = onAction;
    window.addEventListener('keydown', (e) => this.keyDown(e));
    window.addEventListener('keyup', (e) => this.keys.delete(e.code));
    window.addEventListener('blur', () => this.keys.clear());
    canvas.addEventListener('pointermove', (e) => {
      const rect = canvas.getBoundingClientRect();
      const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
      if (Math.abs(nx) > 0.08 || Math.abs(ny) > 0.08) {
        this.mouseActive = true;
        this.mouseRoll = Math.max(-1, Math.min(1, nx * 1.4));
        this.mousePitch = Math.max(-1, Math.min(1, -ny * 1.2));
      } else {
        this.mouseActive = false;
        this.mouseRoll = 0; this.mousePitch = 0;
      }
    });
    canvas.addEventListener('pointerdown', () => this.onAction('primary'));
    canvas.addEventListener('wheel', (e) => {
      e.preventDefault();
      this.onAction(e.deltaY < 0 ? 'throttle-up' : 'throttle-down');
    }, { passive: false });
  }

  keyDown(e) {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
    if (e.repeat) return;
    this.keys.add(e.code);
    if (e.code === 'Enter') this.onAction('primary');
    if (e.code === 'KeyC') this.onAction('camera');
    if (e.code === 'KeyP' || e.code === 'Escape') this.onAction('pause');
    if (e.code === 'KeyR') this.onAction('restart');
    if (e.code === 'KeyM') this.onAction('mute');
  }

  snapshot() {
    const k = this.keys;
    const rollKeys = (k.has('KeyD') || k.has('ArrowRight') ? 1 : 0) - (k.has('KeyA') || k.has('ArrowLeft') ? 1 : 0);
    const pitchKeys = (k.has('KeyW') || k.has('ArrowUp') ? 1 : 0) - (k.has('KeyS') || k.has('ArrowDown') ? 1 : 0);
    const throttleDelta =
      (k.has('ShiftLeft') || k.has('ShiftRight') || k.has('Equal') ? 0.55 : 0) -
      (k.has('ControlLeft') || k.has('ControlRight') || k.has('Minus') ? 0.55 : 0);
    return {
      roll: rollKeys !== 0 ? rollKeys : (this.mouseActive ? this.mouseRoll : 0),
      pitch: pitchKeys,
      throttleDelta,
      boost: k.has('Space'),
      mouseActive: this.mouseActive && pitchKeys === 0,
      mousePitch: this.mousePitch,
    };
  }
}
