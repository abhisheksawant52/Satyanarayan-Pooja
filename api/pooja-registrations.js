const { createDonation, checkDonations, createPoojaRegistration, findPoojaRegistrationDuplicate } = require('../lib/supabase');

const BASE_AMOUNT_RUPEES = 1200;
const INCLUDED_MEMBERS = 4;
const EXTRA_MEMBER_AMOUNT_RUPEES = 200;
const DUPLICATE_REGISTRATION_MESSAGE = 'Already registered. This full name or WhatsApp number is already registered. Please contact the Cultural Team if you need to update your details.';

function isValidPaymentDateTime(value) {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) return false;
  const utcDate = new Date(`${value}:00Z`);
  if (!Number.isFinite(utcDate.getTime()) || utcDate.toISOString().slice(0, 16) !== value) return false;
  const parsed = new Date(`${value}:00+05:30`);
  return Number.isFinite(parsed.getTime());
}

module.exports = async function handler(req, res) {
  if (req.method === 'GET' && req.query?.donations === 'ready') {
    res.setHeader('Cache-Control', 'no-store');
    try {
      await checkDonations();
      return res.status(200).json({ ready: true });
    } catch {
      return res.status(503).json({ ready: false });
    }
  }
  const donation = req.body?.kind === 'donation';
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed.' });

  const fullName = String(req.body?.fullName || '').trim();
  const wing = String(req.body?.wing || '').trim();
  const flatNumber = String(req.body?.flatNumber || '').trim();
  const familyMemberCount = Number(req.body?.familyMemberCount);
  const contactWhatsapp = String(req.body?.contactWhatsapp || '').trim();
  const paymentAtInput = String(req.body?.paymentAt || '').trim();

  if (req.body?.paymentStatus !== 'done' || req.body?.paymentConfirmed !== true) {
    return res.status(400).json({ error: 'Confirm that the displayed contribution has been paid.' });
  }
  if (!fullName || fullName.length > 100 || /[\u0000-\u001f\u007f]/.test(fullName)) {
    return res.status(400).json({ error: 'Enter a full name of 1 to 100 characters.' });
  }
  if (!wing || wing.length > 20 || /[\u0000-\u001f\u007f]/.test(wing)) {
    return res.status(400).json({ error: 'Enter a wing name of 1 to 20 characters.' });
  }
  if (!flatNumber || flatNumber.length > 20 || /[\u0000-\u001f\u007f]/.test(flatNumber)) {
    return res.status(400).json({ error: 'Enter a flat number of 1 to 20 characters.' });
  }
  if (!donation && (!Number.isSafeInteger(familyMemberCount) || familyMemberCount < 1 || familyMemberCount > 50)) {
    return res.status(400).json({ error: 'Family member count must be between 1 and 50.' });
  }
  if (!/^[6-9]\d{9}$/.test(contactWhatsapp)) {
    return res.status(400).json({ error: 'Enter a valid 10-digit Indian WhatsApp number.' });
  }
  if (!isValidPaymentDateTime(paymentAtInput)) {
    return res.status(400).json({ error: 'Enter the payment date and time in IST.' });
  }
  const paymentAt = new Date(`${paymentAtInput}:00+05:30`).toISOString();
  if (Date.parse(paymentAt) > Date.now()) {
    return res.status(400).json({ error: 'Payment time cannot be in the future. Check the date and time in IST.' });
  }
  if (donation) {
    if (!Number.isInteger(req.body.familyMemberCount) || familyMemberCount < 0 || familyMemberCount > 50) {
      return res.status(400).json({ error: 'Enter the number of dinner guests from 0 to 50.' });
    }
    const amount = req.body.amount;
    if (typeof amount !== 'string' || !/^\d{1,8}(?:\.\d{1,2})?$/.test(amount) || Number(amount) <= 0) {
      return res.status(400).json({ error: 'Enter a positive donation with up to two decimal places.' });
    }
    const paise = Math.round(Number(amount) * 100);
    try {
      await createDonation({ family_name: fullName, wing, flat_number: flatNumber, contact_whatsapp: contactWhatsapp,
        family_member_count: familyMemberCount, amount_paise: paise, payment_at: paymentAt });
      return res.status(201).json({ fullName, familyMemberCount, totalAmountRupees: paise / 100 });
    } catch (error) {
      if (error.databaseDetail?.includes('pooja_donation_repeat')) {
        return res.status(409).json({ error: 'This donation is already recorded for the same phone, amount and payment time. Please do not pay again.' });
      }
      return res.status(503).json({ error: 'Unable to record your donation. If you paid, contact the Cultural Team before paying again.' });
    }
  }
  const totalAmountRupees = BASE_AMOUNT_RUPEES +
    Math.max(0, familyMemberCount - INCLUDED_MEMBERS) * EXTRA_MEMBER_AMOUNT_RUPEES;

  try {
    if (await findPoojaRegistrationDuplicate({ fullName, contactWhatsapp })) {
      return res.status(409).json({ error: DUPLICATE_REGISTRATION_MESSAGE, alreadyRegistered: true });
    }
    await createPoojaRegistration({
      fullName,
      wing,
      flatNumber,
      familyMemberCount,
      contactWhatsapp,
      totalAmountRupees,
      paymentReference: null,
      paymentAt
    });
    return res.status(201).json({
      registered: true,
      fullName,
      wing,
      flatNumber,
      familyMemberCount,
      totalAmountRupees
    });
  } catch (error) {
    console.error(error.message);
    if (/godrej_nest_pooja_2027_(name|whatsapp)_unique_idx/i.test(error.databaseDetail || '')) {
      return res.status(409).json({ error: DUPLICATE_REGISTRATION_MESSAGE, alreadyRegistered: true });
    }
    return res.status(503).json({
      error: 'We could not submit your registration. Please try again or contact the Cultural Team.'
    });
  }
};
