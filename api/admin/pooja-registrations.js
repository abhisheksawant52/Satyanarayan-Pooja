const crypto = require('node:crypto');
const { formatPoojaCouponSerial } = require('../../lib/pooja-coupon');
const {
  getDonations, reviewDonation, getExpenses, getPoojaRegistrations,
  getPoojaRegistration,
  updatePoojaRegistration,
  deletePoojaRegistration,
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
    couponCode: row.coupon_code ? formatPoojaCouponSerial(row.id) : null,
    couponToken: row.coupon_token,
    couponSentAt: row.coupon_sent_at,
    createdAt: row.created_at
  };
}

function isValidPaymentDateTime(value) {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) return false;
  const utcDate = new Date(`${value}:00Z`);
  return Number.isFinite(utcDate.getTime()) && utcDate.toISOString().slice(0, 16) === value;
}

module.exports = async function handler(req, res) {
  if (!validSession(req)) return res.status(401).json({ error: 'Please sign in again.' });

  try {
    if (req.method === 'GET') {
      res.setHeader('Cache-Control', 'no-store, private');
      const { summarize, workbook } = require('../../lib/pooja-report');
      const [rows, expenses, donations] = await Promise.all([
        getPoojaRegistrations(), getExpenses().catch(() => null), getDonations().catch(() => null)
      ]);
      const registrations = rows.map(toClientRegistration);
      const report = summarize(registrations, expenses, donations);
      if (req.query?.export === 'xlsx') {
        const file = await workbook(registrations, expenses, report, donations);
        res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
        res.setHeader('Content-Disposition', 'attachment; filename="Pooja-2027.xlsx"');
        return res.end(file);
      }
      return res.status(200).json({ registrations, expenses, report, donations });
    }
    if (!['PATCH', 'DELETE'].includes(req.method)) return res.status(405).json({ error: 'Method not allowed.' });

    const id = Number(req.body?.id);
    if (!Number.isSafeInteger(id) || id < 1) {
      return res.status(400).json({ error: 'Choose a valid family registration.' });
    }

    if (req.body?.kind === 'donation') {
      const { status, count } = req.body;
      if (req.method !== 'PATCH' || !['approved','rejected','issue','mark-sent'].includes(status)) {
        return res.status(400).json({ error: 'Choose a valid donation review.' });
      }
      const changes = {};
      if (status === 'mark-sent') changes.coupon_sent_at = new Date().toISOString();
      else if (status === 'rejected') changes.payment_status = 'rejected';
      else {
        if (!Number.isInteger(count) || count < (status === 'issue' ? 1 : 0) || count > 50) {
          return res.status(400).json({ error: 'Check the dinner headcount.' });
        }
        changes.payment_status = 'approved';
        changes.family_member_count = count;
        if (count > 0) {
          changes.coupon_code = 'GND-2027-' + String(id).padStart(6, '0');
          changes.coupon_token = crypto.randomBytes(32).toString('hex');
        }
      }
      const updated = await reviewDonation(id, status, changes);
      if (!updated.length) return res.status(409).json({ error: 'Donation already reviewed or missing. Refresh the dashboard.' });
      return res.status(200).json({ reviewed: true });
    }
    if (req.method === 'DELETE') {
      const deleted = await deletePoojaRegistration(id);
      if (!deleted) return res.status(404).json({ error: 'This family registration was not found. Refresh and try again.' });
      return res.status(200).json({ deleted: true });
    }

    const action = req.body?.action;
    if (action === 'edit') {
      const fullName = String(req.body?.fullName || '').trim();
      const wing = String(req.body?.wing || '').trim();
      const flatNumber = String(req.body?.flatNumber || '').trim();
      const familyMemberCount = Number(req.body?.familyMemberCount);
      const contactWhatsapp = String(req.body?.contactWhatsapp || '').trim();
      const paymentReference = String(req.body?.paymentReference || '').trim();
      const paymentAtInput = String(req.body?.paymentAt || '').trim();

      if (!fullName || fullName.length > 100 || /[\u0000-\u001f\u007f]/.test(fullName)) {
        return res.status(400).json({ error: 'Enter a full name of 1 to 100 characters.' });
      }
      if (!wing || wing.length > 20 || /[\u0000-\u001f\u007f]/.test(wing)) {
        return res.status(400).json({ error: 'Enter a wing name of 1 to 20 characters.' });
      }
      if (!flatNumber || flatNumber.length > 20 || /[\u0000-\u001f\u007f]/.test(flatNumber)) {
        return res.status(400).json({ error: 'Enter a flat number of 1 to 20 characters.' });
      }
      if (!Number.isSafeInteger(familyMemberCount) || familyMemberCount < 1 || familyMemberCount > 50) {
        return res.status(400).json({ error: 'Family member count must be between 1 and 50.' });
      }
      if (!/^[6-9]\d{9}$/.test(contactWhatsapp)) {
        return res.status(400).json({ error: 'Enter a valid 10-digit Indian WhatsApp number.' });
      }
      if (paymentReference.length > 100 || /[\u0000-\u001f\u007f]/.test(paymentReference)) {
        return res.status(400).json({ error: 'Enter a valid transaction/reference ID of up to 100 characters.' });
      }
      if (paymentAtInput && !isValidPaymentDateTime(paymentAtInput)) {
        return res.status(400).json({ error: 'Enter a valid transaction date and time.' });
      }
      if (!paymentReference && !paymentAtInput) {
        return res.status(400).json({ error: 'Keep either a transaction/reference ID or the transaction date and time.' });
      }

      const totalAmountRupees = 1200 + Math.max(0, familyMemberCount - 4) * 200;
      const registration = await updatePoojaRegistration(id, {
        fullName,
        wing,
        flatNumber,
        familyMemberCount,
        contactWhatsapp,
        totalAmountRupees,
        paymentReference: paymentReference || null,
        paymentAt: paymentAtInput ? new Date(`${paymentAtInput}:00+05:30`).toISOString() : null
      });
      if (!registration) return res.status(404).json({ error: 'This family registration was not found. Refresh and try again.' });
      return res.status(200).json({ registration: toClientRegistration(registration) });
    }

    let updated;
    if (action === 'approve') {
      updated = await reviewPendingPoojaRegistration(id, {
        payment_status: 'approved',
        approved_at: new Date().toISOString(),
        coupon_code: formatPoojaCouponSerial(id),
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
    if (error.databaseDetail?.includes('godrej_nest_pooja_2027_payment_unique_idx')) {
      return res.status(409).json({ error: 'This transaction ID is already registered. Check the ID or contact the Cultural Team before paying again.' });
    }
    console.error(error.message);
    return res.status(503).json({
      error: 'Could not update the family registration. Check the Pooja database migration and try again.'
    });
  }
};
