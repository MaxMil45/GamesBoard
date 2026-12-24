// How much the 3D tables may ask of this screen. "Automatic" measures the machine instead of trusting its name:
// a short sum at the start tells a TV's processor from a laptop's, and slow frames later on lower the level again.
const GamesBoardQuality = (() => {
  const settings = ["Automatic", "Low", "Standard", "High", "TV", "Flat board"];
  const setting = () => {
    const kept = localStorage.getItem("gamesboard:quality");
    return settings.includes(kept) ? kept : settings[0];
  };
  // A 2022 laptop needs 0.9 to 1.2 ms for this sum, and a fifth-year budget laptop about 2. Slowed down four times,
  // which stands in for a mid-range TV, the first one needs 4 to 5.
  const TV_MS = 3;
  let pace = 0, struggling = false, beaten = false;
  function sum() {
    const start = performance.now(), list = new Float64Array(2048);
    let x = 1;
    for (let round = 0; round < 30; round++)
      for (let i = 0; i < 2048; i++) x = list[i] = Math.sqrt(list[i] + x * 1.0001 + i) % 97;
    return performance.now() - start + (x < 0 ? 1 : 0);
  }
  // The middle one of several runs, so that a busy moment while the page loads is not mistaken for a slow machine.
  function measure() {
    if (!pace) pace = Array.from({ length:5 }, sum).sort((a, b) => a - b)[2];
    return pace;
  }
  const flat = () => setting() === "Flat board" || setting() === "Automatic" && beaten;
  const tv = () => setting() === "TV" || setting() === "Automatic" && (struggling || measure() > TV_MS);
  const level = () => flat() ? "Flat board" : tv() ? "TV" : setting();
  // Lighter page effects go with the lighter tables.
  function apply() {
    document.body.classList.toggle("tv-level", tv() || flat());
  }
  return { settings, setting, level, tv, flat, apply, pace:measure,
    // A table that cannot keep up at its softest asks for the next step down. A full table leaves the TV level to
    // the next one. A table already at the TV level is told to go flat now, by the answer true.
    struggle(light) {
      if (setting() !== "Automatic") return false;
      if (light) beaten = true;
      struggling = true;
      apply();
      return beaten;
    },
    // Choosing a level by hand starts the measuring afresh.
    choose(name) {
      localStorage.setItem("gamesboard:quality", name);
      struggling = beaten = false;
      apply();
    } };
})();
