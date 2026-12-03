const mobile = window.matchMedia("(max-width: 760px)");
const menuButton = document.querySelector(".menu-toggle");
const nav = document.querySelector(".site-nav");

function setMenuOpen(open) {
  menuButton.setAttribute("aria-expanded", String(open));
  menuButton.setAttribute("aria-label", open ? "Закрыть меню" : "Открыть меню");
  nav.toggleAttribute("inert", mobile.matches && !open);
}

function updateMenu() {
  menuButton.hidden = !mobile.matches;
  setMenuOpen(false);
}

menuButton.addEventListener("click", () => {
  const open = menuButton.getAttribute("aria-expanded") === "false";
  setMenuOpen(open);
  if (open) nav.querySelector("a")?.focus({ preventScroll: true });
});
document.addEventListener("click", event => {
  if (menuButton.getAttribute("aria-expanded") === "true" && !menuButton.contains(event.target) &&
      (!nav.contains(event.target) || event.target.closest("a"))) {
    setMenuOpen(false);
  }
});
document.addEventListener("keydown", event => {
  if (event.key === "Escape" && menuButton.getAttribute("aria-expanded") === "true") {
    setMenuOpen(false);
    menuButton.focus({ preventScroll: true });
  }
});
mobile.addEventListener("change", updateMenu);
document.documentElement.classList.add("enhanced");
updateMenu();

function categoryFromQuery(parameter) {
  const slug = new URLSearchParams(window.location.search).get(parameter);
  return slug === "hangars" ? "fabric-structures" : slug;
}

const catalog = document.querySelector("[data-catalog]");
if (catalog) {
  const legacyCategory = categoryFromQuery("category");
  const categoryLink = [...catalog.querySelectorAll("[data-category]")]
    .find(link => link.dataset.category === legacyCategory);
  if (categoryLink) window.location.replace(categoryLink.href);
}

