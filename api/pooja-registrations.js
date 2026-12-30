const { createPoojaRegistration, findPoojaRegistrationDuplicate } = require('../lib/supabase');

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
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed.' });

  const fullName = String(req.body?.fullName || '').trim();
  const wing = String(req.body?.wing || '').trim();
  const flatNumber = String(req.body?.flatNumber || '').trim();
  const familyMemberCount = Number(req.body?.familyMemberCount);
  const contactWhatsapp = String(req.body?.contactWhatsapp || '').trim();
  const paymentReference = String(req.body?.paymentReference || '').trim();
  const paymentAtInput = String(req.body?.paymentAt || '').trim();

  if (req.body?.paymentConfirmed !== true) {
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
  if (!/[a-z0-9]/i.test(paymentReference)) {
    return res.status(400).json({ error: 'Enter a transaction/reference ID.' });
  }

  const paymentAt = paymentAtInput ? new Date(`${paymentAtInput}:00+05:30`).toISOString() : null;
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
      paymentReference: paymentReference || null,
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
    if (error.databaseDetail?.includes('godrej_nest_pooja_2027_payment_unique_idx')) {
      return res.status(409).json({ error: 'This transaction ID is already registered. Check the ID or contact the Cultural Team before paying again.' });
    }
    console.error(error.message);
    if (/godrej_nest_pooja_2027_(name|whatsapp)_unique_idx/i.test(error.databaseDetail || '')) {
      return res.status(409).json({ error: DUPLICATE_REGISTRATION_MESSAGE, alreadyRegistered: true });
    }
    return res.status(503).json({
      error: 'We could not submit your registration. Please try again or contact the Cultural Team.'
    });
  }
};
