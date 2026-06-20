const modelData = {
  "roborock-qrevo": {
    label: "Roborock Qrevo series",
    match: "Annual Qrevo refill kit",
    meta: "Ships with 12 bags, 4 filters, 4 side brushes, and 4 mop pads.",
    copy:
      "Compatible refill path for Qrevo auto-empty docks. Choose bags only for reorders or the annual kit for a full maintenance reset.",
  },
  "roborock-s8": {
    label: "Roborock S8 Max Ultra",
    match: "S8 Max Ultra dock bag kit",
    meta: "Includes dock dust bags, filters, mop pads, side brushes, and cleaning brush.",
    copy:
      "A premium dock kit for S8 Max Ultra owners who want the full maintenance bundle in one reorder.",
  },
  "roborock-saros": {
    label: "Roborock Saros / QV35",
    match: "Saros and QV35 refill kit",
    meta: "Model-marked refill set for newer Roborock auto-empty docks.",
    copy:
      "A narrow SKU for newer Saros and QV35 searches, with compatibility checked before checkout.",
  },
  "dreame-l10s": {
    label: "Dreame L10s / L20 Ultra",
    match: "Dreame L-series annual kit",
    meta: "Dock bags, mop pads, filters, side brushes, and QR reorder card.",
    copy:
      "A refill bundle for L-series dock owners who need bags and wet-cleaning consumables on the same cadence.",
  },
  "dreame-x40": {
    label: "Dreame L40 / X40 Ultra",
    match: "Dreame X-series refill kit",
    meta: "High-use mop pads plus dock bags and brush refresh parts.",
    copy:
      "A higher-value kit focused on mop-pad turnover, dock bags, and filter replacement for X-series stations.",
  },
  "eufy-x10": {
    label: "Eufy X10 Pro Omni",
    match: "Eufy X10 Pro Omni kit",
    meta: "All-in-one refresh kit for X10 Pro Omni owners.",
    copy:
      "A focused compatibility page for X10 Pro Omni search traffic, with annual kit and bag refill paths.",
  },
};

const cadenceText = {
  "one-time": "$32.99 today. No automatic refills.",
  "every-90": "$28.04 per shipment with 15% refill-plan savings.",
  annual: "$32.99 today. Reorder reminder every 8 weeks.",
};

const cart = [];

const header = document.querySelector("[data-header]");
const modelSelect = document.querySelector("[data-model-select]");
const finder = document.querySelector("[data-finder]");
const matchTitle = document.querySelector("[data-match-title]");
const matchMeta = document.querySelector("[data-match-meta]");
const recoModel = document.querySelector("[data-reco-model]");
const recoCopy = document.querySelector("[data-reco-copy]");
const recoTitle = document.querySelector("[data-reco-title]");
const recoMeta = document.querySelector("[data-reco-meta]");
const cadenceButtons = document.querySelectorAll("[data-cadence]");
const addButtons = document.querySelectorAll("[data-add-to-cart]");
const cartDrawer = document.querySelector("[data-cart-drawer]");
const cartOpen = document.querySelector("[data-cart-open]");
const cartClose = document.querySelector("[data-cart-close]");
const cartCount = document.querySelector("[data-cart-count]");
const cartItems = document.querySelector("[data-cart-items]");
const cartTotal = document.querySelector("[data-cart-total]");
const checkoutButton = document.querySelector("[data-checkout-button]");
const waitlistDrawer = document.querySelector("[data-waitlist-drawer]");
const waitlistClose = document.querySelector("[data-waitlist-close]");
const waitlistForm = document.querySelector("[data-waitlist-form]");
const waitlistSubmit = document.querySelector("[data-waitlist-submit]");
const waitlistStatus = document.querySelector("[data-waitlist-status]");
const waitlistModel = document.querySelector("[data-waitlist-model]");
const waitlistProduct = document.querySelector("[data-waitlist-product]");
const waitlistReason = document.querySelector("[data-waitlist-reason]");
const waitlistModelKey = document.querySelector("[data-waitlist-model-key]");
const waitlistModelLabel = document.querySelector("[data-waitlist-model-label]");
const waitlistProductName = document.querySelector("[data-waitlist-product-name]");
const waitlistSku = document.querySelector("[data-waitlist-sku]");
const waitlistPageUrl = document.querySelector("[data-waitlist-page-url]");
const waitlistReferrer = document.querySelector("[data-waitlist-referrer]");
const paymentLinks = window.DockCyclePaymentLinks?.links || {};
const availabilityMap = window.DockCycleAvailability?.bySku || {};
const soldOutMessage =
  window.DockCycleAvailability?.soldOutMessage ||
  "Supplier stock and single-order shipping are being confirmed.";

