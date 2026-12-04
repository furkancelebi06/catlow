// Catlow — kedilerin kaydı. Atölye ve masaüstü katmanı aynı kaydı paylaşır;
// biri değiştirdiğinde diğeri "storage" olayıyla haberdar olur.
(function (root) {
  const KEY = "catlow.cats.v1";

  function load() {
    try {
      const list = JSON.parse(localStorage.getItem(KEY) || "null");
      if (Array.isArray(list) && list.length) return list;
    } catch (_) {}
    const first = [root.CatlowBreeds.fromBreed("sarman", { name: "Tarçın" })];
    save(first);
    return first;
  }

  function save(list) {
    localStorage.setItem(KEY, JSON.stringify(list));
  }

  function onChange(fn) {
    root.addEventListener("storage", (e) => {
      if (e.key === KEY) fn(load());
    });
  }

  root.CatlowStore = { load, save, onChange, KEY };
})(window);
