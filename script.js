
const ART_BASKET = `<svg viewBox="0 0 100 90" role="img" aria-label="Empty basket"><g><ellipse cx="50" cy="78" rx="30" ry="5" fill="#e8d9b8" opacity="0.7"/><path d="M28 52 L34 74 Q50 82 66 74 L72 52 Z" fill="#f6ecd4" stroke="#c2a05e" stroke-width="2"/><path d="M28 56 Q50 64 72 56 M30 62 Q50 70 70 62 M33 68 Q50 75 67 68" fill="none" stroke="#c2a05e" stroke-width="1.4"/><path d="M32 52 Q32 30 50 30 Q68 30 68 52" fill="none" stroke="#c2a05e" stroke-width="2.5"/><g><path d="M66 26 l10 -5 l-2 8 l7 4 l-8 2 l-1 7 l-5 -6 l-8 3 l4 -7 z" fill="#8fae94"/><g fill="#c0392b"><circle cx="71" cy="26" r="2"/><circle cx="75" cy="29" r="2"/></g></g><g fill="#e8c96a" opacity="0.8"><circle cx="18" cy="30" r="1.6"/><circle cx="84" cy="60" r="1.6"/></g></g></svg>`;

const cakes = [
  { id: 1, name: "Family Cake (1 kg)", badge: "1000 g", price: 400, img: "FAMILYCAKE.png", fit: "contain", bg: "#f7f1e5", desc: "Rich spiced fruit & nut plum cake, slow-baked for family gatherings (serves 10–12)." },
  { id: 2, name: "Classic Cake (800 g)", badge: "800 g", price: 320, img: "Classic.png", fit: "contain", bg: "#f3efe4", desc: "Traditional homemade plum cake packed with rich dried fruits & cashews." },
  { id: 3, name: "Medium Cake (500 g)", badge: "500 g", price: 200, img: "Medium Cake.png", fit: "contain", bg: "#f4f0e4", desc: "Half-kilo plum cake with the same rich fruit & spice - perfect for gifting." },
  { id: 4, name: "Mini Cake (300 g)", badge: "300 g", price: 120, img: "image.png", fit: "contain", blend: true, desc: "A little taste of Christmas - a spiced mini cake for one or two to share." }
];

function cakeImg(cake) {
  const cls = (cake.fit === "contain" ? " fit-contain" : "") + (cake.blend ? " blend" : "");
  return `<img src="${cake.img}" alt="${escapeHTML(cake.name)}" loading="lazy"${cls ? ` class="${cls.trim()}"` : ""}>`;
}

let cart = {};
let currentOrder = null;

const cakeList = document.getElementById("cake-list");
const cartItems = document.getElementById("cart-items");
const totalElement = document.getElementById("total");
const orderForm = document.getElementById("order-form");

let firstCakeRender = true;

function renderCakes() {
  cakeList.innerHTML = cakes.map((cake, index) => {
    const qty = cart[cake.id] || 0;
    const enter = firstCakeRender
      ? ` enter" style="animation-delay:${index * 70}ms`
      : "";
    const action = qty === 0
      ? `<button class="add-button"
          onclick="addToCart(${cake.id})">
          + Add to Cart
        </button>`
      : `<div class="card-stepper">
          <button onclick="changeQuantity(${cake.id}, -1)"
            aria-label="Remove one ${escapeHTML(cake.name)}">−</button>
          <strong>${qty}</strong>
          <button onclick="changeQuantity(${cake.id}, 1)"
            aria-label="Add one more ${escapeHTML(cake.name)}">+</button>
        </div>`;
    return `
    <div class="cake-card${enter}">
      <div class="cake-media"${cake.bg ? ` style="background:${cake.bg}"` : ""}>
        <span class="weight-badge">${escapeHTML(cake.badge)}</span>
        ${cakeImg(cake)}
      </div>
      <div class="cake-body">
        <h3>${escapeHTML(cake.name)}</h3>
        <p class="price">₹${cake.price}</p>
        <p class="desc">${escapeHTML(cake.desc)}</p>
        ${action}
      </div>
    </div>
  `;
  }).join("");
  firstCakeRender = false;
}

function addToCart(id) {
  cart[id] = (cart[id] || 0) + 1;
  renderCart();
  renderCakes();
}

function changeQuantity(id, amount) {
  cart[id] = (cart[id] || 0) + amount;

  if (cart[id] <= 0) {
    delete cart[id];
  }

  renderCart();
  renderCakes();
}

function getTotal() {
  return cakes.reduce((sum, cake) => {
    return sum + cake.price * (cart[cake.id] || 0);
  }, 0);
}

