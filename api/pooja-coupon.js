const { getPoojaCoupon } = require('../lib/supabase');
const { formatPoojaCouponSerial } = require('../lib/pooja-coupon');

module.exports = async function handler(req, res) {
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed.' });

  const token = String(req.query?.token || '').trim();
  if (!/^[a-f0-9]{32,64}$/.test(token)) {
    return res.status(404).json({ error: 'This dinner coupon link is not valid.' });
  }

  try {
    const coupon = await getPoojaCoupon(token);
    if (!coupon) return res.status(404).json({ error: 'This dinner coupon link is not valid or has not been approved.' });
    res.setHeader('Cache-Control', 'no-store, private');
    return res.status(200).json({
      coupon: {
        fullName: coupon.family_name,
        wing: coupon.wing,
        flatNumber: coupon.flat_number,
        familyMemberCount: coupon.family_member_count,
        couponCode: coupon.donation ? coupon.coupon_code : formatPoojaCouponSerial(coupon.id)
      }
    });
  } catch (error) {
    console.error(error.message);
    return res.status(503).json({ error: 'Could not load this dinner coupon. Please try again later.' });
  }
};
