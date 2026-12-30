const { getPoojaPublicStatusRows, communityDiyaCount, communityFlowerCount } = require('../lib/supabase');

module.exports = async function handler(req, res) {
  const flowers = req.query?.view === 'flowers';
  if (flowers || req.query?.view === 'diyas') {
    res.setHeader('Cache-Control', 'no-store');
    if (!['GET', 'POST'].includes(req.method)) return res.status(405).json({ error: 'Method not allowed.' });
    const visitor = req.method === 'POST' ? req.body?.visitor : null;
    if (req.method === 'POST' && (typeof visitor !== 'string' ||
        !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(visitor))) {
      return res.status(400).json({ error: 'Invalid visitor identifier.' });
    }
    const kind = visitor && flowers ? req.body.flower : null;
    if (flowers && visitor && !['rose','lotus','marigold'].includes(kind)) {
      return res.status(400).json({ error: 'Choose a flower.' });
    }
    try {
      const count = flowers ? await communityFlowerCount(visitor, kind) : await communityDiyaCount(visitor);
      return res.status(200).json({ count });
    } catch {
      return res.status(503).json({ error: 'The community counter is temporarily unavailable.' });
    }
  }
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed.' });

  try {
    const registrations = await getPoojaPublicStatusRows();
    const wingTotals = new Map();
    for (const row of registrations) {
      const wing = String(row.wing || '').trim().toUpperCase().replace(/^WING[ .-]*/, '').replace(/[ .-]*WING$/, '').trim();
      if (!wing) continue;
      const totals = wingTotals.get(wing) || { wing, families: 0, people: 0 };
      totals.families++;
      totals.people += row.family_member_count;
      wingTotals.set(wing, totals);
    }
    const listedFamilies = registrations.map(registration => ({
        fullName: registration.family_name,
        familyMemberCount: registration.family_member_count,
        paymentStatus: registration.payment_status,
        couponSent: Boolean(registration.coupon_sent_at)
    }));

    res.setHeader('Cache-Control', 'no-store, private');
    return res.status(200).json({
      totals: {
        families: registrations.length,
        people: registrations.reduce((total, registration) => total + registration.family_member_count, 0),
        paymentsApproved: registrations.filter(registration => registration.payment_status === 'approved').length,
        couponsSent: registrations.filter(registration => registration.coupon_sent_at).length
      },
      wings: [...wingTotals.values()],
      families: listedFamilies
    });
  } catch (error) {
    console.error(error.message);
    return res.status(503).json({ error: 'Live registration details are temporarily unavailable.' });
  }
};