function renderCart() {
  const selectedCakes = cakes.filter(
    cake => (cart[cake.id] || 0) > 0
  );
  const count = selectedCakes.reduce((sum, cake) => sum + (cart[cake.id] || 0), 0);
  const countPill = document.getElementById("cart-count");
  if (countPill) {
    countPill.textContent = count + (count === 1 ? " item" : " items");
  }
  const totalLabel = document.getElementById("total-label");
  if (totalLabel) {
    totalLabel.textContent = selectedCakes.length === 0 ? "Total:" : "Total Amount";
  }
  if (selectedCakes.length === 0) {
    cartItems.innerHTML =
      `<div class="empty-wrap">${ART_BASKET}` +
      `<p>Your cart is empty.<br>Add some cakes!</p></div>`;
  } else {
    cartItems.innerHTML = selectedCakes.map(cake => `
      <div class="cart-row">
        <div class="cart-thumb">${cakeImg(cake)}</div>
        <div class="cart-info">
          <div class="cart-top">
            <span class="cart-name">${escapeHTML(cake.name)}</span>
            <span class="cart-price">₹${cake.price}</span>
          </div>
          <div class="qty">
            <button onclick="changeQuantity(${cake.id}, -1)"
              aria-label="Remove one ${escapeHTML(cake.name)}">−</button>
            <strong>${cart[cake.id]}</strong>
            <button onclick="changeQuantity(${cake.id}, 1)"
              aria-label="Add one more ${escapeHTML(cake.name)}">+</button>
          </div>
          <div class="line-total">₹${cake.price} × ${cart[cake.id]} = ₹${cake.price * cart[cake.id]}</div>
        </div>
      </div>
    `).join("");
  }

  totalElement.textContent = "₹" + getTotal();
  const totalBox = totalElement.closest(".total");
  if (totalBox) {
    totalBox.classList.remove("pop");
    void totalBox.offsetWidth;
    totalBox.classList.add("pop");
  }
}

// Checkout

orderForm.addEventListener("submit", function(event) {
  event.preventDefault();

  if (getTotal() === 0) {
    alert("Please add at least one cake to your cart.");
    return;
  }

  const name = document.getElementById("name").value.trim();
  const address = document.getElementById("address").value.trim();
  const phone = document.getElementById("phone").value.trim();

  if (!name || !address || !phone) {
    alert("Please complete all customer details.");
    return;
  }

  currentOrder = {
    id: "EBZ-" + Date.now(),
    name: name,
    address: address,
    phone: phone,
    items: cakes
      .filter(cake => (cart[cake.id] || 0) > 0)
      .map(cake => ({
        name: cake.name,
        quantity: cart[cake.id],
        price: cake.price,
        subtotal: cake.price * cart[cake.id]
      })),
    total: getTotal(),
    date: new Date().toLocaleString("en-IN")
  };

  showCheckout();
});

function showCheckout() {
  const checkout = document.getElementById("checkout");
  const summary = document.getElementById("order-summary");

  summary.innerHTML = `
    <p><strong>Order ID:</strong> ${currentOrder.id}</p>
    <p><strong>Name:</strong> ${escapeHTML(currentOrder.name)}</p>
    <p><strong>Address:</strong> ${escapeHTML(currentOrder.address)}</p>
    <p><strong>Phone:</strong> ${escapeHTML(currentOrder.phone)}</p>
    <hr style="margin:15px 0">
    ${currentOrder.items.map(item => `
      <p>${item.name} × ${item.quantity}
      = ₹${item.subtotal}</p>
    `).join("")}
    <hr style="margin:15px 0">
    <h3>Total: ₹${currentOrder.total}</h3>
  `;

  checkout.classList.remove("hidden");
  checkout.scrollIntoView({ behavior: "smooth" });
}


const GOOGLE_SCRIPT_URL =
  "https://script.google.com/macros/s/AKfycbwxNjy6XhI84zlRn4yYVynPxDbGR2Zgsn6oktoO14h5_hZ7T30prggsMpv7FVo-j8Q/exec";

function loadLocalOrders() {
  try {
    return JSON.parse(
      localStorage.getItem("ebenezerOrders") || "[]"
    );
  } catch (error) {
    console.error("Could not read local orders:", error);
    return [];
  }
}

function saveLocalOrders(orders) {
  localStorage.setItem(
    "ebenezerOrders",
    JSON.stringify(orders)
  );
}

