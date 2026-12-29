function formatPoojaCouponSerial(id) {
  return `GN-2027-${String(id).padStart(6, '0')}`;
}

module.exports = { formatPoojaCouponSerial };
