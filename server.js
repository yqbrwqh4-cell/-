const express = require('express');
const fs = require('fs');
const path = require('path');
const { resolveAddressToCity, haversineKm } = require('./matcher');

const TRIPS_FILE = path.join(__dirname, 'trips.json');
const app = express();
app.use(express.static(path.join(__dirname, 'public')));

function loadTrips() {
  if (!fs.existsSync(TRIPS_FILE)) return [];
  try {
    return JSON.parse(fs.readFileSync(TRIPS_FILE, 'utf8'));
  } catch {
    return [];
  }
}

// GET /api/search?address=...
app.get('/api/search', (req, res) => {
  const address = (req.query.address || '').trim();
  if (!address) return res.status(400).json({ error: 'נא להזין כתובת' });

  const resolved = resolveAddressToCity(address);
  if (!resolved) {
    return res.status(404).json({
      error: `לא זיהיתי עיר מוכרת בכתובת "${address}". אפשר להוסיף עוד ערים בקובץ config/cities.json`
    });
  }

  const trips = loadTrips();
  const withDistance = trips.map(trip => {
    const candidates = [trip.origin, trip.destination].filter(Boolean);
    let minDist = null;
    for (const place of candidates) {
      const cityCoords = require('./matcher').loadCities()[place];
      if (cityCoords) {
        const d = haversineKm(resolved.coords, cityCoords);
        if (minDist === null || d < minDist) minDist = d;
      }
    }
    return { ...trip, distanceKm: minDist };
  })
  .filter(t => t.distanceKm !== null)
  .sort((a, b) => a.distanceKm - b.distanceKm);

  res.json({
    yourCity: resolved.cityName,
    resultsCount: withDistance.length,
    trips: withDistance
  });
});

const PORT = 3000;
app.listen(PORT, () => {
  console.log(`🔎 שרת החיפוש רץ. פתח דפדפן בכתובת: http://localhost:${PORT}`);
});
