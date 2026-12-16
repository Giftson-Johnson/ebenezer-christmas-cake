
const ART_BASKET = `<svg viewBox="0 0 100 90" role="img" aria-label="Empty basket"><g><ellipse cx="50" cy="78" rx="30" ry="5" fill="#e8d9b8" opacity="0.7"/><path d="M28 52 L34 74 Q50 82 66 74 L72 52 Z" fill="#f6ecd4" stroke="#c2a05e" stroke-width="2"/><path d="M28 56 Q50 64 72 56 M30 62 Q50 70 70 62 M33 68 Q50 75 67 68" fill="none" stroke="#c2a05e" stroke-width="1.4"/><path d="M32 52 Q32 30 50 30 Q68 30 68 52" fill="none" stroke="#c2a05e" stroke-width="2.5"/><g><path d="M66 26 l10 -5 l-2 8 l7 4 l-8 2 l-1 7 l-5 -6 l-8 3 l4 -7 z" fill="#8fae94"/><g fill="#c0392b"><circle cx="71" cy="26" r="2"/><circle cx="75" cy="29" r="2"/></g></g><g fill="#e8c96a" opacity="0.8"><circle cx="18" cy="30" r="1.6"/><circle cx="84" cy="60" r="1.6"/></g></g></svg>`;

const cakes = [
  { id: 1, name: "Family Cake (1 kg)", badge: "1000 g", price: 599, img: "FAMILYCAKE.png", fit: "contain", bg: "#f7f1e5" },
  { id: 2, name: "Classic Cake (800 g)", badge: "800 g", price: 499, img: "Classic.png", fit: "contain", bg: "#f3efe4" },
  { id: 3, name: "Medium Cake (500 g)", badge: "500 g", price: 319, img: "Medium Cake.png", fit: "contain", bg: "#f4f0e4" },
  { id: 4, name: "Mini Cake (300 g)", badge: "300 g", price: 199, img: "image.png", fit: "contain", blend: true }
];

function cakeImg(cake) {
  const cls = (cake.fit === "contain" ? " fit-contain" : "") + (cake.blend ? " blend" : "");
  return `<img src="${cake.img}" alt="${escapeHTML(cake.name)}" loading="lazy"${cls ? ` class="${cls.trim()}"` : ""}>`;
}

const PACKAGING_PRICE = 30;

// cart[id] = Array<boolean>; one entry per piece, true = that piece has gift packaging.
let cart = {};
let currentOrder = null;

function getPieces(id) {
  return cart[id] || [];
}

function getQty(id) {
  return getPieces(id).length;
}

function getPackedCount(id) {
  return getPieces(id).filter(Boolean).length;
}

const cakeList = document.getElementById("cake-list");
const cartItems = document.getElementById("cart-items");
const totalElement = document.getElementById("total");
const orderForm = document.getElementById("order-form");

let firstCakeRender = true;

