const { Riders, Drivers } = require("../models");

// Who is calling. Profiles: 1 admin, 2 driver, 3 rider.
// A rider or a driver is the row of the Riders or Drivers table whose userId is the logged-in user.
async function viewerOf(user) {
  const profile = Number(user.profileid);
  const viewer = {
    admin: profile === 1,
    rider: null,
    driver: null,
    userId: user.userid,
  };
  if (profile === 3)
    viewer.rider = await Riders.findOne({ where: { userId: user.userid } });
  if (profile === 2)
    viewer.driver = await Drivers.findOne({ where: { userId: user.userid } });
  return viewer;
}

// the admin, the rider of the trip or the driver of the trip
function isTripOf(viewer, trip) {
  if (viewer.admin) return true;
  if (viewer.rider && trip.riderId === viewer.rider.id) return true;
  if (viewer.driver && trip.driverId === viewer.driver.id) return true;
  return false;
}

module.exports = { viewerOf, isTripOf };
