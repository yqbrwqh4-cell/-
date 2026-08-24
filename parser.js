const fs = require('fs');
const path = require('path');

function loadLegend() {
  const raw = fs.readFileSync(path.join(__dirname, 'config', 'legend.json'), 'utf8');
  return JSON.parse(raw);
}

// מנקה טקסט מסימני פיסוק/רווחים כדי לזהות רצפי אותיות כמו "ב.ב" או "ב'ב'"
function cleanToken(text) {
  return text.replace(/[^\u05D0-\u05EA]/g, '');
}

// מחפש בטקסט ההודעה קודי מיקום ידועים (למשל בב, ים, מאש)
// ומחזיר רשימת מיקומים שנמצאו לפי סדר הופעה
function extractLocations(messageText, legend) {
  const clean = cleanToken(messageText);
  const codes = Object.keys(legend.locationCodes).sort((a, b) => b.length - a.length); // ארוך קודם
  const found = [];
  let i = 0;
  while (i < clean.length) {
    let matched = false;
    for (const code of codes) {
      if (clean.startsWith(code, i)) {
        found.push({ code, place: legend.locationCodes[code] });
        i += code.length;
        matched = true;
        break;
      }
    }
    if (!matched) i++;
  }
  return found;
}

// מנתח הודעה אחת: מזהה מוצא ויעד (שני המיקומים הראשונים שנמצאו, אם יש)
function parseMessage(messageText) {
  const legend = loadLegend();
  const locations = extractLocations(messageText, legend);

  let origin = null, destination = null;
  if (locations.length >= 2) {
    origin = locations[0].place;
    destination = locations[1].place;
  } else if (locations.length === 1) {
    // רק מיקום אחד נמצא - נשמור כ"מיקום כללי" (לא ברור אם מוצא או יעד)
    origin = locations[0].place;
  }

  return {
    origin,
    destination,
    locationsFound: locations.map(l => l.place),
    rawText: messageText
  };
}

module.exports = { parseMessage, loadLegend, extractLocations };
