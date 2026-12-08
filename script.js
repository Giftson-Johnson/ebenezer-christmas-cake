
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

document.getElementById("confirm-order")
  .addEventListener("click", async function() {

    if (!currentOrder) return;

    const button = this;
    button.disabled = true;
    button.textContent = "Submitting Order...";

    try {
      // Send order to Google Sheets
      await fetch(GOOGLE_SCRIPT_URL, {
        method: "POST",
        mode: "no-cors",
        headers: {
          "Content-Type": "text/plain;charset=utf-8"
        },
        body: JSON.stringify(currentOrder)
      });

      // Keep a local backup too
      const orders = JSON.parse(
        localStorage.getItem("ebenezerOrders") || "[]"
      );

      orders.push(currentOrder);

      localStorage.setItem(
        "ebenezerOrders",
        JSON.stringify(orders)
      );

      document.getElementById("success-id").textContent =
        "Order ID: " + currentOrder.id;

      document.getElementById("checkout").classList.add("hidden");
      document.getElementById("success").classList.remove("hidden");

      cart = {};
      renderCart();
      orderForm.reset();

      currentOrder = null;
      renderAdminOrders();

      document.getElementById("success")
        .scrollIntoView({ behavior: "smooth" });

      alert(
        "Your order submission has been sent. " +
        "Please wait for confirmation from EbenEzer."
      );

    } catch (error) {
      alert("Unable to submit the order. Please try again.");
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

// Church admin order list

function renderAdminOrders() {
  const admin = document.getElementById("admin-orders");

  const orders = JSON.parse(
    localStorage.getItem("ebenezerOrders") || "[]"
  );

  if (orders.length === 0) {
    admin.innerHTML = "<p>No orders received yet.</p>";
    return;
  }

  admin.innerHTML = orders.map(order => `
    <div class="admin-order">
      <strong>${escapeHTML(order.id)}</strong>
      <p>Customer: ${escapeHTML(order.name)}</p>
      <p>Phone: ${escapeHTML(order.phone)}</p>
      <p>Address: ${escapeHTML(order.address)}</p>
      <p>Date: ${escapeHTML(order.date)}</p>
      <p>Items:</p>
      ${order.items.map(item => `
        <p>${escapeHTML(item.name)} × ${item.quantity}
        = ₹${item.subtotal}</p>
      `).join("")}
      <strong>Total: ₹${order.total}</strong>
    </div>
  `).join("");
}

// Download all orders as Excel-compatible CSV

document.getElementById("export-orders")
  .addEventListener("click", function() {

    const orders = JSON.parse(
      localStorage.getItem("ebenezerOrders") || "[]"
    );

    if (orders.length === 0) {
      alert("No orders available to download.");
      return;
    }

    const headers = [
      "Order ID", "Date", "Customer Name",
      "Address", "Phone", "Cake", "Quantity",
      "Unit Price", "Subtotal", "Order Total"
    ];

    const rows = [];

    orders.forEach(order => {
      order.items.forEach(item => {
        rows.push([
          order.id,
          order.date,
          order.name,
          order.address,
          order.phone,
          item.name,
          item.quantity,
          item.price,
          item.subtotal,
          order.total
        ]);
      });
    });

    function csvCell(value) {
      let text = String(value ?? "");

      // Prevent spreadsheet formula injection
      if (/^[=+\-@\t\r]/.test(text)) {
        text = "'" + text;
      }

      return '"' + text.replace(/"/g, '""') + '"';
    }

    const csv = [headers, ...rows]
      .map(row => row.map(csvCell).join(","))
      .join("\r\n");

    const blob = new Blob(
      ["\uFEFF" + csv],
      { type: "text/csv;charset=utf-8;" }
    );

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "EbenEzer-Christmas-Orders.csv";
    link.click();

    URL.revokeObjectURL(url);
  });

// Initial page loading

renderCakes();
renderCart();
renderAdminOrders();