for (const slider of document.querySelectorAll("[data-slider]")) {
  const track = slider.querySelector("[data-slider-track]");
  const controls = slider.querySelector(".slider-controls");
  const previous = controls.querySelector("[data-slide-back]");
  const next = controls.querySelector("[data-slide-forward]");
  const position = slider.querySelector("[data-slide-position]");
  const cards = [...track.children];

  function updateSlider() {
    const end = track.scrollWidth - track.clientWidth;
    controls.hidden = end < 2;
    previous.setAttribute("aria-disabled", String(track.scrollLeft < 2));
    next.setAttribute("aria-disabled", String(track.scrollLeft >= end - 2));
    if (position) {
      const start = cards[0].offsetLeft;
      const middle = track.scrollLeft + track.clientWidth / 2;
      const selected = cards.findLastIndex(card => card.offsetLeft - start <= middle);
      const label = `${selected + 1} / ${cards.length}`;
      if (position.textContent !== label) position.textContent = label;
      position.hidden = controls.hidden;
    }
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
    image.alt = item.dataset.lightboxAlt || item.dataset.lightboxCaption;
    image.src = item.href;
    const multiple = items.length > 1;
    status.textContent = multiple ? `${selected + 1} / ${items.length} · ${item.dataset.lightboxCaption}` : item.dataset.lightboxCaption;
    previous.hidden = !multiple;
    next.hidden = !multiple;
    previous.setAttribute("aria-disabled", String(selected === 0));
    next.setAttribute("aria-disabled", String(selected === items.length - 1));
  }

  for (const gallery of document.querySelectorAll("[data-lightbox-gallery]")) {
    gallery.addEventListener("click", event => {
      const link = event.target.closest("[data-lightbox-caption]");
      if (!link || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

      event.preventDefault();
      opener = link;
      items = [...gallery.querySelectorAll("[data-lightbox-caption]")].filter(item => !item.closest("[hidden]"));
      show(items.indexOf(link));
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

const portfolioFilter = document.querySelector("[data-portfolio-filter]");
if (portfolioFilter) {
  const filter = portfolioFilter.querySelector("select");
  const tiles = document.querySelectorAll("[data-photo-types]");
  const count = portfolioFilter.querySelector("[role=status]");
  function filterPhotos() {
    let visible = 0;
    for (const tile of tiles) {
      tile.hidden = Boolean(filter.value) && !tile.dataset.photoTypes.split(" ").includes(filter.value);
      if (!tile.hidden) visible++;
    }
    count.textContent = "Фотографий: " + visible;
  }
  filter.addEventListener("change", filterPhotos);
  portfolioFilter.hidden = false;
  filterPhotos();
}

const quoteDialog = document.querySelector("#quote-dialog");
if (quoteDialog && typeof quoteDialog.showModal === "function") {
  let opener;
  for (const button of document.querySelectorAll("[data-open-quote]")) {
    button.addEventListener("click", event => {
      if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      opener = button;
      const form = quoteDialog.querySelector("form");
      if (form.classList.contains("is-sent")) {
        form.classList.remove("is-sent");
        form.querySelector("[data-quote-status]").textContent = "";
      }
      quoteDialog.showModal();
      (form.elements.type.value ? form.elements.dimensions : form.elements.type).focus();
    });
  }
  quoteDialog.querySelector("[data-quote-close]").addEventListener("click", () => quoteDialog.close());
  quoteDialog.addEventListener("close", () => opener?.focus({ preventScroll: true }));
}

for (const quoteForm of document.querySelectorAll("[data-quote-form]")) {
  const type = quoteForm.elements.namedItem("type");
  const phone = quoteForm.elements.namedItem("phone");
  const dimensions = quoteForm.elements.namedItem("dimensions");
  const status = quoteForm.querySelector("[data-quote-status]");
  const requestedType = categoryFromQuery("type");
  if (!type.value && requestedType && [...type.options].some(option => option.value === requestedType)) {
    type.value = requestedType;
  }
  const submit = quoteForm.querySelector('button[type="submit"]');
  submit.disabled = false;

  phone.addEventListener("input", () => phone.setCustomValidity(""));
  dimensions.addEventListener("input", () => dimensions.setCustomValidity(""));
  quoteForm.addEventListener("submit", async event => {
    event.preventDefault();
    const length = phone.value.replace(/\D/g, "").length;
    if (length < 7 || length > 15 || !/^[+\d()\s.-]+$/.test(phone.value)) {
      phone.setCustomValidity("Укажите телефон цифрами, включая код, если он нужен.");
    }
    if (!dimensions.value.trim()) dimensions.setCustomValidity("Укажите размеры здания.");
    if (!quoteForm.reportValidity()) return;

    if (submit.disabled) return;
    const label = type.selectedOptions[0].text;
    if (quoteForm.dataset.telegram) {
      const chat = new URL(quoteForm.dataset.telegram);
      chat.searchParams.set("text", ["Заявка на расчёт стоимости", "Тип объекта: " + label,
        "Размеры: " + dimensions.value.trim(), "Телефон: " + phone.value.trim()].join("\n"));
      window.location.assign(chat.href);
      return;
    }
    if (!quoteForm.hasAttribute("action")) {
      const notice = quoteForm.querySelector("[data-quote-unavailable]");
      notice.hidden = false;
      notice.focus({ preventScroll: true });
      return;
    }

    submit.disabled = true;
    status.textContent = "Отправляем заявку…";
    const data = new FormData(quoteForm);
    data.set("object", label);
    try {
      const response = await fetch(quoteForm.action, {
        method: "POST", body: data, headers: { Accept: "application/json" }, signal: AbortSignal.timeout(20000)
      });
      if (!response.ok || (await response.json()).ok !== true) throw new Error("Unconfirmed submission");
      quoteForm.reset();
      if (quoteDialog?.contains(quoteForm)) {
        quoteForm.classList.add("is-sent");
        status.textContent = "Мы свяжемся с вами в ближайшее время.";
        if (quoteDialog.open) status.focus({ preventScroll: true });
      } else {
        status.textContent = "Заявка отправлена. Мы свяжемся с вами по указанному телефону.";
      }
    } catch {
      status.textContent = "Не удалось подтвердить отправку. Попробуйте позже или свяжитесь с нами по телефону.";
    } finally {
      submit.disabled = false;
    }
  });
}
