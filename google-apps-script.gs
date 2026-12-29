/**
 * Saves Cemento form entries to this Google Sheet and photos to Google Drive.
 * Paste into the Sheet's Extensions > Apps Script. Run setup(), then deploy
 * as a web app (Execute as: Me, Who has access: Anyone). After changing this
 * file, run setup() again and publish a new version of the same deployment.
 */
const HEADERS = [
  "Submitted at",
  "Address",
  "Chowkidar name",
  "Chowkidar phone",
  "Thekedar name",
  "Thekedar phone",
  "Owner name",
  "Owner phone",
  "Main contact",
  "Thekedar work type",
  "Photo links",
];

function setup() {
  const spreadsheet = SpreadsheetApp.getActiveSpreadsheet();
  const properties = PropertiesService.getScriptProperties();
  const secret =
    properties.getProperty("SECRET") || Utilities.getUuid() + Utilities.getUuid();
  // Touching Drive here makes Google ask for that permission now.
  DriveApp.getRootFolder();

  const sheet =
    spreadsheet.getSheetByName("Sites") || spreadsheet.insertSheet("Sites");
  addMissingColumns(sheet);
  sheet.setFrozenRows(1);
  properties.setProperties({ SECRET: secret, SHEET_ID: spreadsheet.getId() });
  console.log("GOOGLE_SCRIPT_SECRET=" + secret);
}

function doPost(event) {
  try {
    const request = JSON.parse(event.postData.contents);
    const secret = PropertiesService.getScriptProperties().getProperty("SECRET");
    if (!secret || request.secret !== secret) throw new Error("Wrong secret");

    if (request.action === "photo") return reply({ ok: true, link: savePhoto(request) });
    if (request.action === "saveSite") {
      saveSite(request);
      return reply({ ok: true });
    }
    throw new Error("Unknown action");
  } catch (error) {
    return reply({ ok: false, error: String(error) });
  }
}

function savePhoto(request) {
  const blob = Utilities.newBlob(
    Utilities.base64Decode(request.data),
    request.type,
    request.name,
  );
  const file = DriveApp.getFolderById(request.folderId).createFile(blob);
  file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  return "https://drive.google.com/file/d/" + file.getId() + "/view";
}

/** Inserts any new columns in their place; existing rows keep their data. */
function addMissingColumns(sheet) {
  HEADERS.forEach((header, index) => {
    if (readHeaders(sheet).includes(header)) return;
    const column = index + 1;
    if (column <= sheet.getLastColumn()) sheet.insertColumnBefore(column);
    sheet.getRange(1, column).setValue(header);
  });
}

function readHeaders(sheet) {
  const width = sheet.getLastColumn();
  return width ? sheet.getRange(1, 1, 1, width).getValues()[0] : [];
}

/** Same rules as the form, so an incomplete row never reaches the sheet. */
function checkSite(request) {
  if (!request.address) throw new Error("Address is required");
  if (!request.photoLinks || !request.photoLinks.length) {
    throw new Error("At least one photo is required");
  }
  const hasPerson = ["chowkidar", "thekedar", "owner"].some(
    (person) => request[person + "Name"] && request[person + "Phone"],
  );
  if (!hasPerson) {
    throw new Error("A name and phone number are required for at least one person");
  }
}

function saveSite(request) {
  checkSite(request);
  const values = {
    "Submitted at": new Date(),
    Address: asText(request.address),
    "Chowkidar name": asText(request.chowkidarName),
    "Chowkidar phone": request.chowkidarPhone,
    "Thekedar name": asText(request.thekedarName),
    "Thekedar phone": request.thekedarPhone,
    "Owner name": asText(request.ownerName),
    "Owner phone": request.ownerPhone,
    "Main contact": request.contact,
    "Thekedar work type": request.workType,
    "Photo links": request.photoLinks.join("\n"),
  };

  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const id = PropertiesService.getScriptProperties().getProperty("SHEET_ID");
    const sheet = SpreadsheetApp.openById(id).getSheetByName("Sites");
    const headers = readHeaders(sheet);
    const missing = HEADERS.filter((header) => !headers.includes(header));
    if (missing.length) {
      throw new Error("Run setup() again. Missing columns: " + missing.join(", "));
    }
    sheet.appendRow(headers.map((header) => values[header] ?? ""));
  } finally {
    lock.releaseLock();
  }
}

/** Stops text typed into the form from running as a spreadsheet formula. */
function asText(value) {
  return /^[=+\-@']/.test(value) ? "'" + value : value;
}

function reply(body) {
  return ContentService.createTextOutput(JSON.stringify(body)).setMimeType(
    ContentService.MimeType.JSON,
  );
}
