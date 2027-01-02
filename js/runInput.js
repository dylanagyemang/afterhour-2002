// One gesture per device. A short first press dashes immediately on release.
export function runInput(dash, mach) {
  let down = null, lastTap = -Infinity, armed = false;
  return {
    get pressed() { return down !== null; },
    reset() { down = null; lastTap = -Infinity; armed = false; },
    press(now) {
      if (down !== null) return;
      down = now;
      armed = now - lastTap <= 340;
      lastTap = -Infinity;
    },
    release(now) {
      const tap = down !== null && now - down < 180;
      this.reset();
      if (tap) { lastTap = now; dash(); }
    },
    sprint(now) {
      if (down === null || now - down < 180) return false;
      if (armed) { armed = false; mach(); }
      return true;
    }
  };
}
