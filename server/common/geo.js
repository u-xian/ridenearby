const EARTH_RADIUS_KM = 6371;

function toRadians(degrees) {
  return (degrees * Math.PI) / 180;
}

// distance in km between two points (haversine formula)
function distanceKm(lat1, lon1, lat2, lon2) {
  const dLat = toRadians(lat2 - lat1);
  const dLon = toRadians(lon2 - lon1);

  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRadians(lat1)) *
      Math.cos(toRadians(lat2)) *
      Math.sin(dLon / 2) ** 2;

  return EARTH_RADIUS_KM * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

// rider: { latitude, longitude }   drivers: rows with id, latitude, longitude
// returns the closest drivers, nearest first
function findClosestDrivers(rider, drivers, limit = 5) {
  return drivers
    .filter((d) => d.latitude !== null && d.longitude !== null)
    .map((d) => ({
      driver: d,
      km: distanceKm(
        Number(rider.latitude),
        Number(rider.longitude),
        Number(d.latitude),
        Number(d.longitude),
      ),
    }))
    .sort((a, b) => a.km - b.km || a.driver.id - b.driver.id) // same distance: lower id first
    .slice(0, limit);
}

module.exports = { distanceKm, findClosestDrivers };
