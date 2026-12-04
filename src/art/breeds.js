// Catlow — kedi cinsleri (hazır ayarlar) ve kedi yapılandırması
//
// Bir kedinin tüm görünümü tek bir nesnede durur:
// {
//   id, name, breed, character,
//   base, light, pattern, pattern2,      // renkler
//   eyeL, eyeR,                          // göz renkleri (farklı olabilir)
//   coat: solid|tabby|calico|point|van|tuxedo,
//   ears: normal|folded|large|tufted,
//   fur:  short|fluffy,
//   chonk: 0.85..1.3,  size: 0.7..1.5
// }
// Gölge ve dış çizgi renkleri ana renkten otomatik türetilir.
(function (root) {
  const BREEDS = {
    tekir: {
      label: "Tekir",
      base: "#b8956a", light: "#f1e6d4", pattern: "#5e4128", pattern2: "#5e4128",
      eyeL: "#8db24a", eyeR: "#8db24a", coat: "tabby", ears: "normal", fur: "short", chonk: 1, size: 1,
    },
    sarman: {
      label: "Sarman",
      base: "#f0a04b", light: "#fde7c8", pattern: "#c66f22", pattern2: "#c66f22",
      eyeL: "#d9a520", eyeR: "#d9a520", coat: "tabby", ears: "normal", fur: "short", chonk: 1.05, size: 1,
    },
    van: {
      label: "Van Kedisi",
      base: "#fbf8f3", light: "#ffffff", pattern: "#d98a3e", pattern2: "#b86a26",
      eyeL: "#3d8fd9", eyeR: "#e2b23c", coat: "van", ears: "normal", fur: "fluffy", chonk: 1.05, size: 1.05,
    },
    ankara: {
      label: "Ankara Kedisi",
      base: "#fcfaf6", light: "#ffffff", pattern: "#e8e2d8", pattern2: "#e8e2d8",
      eyeL: "#4d9be0", eyeR: "#4d9be0", coat: "solid", ears: "large", fur: "fluffy", chonk: 0.92, size: 0.95,
    },
    siyam: {
      label: "Siyam",
      base: "#f0e4d0", light: "#faf4ea", pattern: "#4a3326", pattern2: "#4a3326",
      eyeL: "#4f93de", eyeR: "#4f93de", coat: "point", ears: "large", fur: "short", chonk: 0.88, size: 0.95,
    },
    british: {
      label: "British Shorthair",
      base: "#8e99a6", light: "#a9b3be", pattern: "#7a8592", pattern2: "#7a8592",
      eyeL: "#e5932c", eyeR: "#e5932c", coat: "solid", ears: "normal", fur: "short", chonk: 1.28, size: 1.05,
    },
    scottish: {
      label: "Scottish Fold",
      base: "#c9c2b8", light: "#f2eee8", pattern: "#8d8479", pattern2: "#8d8479",
      eyeL: "#d99a2b", eyeR: "#d99a2b", coat: "tabby", ears: "folded", fur: "short", chonk: 1.15, size: 0.95,
    },
    mainecoon: {
      label: "Maine Coon",
      base: "#9c7650", light: "#efe2cc", pattern: "#4b3320", pattern2: "#4b3320",
      eyeL: "#b6b342", eyeR: "#b6b342", coat: "tabby", ears: "tufted", fur: "fluffy", chonk: 1.12, size: 1.3,
    },
    ucrenkli: {
      label: "Üç Renkli",
      base: "#fbf7f1", light: "#ffffff", pattern: "#e8913a", pattern2: "#2f2c33",
      eyeL: "#c9a227", eyeR: "#c9a227", coat: "calico", ears: "normal", fur: "short", chonk: 1, size: 1,
    },
    smokin: {
      label: "Smokin",
      base: "#2c2c34", light: "#fbfbfb", pattern: "#fbfbfb", pattern2: "#fbfbfb",
      eyeL: "#a8c43a", eyeR: "#a8c43a", coat: "tuxedo", ears: "normal", fur: "short", chonk: 1, size: 1,
    },
    bombay: {
      label: "Bombay",
      base: "#25252c", light: "#3b3b46", pattern: "#1a1a20", pattern2: "#1a1a20",
      eyeL: "#e8a325", eyeR: "#e8a325", coat: "solid", ears: "normal", fur: "short", chonk: 1, size: 1,
    },
  };

  const COATS = { solid: "Düz", tabby: "Tekir çizgili", calico: "Üç renkli", point: "Siyam (koyu uçlar)", van: "Van (baş + kuyruk)", tuxedo: "Smokin" };
  const EARS = { normal: "Normal", folded: "Kıvrık", large: "Büyük", tufted: "Püsküllü" };
  const FURS = { short: "Kısa", fluffy: "Uzun / kabarık" };
  const CHARACTERS = { uykucu: "Uykucu", merakli: "Meraklı", enerjik: "Enerjik", sakin: "Sakin" };
  const NAMES = ["Pamuk", "Tarçın", "Duman", "Boncuk", "Fıstık", "Zeytin", "Mırmır", "Karamel", "Paşa", "Limon", "Bulut", "Şeker", "Minnoş", "Kahve", "Badem", "Tospik"];

  // ---- renk yardımcıları ----
  function hex(h) {
    h = h.replace("#", "");
    if (h.length === 3) h = h.split("").map((c) => c + c).join("");
    return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
  }
  function toHex(rgb) {
    return "#" + rgb.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0")).join("");
  }
  function mix(a, b, t) {
    const A = hex(a), B = hex(b);
    return toHex(A.map((v, i) => v + (B[i] - v) * t));
  }
  function luma(c) {
    const [r, g, b] = hex(c);
    return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  }

  // Yapılandırmadan çizimde kullanılan tam paleti üret
  function resolve(cat) {
    const outline = luma(cat.base) < 0.25 ? "#0c0c10" : mix(cat.base, "#24180f", 0.74);
    return Object.assign({}, cat, {
      outline,
      shade: mix(cat.base, "#000000", 0.18),
      pink: "#f2a2ab",
      eyeLight: "#ffffff",
    });
  }

  let counter = 0;
  function newId() {
    return "cat-" + Date.now().toString(36) + "-" + (counter++).toString(36);
  }

  function fromBreed(breedKey, extra) {
    const b = BREEDS[breedKey] || BREEDS.tekir;
    const { label, ...look } = b;
    return Object.assign(
      { id: newId(), name: NAMES[Math.floor(Math.random() * NAMES.length)], breed: breedKey, character: "uykucu" },
      look,
      extra || {}
    );
  }

  function randomCat() {
    const keys = Object.keys(BREEDS);
    const cat = fromBreed(keys[Math.floor(Math.random() * keys.length)]);
    cat.character = Object.keys(CHARACTERS)[Math.floor(Math.random() * 4)];
    return cat;
  }

  root.CatlowBreeds = { BREEDS, COATS, EARS, FURS, CHARACTERS, NAMES, resolve, fromBreed, randomCat, mix, luma };
})(typeof window !== "undefined" ? window : globalThis);
