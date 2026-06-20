const form = document.querySelector("[data-withdrawal-form]");
const detailsStep = document.querySelector('[data-withdrawal-step="details"]');
const confirmStep = document.querySelector('[data-withdrawal-step="confirm"]');
const review = document.querySelector("[data-withdrawal-review]");
const backButton = document.querySelector("[data-withdrawal-back]");
const confirmButton = document.querySelector("[data-withdrawal-confirm]");
const result = document.querySelector("[data-withdrawal-result]");
const acknowledgedInput = form.querySelector('input[name="acknowledged"]');

let pendingRequest = null;

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (character) => {
    const entities = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };
    return entities[character];
  });
}

function formPayload() {
  const data = new FormData(form);
  return {
    customerName: String(data.get("customerName") || "").trim(),
    customerEmail: String(data.get("customerEmail") || "").trim(),
    orderReference: String(data.get("orderReference") || "").trim(),
    productDetails: String(data.get("productDetails") || "").trim(),
    reason: String(data.get("reason") || "").trim(),
    acknowledged: data.get("acknowledged") === "on",
  };
}

function renderReview(payload) {
  const rows = [
    ["Name", payload.customerName],
    ["Email", payload.customerEmail],
    ["Order reference", payload.orderReference],
    ["Product details", payload.productDetails],
  ];

  if (payload.reason) rows.push(["Optional note", payload.reason]);

  review.innerHTML = rows
    .map(
      ([label, value]) =>
        `<div><dt>${escapeHtml(label)}</dt><dd>${escapeHtml(value)}</dd></div>`,
    )
    .join("");
}

function showDetailsStep() {
  acknowledgedInput.disabled = true;
  detailsStep.hidden = false;
  confirmStep.hidden = true;
}

function showConfirmStep() {
  pendingRequest = formPayload();
  renderReview(pendingRequest);
  acknowledgedInput.disabled = false;
  detailsStep.hidden = true;
  confirmStep.hidden = false;
}

function downloadConfirmation(confirmation) {
  const lines = [
    "DockCycle withdrawal confirmation",
    `Confirmation ID: ${confirmation.withdrawalId}`,
    `Received: ${confirmation.receivedAt}`,
    `Name: ${confirmation.customerName}`,
    `Email: ${confirmation.customerEmail}`,
    `Order reference: ${confirmation.orderReference}`,
    `Product details: ${confirmation.productDetails}`,
    confirmation.reason ? `Note: ${confirmation.reason}` : "",
    "",
    confirmation.message,
  ].filter(Boolean);
  const blob = new Blob([lines.join("\n")], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `${confirmation.withdrawalId}-dockcycle-withdrawal.txt`;
  link.click();
  URL.revokeObjectURL(url);
}

function renderResult(payload) {
  const delivery = payload.confirmationDelivery || {};
  result.hidden = false;
  form.hidden = true;
  result.innerHTML = `
    <h2>Withdrawal request received</h2>
    <p>Your confirmation ID is <strong>${escapeHtml(payload.confirmation.withdrawalId)}</strong>.</p>
    <p>${escapeHtml(payload.confirmation.message)}</p>
    ${
      delivery.sent
        ? "<p>A confirmation has also been sent through the confirmation channel.</p>"
        : "<p>Please download this confirmation for your records. Email confirmation is not connected yet.</p>"
    }
    <button class="button primary" type="button" data-download-confirmation>
      Download confirmation
    </button>
  `;
  result.querySelector("[data-download-confirmation]").addEventListener("click", () => {
    downloadConfirmation(payload.confirmation);
  });
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  if (form.checkValidity()) {
    showConfirmStep();
  }
});

backButton.addEventListener("click", showDetailsStep);

confirmButton.addEventListener("click", async () => {
  if (!acknowledgedInput.checked) {
    acknowledgedInput.reportValidity();
    return;
  }

  confirmButton.disabled = true;
  confirmButton.textContent = "Submitting...";

  const response = await fetch("/api/withdrawal", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...pendingRequest, acknowledged: true }),
  });
  const payload = await response.json();

  if (!response.ok) {
    confirmButton.disabled = false;
    confirmButton.textContent = "Confirm withdrawal";
    result.hidden = false;
    result.innerHTML = `
      <h2>Something needs attention</h2>
      <p>${escapeHtml(
        (payload.errors || ["The withdrawal request could not be submitted."]).join(" "),
      )}</p>
    `;
    return;
  }

  renderResult(payload);
});

showDetailsStep();
