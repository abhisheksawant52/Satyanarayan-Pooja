const baseUrl = process.env.SUPABASE_URL;
const apiKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY;

function configError() {
  if (!baseUrl || !apiKey) throw new Error('Supabase configuration is missing. Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.');
}

async function request(path, options = {}) {
  configError();
  const response = await fetch(`${baseUrl.replace(/\/$/, '')}/rest/v1/${path}`, {
    ...options,
    headers: {
      apikey: apiKey,
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
      ...options.headers
    }
  });
  if (!response.ok) {
    const detail = await response.text();
    console.error('Supabase request failed:', response.status, detail.slice(0, 500));
    const error = new Error('Database request failed. Check Supabase table setup and server environment variables.');
    error.databaseDetail = detail;
    throw error;
  }
  return response.status === 204 ? null : response.json();
}

function publicDatabaseError(error, fallback) {
  if (/column .* does not exist|relation .* does not exist|schema cache|PGRST204|PGRST205/i.test(error?.databaseDetail || '')) {
    return 'The Supabase schema needs an update. Run supabase/schema.sql for a new database or supabase/secret_santa_draw.sql to update an existing draw table.';
  }
  return fallback;
}

function combinedFlat(registration) {
  return [registration.wing, registration.flatNumber].filter(Boolean).join('-');
}

async function createRegistration(registration) {
  const rows = await request('christmas_registrations?select=id,child_name,age,wing,flat_number,wing_flat,whatsapp,registered_at', {
    method: 'POST',
    headers: { Prefer: 'return=representation' },
    body: JSON.stringify({
      child_name: registration.childName,
      age: registration.age,
      wing: registration.wing,
      flat_number: registration.flatNumber,
      wing_flat: combinedFlat(registration),
      whatsapp: registration.whatsapp
    })
  });
  return toClientRecord(rows[0]);
}

const poojaRegistrationColumns = 'id,family_name,wing,flat_number,family_member_count,contact_whatsapp,total_amount_rupees,payment_reference,payment_at,payment_status,approved_at,coupon_code,coupon_token,coupon_sent_at,created_at';

async function createPoojaRegistration(registration) {
  const rows = await request(`godrej_nest_pooja_2027_registrations?select=${poojaRegistrationColumns}`, {
    method: 'POST',
    headers: { Prefer: 'return=representation' },
    body: JSON.stringify({
      family_name: registration.fullName,
      wing: registration.wing,
      flat_number: registration.flatNumber,
      family_member_count: registration.familyMemberCount,
      contact_whatsapp: registration.contactWhatsapp,
      total_amount_rupees: registration.totalAmountRupees,
      payment_reference: registration.paymentReference,
      payment_at: registration.paymentAt
    })
  });
  return rows[0];
}

async function findPoojaRegistrationDuplicate(registration) {
  const rows = await request('godrej_nest_pooja_2027_registrations?select=family_name,contact_whatsapp');
  const normalizeName = value => String(value || '').trim().replace(/\s+/g, ' ').toLocaleLowerCase();
  const fullName = normalizeName(registration.fullName);
  return rows.find(row =>
    normalizeName(row.family_name) === fullName || row.contact_whatsapp === registration.contactWhatsapp
  ) || null;
}

async function getPoojaPublicStatusRows() {
  return allPages('godrej_nest_pooja_2027_registrations?select=family_name,wing,family_member_count,payment_status,coupon_sent_at&order=created_at.desc,id.desc');
}

async function allPages(path) {
  const rows = [];
  for (;;) {
    const page = await request(path + '&limit=500&offset=' + rows.length);
    rows.push(...page);
    if (page.length < 500) return rows;
  }
}

const donationsTable = 'godrej_nest_pooja_2027_donations';
const checkDonations = () => request(donationsTable + '?select=id,family_member_count,coupon_token&limit=0');
const getDonations = () => allPages(donationsTable + '?select=*&order=created_at.desc,id.desc');
const createDonation = row => request(donationsTable, {
  method: 'POST', headers: { Prefer: 'return=representation' }, body: JSON.stringify(row)
});
function reviewDonation(id, action, changes) {
  const condition = action === 'mark-sent'
    ? 'payment_status=eq.approved&coupon_token=not.is.null&coupon_sent_at=is.null'
    : action === 'issue' ? 'payment_status=eq.approved&coupon_token=is.null' : 'payment_status=eq.pending';
  return request(donationsTable + '?id=eq.' + id + '&' + condition, {
    method: 'PATCH', headers: { Prefer: 'return=representation' }, body: JSON.stringify(changes)
  });
}

const expenseTable = 'godrej_nest_pooja_2027_expenses';
const getExpenses = () => allPages(expenseTable + '?select=id,description,spent_on,amount_paise&order=spent_on.desc,id.desc');
const saveExpense = row => request(expenseTable, {method:'POST', body:JSON.stringify(row), headers:{Prefer:'return=representation'}});
const removeExpense = id => request(expenseTable + '?id=eq.' + id, {method:'DELETE'});

