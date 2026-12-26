const PHONE = "525518237854"; // 52 + 10 dígitos, sin + ni espacios
const STORAGE_KEY = "deli-mandarina-tray";

const viewCatalog = document.getElementById("view-catalog");
const viewTray = document.getElementById("view-tray");
const productGrid = document.getElementById("product-grid");
const cardTemplate = document.getElementById("product-card-template");
const cartCount = document.getElementById("cart-count");
const cartTotal = document.getElementById("cart-total");
const trayTotal = document.getElementById("tray-total");
const trayList = document.getElementById("tray-list");
const trayPreview = document.getElementById("tray-preview");
const trayRowTemplate = document.getElementById("tray-row-template");
const clearButton = document.getElementById("clear-tray");

const cart = new Map();
let catalog = [];
const pieces = [];

const catalogHeader = document.getElementById("catalog-header");
const editorialCol = document.getElementById("editorial-col");
const SCROLL_THRESHOLD = 10;
let lastScrollY = window.scrollY;

// [x%, y%, giro]
const SPOTS = [
  [8, 12, -12], [52, 6, 9], [30, 60, 5], [86, 38, -7],
  [66, 80, 14], [4, 88, -4], [94, 4, 11], [44, 36, -9],
  [20, 32, 16], [74, 22, -14], [96, 92, 6], [50, 94, -6],
];

function createPhoto(product) {
  const img = document.createElement("img");
  img.src = product.image;
  img.alt = product.name;
  img.className = "w-full h-full object-cover";
  return img;
}

function createProductCard(product, index) {
  const card = cardTemplate.content.cloneNode(true);

  card.querySelector('[data-field="name"]').textContent = product.name;
  card.querySelector('[data-field="number"]').textContent = `N.° ${index + 1}`;
  card.querySelector('[data-field="price"]').textContent = `$${product.price}`;
  card.querySelector("button").dataset.id = product.id;

  if (product.image) {
    const photo = card.querySelector('[data-field="photo"]');
    if (photo) {
      photo.classList.remove("p-4");
      photo.replaceChildren(createPhoto(product));
    }
  }

  return card;
}

async function loadProducts() {
  const response = await fetch("./products.json");
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const products = await response.json();
  catalog = products;

  products
    .filter((product) => product.available)
    .forEach((product, index) => {
      productGrid.append(createProductCard(product, index));
    });

  restoreTray();
}

function saveTray() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(pieces));
  } catch (error) {
    console.warn("No se pudo guardar la charola", error);
  }
}

function restoreTray() {
  let saved = [];
  try {
    saved = JSON.parse(localStorage.getItem(STORAGE_KEY)) ?? [];
  } catch (error) {
    console.warn("No se pudo leer la charola", error);
  }
  if (!Array.isArray(saved)) return;

  saved.forEach((id) => {
    const product = catalog.find((item) => item.id === id);
    if (product && product.available) {
      addToCart(id);
    }
  });
}

function addToCart(id) {
  const currentQuantity = cart.get(id) ?? 0;
  cart.set(id, currentQuantity + 1);
  pieces.push(id);
  updateSummary();
}

function removeFromCart(id) {
  const currentQuantity = cart.get(id) ?? 0;
  if (currentQuantity <= 1) {
    cart.delete(id);
  } else {
    cart.set(id, currentQuantity - 1);
  }

  const last = pieces.lastIndexOf(id);
  if (last !== -1) pieces.splice(last, 1);

  updateSummary();
}

function renderTray() {
  trayList.replaceChildren();

  cart.forEach((quantity, id) => {
    const product = catalog.find((item) => item.id === id);
    if (!product) return;

    const row = trayRowTemplate.content.cloneNode(true);
    row.querySelector('[data-field="name"]').textContent = product.name;
    row.querySelector('[data-field="quantity"]').textContent = quantity;
    row.querySelector('[data-field="subtotal"]').textContent =
      `$${product.price * quantity}`;

    row.querySelector('[data-action="remove"]').dataset.id = id;
    row.querySelector('[data-action="add"]').dataset.id = id;
    trayList.append(row);
  });
}

