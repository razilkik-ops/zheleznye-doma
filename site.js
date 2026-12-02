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

for (const slider of document.querySelectorAll("[data-slider]")) {
  const track = slider.querySelector("[data-slider-track]");
  const controls = slider.querySelector(".slider-controls");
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
  track.addEventListener("keydown", event => {
    if (event.target !== track || !["ArrowLeft", "ArrowRight"].includes(event.key)) return;
    event.preventDefault();
    if (event.key === "ArrowLeft") step(-1, previous);
    else step(1, next);
  });
  track.addEventListener("scroll", updateSlider, { passive: true });
  new ResizeObserver(updateSlider).observe(track);
  updateSlider();
}

const lightbox = document.querySelector("[data-lightbox]");
if (lightbox && typeof lightbox.showModal === "function") {
  const close = lightbox.querySelector("[data-lightbox-close]");
  const previous = lightbox.querySelector("[data-slide-back]");
  const next = lightbox.querySelector("[data-slide-forward]");
  const status = lightbox.querySelector("[data-lightbox-status]");
  const stage = lightbox.querySelector("[data-lightbox-stage]");
  const image = stage.querySelector(".lightbox-image");
  let items = [];
  let opener;
  let selected = 0;
  let swipe;

  function show(index) {
    const item = items[index];
    if (!item) return;

    selected = index;
    image.alt = item.dataset.lightboxCaption;
    image.src = item.href;
    status.textContent = `${selected + 1} / ${items.length} · ${image.alt}`;
    previous.setAttribute("aria-disabled", String(selected === 0));
    next.setAttribute("aria-disabled", String(selected === items.length - 1));
  }

  for (const gallery of document.querySelectorAll("[data-lightbox-gallery]")) {
    const links = [...gallery.querySelectorAll("[data-lightbox-caption]")];
    gallery.addEventListener("click", event => {
      const link = event.target.closest("[data-lightbox-caption]");
      if (!link || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

      event.preventDefault();
      opener = link;
      items = links;
      show(links.indexOf(link));
      lightbox.showModal();
    });
  }

  close.addEventListener("click", () => lightbox.close());
  lightbox.addEventListener("close", () => {
    swipe = undefined;
    image.removeAttribute("src");
    opener?.focus({ preventScroll: true });
  });
  previous.addEventListener("click", () => show(selected - 1));
  next.addEventListener("click", () => show(selected + 1));
  lightbox.addEventListener("keydown", event => {
    if (!["ArrowLeft", "ArrowRight"].includes(event.key)) return;
    event.preventDefault();
    show(selected + (event.key === "ArrowLeft" ? -1 : 1));
  });
  stage.addEventListener("pointerdown", event => {
    if (!event.isPrimary || event.pointerType !== "touch" || event.target.closest("button")) return;
    swipe = { id: event.pointerId, x: event.clientX, y: event.clientY };
    stage.setPointerCapture(event.pointerId);
  });
  stage.addEventListener("pointerup", event => {
    if (event.pointerId !== swipe?.id) return;
    const horizontal = event.clientX - swipe.x;
    const vertical = event.clientY - swipe.y;
    swipe = undefined;
    if (Math.abs(horizontal) > 45 && Math.abs(horizontal) > Math.abs(vertical)) {
      show(selected + (horizontal < 0 ? 1 : -1));
    }
  });
  stage.addEventListener("pointercancel", () => { swipe = undefined; });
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