async function getPoojaRegistrations() {
  return allPages(`godrej_nest_pooja_2027_registrations?select=${poojaRegistrationColumns}&order=created_at.desc,id.desc`);
}

async function getPoojaRegistration(id) {
  const rows = await request(`godrej_nest_pooja_2027_registrations?id=eq.${encodeURIComponent(id)}&select=${poojaRegistrationColumns}&limit=1`);
  return rows[0] || null;
}

async function updatePoojaRegistration(id, registration) {
  const rows = await request(`godrej_nest_pooja_2027_registrations?id=eq.${encodeURIComponent(id)}&select=${poojaRegistrationColumns}`, {
    method: 'PATCH',
    headers: { Prefer: 'return=representation' },
    body: JSON.stringify({
      family_name: registration.fullName,
      wing: registration.wing,
      flat_number: registration.flatNumber,
      family_member_count: registration.familyMemberCount,
      contact_whatsapp: registration.contactWhatsapp,
      total_amount_rupees: registration.totalAmountRupees,
      payment_reference: registration.paymentReference,
      payment_at: registration.paymentAt
    })
  });
  return rows[0] || null;
}

async function deletePoojaRegistration(id) {
  const rows = await request(`godrej_nest_pooja_2027_registrations?id=eq.${encodeURIComponent(id)}&select=id`, {
    method: 'DELETE',
    headers: { Prefer: 'return=representation' }
  });
  return Boolean(rows?.length);
}

async function getPoojaCoupon(token) {
  const rows = await request(`godrej_nest_pooja_2027_registrations?coupon_token=eq.${encodeURIComponent(token)}&payment_status=eq.approved&select=id,family_name,wing,flat_number,family_member_count,coupon_code&limit=1`, {
    headers: { 'Cache-Control': 'no-store' }
  });
  if (rows[0]) return rows[0];
  const donors = await request(`${donationsTable}?coupon_token=eq.${token}&payment_status=eq.approved&coupon_code=not.is.null&select=id,family_name,wing,flat_number,family_member_count,coupon_code&limit=1`, {
    headers: { 'Cache-Control': 'no-store' }
  });
  return donors[0] ? { ...donors[0], donation: true } : null;
}

async function reviewPendingPoojaRegistration(id, changes) {
  const rows = await request(`godrej_nest_pooja_2027_registrations?id=eq.${encodeURIComponent(id)}&payment_status=eq.pending&select=${poojaRegistrationColumns}`, {
    method: 'PATCH',
    headers: { Prefer: 'return=representation' },
    body: JSON.stringify(changes)
  });
  return rows[0] || null;
}

async function markPoojaCouponSent(id, sentAt) {
  const rows = await request(`godrej_nest_pooja_2027_registrations?id=eq.${encodeURIComponent(id)}&payment_status=eq.approved&coupon_code=not.is.null&coupon_sent_at=is.null&select=${poojaRegistrationColumns}`, {
    method: 'PATCH',
    headers: { Prefer: 'return=representation' },
    body: JSON.stringify({ coupon_sent_at: sentAt })
  });
  return rows[0] || null;
}

async function findDuplicateRegistration(registration) {
  const registrations = await getRegistrations();
  const normalizeName = value => String(value || '').trim().toLowerCase().replace(/\s+/g, ' ');
  const childName = normalizeName(registration.childName);
  return registrations.find(item =>
    normalizeName(item.childName) === childName &&
    String(item.wing).trim().toUpperCase() === String(registration.wing).trim().toUpperCase() &&
    String(item.flatNumber).trim() === String(registration.flatNumber).trim()
  ) || null;
}

async function updateRegistration(id, registration) {
  const rows = await request(`christmas_registrations?id=eq.${encodeURIComponent(id)}&select=id,child_name,age,wing,flat_number,wing_flat,whatsapp,registered_at`, {
    method: 'PATCH',
    headers: { Prefer: 'return=representation' },
    body: JSON.stringify({
      child_name: registration.childName,
      age: registration.age,
      wing: registration.wing,
      flat_number: registration.flatNumber,
      wing_flat: combinedFlat(registration),
      whatsapp: registration.whatsapp
    })
  });
  return rows.length ? toClientRecord(rows[0]) : null;
}

async function deleteRegistration(id) {
  const rows = await request(`christmas_registrations?id=eq.${encodeURIComponent(id)}&select=id`, {
    method: 'DELETE',
    headers: { Prefer: 'return=representation' }
  });
  return Boolean(rows?.length);
}

async function getRegistrations() {
  // Read legacy columns too: older versions of this table used different names.
  const rows = await request('christmas_registrations?select=*&order=registered_at.desc,id.desc');
  return rows.map(toClientRecord);
}

