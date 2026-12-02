const mobile = window.matchMedia("(max-width: 760px)");
const menuButton = document.querySelector(".menu-toggle");
const nav = document.querySelector(".site-nav");

function closeMenu() {
  menuButton.setAttribute("aria-expanded", "false");
  nav.classList.remove("is-open");
}

function updateMenu() {
  menuButton.hidden = !mobile.matches;
  closeMenu();
}

menuButton.addEventListener("click", () => {
  if (menuButton.getAttribute("aria-expanded") === "true") {
    closeMenu();
    return;
  }
  menuButton.setAttribute("aria-expanded", "true");
  nav.classList.add("is-open");
  nav.querySelector("a")?.focus();
});
nav.addEventListener("click", event => {
  if (event.target.closest("a")) closeMenu();
});
document.addEventListener("keydown", event => {
  if (event.key === "Escape" && nav.classList.contains("is-open")) {
    closeMenu();
    menuButton.focus();
  }
});
mobile.addEventListener("change", updateMenu);
document.documentElement.classList.add("enhanced");
updateMenu();

const catalog = document.querySelector(".catalog-full[data-catalog]");
if (catalog) {
  const filters = catalog.querySelector(".filters");
  const buttons = [...catalog.querySelectorAll("[data-filter]")];
  const cards = [...catalog.querySelectorAll("[data-category]")];
  const grid = catalog.querySelector("[data-catalog-grid]");
  const status = catalog.querySelector("[data-filter-status]");
  const available = new Set(buttons.map(button => button.dataset.filter));

  function applyFilter(value) {
    const selected = available.has(value) ? value : "all";
    buttons.forEach(button => {
      button.setAttribute("aria-pressed", String(button.dataset.filter === selected));
    });
    let count = 0;
    cards.forEach(card => {
      card.hidden = selected !== "all" && card.dataset.category !== selected;
      if (!card.hidden) count += 1;
    });
    if (grid.hasAttribute("tabindex")) grid.scrollLeft = 0;
    catalog.dataset.selected = selected;
    status.textContent = `Показано категорий: ${count}`;
  }

  function restoreFilter() {
    const value = new URLSearchParams(window.location.search).get("category");
    applyFilter(value);
    const selected = buttons.find(button => button.getAttribute("aria-pressed") === "true");
    selected.scrollIntoView({ block: "nearest", inline: "nearest", behavior: "instant", container: "nearest" });
  }

  const start = new URLSearchParams(window.location.search).get("category");
  applyFilter(start);
  filters.hidden = false;
  filters.addEventListener("click", event => {
    const button = event.target.closest("[data-filter]");
    if (!button || button.dataset.filter === catalog.dataset.selected) return;
    const value = button.dataset.filter;
    const url = new URL(window.location.href);
    if (value === "all") url.searchParams.delete("category");
    else url.searchParams.set("category", value);
    window.history.pushState({}, "", url);
    applyFilter(value);
  });
  window.addEventListener("popstate", restoreFilter);
}

const documentSlider = document.querySelector("[data-document-slider]");
if (documentSlider) {
  const track = documentSlider.querySelector(".document-track");
  const controls = documentSlider.querySelector(".document-slider-controls");
  const previous = controls.querySelector("[data-slide-back]");
  const next = controls.querySelector("[data-slide-forward]");
  const cards = [...track.children];

  function updateSlider() {
    const end = track.scrollWidth - track.clientWidth;
    controls.hidden = end < 2;
    previous.setAttribute("aria-disabled", String(track.scrollLeft < 2));
    next.setAttribute("aria-disabled", String(track.scrollLeft >= end - 2));
  }

  function step(direction, button) {
    if (button.getAttribute("aria-disabled") === "true") return;
    const start = cards[0].offsetLeft;
    const current = track.scrollLeft;
    const positions = cards.map(card => card.offsetLeft - start);
    const target = direction > 0
      ? positions.find(position => position > current + 2)
      : positions.findLast(position => position < current - 2);
    track.scrollTo({ left: target ?? (direction > 0 ? track.scrollWidth : 0) });
  }

  previous.addEventListener("click", () => step(-1, previous));
  next.addEventListener("click", () => step(1, next));
  track.addEventListener("scroll", updateSlider, { passive: true });
  new ResizeObserver(updateSlider).observe(track);
  updateSlider();
}

const quoteForm = document.querySelector("[data-quote-form]");
if (quoteForm) {
  const type = quoteForm.elements.namedItem("type");
  const phone = quoteForm.elements.namedItem("phone");
  const dimensions = quoteForm.elements.namedItem("dimensions");
  const status = quoteForm.querySelector("[data-quote-status]");
  const requestedType = new URLSearchParams(window.location.search).get("type");
  if (requestedType && [...type.options].some(option => option.value === requestedType)) {
    type.value = requestedType;
  }
  quoteForm.querySelector('button[type="submit"]').disabled = false;

  phone.addEventListener("input", () => phone.setCustomValidity(""));
  dimensions.addEventListener("input", () => dimensions.setCustomValidity(""));
  quoteForm.addEventListener("submit", event => {
    event.preventDefault();
    const length = phone.value.replace(/\D/g, "").length;
    if (length < 7 || length > 15 || !/^[+\d()\s.-]+$/.test(phone.value)) {
      phone.setCustomValidity("Укажите телефон цифрами, включая код, если он нужен.");
    }
    if (!dimensions.value.trim()) dimensions.setCustomValidity("Укажите размеры здания.");
    if (!quoteForm.reportValidity()) return;

    const contents = [
      "Металлоконструкции. Черновик заявки на расчёт",
      "Тип объекта: " + type.selectedOptions[0].text,
      "Размеры: " + dimensions.value.trim(),
      "Телефон: " + phone.value.trim()
    ].join("\n");
    const url = URL.createObjectURL(new Blob([contents], { type: "text/plain;charset=utf-8" }));
    const download = document.createElement("a");
    download.href = url;
    download.download = "zayavka-metallokonstruktsii.txt";
    document.body.append(download);
    download.click();
    download.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    status.textContent = "Черновик готов.";
  });
}
