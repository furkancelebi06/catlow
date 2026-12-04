// Catlow — Kedi Atölyesi: kedi ekle, cins seç, her şeyi kişiselleştir.
(function () {
  const B = window.CatlowBreeds;
  const Art = window.CatlowCartoon;
  const Store = window.CatlowStore;
  const $ = (id) => document.getElementById(id);

  const CHAR_NOTES = {
    uykucu: "Günün çoğunu pencerelerin üstünde kıvrılıp uyuyarak geçirir.",
    merakli: "Pencereden pencereye atlar, klasörlerin üstüne çıkıp etrafı inceler.",
    enerjik: "Durmadan koşturur, ekranın altında tur atar, nadiren uyur.",
    sakin: "Bir yere oturup etrafı izler, arada bir gerinir ve yer değiştirir.",
  };
  const PIN_MODES = { free: "🐾 Serbest", sit: "🐱 Oturuyor", sleep: "😴 Uyuyor" };
  // Görünümü belirleyen alanlar; bunlar değişince kedi "özel" olur
  const LOOK = ["base", "light", "pattern", "pattern2", "eyeL", "eyeR", "coat", "ears", "fur", "chonk", "size"];

  let cats = Store.load();
  let current = cats[0].id;
  let pose = "auto";

  const cat = () => cats.find((c) => c.id === current) || cats[0];

  function commit() {
    Store.save(cats);
    renderList();
    renderHeader();
  }

  // ---------- küçük resimler ----------
  function thumb(canvas, c, opts) {
    const dpr = window.devicePixelRatio || 1;
    const w = canvas.clientWidth || +canvas.getAttribute("width");
    const h = canvas.clientHeight || +canvas.getAttribute("height");
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    const ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    const sz = (opts && opts.size) || w * 0.95;
    Art.draw(ctx, { pose: "sit", t: 1, x: w / 2, y: h - 3, size: sz / (c.size || 1), cat: c });
  }

  // ---------- sol liste ----------
  function renderList() {
    const ul = $("catList");
    ul.innerHTML = "";
    for (const c of cats) {
      const li = document.createElement("li");
      li.className = c.id === current ? "on" : "";
      const cv = document.createElement("canvas");
      li.appendChild(cv);
      const txt = document.createElement("div");
      txt.innerHTML = `<div class="n"></div><div class="b"></div>`;
      txt.querySelector(".n").textContent = c.name || "İsimsiz";
      txt.querySelector(".b").textContent = breedLabel(c);
      li.appendChild(txt);
      li.onclick = () => {
        if (delArmed) disarmDelete();
        current = c.id;
        renderAll();
      };
      ul.appendChild(li);
      thumb(cv, c, { size: 52 });
    }
    $("delCat").disabled = cats.length < 2;
    $("delCat").title = cats.length < 2 ? "En az bir kedi kalmalı" : "";
  }

  function breedLabel(c) {
    const b = B.BREEDS[c.breed];
    if (!b) return "Özel kedi";
    return c.custom ? b.label + " · özel" : b.label;
  }

  function renderHeader() {
    const c = cat();
    if (document.activeElement !== $("name")) $("name").value = c.name;
    $("breedLine").textContent = breedLabel(c) + " · " + B.CHARACTERS[c.character];
  }

  // ---------- sağ panel ----------
  function seg(id, options, key, onPick) {
    const el = $(id);
    el.innerHTML = "";
    for (const [k, label] of Object.entries(options)) {
      const b = document.createElement("button");
      b.textContent = label;
      b.className = cat()[key] === k ? "on" : "";
      b.onclick = () => {
        update({ [key]: k });
        onPick && onPick(k);
      };
      el.appendChild(b);
    }
  }

  function renderBreeds() {
    const grid = $("breeds");
    grid.innerHTML = "";
    for (const [k, b] of Object.entries(B.BREEDS)) {
      const btn = document.createElement("button");
      btn.className = cat().breed === k && !cat().custom ? "on" : "";
      const cv = document.createElement("canvas");
      btn.appendChild(cv);
      btn.appendChild(document.createTextNode(b.label));
      btn.onclick = () => {
        const c = cat();
        const fresh = B.fromBreed(k);
        for (const f of LOOK) c[f] = fresh[f];
        c.breed = k;
        c.custom = false;
        commit();
        renderPanel();
      };
      grid.appendChild(btn);
      thumb(cv, Object.assign({}, b, { breed: k }), { size: 50 });
    }
  }

  function renderPanel() {
    const c = cat();
    renderBreeds();
    seg("coat", B.COATS, "coat", renderPanel);
    seg("ears", B.EARS, "ears");
    seg("fur", B.FURS, "fur");
    seg("character", B.CHARACTERS, "character", renderPanel);
    renderPin();
    for (const f of ["base", "light", "pattern", "pattern2", "eyeL", "eyeR"]) $(f).value = c[f];
    $("eyeSame").checked = c.eyeL === c.eyeR;
    $("chonk").value = c.chonk;
    $("size").value = c.size;
    $("patternWrap").classList.toggle("hidden", c.coat === "solid");
    $("pattern2Wrap").classList.toggle("hidden", !(c.coat === "calico" || c.coat === "van"));
    $("patternWrap").querySelector("span").textContent = { point: "Uç rengi", tuxedo: "Desen", van: "Lekeler" }[c.coat] || "Desen";
    $("charNote").textContent = CHAR_NOTES[c.character];
  }

  // Kedi masaüstünde serbest mi dolaşsın, yoksa olduğu yerde otursun / uyusun?
  function renderPin() {
    const c = cat();
    const now = c.pin ? c.pin.mode : "free";
    const el = $("pin");
    el.innerHTML = "";
    for (const [k, label] of Object.entries(PIN_MODES)) {
      const b = document.createElement("button");
      b.textContent = label;
      b.className = k === now ? "on" : "";
      b.onclick = () => {
        const c = cat();
        if (k === "free") delete c.pin;
        else c.pin = c.pin ? Object.assign({}, c.pin, { mode: k }) : { mode: k };
        commit();
        renderPin();
      };
      el.appendChild(b);
    }
    $("pinNote").textContent =
      now === "free"
        ? "Kendi kafasına göre geziyor. Masaüstünde kediyi sürükleyip istediğin yere bırakabilirsin; kediye tıklayınca da bu seçenekler çıkar."
        : `${c.name || "Kedi"} olduğu yerde ${now === "sit" ? "oturuyor" : "uyuyor"}. "Serbest" diyene kadar orada kalacak.`;
  }

  function update(patch) {
    const c = cat();
    Object.assign(c, patch);
    if (Object.keys(patch).some((k) => LOOK.includes(k))) c.custom = true;
    commit();
    for (const btn of $("breeds").children) btn.classList.remove("on");
    for (const id of ["coat", "ears", "fur", "character"]) {
      const opts = { coat: B.COATS, ears: B.EARS, fur: B.FURS, character: B.CHARACTERS }[id];
      [...$(id).children].forEach((b, i) => b.classList.toggle("on", Object.keys(opts)[i] === c[id]));
    }
  }

  function renderAll() {
    renderList();
    renderHeader();
    renderPanel();
  }

  // ---------- olaylar ----------
  $("name").addEventListener("input", (e) => {
    cat().name = e.target.value;
    Store.save(cats);
    renderList();
  });
  $("name").addEventListener("blur", renderHeader);

  for (const f of ["base", "light", "pattern", "pattern2"]) $(f).addEventListener("input", (e) => update({ [f]: e.target.value }));
  $("eyeL").addEventListener("input", (e) => update($("eyeSame").checked ? { eyeL: e.target.value, eyeR: e.target.value } : { eyeL: e.target.value }));
  $("eyeR").addEventListener("input", (e) => update($("eyeSame").checked ? { eyeL: e.target.value, eyeR: e.target.value } : { eyeR: e.target.value }));
  $("eyeSame").addEventListener("change", (e) => {
    if (e.target.checked) update({ eyeR: cat().eyeL });
    renderPanel();
  });
  $("chonk").addEventListener("input", (e) => update({ chonk: +e.target.value }));
  $("size").addEventListener("input", (e) => update({ size: +e.target.value }));

  $("addCat").onclick = () => {
    const c = B.fromBreed("tekir");
    cats.push(c);
    current = c.id;
    commit();
    renderPanel();
    $("name").focus();
    $("name").select();
  };
  $("randCat").onclick = () => {
    const c = B.randomCat();
    cats.push(c);
    current = c.id;
    commit();
    renderPanel();
  };
  // Uygulama içinde tarayıcı onay penceresi (confirm) çalışmıyor: iki adımlı onay.
  let delArmed = null;
  function disarmDelete() {
    clearTimeout(delArmed);
    delArmed = null;
    $("delCat").textContent = "Bu kediyi sil";
    $("delCat").classList.remove("armed");
  }
  $("delCat").onclick = () => {
    if (cats.length < 2) return;
    if (!delArmed) {
      $("delCat").textContent = `${cat().name || "Bu kedi"} silinsin mi? Tekrar tıkla`;
      $("delCat").classList.add("armed");
      delArmed = setTimeout(disarmDelete, 4000);
      return;
    }
    disarmDelete();
    cats = cats.filter((c) => c.id !== current);
    current = cats[0].id;
    commit();
    renderPanel();
  };
  for (const b of $("poseTabs").children)
    b.onclick = () => {
      pose = b.dataset.pose;
      [...$("poseTabs").children].forEach((x) => x.classList.toggle("on", x === b));
    };

  Store.onChange((list) => {
    cats = list;
    if (!cats.find((c) => c.id === current)) current = cats[0].id;
    renderAll();
  });

  // ---------- canlı sahne ----------
  const stage = $("stage");
  const sctx = stage.getContext("2d");
  let W = 0, H = 0;
  function fit() {
    const dpr = window.devicePixelRatio || 1;
    W = stage.clientWidth;
    H = stage.clientHeight;
    stage.width = W * dpr;
    stage.height = H * dpr;
    sctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  new ResizeObserver(fit).observe(stage);

  const walker = { x: 0.5, dir: 1 };
  const t0 = performance.now();
  let last = t0;

  function autoPose(t) {
    const cycle = t % 18;
    if (cycle < 7) return "walk";
    if (cycle < 11) return "sit";
    return "sleep";
  }

  function frame(now) {
    const t = (now - t0) / 1000;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (!W) fit();
    sctx.clearRect(0, 0, W, H);

    const floor = H * 0.74;
    const g = sctx.createLinearGradient(0, floor, 0, H);
    g.addColorStop(0, "#f1e9de");
    g.addColorStop(1, "#fbf8f3");
    sctx.fillStyle = g;
    sctx.fillRect(0, floor, W, H - floor);
    sctx.fillStyle = "#e5dacb";
    sctx.fillRect(0, floor, W, 2);

    const p = pose === "auto" ? autoPose(t) : pose;
    const c = cat();
    const size = Math.min(W * 0.42, H * 0.62, 300);
    if (p === "walk") {
      walker.x += walker.dir * dt * 0.09;
      if (walker.x > 0.75) walker.dir = -1;
      if (walker.x < 0.25) walker.dir = 1;
    }
    const x = p === "walk" ? W * walker.x : W / 2;
    sctx.fillStyle = "rgba(90,60,30,.10)";
    sctx.beginPath();
    sctx.ellipse(x, floor + 2, size * 0.42 * (c.size || 1), 7, 0, 0, Math.PI * 2);
    sctx.fill();
    Art.draw(sctx, { pose: p, t, x, y: floor + 1, size, cat: c, flip: p === "walk" && walker.dir < 0 });
    requestAnimationFrame(frame);
  }

  renderAll();
  requestAnimationFrame(frame);
})();