async function getSecretSantaDraw() {
  return request('christmas_secret_santa_draw?select=giver_registration_id,token,recipient_name,recipient_wing,recipient_flat_number,created_at,shared_at&order=giver_registration_id.asc');
}

async function getSecretSantaDrawHistory() {
  const rows = await request('christmas_secret_santa_draw_history?select=id,reset_at,assignments&order=reset_at.desc,id.desc');
  return rows.map(row => ({ id: row.id, resetAt: row.reset_at, assignments: row.assignments }));
}

async function deleteSecretSantaDrawHistory(id) {
  const rows = await request(`christmas_secret_santa_draw_history?id=eq.${encodeURIComponent(id)}&select=id`, {
    method: 'DELETE',
    headers: { Prefer: 'return=representation' }
  });
  return Boolean(rows?.length);
}

async function createSecretSantaDraw(assignments) {
  return request('christmas_secret_santa_draw?select=giver_registration_id,token,recipient_name,recipient_wing,recipient_flat_number,created_at,shared_at', {
    method: 'POST',
    headers: { Prefer: 'return=representation' },
    body: JSON.stringify(assignments.map(item => ({
      giver_registration_id: item.giverId,
      token: item.token,
      recipient_name: item.recipientName,
      recipient_wing: item.recipientWing,
      recipient_flat_number: item.recipientFlatNumber
    })))
  });
}

async function updateSecretSantaShareStatus(giverRegistrationId, sharedAt) {
  const rows = await request(`christmas_secret_santa_draw?giver_registration_id=eq.${encodeURIComponent(giverRegistrationId)}&select=giver_registration_id,shared_at`, {
    method: 'PATCH',
    headers: { Prefer: 'return=representation' },
    body: JSON.stringify({ shared_at: sharedAt })
  });
  return rows[0] || null;
}

async function resetSecretSantaDraw() {
  return request('rpc/reset_christmas_secret_santa_draw', { method: 'POST', body: '{}' });
}

async function getDrawByToken(token) {
  const rows = await request(`christmas_secret_santa_draw?token=eq.${encodeURIComponent(token)}&select=recipient_name,recipient_wing,recipient_flat_number&limit=1`);
  const draw = rows[0];
  if (!draw) return null;
  const registrations = await getRegistrations();
  const recipient = registrations.find(item =>
    item.childName === draw.recipient_name &&
    item.wing === draw.recipient_wing &&
    item.flatNumber === draw.recipient_flat_number
  );
  return { ...draw, recipient_age: recipient?.age ?? null };
}

function toClientRecord(row) {
  const firstValue = (...values) => values.find(value => value !== null && value !== undefined && value !== '');
  const oldFlat = String(firstValue(row.wing_flat, row.wingFlat, row.wing_flat_no, row.flat) || '');
  const oldSplit = oldFlat.match(/^([^-]+)-(.*)$/);
  return {
    id: row.id,
    childName: firstValue(row.child_name, row.child_full_name, row.child_fullname, row.childName, row.full_name, row.fullName, row.name, row.child) || '',
    age: firstValue(row.age, row.child_age) ?? '',
    wing: firstValue(row.wing, row.wing_name, oldSplit?.[1]) || '',
    flatNumber: firstValue(row.flat_number, row.flatNumber, row.flat_no, row.apartment_number, oldSplit?.[2]) || '',
    wingFlat: oldFlat,
    whatsapp: firstValue(row.whatsapp, row.parent_whatsapp, row.parent_whatsapp_number, row.guardian_whatsapp, row.mother_whatsapp, row.mothers_whatsapp, row.motherWhatsapp, row.whatsapp_number, row.phone, row.phone_number, row.mobile, row.mobile_number) || '',
    registeredAt: firstValue(row.created_at, row.registered_at, row.createdAt, row.timestamp) || ''
  };
}

function communityDiyaCount(visitor) {
  return request('rpc/pooja_2027_diya_count', {
    method: 'POST', body: JSON.stringify({ visitor })
  });
}

function communityFlowerCount(visitor, kind) {
  return request('rpc/pooja_2027_flower_count', {
    method: 'POST', body: JSON.stringify({ visitor, kind })
  });
}

module.exports = { communityFlowerCount, communityDiyaCount, checkDonations, getDonations, createDonation, reviewDonation, getExpenses, saveExpense, removeExpense, createRegistration, createPoojaRegistration, findPoojaRegistrationDuplicate, getPoojaPublicStatusRows, getPoojaRegistrations, getPoojaRegistration, getPoojaCoupon, updatePoojaRegistration, deletePoojaRegistration, reviewPendingPoojaRegistration, markPoojaCouponSent, findDuplicateRegistration, updateRegistration, deleteRegistration, getRegistrations, getSecretSantaDraw, getSecretSantaDrawHistory, deleteSecretSantaDrawHistory, createSecretSantaDraw, updateSecretSantaShareStatus, resetSecretSantaDraw, getDrawByToken, publicDatabaseError };
