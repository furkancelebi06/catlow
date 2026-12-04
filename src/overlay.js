// Catlow — masaüstü katmanı.
// Kediler Dock / görev çubuğunun üstünde yürür; bir pencereye çıkmak ya da inmek
// isteyince küçük bir merdiven kurup tırmanır. Uyuyacakları zaman bulundukları
// yerin sol ya da sağ köşesine gidip orada kıvrılırlar.
(function () {
  const Art = window.CatlowCartoon;
  const B = window.CatlowBreeds;
  const Store = window.CatlowStore;
  const tauri = window.__TAURI__;

  const BASE_SIZE = 92; // boyut 1.0 iken ekrandaki yaklaşık genişlik (px)
  const GRAVITY = 2600; // px/sn² — sadece pencere aniden kaybolunca düşerken
  const CLIMB_SPEED = 230; // merdivende tırmanma hızı (px/sn)
  const LADDER_GROW = 0.45; // merdivenin açılma süresi (sn)
  const LADDER_SHRINK = 0.35;

  // Karakter → her pozda kaç saniye [en az, en çok, seçilme ağırlığı],
  // yürüme hızı ve pencereye çıkma isteği.
  const PROFILES = {
    uykucu: { walk: [3, 7, 0.3], sit: [4, 9, 0.2], sleep: [18, 45, 0.5], speed: 38, climb: 0.45 },
    merakli: { walk: [4, 10, 0.5], sit: [4, 10, 0.35], sleep: [8, 18, 0.15], speed: 50, climb: 0.6 },
    enerjik: { walk: [6, 14, 0.7], sit: [2, 5, 0.2], sleep: [5, 10, 0.1], speed: 78, climb: 0.5 },
    sakin: { walk: [3, 6, 0.25], sit: [8, 18, 0.5], sleep: [10, 25, 0.25], speed: 34, climb: 0.3 },
  };
  // Pencere üstündeyken karaktere göre ne yaparlar (ağırlıklar)
  const ON_WINDOW = {
    uykucu: { walk: 0.1, sit: 0.3, sleep: 0.6 },
    merakli: { walk: 0.35, sit: 0.45, sleep: 0.2 },
    enerjik: { walk: 0.55, sit: 0.3, sleep: 0.15 },
    sakin: { walk: 0.15, sit: 0.6, sleep: 0.25 },
  };

  const cv = document.getElementById("sky");
  const ctx = cv.getContext("2d");
  let W = 0, H = 0;
  let screen = { width: 0, height: 0, ground: 0, left: 0, right: 0 };
  let shelves = []; // [{ id, wx, x1, x2, y }]

  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const profile = (cat) => PROFILES[cat.character] || PROFILES.uykucu;
  const onWindow = (cat) => ON_WINDOW[cat.character] || ON_WINDOW.uykucu;
  const scaleOf = (cat) => (BASE_SIZE * (cat.size || 1)) / 120;
  const halfWidth = (cat) => (BASE_SIZE * (cat.size || 1)) / 2;

  // ---------------------------------------------------------------- ekran
  async function measure() {
    const dpr = window.devicePixelRatio || 1;
    W = window.innerWidth;
    H = window.innerHeight;
    cv.width = Math.round(W * dpr);
    cv.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    screen = { width: W, height: H, ground: H - 8, left: 0, right: W };
    if (tauri) {
      try {
        screen = await tauri.core.invoke("screen_info");
      } catch (e) {
        console.warn("screen_info alınamadı", e);
      }
    }
  }

  async function pollShelves() {
    if (!tauri) return;
    try {
      shelves = await tauri.core.invoke("platforms");
    } catch (e) {
      shelves = [];
    }
  }

  // ---------------------------------------------------------------- boyutlar
  // Her pozun ayak hizasından kulak ucuna yüksekliği (çizim birimi; 120 birim = BASE_SIZE)
  const POSE_HEIGHT = { walk: 114, sit: 126, sleep: 66 };
  function poseHeight(cat, pose) {
    const extra = (cat.ears === "tufted" || cat.ears === "large" ? 14 : 0) + Math.max(0, (cat.chonk || 1) - 1) * 20;
    return (POSE_HEIGHT[pose] + extra) * scaleOf(cat);
  }
  // Tam ekran pencerelerde üstte yer yok: kedi sekme çubuğunun içine bu kadar
  // gömülebilir (px). Kediler tıklamayı engellemediği için kullanımı etkilemez.
  const SINK = 72;
  function posesFor(cat, shelf) {
    const ok = ["walk", "sit", "sleep"].filter((p) => poseHeight(cat, p) + 2 <= shelf.y + SINK);
    return ok.length ? ok : ["sleep"];
  }
  // Kedinin bu raftaki ayak hizası: yapabileceği en uzun poz sığacak kadar aşağıda,
  // böylece poz değiştirince yukarı aşağı sıçramaz.
  function perchY(cat, shelf) {
    const tallest = Math.max(...posesFor(cat, shelf).map((p) => poseHeight(cat, p)));
    return Math.max(shelf.y, tallest + 2);
  }

  // Bir pencerenin, verilen x'i içeren görünür kenar parçası
  function shelfAt(id, x) {
    for (const s of shelves) if (s.id === id && x >= s.x1 - 4 && x <= s.x2 + 4) return s;
    return null;
  }
  function windowLeft(id) {
    const s = shelves.find((s) => s.id === id);
    return s ? s.wx : null;
  }
  // Kedinin şu an üstünde durduğu raf (pencere taşınsa da takip eder)
  function currentShelf(pet) {
    if (!pet.on) return null;
    const wx = windowLeft(pet.on.id);
    return wx === null ? null : shelfAt(pet.on.id, wx + pet.on.off);
  }

  // Kedinin yürüyebileceği aralık: pencere kenarında ya da ekranın altında
  function boundsOf(pet, shelf) {
    const hw = halfWidth(pet.cat);
    if (shelf) return [shelf.x1 + hw * 0.6, Math.max(shelf.x1 + hw * 0.6, shelf.x2 - hw * 0.6)];
    return [screen.left + hw, screen.right - hw];
  }

  // ---------------------------------------------------------------- kararlar
  function choosePose(pet, weights, allowed) {
    const P = profile(pet.cat);
    allowed = allowed || ["walk", "sit", "sleep"];
    let options = allowed.filter((p) => p !== pet.pose || p === "walk");
    if (!options.length) options = allowed;
    const w = (p) => (weights ? weights[p] : P[p][2]);
    let r = Math.random() * options.reduce((s, p) => s + w(p), 0);
    let pose = options[0];
    for (const p of options) {
      r -= w(p);
      if (r <= 0) {
        pose = p;
        break;
      }
    }
    if (pose === "sleep") {
      // önce köşeye yürü, orada uyu
      pet.pose = "walk";
      pet.toCorner = true;
      return;
    }
    pet.pose = pose;
    pet.timeLeft = rand(P[pose][0], P[pose][1]);
    if (pose === "walk" && Math.random() < 0.5) pet.dir *= -1;
  }

  function decide(pet) {
    const P = profile(pet.cat);
    const hw = halfWidth(pet.cat);
    if (pet.on) {
      const s = currentShelf(pet);
      if (s && Math.random() < 0.35) return startClimb(pet, s, "down");
      return choosePose(pet, onWindow(pet.cat), s ? posesFor(pet.cat, s) : null);
    }
    const reachable = shelves.filter((s) => s.x2 - s.x1 >= hw * 1.4 && s.y < screen.ground - 60);
    if (reachable.length && Math.random() < P.climb) {
      pet.goal = pick(reachable).id;
      pet.pose = "walk";
      pet.timeLeft = 15; // bu sürede ulaşamazsa vazgeçer
      return;
    }
    choosePose(pet);
  }

  // ---------------------------------------------------------------- merdiven
  // dir: "up" (yerden pencereye) | "down" (pencereden yere)
  function startClimb(pet, shelf, dir) {
    const x = clamp(pet.x, shelf.x1 + 16, shelf.x2 - 16);
    pet.x = x;
    pet.ladder = { id: shelf.id, off: x - shelf.wx, x, top: shelf.y, h: 0, state: "grow" };
    pet.mode = "climb";
    pet.climb = { dir, phase: "wait", perch: perchY(pet.cat, shelf) };
    pet.pose = "sit";
    pet.goal = null;
    pet.toCorner = false;
  }

  function updateLadder(pet, dt) {
    const L = pet.ladder;
    if (!L) return;
    if (L.id !== null) {
      const wx = windowLeft(L.id);
      const s = wx === null ? null : shelfAt(L.id, wx + L.off);
      if (s) {
        L.x = s.wx + L.off;
        L.top = s.y;
      } else if (L.state !== "shrink") {
        L.state = "shrink";
      }
    }
    const full = Math.max(0, screen.ground - L.top + 14);
    if (L.state === "grow") {
      L.h += (full * dt) / LADDER_GROW;
      if (L.h >= full) {
        L.h = full;
        L.state = "hold";
      }
    } else if (L.state === "hold") {
      L.h = full;
    } else {
      L.h -= (full * dt) / LADDER_SHRINK;
      if (L.h <= 0) pet.ladder = null;
    }
  }

  function stepClimb(pet, dt) {
    const L = pet.ladder;
    const c = pet.climb;
    if (!L || L.state === "shrink") {
      // merdiven kayboldu (pencere kapandı): yere düş
      pet.mode = "fall";
      pet.vy = 0;
      pet.on = null;
      pet.climb = null;
      return;
    }
    pet.x = L.x;
    const s = L.id === null ? null : shelfAt(L.id, L.x);
    if (s) c.perch = perchY(pet.cat, s);
    if (c.phase === "wait") {
      pet.y = c.dir === "up" ? screen.ground : c.perch;
      if (L.state === "hold") c.phase = "move";
      return;
    }
    if (c.dir === "up") {
      pet.y -= CLIMB_SPEED * dt;
      if (pet.y <= c.perch) {
        L.state = "shrink";
        land(pet, s);
      }
    } else {
      pet.y += CLIMB_SPEED * dt;
      if (pet.y >= screen.ground) {
        L.state = "shrink";
        land(pet, null);
      }
    }
  }

  // ---------------------------------------------------------------- süreklilik
  // Katman yeniden yüklenirse (güncelleme, ekran değişikliği vb.) kediler baştan
  // başlamasın: konumları saniyede bir kaydedilir ve kaldıkları yerden devam ederler.
  const STATE_KEY = "catlow.pets.v1";
  const STATE_MAX_AGE = 10 * 60 * 1000;
  function saveState() {
    const out = { at: Date.now(), pets: {} };
    for (const p of pets) {
      out.pets[p.cat.id] = {
        x: p.x,
        dir: p.dir,
        pose: p.pose === "sleep" || p.pose === "sit" ? p.pose : "walk",
        on: p.mode === "idle" ? p.on : null,
        pinned: p.mode === "pinned",
        timeLeft: p.timeLeft,
        clock: p.clock,
      };
    }
    try {
      localStorage.setItem(STATE_KEY, JSON.stringify(out));
    } catch (_) {}
  }
  function loadState() {
    try {
      const st = JSON.parse(localStorage.getItem(STATE_KEY) || "null");
      if (st && Date.now() - st.at < STATE_MAX_AGE) return st.pets || {};
    } catch (_) {}
    return {};
  }
  const saved = loadState();

  // ---------------------------------------------------------------- kediler
  function spawn(cat, i, n) {
    const hw = halfWidth(cat);
    const pet = {
      cat: B.resolve(cat),
      x: screen.left + hw + ((i + 0.5) / n) * (screen.right - screen.left - 2 * hw),
      y: screen.ground,
      dir: Math.random() < 0.5 ? -1 : 1,
      mode: "idle", // idle | climb | fall
      pose: "walk",
      on: null, // { id, off } — üstünde durduğu pencere
      goal: null, // tırmanmak için yöneldiği pencere
      toCorner: false, // uyumak için köşeye yürüyor
      ladder: null,
      climb: null,
      vy: 0,
      timeLeft: 0,
      clock: Math.random() * 100,
    };
    if (cat.pin && cat.pin.x !== undefined) {
      pet.x = cat.pin.x;
      pet.y = cat.pin.y;
      pinPet(pet, cat.pin.mode, placeFromPin(cat.pin), false);
      return pet;
    }
    const prev = saved[cat.id];
    if (prev) {
      // kaldığı yerden devam
      pet.x = clamp(prev.x, screen.left, screen.right);
      pet.dir = prev.dir || 1;
      pet.pose = prev.pose;
      pet.timeLeft = Math.max(1, prev.timeLeft || 1);
      pet.clock = prev.clock || pet.clock;
      if (prev.on) {
        pet.on = prev.on;
        const s = currentShelf(pet);
        if (s) pet.y = perchY(pet.cat, s);
        else pet.on = null; // o pencere artık yok: yerde devam etsin
      }
      return pet;
    }
    choosePose(pet);
    return pet;
  }

  let pets = [];
  function sync(list) {
    const byId = new Map(pets.map((p) => [p.cat.id, p]));
    pets = list.map((cat, i) => {
      const old = byId.get(cat.id);
      if (old) {
        old.cat = B.resolve(cat);
        applyPinFromStore(old, cat.pin);
        return old;
      }
      return spawn(cat, i, list.length);
    });
  }

  function land(pet, shelf) {
    pet.mode = "idle";
    pet.vy = 0;
    pet.climb = null;
    pet.pose = null;
    if (shelf) {
      pet.on = { id: shelf.id, off: pet.x - shelf.wx };
      pet.y = perchY(pet.cat, shelf);
      choosePose(pet, onWindow(pet.cat), posesFor(pet.cat, shelf));
    } else {
      pet.on = null;
      pet.y = screen.ground;
      choosePose(pet);
    }
  }

  function walkToward(pet, target, dt, speed) {
    const d = target - pet.x;
    pet.dir = d >= 0 ? 1 : -1;
    const stepLen = speed * dt;
    if (Math.abs(d) <= stepLen) {
      pet.x = target;
      return true;
    }
    pet.x += pet.dir * stepLen;
    return false;
  }

  function step(pet, dt) {
    pet.clock += dt;
    updateLadder(pet, dt);

    if (pet.mode === "climb") return stepClimb(pet, dt);
    if (pet.mode === "drag") return;
    if (pet.mode === "pinned") return stepPinned(pet);

    if (pet.mode === "fall") {
      pet.y = Math.max(pet.y, poseHeight(pet.cat, "walk") + 4);
      pet.vy += GRAVITY * dt;
      pet.y += pet.vy * dt;
      if (pet.y >= screen.ground) land(pet, null);
      return;
    }

    // idle: pencere üstündeysek pencereyi takip et, pencere gittiyse düş
    let shelf = null;
    if (pet.on) {
      shelf = currentShelf(pet);
      if (!shelf) {
        pet.on = null;
        pet.mode = "fall";
        pet.vy = 0;
        return;
      }
      pet.x = shelf.wx + pet.on.off;
      if (!posesFor(pet.cat, shelf).includes(pet.pose)) {
        pet.pose = "sleep";
        pet.timeLeft = Math.max(pet.timeLeft, 8);
      }
      pet.y = perchY(pet.cat, shelf);
    } else {
      pet.y = screen.ground;
    }
    const bounds = boundsOf(pet, shelf);
    const speed = profile(pet.cat).speed * (0.8 + 0.2 * (pet.cat.size || 1));

    if (pet.toCorner) {
      // en yakın köşeye yürü, varınca başı ortaya bakacak şekilde kıvrıl
      const corner = pet.x - bounds[0] <= bounds[1] - pet.x ? bounds[0] : bounds[1];
      if (walkToward(pet, corner, dt, speed)) {
        pet.toCorner = false;
        pet.pose = "sleep";
        pet.dir = corner === bounds[0] ? 1 : -1;
        const P = profile(pet.cat);
        pet.timeLeft = rand(P.sleep[0], P.sleep[1]);
      }
    } else if (pet.goal !== null && !pet.on) {
      // tırmanmak istediği pencerenin altına yürü, varınca merdiveni kur
      const hw = halfWidth(pet.cat);
      const targets = shelves.filter((s) => s.id === pet.goal && s.x2 - s.x1 >= hw * 1.4);
      pet.timeLeft -= dt;
      if (!targets.length || pet.timeLeft <= 0) {
        pet.goal = null;
        choosePose(pet);
      } else {
        const s = targets.reduce((best, s) => {
          const d = Math.abs(clamp(pet.x, s.x1, s.x2) - pet.x);
          return !best || d < best.d ? { s, d } : best;
        }, null).s;
        const spot = clamp(pet.x, s.x1 + hw * 0.6, s.x2 - hw * 0.6);
        pet.pose = "walk";
        if (walkToward(pet, spot, dt, speed * 1.3)) return startClimb(pet, s, "up");
      }
    } else {
      pet.timeLeft -= dt;
      if (pet.timeLeft <= 0) {
        decide(pet);
        if (pet.mode !== "idle") return;
      } else if (pet.pose === "walk") {
        pet.x += pet.dir * speed * dt;
        if (pet.x < bounds[0]) {
          pet.x = bounds[0];
          pet.dir = 1;
        } else if (pet.x > bounds[1]) {
          pet.x = bounds[1];
          pet.dir = -1;
        }
      }
    }
    if (pet.on && shelf) pet.on.off = pet.x - shelf.wx;
  }

  // ---------------------------------------------------------------- çizim
  function drawLadder(L) {
    if (!L || L.h <= 1) return;
    const bottom = screen.ground;
    const top = bottom - L.h;
    const w = 26;
    const xl = L.x - w / 2, xr = L.x + w / 2;
    ctx.save();
    ctx.lineCap = "round";
    // basamaklar: koyu dış çizgi + açık ahşap
    for (const [color, width] of [["#5b3a1e", 6], ["#d39a5c", 3.4]]) {
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      for (let y = bottom - 14; y > top + 6; y -= 20) {
        ctx.beginPath();
        ctx.moveTo(xl, y);
        ctx.lineTo(xr, y);
        ctx.stroke();
      }
    }
    // yan direkler
    for (const x of [xl, xr]) {
      ctx.beginPath();
      ctx.moveTo(x, bottom);
      ctx.lineTo(x, top);
      ctx.strokeStyle = "#5b3a1e";
      ctx.lineWidth = 8;
      ctx.stroke();
      ctx.strokeStyle = "#b9783f";
      ctx.lineWidth = 4.6;
      ctx.stroke();
    }
    ctx.restore();
  }

  function draw(pet) {
    const k = scaleOf(pet.cat);
    if (pet.mode === "climb" && pet.climb.phase === "move") {
      // merdivende: kedi dik, yüzü bize dönük, patileri basamaklarda
      Art.draw(ctx, { pose: "climb", t: pet.clock, x: pet.x - 18 * k, y: pet.y, size: BASE_SIZE, cat: pet.cat });
      return;
    }
    if (pet.mode === "drag") {
      // elde tutulurken: kollar havada, kuyruk sallanıyor
      Art.draw(ctx, { pose: "climb", t: pet.clock, x: pet.x, y: pet.y, size: BASE_SIZE, cat: pet.cat });
      return;
    }
    // son güvenlik: kafa ekranın üstünden taşacaksa kedi kıvrılıp yatsın
    if (pet.mode === "idle" && pet.pose !== "sleep" && pet.y - poseHeight(pet.cat, pet.pose) < 0) {
      pet.pose = "sleep";
      pet.timeLeft = Math.max(pet.timeLeft, 8);
      pet.y = Math.max(pet.y, poseHeight(pet.cat, "sleep") + 2);
    }
    const grounded = pet.mode !== "fall" && !(pet.mode === "pinned" && pet.pin && pet.pin.air);
    if (grounded) {
      ctx.fillStyle = "rgba(0,0,0,0.13)";
      ctx.beginPath();
      ctx.ellipse(pet.x, pet.y - 1, halfWidth(pet.cat) * 0.75, 3.5, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    const airborne = pet.mode === "fall";
    Art.draw(ctx, {
      pose: airborne ? "walk" : pet.pose,
      t: airborne ? 0.15 : pet.clock,
      x: pet.x,
      y: pet.y,
      size: BASE_SIZE,
      cat: pet.cat,
      flip: pet.dir < 0,
    });
  }

  // ---------------------------------------------------------------- sabitleme
  // Kullanıcı bir kediyi istediği yere, istediği pozda (oturuyor / uyuyor)
  // bırakabilir. "Serbest bırak" denene kadar kedi orada kalır.
  // pin: { mode, x, y, on: { id, off } | null, air: bool } — kedi kaydında saklanır.
  function placeFromPin(pin) {
    return { x: pin.x, y: pin.y, on: pin.on || null, air: !!pin.air };
  }

  function persistPin(pet) {
    const list = Store.load();
    const c = list.find((c) => c.id === pet.cat.id);
    if (!c) return;
    if (pet.pin) c.pin = Object.assign({}, pet.pin);
    else delete c.pin;
    Store.save(list);
    pet.cat.pin = c.pin;
  }

  function pinPet(pet, mode, place, save = true) {
    if (pet.ladder) pet.ladder.state = "shrink";
    pet.mode = "pinned";
    pet.pose = mode;
    pet.climb = null;
    pet.goal = null;
    pet.toCorner = false;
    pet.on = null;
    pet.pin = { mode, x: place.x, y: place.y, on: place.on, air: !!place.air };
    if (save) persistPin(pet);
  }

  // Şu an bulunduğu yerde sabitle (Atölye'den "Oturuyor / Uyuyor" seçilince)
  function currentPlace(pet) {
    if (pet.mode === "idle" && pet.on) {
      const s = currentShelf(pet);
      if (s) return { x: pet.x, y: pet.y, on: { id: s.id, off: pet.x - s.wx } };
    }
    if (pet.mode === "pinned" && pet.pin) return placeFromPin(pet.pin);
    return { x: pet.x, y: screen.ground, on: null };
  }

  function applyPinFromStore(pet, pin) {
    if (pet.mode === "drag") return;
    if (!pin) {
      if (pet.mode === "pinned") releasePet(pet, false);
      return;
    }
    if (pin.x === undefined) {
      // Atölye'den geldi: konum yok, bulunduğu yerde sabitle ve konumu kaydet
      pinPet(pet, pin.mode, currentPlace(pet));
    } else if (pet.mode !== "pinned" || pet.pose !== pin.mode) {
      pinPet(pet, pin.mode, placeFromPin(pin), false);
    }
  }

  function releasePet(pet, save = true) {
    const pin = pet.pin;
    pet.pin = null;
    if (save) persistPin(pet);
    pet.mode = "idle";
    pet.pose = null;
    if (pin && pin.on) {
      const wx = windowLeft(pin.on.id);
      const s = wx === null ? null : shelfAt(pin.on.id, wx + pin.on.off);
      if (s) {
        pet.on = { id: s.id, off: pet.x - s.wx };
        choosePose(pet, onWindow(pet.cat), posesFor(pet.cat, s));
        return;
      }
    }
    if (Math.abs(pet.y - screen.ground) < 4) {
      pet.on = null;
      choosePose(pet);
      return;
    }
    // havada bırakılmıştı: düşmesin, merdivenle insin
    pet.on = null;
    pet.ladder = { id: null, off: 0, x: pet.x, top: pet.y, h: 0, state: "grow" };
    pet.mode = "climb";
    pet.climb = { dir: "down", phase: "wait", perch: pet.y };
    pet.pose = "sit";
  }

  function stepPinned(pet) {
    const pin = pet.pin;
    if (pin.on) {
      const wx = windowLeft(pin.on.id);
      const s = wx === null ? null : shelfAt(pin.on.id, wx + pin.on.off);
      if (s) {
        pet.x = s.wx + pin.on.off;
        pet.y = Math.max(s.y, poseHeight(pet.cat, pet.pose) + 2);
        pin.x = pet.x;
        pin.y = pet.y;
        return;
      }
      // pencere yok olduysa da olduğu yerde kalsın
    }
    pet.x = pin.x;
    pet.y = Math.max(pin.y, poseHeight(pet.cat, pet.pose) + 2);
  }

  // Bırakılan yer bir pencere kenarına ya da zemine yakınsa oraya otursun
  const SNAP = 30;
  function dropPlace(pet) {
    for (const s of shelves) {
      if (pet.x >= s.x1 && pet.x <= s.x2 && Math.abs(pet.y - s.y) < SNAP) {
        return { x: pet.x, y: s.y, on: { id: s.id, off: pet.x - s.wx } };
      }
    }
    if (pet.y > screen.ground - SNAP) return { x: pet.x, y: screen.ground, on: null };
    return { x: pet.x, y: pet.y, on: null, air: true };
  }

  // ---------------------------------------------------------------- fare
  const menu = document.getElementById("menu");
  let menuPet = null;
  let menuTimer = null;
  let press = null; // { pet, sx, sy, gx, gy, moved }
  let captured = false;

  function hitTest(x, y) {
    const order = pets.slice().sort((a, b) => b.y - a.y);
    for (const p of order) {
      const hw = halfWidth(p.cat);
      const pose = p.mode === "idle" || p.mode === "pinned" ? p.pose || "sit" : "walk";
      const top = p.y - poseHeight(p.cat, pose);
      const cx = p.mode === "climb" ? p.x - 18 * scaleOf(p.cat) : p.x;
      if (x >= cx - hw * 0.85 && x <= cx + hw * 0.85 && y >= top && y <= p.y + 4) return p;
    }
    return null;
  }
  function overMenu(x, y) {
    if (menu.hidden) return false;
    const r = menu.getBoundingClientRect();
    return x >= r.left - 6 && x <= r.right + 6 && y >= r.top - 6 && y <= r.bottom + 6;
  }

  function showMenu(pet) {
    menuPet = pet;
    document.getElementById("menuName").textContent = pet.cat.name || "";
    for (const b of menu.querySelectorAll("button"))
      b.classList.toggle("on", pet.mode === "pinned" ? b.dataset.act === pet.pose : b.dataset.act === "free");
    menu.hidden = false;
    placeMenu();
    clearTimeout(menuTimer);
    menuTimer = setTimeout(hideMenu, 6000);
  }
  function placeMenu() {
    if (!menuPet || menu.hidden) return;
    const pose = menuPet.mode === "pinned" ? menuPet.pose : "sit";
    const top = menuPet.y - poseHeight(menuPet.cat, pose) - 8;
    const w = menu.offsetWidth;
    menu.style.left = clamp(menuPet.x, w / 2 + 6, W - w / 2 - 6) + "px";
    menu.style.top = Math.max(menu.offsetHeight + 6, top) + "px";
  }
  function hideMenu() {
    menu.hidden = true;
    menuPet = null;
  }

  menu.addEventListener("mousedown", (e) => e.stopPropagation());
  menu.addEventListener("click", (e) => {
    const act = e.target.closest("button")?.dataset.act;
    if (!act || !menuPet) return;
    const pet = menuPet;
    if (act === "free") {
      if (pet.mode === "pinned") releasePet(pet);
    } else {
      pinPet(pet, act, currentPlace(pet));
    }
    hideMenu();
  });

  document.addEventListener("mousedown", (e) => {
    const pet = hitTest(e.clientX, e.clientY);
    if (!pet) {
      hideMenu();
      return;
    }
    press = { pet, sx: e.clientX, sy: e.clientY, gx: pet.x - e.clientX, gy: pet.y - e.clientY, moved: false };
  });
  document.addEventListener("mousemove", (e) => {
    if (!press) return;
    if (!press.moved && Math.hypot(e.clientX - press.sx, e.clientY - press.sy) > 4) {
      press.moved = true;
      hideMenu();
      const pet = press.pet;
      if (pet.ladder) pet.ladder.state = "shrink";
      pet.prevPin = pet.pin;
      pet.mode = "drag";
      pet.climb = null;
      document.body.className = "grabbing";
    }
    if (press.moved) {
      press.pet.x = clamp(e.clientX + press.gx, 0, W);
      press.pet.y = clamp(e.clientY + press.gy, poseHeight(press.pet.cat, "sit") + 2, screen.ground);
    }
  });
  document.addEventListener("mouseup", () => {
    if (!press) return;
    const pet = press.pet;
    if (press.moved) {
      const mode = pet.prevPin ? pet.prevPin.mode : "sit";
      pinPet(pet, mode, dropPlace(pet));
      showMenu(pet);
    } else {
      showMenu(pet);
    }
    press = null;
    document.body.className = "";
  });

  // Katman normalde tıklamaları arkaya geçirir. İmleç bir kedinin (ya da menünün)
  // üstüne gelince fareyi yakala, ayrılınca bırak.
  async function pollCursor() {
    if (!tauri) return;
    let want = !!press || !menu.hidden;
    if (!want) {
      try {
        const pos = await tauri.core.invoke("cursor");
        if (pos) want = !!hitTest(pos[0], pos[1]) || overMenu(pos[0], pos[1]);
        if (pos && !press) document.body.className = want ? "grab" : "";
      } catch (_) {}
    }
    if (want !== captured) {
      captured = want;
      try {
        await tauri.core.invoke("set_capture", { on: want });
      } catch (_) {}
    }
  }

  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    ctx.clearRect(0, 0, W, H);
    for (const pet of pets) step(pet, dt);
    for (const pet of pets) drawLadder(pet.ladder);
    const order = pets.slice().sort((a, b) => a.y - b.y || (b.cat.size || 1) - (a.cat.size || 1));
    for (const pet of order) draw(pet);
    placeMenu();
    requestAnimationFrame(frame);
  }

  window.addEventListener("resize", measure);
  Store.onChange(sync);

  measure().then(async () => {
    await pollShelves();
    setInterval(pollShelves, 250);
    setInterval(saveState, 1000);
    setInterval(pollCursor, 60);
    if (tauri && tauri.event) {
      tauri.event.listen("release-all", () => {
        for (const p of pets) if (p.mode === "pinned") releasePet(p);
      });
    }
    window.addEventListener("beforeunload", saveState);
    // Dock gizlenip gösterilirse ya da çözünürlük değişirse zemini yenile
    setInterval(async () => {
      if (!tauri) return;
      try {
        screen = await tauri.core.invoke("screen_info");
      } catch (_) {}
    }, 3000);
    sync(Store.load());
    requestAnimationFrame(frame);
  });
})();
