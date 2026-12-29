const { getPoojaPublicStatusRows } = require('../lib/supabase');

module.exports = async function handler(req, res) {
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed.' });

  try {
    const registrations = await getPoojaPublicStatusRows();
    const listedFamilies = registrations.map(registration => ({
        fullName: registration.family_name,
        familyMemberCount: registration.family_member_count
    }));

    res.setHeader('Cache-Control', 'no-store, private');
    return res.status(200).json({
      totals: {
        families: registrations.length,
        people: registrations.reduce((total, registration) => total + registration.family_member_count, 0),
        paymentsAwaitingReview: registrations.filter(registration => registration.payment_status === 'pending').length,
        paymentsApproved: registrations.filter(registration => registration.payment_status === 'approved').length,
        paymentsRejected: registrations.filter(registration => registration.payment_status === 'rejected').length,
        couponsSent: registrations.filter(registration => registration.coupon_sent_at).length
      },
      families: listedFamilies
    });
  } catch (error) {
    console.error(error.message);
    return res.status(503).json({ error: 'Live registration details are temporarily unavailable.' });
  }
};
