// Your own faces for Guess Which. Photos are cropped small and stay in this browser's storage.
globalThis.GuessWhichPhotos = (() => {
  const KEY = "gamesboard:gw-photos", MOST = GuessWhichFaces.count, SIZE = 240;
  const tidy = name => String(name).replace(/[<>]/g, "").replace(/\s+/g, " ").trim().slice(0, 14);

  function list() {
    try {
      return JSON.parse(localStorage.getItem(KEY)).filter(p => tidy(p?.name) && /^data:image\/jpeg;base64,[\w+/=]+$/.test(p.src)).slice(0, MOST);
    } catch {
      return [];
    }
  }
  function save(photos) {
    localStorage.setItem(KEY, JSON.stringify(photos));
  }
  // A square from the middle, a little above centre, which is where faces tend to be.
  function crop(source, size, quality = .82) {
    const canvas = document.createElement("canvas"), w = source.naturalWidth, h = source.naturalHeight, side = Math.min(w, h);
    canvas.width = canvas.height = size;
    canvas.getContext("2d").drawImage(source, (w - side) / 2, (h - side) * .3, side, side, 0, 0, size, size);
    return canvas.toDataURL("image/jpeg", quality);
  }
  async function load(src) {
    const img = new Image();
    img.src = src;
    await img.decode();
    return img;
  }
  async function read(file) {
    const address = URL.createObjectURL(file);
    try {
      return crop(await load(address), SIZE);
    } finally {
      URL.revokeObjectURL(address);
    }
  }
  // Tiny copies for the phones' own boards.
  const thumbs = new Map();
  async function shrink() {
    await Promise.all(list().map(async ({ src }) => { if (!thumbs.has(src)) thumbs.set(src, crop(await load(src), 64, .62)); }));
  }

  function studio(closed) {
    const dialog = document.createElement("dialog"), photos = list();
    dialog.className = "gw-studio";
    dialog.setAttribute("aria-labelledby", "gw-studio-title");
    const title = Object.assign(document.createElement("h2"), { id:"gw-studio-title", textContent:"Your faces" });
    const about = document.createElement("p"), grid = document.createElement("div"), foot = document.createElement("div");
    about.textContent = "Add family, friends or pets, up to " + MOST + ". The cartoon crowd fills any empty places. Photos stay on this device and are only shown on this screen and your players’ phones.";
    grid.className = "gw-studio-grid";
    foot.className = "row";
    const note = document.createElement("p");
    note.setAttribute("role", "status");
    const input = Object.assign(document.createElement("input"), { type:"file", accept:"image/*", multiple:true, hidden:true });
    const button = (label, fn, cls = "") => Object.assign(document.createElement("button"), { textContent:label, onclick:fn, className:cls });
    const keep = () => {
      let dropped = false;
      while (true) {
        try {
          save(photos.map(p => ({ ...p, name:tidy(p.name) || "Photo" })));
          if (dropped) note.textContent = "This browser ran out of room, so some photos could not be saved.";
          return;
        } catch {
          if (!photos.length) {
            note.textContent = "This browser has no room to save photos.";
            return;
          }
          photos.pop();
          dropped = true;
        }
      }
    };
    function paint() {
      grid.replaceChildren(...photos.map((photo, i) => {
        const card = document.createElement("figure"), img = Object.assign(document.createElement("img"), { src:photo.src, alt:"" });
        const name = Object.assign(document.createElement("input"), { value:photo.name, maxLength:14 });
        name.setAttribute("aria-label", "Name for photo " + (i + 1));
        name.oninput = () => { photo.name = name.value; keep(); };
        const remove = button("×", () => { photos.splice(i, 1); keep(); paint(); }, "gw-remove");
        remove.setAttribute("aria-label", "Remove " + photo.name);
        card.append(img, name, remove);
        return card;
      }));
      add.disabled = photos.length >= MOST;
    }
    input.onchange = async () => {
      const files = [...input.files], room = MOST - photos.length;
      let unread = 0;
      note.textContent = "Adding…";
      for (const file of files.slice(0, room)) {
        try {
          photos.push({ name:tidy(file.name.replace(/\.\w+$/, "").replace(/[_-]+/g, " ")) || "Photo", src:await read(file) });
        } catch {
          unread++;
        }
      }
      note.textContent = unread ? unread + " of those could not be opened as pictures." : files.length > room ? "The board is full, so some were left out." : "";
      input.value = "";
      keep();
      paint();
    };
    const add = button("Add photos", () => input.click(), "primary");
    foot.append(add, button("Done", () => dialog.close()));
    dialog.append(title, about, grid, note, input, foot);
    dialog.onclose = () => { dialog.remove(); closed(); };
    document.body.append(dialog);
    paint();
    dialog.showModal();
  }
  return { list, studio, shrink, thumb:src => thumbs.get(src) };
})();