function renderCakes() {
  cakeList.innerHTML = cakes.map((cake, index) => {
    const pieces = getPieces(cake.id);
    const qty = pieces.length;
    const packed = pieces.filter(Boolean).length;
    const enter = firstCakeRender
      ? ` enter" style="animation-delay:${index * 70}ms`
      : "";
    const packSummary = qty === 0
      ? ""
      : `<div class="pack-summary">Packaging: ${packed}/${qty} pieces (+₹${packed * PACKAGING_PRICE})</div>
        <div class="pack-list">
          ${pieces.map((withPack, pieceIndex) => `
            <label class="pack-opt pack-piece">
              <input type="checkbox"
                ${withPack ? "checked" : ""}
                onchange="togglePiecePackaging(${cake.id}, ${pieceIndex}, this.checked)">
              <span>Piece ${pieceIndex + 1} packaging (+₹${PACKAGING_PRICE})</span>
            </label>
          `).join("")}
        </div>`;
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
        </div>
        ${packSummary}`;
    return `
    <div class="cake-card${enter}">
      <div class="cake-media"${cake.bg ? ` style="background:${cake.bg}"` : ""}>
        <span class="weight-badge">${escapeHTML(cake.badge)}</span>
        ${cakeImg(cake)}
      </div>
      <div class="cake-body">
        <h3>${escapeHTML(cake.name)}</h3>
        <p class="price">₹${cake.price}</p>
        ${action}
      </div>
    </div>
  `;
  }).join("");
  firstCakeRender = false;
}

let packModalQueue = [];
let packModalBusy = false;
let packModalCurrent = null;

function askPackagingForPiece(cake, pieceNumber) {
  return new Promise((resolve) => {
    if (!document.getElementById("pack-modal")) {
      const label = cake ? cake.name : "this cake";
      resolve(window.confirm(
        `Do you want gift packaging for "${label}" (piece ${pieceNumber})?\n+₹${PACKAGING_PRICE} for this piece.`
      ));
      return;
    }
    packModalQueue.push({ cake, pieceNumber, resolve });
    pumpPackModal();
  });
}

function pumpPackModal() {
  if (packModalBusy) return;
  const next = packModalQueue.shift();
  if (!next) return;
  packModalBusy = true;
  if (next.cake) {
    next.pieceNumber = getPieces(next.cake.id).length + 1;
  }
  packModalCurrent = next;
  const modal = document.getElementById("pack-modal");
  const cakeBox = document.getElementById("pack-modal-cake");
  const text = document.getElementById("pack-modal-text");
  const yesBtn = document.getElementById("pack-modal-yes");
  const cake = next.cake;
  if (cakeBox) {
    cakeBox.innerHTML = cake
      ? `<img src="${cake.img}" alt="">` +
        `<span>${escapeHTML(cake.name)} &bull; Piece ${next.pieceNumber}</span>`
      : `<span>Piece ${next.pieceNumber}</span>`;
  }
  if (text) {
    text.innerHTML =
      `Add gift packaging for this piece?<br><strong>+₹${PACKAGING_PRICE}</strong> per piece.`;
  }
  if (yesBtn) {
    yesBtn.innerHTML = `Yes, pack it 🎁<br><span class="pack-modal-price">+ ₹${PACKAGING_PRICE}</span>`;
  }
  if (modal) {
    modal.classList.remove("hidden");
  }
  document.body.style.overflow = "hidden";
  if (yesBtn && yesBtn.focus) {
    setTimeout(() => yesBtn.focus(), 0);
  }
}

function settlePackModal(result) {
  const modal = document.getElementById("pack-modal");
  if (modal) {
    modal.classList.add("hidden");
  }
  document.body.style.overflow = "";
  const current = packModalCurrent;
  packModalCurrent = null;
  packModalBusy = false;
  if (current) {
    current.resolve(result);
  }
  if (packModalQueue.length > 0) {
    setTimeout(pumpPackModal, 0);
  }
}

async function addToCart(id) {
  const cake = cakes.find(c => c.id === id);
  const pieces = getPieces(id);
  const withPack = await askPackagingForPiece(cake, pieces.length + 1);
  cart[id] = [...getPieces(id), withPack];
  renderCart();
  renderCakes();
}

function togglePiecePackaging(id, pieceIndex, checked) {
  const pieces = getPieces(id);
  if (pieceIndex < 0 || pieceIndex >= pieces.length) return;
  const next = [...pieces];
  next[pieceIndex] = !!checked;
  cart[id] = next;
  renderCart();
  renderCakes();
}

function togglePackaging(id, checked) {
  const pieces = getPieces(id);
  if (pieces.length === 0) return;
  cart[id] = pieces.map(() => !!checked);
  renderCart();
  renderCakes();
}

function removePiece(id, pieceIndex) {
  const pieces = getPieces(id);
  if (pieceIndex < 0 || pieceIndex >= pieces.length) return;
  const next = pieces.filter((_, i) => i !== pieceIndex);
  if (next.length === 0) {
    delete cart[id];
  } else {
    cart[id] = next;
  }
  renderCart();
  renderCakes();
}

async function changeQuantity(id, amount) {
  const pieces = getPieces(id);
  if (amount > 0) {
    const cake = cakes.find(c => c.id === id);
    for (let k = 0; k < amount; k++) {
      const withPack = await askPackagingForPiece(cake, getPieces(id).length + 1);
      cart[id] = [...getPieces(id), withPack];
    }
  } else if (amount < 0) {
    let next = [...pieces];
    for (let k = 0; k < -amount && next.length > 0; k++) {
      next.pop();
    }
    if (next.length === 0) {
      delete cart[id];
    } else {
      cart[id] = next;
    }
  }

  renderCart();
  renderCakes();
}

function getPackagingTotal() {
  return cakes.reduce((sum, cake) => {
    return sum + PACKAGING_PRICE * getPackedCount(cake.id);
  }, 0);
}

function getCakesTotal() {
  return cakes.reduce((sum, cake) => {
    return sum + cake.price * getQty(cake.id);
  }, 0);
}

function getTotal() {
  return getCakesTotal() + getPackagingTotal();
}

function getLineTotal(cake) {
  const qty = getQty(cake.id);
  const base = cake.price * qty;
  const pack = PACKAGING_PRICE * getPackedCount(cake.id);
  return base + pack;
}

function renderCart() {
  const selectedCakes = cakes.filter(
    cake => getQty(cake.id) > 0
  );
  const count = selectedCakes.reduce((sum, cake) => sum + getQty(cake.id), 0);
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
    cartItems.innerHTML = selectedCakes.map(cake => {
      const pieces = getPieces(cake.id);
      const qty = pieces.length;
      const packed = pieces.filter(Boolean).length;
      const packLine = packed > 0
        ? `<div class="line-total">+ Packaging ₹${PACKAGING_PRICE} × ${packed} = ₹${PACKAGING_PRICE * packed}</div>`
        : `<div class="line-total">No packaging selected</div>`;
      const pieceRows = pieces.map((withPack, pieceIndex) => `
        <div class="piece-row">
          <label class="pack-opt cart-pack piece-check">
            <input type="checkbox"
              ${withPack ? "checked" : ""}
              onchange="togglePiecePackaging(${cake.id}, ${pieceIndex}, this.checked)">
            <span>Piece ${pieceIndex + 1} packaging (+₹${PACKAGING_PRICE})</span>
          </label>
          <button class="piece-remove"
            onclick="removePiece(${cake.id}, ${pieceIndex})"
            aria-label="Remove piece ${pieceIndex + 1} of ${escapeHTML(cake.name)}">×</button>
        </div>
      `).join("");
      return `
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
            <strong>${qty}</strong>
            <button onclick="changeQuantity(${cake.id}, 1)"
              aria-label="Add one more ${escapeHTML(cake.name)}">+</button>
          </div>
          <div class="piece-list">
            ${pieceRows}
          </div>
          <div class="line-total">₹${cake.price} × ${qty} = ₹${cake.price * qty}</div>
          ${packLine}
          <div class="line-total line-grand">Item total: ₹${getLineTotal(cake)}</div>
        </div>
      </div>
    `;
    }).join("");
  }

  totalElement.textContent = "₹" + getTotal();
  const totalBox = totalElement.closest(".total");
  if (totalBox) {
    totalBox.classList.remove("pop");
    void totalBox.offsetWidth;
    totalBox.classList.add("pop");
  }
}

// Phone field: digits only, max 10, with live hint.
(function wirePhoneInput() {
  const phoneInput = document.getElementById("phone");
  const phoneHint = document.getElementById("phone-hint");
  if (!phoneInput) return;
  phoneInput.addEventListener("input", () => {
    const digits = phoneInput.value.replace(/\D/g, "").slice(0, 10);
    if (phoneInput.value !== digits) {
      phoneInput.value = digits;
    }
    if (phoneHint) {
      if (digits.length === 0) {
        phoneHint.textContent = "";
        phoneHint.className = "field-hint";
      } else if (digits.length < 10) {
        phoneHint.textContent = `Enter ${10 - digits.length} more digit${digits.length === 9 ? "" : "s"}.`;
        phoneHint.className = "field-hint warn";
      } else {
        phoneHint.textContent = "Valid 10-digit number ✓";
        phoneHint.className = "field-hint ok";
      }
    }
  });
})();

// Checkout

orderForm.addEventListener("submit", function(event) {
  event.preventDefault();

  if (getTotal() === 0) {
    alert("Please add at least one cake to your cart.");
    return;
  }

  const name = document.getElementById("name").value.trim();
  const phone = document.getElementById("phone").value.trim();

  if (!name || !phone) {
    alert("Please complete all customer details.");
    return;
  }

  if (!/^[0-9]{10}$/.test(phone)) {
    alert("Please enter a valid 10-digit mobile number (digits only).");
    document.getElementById("phone").focus();
    return;
  }

  currentOrder = {
    id: "EBZ-" + Date.now(),
    name: name,
    phone: phone,
    items: cakes
      .filter(cake => getQty(cake.id) > 0)
      .map(cake => ({
        name: cake.name,
        quantity: getQty(cake.id),
        packedQty: getPackedCount(cake.id),
        pieces: [...getPieces(cake.id)],
        price: cake.price,
        packaging: getPackedCount(cake.id) > 0,
        packagingRate: PACKAGING_PRICE,
        packagingTotal: PACKAGING_PRICE * getPackedCount(cake.id),
        subtotal: getLineTotal(cake)
      })),
    cakesTotal: getCakesTotal(),
    packagingTotal: getPackagingTotal(),
    total: getTotal(),
    date: new Date().toLocaleString("en-IN")
  };

  showCheckout();
});

function showCheckout() {
  const checkout = document.getElementById("checkout");
  const summary = document.getElementById("order-summary");

  const packSummary = currentOrder.packagingTotal > 0
    ? `<p>Cakes: ₹${currentOrder.cakesTotal}<br>Packaging: ₹${currentOrder.packagingTotal}</p>`
    : "";
  summary.innerHTML = `
    <p><strong>Order ID:</strong> ${currentOrder.id}</p>
    <p><strong>Name:</strong> ${escapeHTML(currentOrder.name)}</p>
    <p><strong>Phone:</strong> ${escapeHTML(currentOrder.phone)}</p>
    <hr style="margin:15px 0">
    ${currentOrder.items.map(item => {
      const packNote = (item.packedQty || 0) > 0
        ? ` <span style="color:#6f6a5e">(${(item.packedQty || 0)}/${item.quantity} packed, +₹${item.packagingTotal})</span>`
        : ` <span style="color:#6f6a5e">(no packaging)</span>`;
      return `
      <p>${escapeHTML(item.name)} × ${item.quantity}
      = ₹${item.subtotal}${packNote}</p>
    `;
    }).join("")}
    <hr style="margin:15px 0">
    ${packSummary}
    <h3>Total: ₹${currentOrder.total}</h3>
  `;

  const paidCheck = document.getElementById("paid-check");
  const txnInput = document.getElementById("txn-id");
  const txnWrap = document.getElementById("txn-wrap");
  if (paidCheck) paidCheck.checked = false;
  if (txnInput) txnInput.value = "";
  if (txnWrap) txnWrap.classList.add("hidden");

  checkout.classList.remove("hidden");
  checkout.scrollIntoView({ behavior: "smooth" });
}

function getPaymentDetails() {
  const paidCheck = document.getElementById("paid-check");
  const txnInput = document.getElementById("txn-id");
  const paid = !!(paidCheck && paidCheck.checked);
  const transactionId = paid && txnInput ? txnInput.value.trim() : "";
  return { paid, transactionId };
}

function resetPaymentBox() {
  const paidCheck = document.getElementById("paid-check");
  const txnInput = document.getElementById("txn-id");
  const txnWrap = document.getElementById("txn-wrap");
  if (paidCheck) paidCheck.checked = false;
  if (txnInput) txnInput.value = "";
  if (txnWrap) txnWrap.classList.add("hidden");
}

function showPaymentOnSuccess(payment) {
  const payNote = document.getElementById("success-pay-note");
  if (payNote) {
    payNote.textContent = payment.paid
      ? "Payment: Paid" + (payment.transactionId ? " (Txn ID: " + payment.transactionId + ")" : "")
      : "Payment: Pending (50% advance due).";
  }
}

// Copy UPI ID to clipboard.
(function wireUpiCopy() {
  const copyBtn = document.getElementById("copy-upi");
  if (!copyBtn) return;
  copyBtn.addEventListener("click", async () => {
    const upiId = document.getElementById("upi-id");
    const text = upiId ? upiId.textContent.trim() : "";
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
    } catch (error) {
      const temp = document.createElement("textarea");
      temp.value = text;
      document.body.appendChild(temp);
      temp.select();
      document.execCommand("copy");
      document.body.removeChild(temp);
    }
    const original = copyBtn.textContent;
    copyBtn.textContent = "Copied!";
    setTimeout(() => { copyBtn.textContent = original; }, 1500);
  });
})();

// Payment section wiring: show Transaction ID box only when paid is checked.
(function wirePaymentBox() {
  const paidCheck = document.getElementById("paid-check");
  const txnWrap = document.getElementById("txn-wrap");
  if (!paidCheck || !txnWrap) return;
  paidCheck.addEventListener("change", () => {
    txnWrap.classList.toggle("hidden", !paidCheck.checked);
    if (paidCheck.checked) {
      const txnInput = document.getElementById("txn-id");
      if (txnInput) txnInput.focus();
    }
  });
})();


const GOOGLE_SCRIPT_URL =
  "https://script.google.com/macros/s/AKfycbypTkPjDvBvgMtF6N2O8Ei_bxtauyiEAePu86cdGWFNqQjFeBmRhTgn7OQOw9dFFIw/exec";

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

    const payment = getPaymentDetails();
    currentOrder.paymentStatus = payment.paid ? "Paid" : "Pending";
    currentOrder.transactionId = payment.transactionId;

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

      showPaymentOnSuccess(payment);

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
      resetPaymentBox();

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

      showPaymentOnSuccess(payment);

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
      resetPaymentBox();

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

// Packaging popup wiring

(function wirePackModal() {
  const modal = document.getElementById("pack-modal");
  if (!modal) return;
  const yesBtn = document.getElementById("pack-modal-yes");
  const noBtn = document.getElementById("pack-modal-no");
  const closeBtn = document.getElementById("pack-modal-close");
  if (yesBtn) {
    yesBtn.addEventListener("click", () => settlePackModal(true));
  }
  if (noBtn) {
    noBtn.addEventListener("click", () => settlePackModal(false));
  }
  if (closeBtn) {
    closeBtn.addEventListener("click", () => settlePackModal(false));
  }
  modal.addEventListener("click", (event) => {
    if (event.target === modal) {
      settlePackModal(false);
    }
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !modal.classList.contains("hidden")) {
      settlePackModal(false);
    }
  });
})();

// Early-bird offer popup on page load

function showOfferModal() {
  const modal = document.getElementById("offer-modal");
  if (!modal) return;
  modal.classList.remove("hidden");
  document.body.style.overflow = "hidden";
  const orderBtn = document.getElementById("offer-modal-order");
  if (orderBtn && orderBtn.focus) {
    setTimeout(() => orderBtn.focus(), 0);
  }
}

function hideOfferModal() {
  const modal = document.getElementById("offer-modal");
  if (!modal) return;
  modal.classList.add("hidden");
  document.body.style.overflow = "";
}

(function wireOfferModal() {
  const modal = document.getElementById("offer-modal");
  if (!modal) return;
  const closeBtn = document.getElementById("offer-modal-close");
  const orderBtn = document.getElementById("offer-modal-order");
  if (closeBtn) {
    closeBtn.addEventListener("click", hideOfferModal);
  }
  if (orderBtn) {
    orderBtn.addEventListener("click", () => {
      hideOfferModal();
      const cakesSection = document.querySelector(".cakes-section");
      if (cakesSection && cakesSection.scrollIntoView) {
        cakesSection.scrollIntoView({ behavior: "smooth" });
      }
    });
  }
  modal.addEventListener("click", (event) => {
    if (event.target === modal) {
      hideOfferModal();
    }
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !modal.classList.contains("hidden")) {
      hideOfferModal();
    }
  });
})();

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

// Early-bird offer popup shortly after the page opens.
setTimeout(showOfferModal, 600);

// Existing orders saved before the sync flag existed count as unsynced,
// so try them once on load without bothering the user.
retryUnsyncedOrders({ silent: true });
