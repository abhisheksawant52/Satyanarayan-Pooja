const crypto = require('node:crypto');
const {
  getPoojaRegistrations,
  getPoojaRegistration,
  reviewPendingPoojaRegistration,
  markPoojaCouponSent
} = require('../../lib/supabase');
const { validSession } = require('../../lib/admin-auth');

function toClientRegistration(row) {
  return {
    id: row.id,
    fullName: row.family_name,
    wing: row.wing,
    flatNumber: row.flat_number,
    familyMemberCount: row.family_member_count,
    contactWhatsapp: row.contact_whatsapp,
    totalAmountRupees: row.total_amount_rupees,
    paymentReference: row.payment_reference,
    paymentAt: row.payment_at,
    paymentStatus: row.payment_status,
    approvedAt: row.approved_at,
    couponCode: row.coupon_code,
    couponToken: row.coupon_token,
    couponSentAt: row.coupon_sent_at,
    createdAt: row.created_at
  };
}

function couponCode() {
  return crypto.randomBytes(8).toString('hex').toUpperCase();
}

module.exports = async function handler(req, res) {
  if (!validSession(req)) return res.status(401).json({ error: 'Please sign in again.' });

  try {
    if (req.method === 'GET') {
      const registrations = await getPoojaRegistrations();
      return res.status(200).json({ registrations: registrations.map(toClientRegistration) });
    }
    if (req.method !== 'PATCH') return res.status(405).json({ error: 'Method not allowed.' });

    const id = Number(req.body?.id);
    const action = req.body?.action;
    if (!Number.isSafeInteger(id) || id < 1) {
      return res.status(400).json({ error: 'Choose a valid family registration.' });
    }

    let updated;
    if (action === 'approve') {
      updated = await reviewPendingPoojaRegistration(id, {
        payment_status: 'approved',
        approved_at: new Date().toISOString(),
        coupon_code: couponCode(),
        coupon_token: crypto.randomBytes(32).toString('hex')
      });
    } else if (action === 'reject') {
      updated = await reviewPendingPoojaRegistration(id, { payment_status: 'rejected' });
    } else if (action === 'mark-sent') {
      updated = await markPoojaCouponSent(id, new Date().toISOString());
    } else {
      return res.status(400).json({ error: 'Choose approve, reject, or mark-sent.' });
    }

    if (!updated) {
      const current = await getPoojaRegistration(id);
      if (!current) return res.status(404).json({ error: 'This family registration was not found. Refresh and try again.' });
      return res.status(409).json({
        error: action === 'mark-sent'
          ? 'This coupon cannot be marked sent. Check its payment and sharing status.'
          : `This payment is already ${current.payment_status}. Refresh the list before continuing.`
      });
    }
    return res.status(200).json({ registration: toClientRegistration(updated) });
  } catch (error) {
    console.error(error.message);
    return res.status(503).json({
      error: 'Could not update the family registration. Check the Pooja database migration and try again.'
    });
  }
};