// NOTE: the Apps Script endpoint is requested with mode: "no-cors",
// so the response is opaque — a resolved fetch means "sent", not
// "confirmed in the sheet". We record sync status locally and retry.
async function postOrderToSheet(order) {
  const controller = new AbortController();
  const timeoutId = setTimeout(function() {
    controller.abort();
  }, 15000);

  try {
    await fetch(GOOGLE_SCRIPT_URL, {
      method: "POST",
      mode: "no-cors",
      headers: {
        "Content-Type": "text/plain;charset=utf-8"
      },
      body: JSON.stringify(order),
      keepalive: true,
      signal: controller.signal
    });
    return true;
  } finally {
    clearTimeout(timeoutId);
  }
}

async function retryUnsyncedOrders(options) {
  const silent = !options || options.silent !== false;
  const orders = loadLocalOrders();
  const pending = orders.filter(function(order) {
    return !order.synced;
  });

  if (pending.length === 0) {
    if (!silent) alert("All saved orders are already synced.");
    return true;
  }

  let failed = 0;

  for (const order of pending) {
    try {
      await postOrderToSheet(order);
      order.synced = true;
    } catch (error) {
      failed += 1;
      console.error("Retry failed for " + order.id + ":", error);
    }
  }

  saveLocalOrders(orders);

  if (failed > 0) {
    if (!silent) {
      alert(
        failed + " order(s) still not synced. " +
        "Check the script deployment, then try again."
      );
    }
    return false;
  }

  if (!silent) alert("Pending orders synced.");
  return true;
}

document.getElementById("confirm-order")
  .addEventListener("click", async function() {

    if (!currentOrder) return;

    const button = this;
    button.disabled = true;
    button.textContent = "Submitting Order...";

    // Save locally first so the order is never lost.
    const orders = loadLocalOrders();
    currentOrder.synced = false;
    orders.push(currentOrder);
    saveLocalOrders(orders);

    try {
      // Send order to Google Sheets
      await postOrderToSheet(currentOrder);
      currentOrder.synced = true;

      const saved = loadLocalOrders();
      const match = saved.find(function(order) {
        return order.id === currentOrder.id;
      });
      if (match) {
        match.synced = true;
        saveLocalOrders(saved);
      }

      document.getElementById("success-id").textContent =
        "Order ID: " + currentOrder.id;

      const syncNote = document.getElementById("success-sync-note");
      if (syncNote) {
        syncNote.textContent =
          "Sent to the church order sheet. " +
          "Please wait for confirmation from EbenEzer.";
      }

      document.getElementById("checkout").classList.add("hidden");
      document.getElementById("success").classList.remove("hidden");

      cart = {};
      renderCart();
      renderCakes();
      orderForm.reset();

      currentOrder = null;

      document.getElementById("success")
        .scrollIntoView({ behavior: "smooth" });

      alert(
        "Your order submission has been sent. " +
        "Please wait for confirmation from EbenEzer."
      );

    } catch (error) {
      console.error("Order sync failed:", error);

      const saved = loadLocalOrders();

      document.getElementById("success-id").textContent =
        "Order ID: " + currentOrder.id;

      const syncNote = document.getElementById("success-sync-note");
      if (syncNote) {
        const reason = error && error.name === "AbortError"
          ? "The request timed out."
          : "There was a network problem.";
        syncNote.textContent =
          "Saved on this device, but NOT synced to the sheet. " +
          reason + " It will be retried automatically.";
      }

      document.getElementById("checkout").classList.add("hidden");
      document.getElementById("success").classList.remove("hidden");

      cart = {};
      renderCart();
      renderCakes();
      orderForm.reset();

      currentOrder = null;

      document.getElementById("success")
        .scrollIntoView({ behavior: "smooth" });

      alert(
        "Order saved on this device, but it did NOT reach " +
        "Google Sheets (" + (error && error.message || "network error") + "). " +
        "It will be retried automatically. Saved count: " + saved.length
      );
    } finally {
      button.disabled = false;
      button.textContent = "Confirm My Order";
    }
  });

// Edit order

document.getElementById("edit-order")
  .addEventListener("click", function() {
    document.getElementById("checkout").classList.add("hidden");
    document.querySelector(".customer-section")
      .scrollIntoView({ behavior: "smooth" });
  });

// Place another order

document.getElementById("new-order")
  .addEventListener("click", function() {
    document.getElementById("success").classList.add("hidden");
    document.querySelector(".welcome")
      .scrollIntoView({ behavior: "smooth" });
  });

// Safe display of customer text

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[char]);
}

// Initial page loading

renderCakes();
renderCart();

// Existing orders saved before the sync flag existed count as unsynced,
// so try them once on load without bothering the user.
retryUnsyncedOrders({ silent: true });