function setHeaderState() {
  header.classList.toggle("is-scrolled", window.scrollY > 12);
}

function selectedModel() {
  return modelData[modelSelect.value] || modelData["roborock-qrevo"];
}

function linkForProduct(productName, modelKey = modelSelect.value) {
  return paymentLinks[productName]?.[modelKey];
}

function availabilityForLink(link) {
  if (!link?.sku) {
    return {
      available: false,
      status: "unmapped",
      reason: "Checkout is not mapped to a supplier SKU yet.",
    };
  }

  return (
    availabilityMap[link.sku] || {
      available: false,
      status: "sold_out",
      reason: soldOutMessage,
    }
  );
}

function productState(button) {
  const link = linkForProduct(button.dataset.product);
  const availability = availabilityForLink(link);

  return {
    link,
    availability,
    canCheckout: Boolean(link?.url && availability.available === true),
  };
}

function modelHasAvailableSku(modelKey = modelSelect.value) {
  return Object.values(paymentLinks).some((productLinks) => {
    const link = productLinks?.[modelKey];
    return Boolean(link?.url && availabilityForLink(link).available === true);
  });
}

function ensureStockBadge(card) {
  let badge = card.querySelector("[data-stock-badge]");

  if (!badge) {
    badge = document.createElement("span");
    badge.className = "stock-badge";
    badge.dataset.stockBadge = "";
    card.querySelector(".product-meta")?.append(badge);
  }

  return badge;
}

function syncProductAvailability() {
  addButtons.forEach((button) => {
    const card = button.closest(".product-card");
    const badge = card ? ensureStockBadge(card) : null;
    const { link, availability, canCheckout } = productState(button);

    if (!button.dataset.defaultLabel) {
      button.dataset.defaultLabel = button.textContent.trim();
    }

    card?.classList.toggle("is-sold-out", !canCheckout);
    button.disabled = false;
    button.setAttribute("aria-disabled", "false");
    button.dataset.intentMode = canCheckout ? "checkout" : "waitlist";
    button.dataset.stockReason = availability.reason || soldOutMessage;
    button.textContent = canCheckout ? button.dataset.defaultLabel : "Join waitlist";

    if (badge) {
      badge.classList.toggle("available", canCheckout);
      badge.classList.toggle("sold-out", !canCheckout);
      badge.textContent = canCheckout ? "In stock" : "Sold out";
      badge.title = canCheckout ? `${link.sku} can ship` : availability.reason || soldOutMessage;
    }
  });
}

function updateRecommendation() {
  const model = selectedModel();
  const activeCadence = document.querySelector("[data-cadence].active")?.dataset.cadence || "one-time";
  const modelIsAvailable = modelHasAvailableSku();

  matchTitle.textContent = model.match;
  matchMeta.textContent = modelIsAvailable
    ? model.meta
    : `${model.meta} Currently sold out while supplier stock is confirmed.`;
  recoModel.textContent = model.label;
  recoCopy.textContent = model.copy;
  recoTitle.textContent = model.match;
  recoMeta.textContent = modelIsAvailable
    ? cadenceText[activeCadence]
    : "Sold out while supplier stock and single-order shipping are confirmed.";
}

function renderCart() {
  cartCount.textContent = cart.length;

  if (!cart.length) {
    cartItems.innerHTML = '<p class="empty-cart">Your DockCycle cart is empty.</p>';
    cartTotal.textContent = "$0.00";
    checkoutButton.disabled = true;
    checkoutButton.removeAttribute("data-checkout-url");
    return;
  }

  const total = cart.reduce((sum, item) => sum + item.price, 0);
  const lastItem = cart[cart.length - 1];
  const checkoutReady = Boolean(lastItem.checkoutUrl && lastItem.available);
  cartTotal.textContent = `$${total.toFixed(2)}`;
  checkoutButton.disabled = !checkoutReady;
  if (checkoutReady) {
    checkoutButton.dataset.checkoutUrl = lastItem.checkoutUrl;
  } else {
    checkoutButton.removeAttribute("data-checkout-url");
  }
  cartItems.innerHTML = cart
    .map(
      (item) => `
        <div class="cart-line">
          <strong>${item.name}</strong>
          <strong>$${item.price.toFixed(2)}</strong>
          <span>${item.model}</span>
          <span>${item.sku}</span>
          <span class="cart-status">${item.available ? "Ready for checkout" : "Sold out"}</span>
        </div>
      `,
    )
    .join("");
}

