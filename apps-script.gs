// EbenEzer Christmas Cake — Google Apps Script backend.
// Paste this entire file into Extensions > Apps Script (Code.gs),
// then Deploy > New deployment > Web app (Execute as: Me, Who has access: Anyone).

const SHEET_ID = "PASTE_YOUR_SPREADSHEET_ID_HERE"; // from the sheet URL between /d/ and /edit
const SHEET_NAME = "Orders";

function doGet() {
  return ContentService.createTextOutput(
    "EbenEzer order endpoint is running. Use POST to submit orders."
  ).setMimeType(ContentService.MimeType.TEXT);
}

// Returns 0-3 for the 1 KG / 800 gm / 500 gm / 300 gm columns, or -1.
function weightColumnIndex(name) {
  var n = String(name || "");
  if (/1\s*kg/i.test(n)) return 0;
  if (/800\s*g/i.test(n)) return 1;
  if (/500\s*g/i.test(n)) return 2;
  if (/300\s*g/i.test(n)) return 3;
  return -1;
}

function doPost(e) {
  try {
    if (!e || !e.postData || !e.postData.contents) {
      throw new Error("Empty request body. Send JSON with Content-Type: text/plain.");
    }

    const data = JSON.parse(e.postData.contents);

    if (!data || !data.id || !data.name || !data.phone || !data.items) {
      throw new Error("Missing fields. Got keys: " + Object.keys(data || {}).join(", "));
    }

    const ss = SpreadsheetApp.openById(SHEET_ID);
    let sheet = ss.getSheetByName(SHEET_NAME);
    if (!sheet) {
      sheet = ss.insertSheet(SHEET_NAME);
    }

    if (sheet.getLastRow() === 0) {
      sheet.appendRow([
        "Order ID", "Date", "Customer Name", "Phone", "Address",
        "1 KG", "800 gm", "500 gm", "300 gm",
        "Total Cakes", "Total Amount",
        "Packaging", "Packaging (Rs)",
        "Payment Status", "Transaction ID"
      ]);
    }

    // Map each item to its weight column: 1 KG, 800 gm, 500 gm, 300 gm.
    var weights = [0, 0, 0, 0];
    var packedWeights = [0, 0, 0, 0];
    var weightLabels = ["1KG", "800gm", "500gm", "300gm"];
    var totalQty = 0;
    (data.items || []).forEach(function (item) {
      var qty = Number(item.quantity) || 0;
      totalQty += qty;
      var idx = weightColumnIndex(item.name);
      if (idx < 0) {
        // Fallback by unit price in case a cake is renamed.
        if (item.price === 599) idx = 0;
        else if (item.price === 499) idx = 1;
        else if (item.price === 319) idx = 2;
        else if (item.price === 199) idx = 3;
      }
      if (idx >= 0) {
        weights[idx] += qty;
        packedWeights[idx] += Number(item.packedQty) || 0;
      }
    });

    // Per-weight packaging summary, e.g. "1KG 1/2; 300gm 1/1".
    var packParts = [];
    for (var w = 0; w < 4; w++) {
      if (weights[w] > 0 && packedWeights[w] > 0) {
        packParts.push(weightLabels[w] + " " + packedWeights[w] + "/" + weights[w]);
      }
    }
    var packTotal = Number(data.packagingTotal) || 0;

    // Label the extra columns on sheets created before they existed.
    if (!sheet.getRange(1, 12).getValue()) {
      sheet.getRange(1, 12).setValue("Packaging");
    }
    if (!sheet.getRange(1, 13).getValue()) {
      sheet.getRange(1, 13).setValue("Packaging (Rs)");
    }
    if (!sheet.getRange(1, 14).getValue()) {
      sheet.getRange(1, 14).setValue("Payment Status");
    }
    if (!sheet.getRange(1, 15).getValue()) {
      sheet.getRange(1, 15).setValue("Transaction ID");
    }

    sheet.appendRow([
      data.id,
      data.date,
      data.name,
      String(data.phone),
      data.address || "",
      weights[0] || "",
      weights[1] || "",
      weights[2] || "",
      weights[3] || "",
      totalQty,
      data.total,
      packParts.join("; "),
      packTotal || "",
      data.paymentStatus || "Pending",
      data.transactionId || ""
    ]);

    return ContentService.createTextOutput(
      JSON.stringify({ ok: true, id: data.id })
    ).setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    // Log so failures are visible in Apps Script > Executions.
    console.error("doPost failed: " + err);
    return ContentService.createTextOutput(
      JSON.stringify({ ok: false, error: String(err && err.message || err) })
    ).setMimeType(ContentService.MimeType.JSON);
  }
}
