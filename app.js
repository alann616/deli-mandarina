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

const cart = new Map();
let catalog = [];
const pieces = []; // un id por cada pan, en el orden en que cayó

// [x%, y%, giro]
const SPOTS = [
  [8, 12, -12], [52, 6, 9], [30, 60, 5], [86, 38, -7],
  [66, 80, 14], [4, 88, -4], [94, 4, 11], [44, 36, -9],
  [20, 32, 16], [74, 22, -14], [96, 92, 6], [50, 94, -6],
];

function createProductCard(product, index) {
  const card = cardTemplate.content.cloneNode(true);

  card.querySelector('[data-field="name"]').textContent = product.name;
  card.querySelector('[data-field="number"]').textContent = `N.° ${index + 1}`;
  card.querySelector('[data-field="price"]').textContent = `$${product.price}`;
  card.querySelector("button").dataset.id = product.id;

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

  pieces.slice(0, SPOTS.length).forEach((id, i) => {
    const product = catalog.find((item) => item.id === id);
    if (!product) return;

    const [x, y, angle] = SPOTS[i];
    const piece = document.createElement("div");
    piece.className =
      "absolute w-24 h-24 sm:w-32 sm:h-32 rounded-full bg-[#E2E2DF] shadow-lg flex items-center justify-center text-sm";
    piece.textContent = product.name;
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
  renderTray();
  renderPile();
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

document.getElementById("open-tray").addEventListener("click", () => {
  viewCatalog.classList.replace("flex", "hidden");
  viewTray.classList.replace("hidden", "flex");
  window.scrollTo(0, 0);
});

document.getElementById("close-tray").addEventListener("click", () => {
  viewTray.classList.replace("flex", "hidden");
  viewCatalog.classList.replace("hidden", "flex");
  window.scrollTo(0, 0);
});

document.getElementById("order-form").addEventListener("submit", (event) => {
  event.preventDefault();
});

loadProducts().catch((error) => {
  console.error(error);
  productGrid.textContent = "No pudimos cargar el pan. Recarga la página.";
});