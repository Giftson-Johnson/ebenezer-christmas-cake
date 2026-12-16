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
        "Order ID", "Date", "Customer Name", "Phone",
        "Address", "Items", "Order Total", "Received At"
      ]);
    }

    const itemsText = (data.items || []).map(function (item) {
      var line = item.name + " x " + item.quantity + " (Rs." + item.subtotal + ")";
      var packed = item.packedQty;
      if (packed === undefined || packed === null) {
        packed = item.packaging ? item.quantity : 0;
      }
      if (packed > 0) {
        line += " [" + packed + "/" + item.quantity + " packed, packaging Rs." + (item.packagingTotal || 0) + "]";
      }
      return line;
    }).join("; ");

    sheet.appendRow([
      data.id,
      data.date,
      data.name,
      String(data.phone),
      data.address || "",
      itemsText,
      data.total,
      new Date()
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