function showCartMessage(message) {
  cart.length = 0;
  renderCart();
  openCart();
  cartItems.innerHTML = `<p class="empty-cart">${message}</p>`;
}

function openCart() {
  cartDrawer.setAttribute("aria-hidden", "false");
  document.body.classList.add("cart-open");
}

function closeCart() {
  cartDrawer.setAttribute("aria-hidden", "true");
  document.body.classList.remove("cart-open");
}

function openWaitlist(button, link, availability) {
  const model = selectedModel();
  waitlistModel.textContent = model.label;
  waitlistProduct.textContent = button.dataset.product;
  waitlistReason.textContent = availability.reason || soldOutMessage;
  waitlistModelKey.value = modelSelect.value;
  waitlistModelLabel.value = model.label;
  waitlistProductName.value = button.dataset.product;
  waitlistSku.value = link?.sku || "";
  waitlistPageUrl.value = window.location.href;
  waitlistReferrer.value = document.referrer || "";
  waitlistStatus.textContent = "";
  waitlistStatus.className = "waitlist-status";
  waitlistForm.reset();
  waitlistModelKey.value = modelSelect.value;
  waitlistModelLabel.value = model.label;
  waitlistProductName.value = button.dataset.product;
  waitlistSku.value = link?.sku || "";
  waitlistPageUrl.value = window.location.href;
  waitlistReferrer.value = document.referrer || "";
  waitlistDrawer.setAttribute("aria-hidden", "false");
  document.body.classList.add("waitlist-open");
}

function closeWaitlist() {
  waitlistDrawer.setAttribute("aria-hidden", "true");
  document.body.classList.remove("waitlist-open");
}

window.addEventListener("scroll", setHeaderState, { passive: true });
window.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    closeCart();
    closeWaitlist();
  }
});

modelSelect.addEventListener("change", () => {
  updateRecommendation();
  syncProductAvailability();
});

finder.addEventListener("submit", (event) => {
  event.preventDefault();
  document.querySelector("#shop").scrollIntoView({ behavior: "smooth", block: "start" });
});

cadenceButtons.forEach((button) => {
  button.addEventListener("click", () => {
    cadenceButtons.forEach((item) => item.classList.remove("active"));
    button.classList.add("active");
    updateRecommendation();
  });
});

addButtons.forEach((button) => {
  button.addEventListener("click", () => {
    const model = selectedModel();
    const { link, availability, canCheckout } = productState(button);

    if (!canCheckout) {
      openWaitlist(button, link, availability);
      return;
    }

    cart.length = 0;
    cart.push({
      name: button.dataset.product,
      price: Number(button.dataset.price),
      model: model.label,
      sku: link.sku,
      checkoutUrl: link.url,
      available: true,
    });
    renderCart();
    openCart();
  });
});

cartOpen.addEventListener("click", openCart);
cartClose.addEventListener("click", closeCart);
waitlistClose.addEventListener("click", closeWaitlist);
checkoutButton.addEventListener("click", () => {
  const url = checkoutButton.dataset.checkoutUrl;
  if (url && !checkoutButton.disabled) {
    window.location.href = url;
  }
});
cartDrawer.addEventListener("click", (event) => {
  if (event.target === cartDrawer) {
    closeCart();
  }
});
waitlistDrawer.addEventListener("click", (event) => {
  if (event.target === waitlistDrawer) {
    closeWaitlist();
  }
});

waitlistForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const payload = Object.fromEntries(new FormData(waitlistForm));

  waitlistSubmit.disabled = true;
  waitlistStatus.textContent = "Saving interest...";
  waitlistStatus.className = "waitlist-status";

  try {
    const response = await fetch("/api/waitlist", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });
    const result = await response.json();

    if (!response.ok || !result.accepted) {
      throw new Error(result.errors?.join(" ") || "Waitlist submission failed.");
    }

    waitlistStatus.textContent =
      "You're on the list. No payment was taken; this helps decide the first stock run.";
    waitlistStatus.classList.add("success");
    waitlistForm.querySelector("[name='customerEmail']").value = "";
  } catch (error) {
    waitlistStatus.textContent =
      "Could not save this yet. Please try again in a moment.";
    waitlistStatus.classList.add("error");
  } finally {
    waitlistSubmit.disabled = false;
  }
});

setHeaderState();
updateRecommendation();
syncProductAvailability();
renderCart();