function renderPile() {
  trayPreview.replaceChildren();

  if (pieces.length === 0) {
    const emptyMessage = document.createElement("p");
    emptyMessage.className =
      "absolute inset-0 flex items-center justify-center";
    emptyMessage.textContent = "Tu charola está vacía";
    trayPreview.append(emptyMessage);
    return;
  }

  pieces.slice(0, SPOTS.length).forEach((id, i) => {
    const product = catalog.find((item) => item.id === id);
    if (!product) return;

    const [x, y, angle] = SPOTS[i];
    const piece = document.createElement("div");
    piece.className =
      "absolute w-24 h-24 sm:w-32 sm:h-32 rounded-full bg-[#E2E2DF] shadow-lg flex items-center justify-center text-sm";
    
    if (product.image) {
      piece.classList.add("overflow-hidden");
      piece.append(createPhoto(product));
    } else {
      piece.textContent = product.name;
    }

    piece.style.left = `${x}%`;
    piece.style.top = `${y}%`;
    piece.style.translate = `-${x}% -${y}%`; // evita que se salga
    piece.style.rotate = `${angle}deg`;
    trayPreview.append(piece);
  });
}

function updateSummary() {
  let count = 0;
  let total = 0;

  cart.forEach((quantity, id) => {
    const product = catalog.find((item) => item.id === id);
    if (!product) return;

    count += quantity;
    total += product.price * quantity;
  });

  cartCount.textContent = count;
  cartTotal.textContent = `$${total}`;
  trayTotal.textContent = `$${total}`;
  clearButton.hidden = count === 0;
  renderTray();
  renderPile();
  saveTray();
}

function buildMessage() {
  const name = document.getElementById("customer-name").value.trim();
  const notes = document.getElementById("order-notes").value.trim();
  const lines = [`Hola, soy ${name}. Quiero pedir:`, ""];
  let total = 0;

  cart.forEach((quantity, id) => {
    const product = catalog.find((item) => item.id === id);
    if (!product) return;

    const subtotal = product.price * quantity;
    lines.push(`${quantity} x ${product.name}: $${subtotal}`);
    total += subtotal;
  });

  lines.push("", `Total: $${total}`);

  if (notes) {
    lines.push(`Nota: ${notes}`);
  }

  return lines.join("\n");
}

function showTray() {
  viewCatalog.classList.replace("flex", "hidden");
  viewTray.classList.replace("hidden", "flex");
  window.scrollTo(0, 0);
}

function showCatalog() {
  viewTray.classList.replace("flex", "hidden");
  viewCatalog.classList.replace("hidden", "flex");
  window.scrollTo(0, 0);
  lastScrollY = 0;
  setHeaderVisible(true);
}

productGrid.addEventListener("click", (event) => {
  const button = event.target.closest('[data-field="add"]');
  if (!button) return;
  addToCart(button.dataset.id);
});

trayList.addEventListener("click", (event) => {
  const button = event.target.closest("button[data-action]");
  if (!button) return;

  const { action, id } = button.dataset;
  if (action === "add") {
    addToCart(id);
  } else if (action === "remove") {
    removeFromCart(id);
  }
});

clearButton.addEventListener("click", () => {
  if (!confirm("¿Vaciar tu charola?")) return;
  cart.clear();
  pieces.length = 0;
  updateSummary();
});

document.getElementById("open-tray").addEventListener("click", () => {
  history.pushState({ view: "tray" }, "");
  showTray();
});

document.getElementById("close-tray").addEventListener("click", () => {
  history.back();
});

window.addEventListener("popstate", (event) => {
  if (event.state?.view === "tray") showTray();
  else showCatalog();
});

document.getElementById("order-form").addEventListener("submit", (event) => {
  event.preventDefault();

  if (cart.size === 0) {
    alert("Tu charola está vacía. Agrega un pan primero.");
    return;
  }

  const url = `https://wa.me/${PHONE}?text=${encodeURIComponent(buildMessage())}`;
  window.open(url, "_blank");
});

renderPile();

loadProducts().catch((error) => {
  console.error(error);
  productGrid.textContent = "No pudimos cargar el pan. Recarga la página.";
});

function setHeaderVisible(visible) {
  catalogHeader.classList.toggle("-translate-y-full", !visible);
  if (editorialCol) {
    editorialCol.style.top = visible ? `${catalogHeader.offsetHeight}px` : "0px";
  }
}

window.addEventListener(
  "scroll",
  () => {
    if (viewCatalog.classList.contains("hidden")) return;

    const currentScrollY = window.scrollY;
    const maxScroll =
      document.documentElement.scrollHeight - window.innerHeight;

    // Arriba del todo o en el rebote superior (iOS): siempre visible
    if (currentScrollY <= catalogHeader.offsetHeight) {
      setHeaderVisible(true);
      lastScrollY = Math.max(0, currentScrollY);
      return;
    }

    // Ignora el rebote inferior en iOS para que no reaparezca solo al topar abajo
    if (currentScrollY > maxScroll) return;

    const delta = currentScrollY - lastScrollY;
    if (Math.abs(delta) < SCROLL_THRESHOLD) return;

    setHeaderVisible(delta < 0);
    lastScrollY = currentScrollY;
  },
  { passive: true }
);