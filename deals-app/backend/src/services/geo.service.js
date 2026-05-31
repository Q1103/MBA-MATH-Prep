function haversineDistance(lat1, lng1, lat2, lng2) {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function sortDealsByDistance(deals, userLat, userLng) {
  return deals
    .map((deal) => ({
      ...deal,
      distance: deal.merchant.lat && deal.merchant.lng
        ? haversineDistance(userLat, userLng, deal.merchant.lat, deal.merchant.lng)
        : null
    }))
    .sort((a, b) => (a.distance ?? Infinity) - (b.distance ?? Infinity));
}

function filterDealsByRadius(deals, userLat, userLng, radiusKm = 5) {
  return deals.filter((deal) => {
    if (!deal.merchant?.lat || !deal.merchant?.lng) return false;
    return haversineDistance(userLat, userLng, deal.merchant.lat, deal.merchant.lng) <= radiusKm;
  });
}

module.exports = { haversineDistance, sortDealsByDistance, filterDealsByRadius };
