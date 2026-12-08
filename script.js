
const cakes = [
  { id: 1, name: "1 KG", weight: "1000 grams", price: 400 },
  { id: 2, name: "800 gm", weight: "800 grams", price: 320 },
  { id: 3, name: "500 gm", weight: "500 grams", price: 200 },
  { id: 4, name: "300 gm", weight: "300 grams", price: 120 }
];

let cart = {};
let currentOrder = null;

const cakeList = document.getElementById("cake-list");
const cartItems = document.getElementById("cart-items");
const totalElement = document.getElementById("total");
const orderForm = document.getElementById("order-form");

function renderCakes() {
  cakeList.innerHTML = cakes.map(cake => `
    <div class="cake-card">
      <h3>🎂 ${cake.name}</h3>
      <p>${cake.weight}</p>
      <p class="price">₹${cake.price}</p>
      <button class="add-button"
        onclick="addToCart(${cake.id})">
        + Add to Cart
      </button>
    </div>
  `).join("");
}

function addToCart(id) {
  cart[id] = (cart[id] || 0) + 1;
  renderCart();
}

function changeQuantity(id, amount) {
  cart[id] = (cart[id] || 0) + amount;

  if (cart[id] <= 0) {
    delete cart[id];
  }

  renderCart();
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

  if (selectedCakes.length === 0) {
    cartItems.innerHTML =
      '<p class="empty">Your cart is empty. Add some cakes!</p>';
  } else {
    cartItems.innerHTML = selectedCakes.map(cake => `
      <div class="cart-row">
        <div>
          <strong>${cake.name}</strong><br>
          ₹${cake.price} × ${cart[cake.id]}
          = ₹${cake.price * cart[cake.id]}
        </div>

        <div class="quantity-controls">
          <button onclick="changeQuantity(${cake.id}, -1)">−</button>
          <strong>${cart[cake.id]}</strong>
          <button onclick="changeQuantity(${cake.id}, 1)">+</button>
          <button class="remove-button"
            onclick="removeItem(${cake.id})">Remove</button>
        </div>
      </div>
    `).join("");
  }

  totalElement.textContent = "₹" + getTotal();
}

function removeItem(id) {
  delete cart[id];
  renderCart();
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
