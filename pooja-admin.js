const loginForm = document.getElementById('adminLoginForm');
const adminDashboard = document.getElementById('adminDashboard');
const loginStatus = document.getElementById('loginStatus');
const dashboardStatus = document.getElementById('dashboardStatus');
const registrationRows = document.getElementById('registrationRows');
const registrationSummary = document.getElementById('registrationSummary');
const registrationSearch = document.getElementById('registrationSearch');
const registrationWingFilter = document.getElementById('registrationWingFilter');
const registrationPaymentFilter = document.getElementById('registrationPaymentFilter');
const registrationCouponFilter = document.getElementById('registrationCouponFilter');
const registrationFilterResults = document.getElementById('registrationFilterResults');
const editRegistrationDialog = document.getElementById('editRegistrationDialog');
const editRegistrationForm = document.getElementById('editRegistrationForm');
const editRegistrationStatus = document.getElementById('editRegistrationStatus');
const editFamilyMemberCount = document.getElementById('editFamilyMemberCount');
const editAmountPreview = document.getElementById('editAmountPreview');
const saveRegistrationEdit = document.getElementById('saveRegistrationEdit');
const rupees = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 });
let registrations = [];
let reportRequest = 0;
let loadingReport = false;
const expenseForm = document.getElementById('expenseForm');
const money = new Intl.NumberFormat('en-IN', {style:'currency', currency:'INR', minimumFractionDigits:0, maximumFractionDigits:2});
const todayIST = () => new Date(Date.now() + 330 * 60000).toISOString().slice(0,10);
expenseForm.elements.date.value = todayIST();

function reportItem(title, text) {
  const item = document.createElement('div');
  const name = document.createElement('strong');
  name.textContent = title;
  const detail = document.createElement('span');
  detail.textContent = text;
  item.append(name, detail);
  return item;
}

async function reviewGift(entry, status) {
  let count;
  if (status === 'approved' || status === 'issue') {
    const value = prompt('How many diners need a coupon? Exclude people already covered.' +
      (status === 'approved' ? ' Enter 0 for a donation only.' : ''), String(entry.family_member_count ?? ''));
    if (value === null) return;
    count = Number(value);
    if (!/^\d+$/.test(value) || count > 50 || (status === 'issue' && !count)) {
      alert('Enter a whole number up to 50. Issuing a coupon requires at least one diner.');
      return;
    }
  }
  const action = {approved:'Approve donation', rejected:'Reject donation', issue:'Issue dinner coupon', 'mark-sent':'Confirm coupon sent'}[status];
  if (!confirm(`${action} for ${entry.family_name} (${money.format(entry.amount_paise / 100)})${count === undefined ? '' : ' with ' + count + ' diners'}?`)) return;
  const notice = document.getElementById('donationStatus');
  try {
    const response = await fetch('/api/admin/pooja-registrations', {
      method: 'PATCH', headers: {'Content-Type':'application/json'},
      body: JSON.stringify({kind:'donation', id:entry.id, status, count})
    });
    if (response.status === 401) return showLogin('Please sign in again.');
    if (!response.ok) throw new Error((await readApiResponse(response)).error);
    notice.textContent = status === 'mark-sent' ? 'Coupon marked sent.' : count ? 'Dinner coupon issued.' : 'Donation ' + status + '.';
    if (!adminDashboard.hidden) await loadRegistrations();
  } catch (error) { notice.textContent = error.message || 'Could not update donation.'; }
}

function renderDonations(donations, report) {
  const list = document.getElementById('donationList');
  document.getElementById('donationSummary').textContent = donations
    ? `Donations | ${money.format(report.donationsVerified)} verified | ${money.format(report.donationsPending)} pending`
    : 'Donations unavailable';
  if (donations) {
    const diners = donations.reduce((sum,d) => sum + (d.coupon_token ? d.family_member_count : 0), 0);
    document.getElementById('donationSummary').textContent += ' | ' + diners + ' coupon diners';
  }
  list.replaceChildren();
  if (!donations) list.textContent = 'Check the database connection and apply supabase/pooja_donations.sql.';
  else if (!donations.length) list.textContent = 'No donations yet.';
  else for (const d of donations) {
    const item = reportItem(d.family_name + ' | ' + money.format(d.amount_paise / 100),
      `${d.wing} - ${d.flat_number} | ${d.contact_whatsapp} | ${formatPaymentAt(d.payment_at)} IST | ${paymentStatusLabel(d.payment_status)}`);
    item.append(document.createTextNode('Diners: ' + (d.family_member_count ?? 'Confirm with donor')));
    if (d.payment_status === 'approved' && d.coupon_token) {
      const family = {fullName:d.family_name, couponToken:d.coupon_token};
      const url = buildCouponUrl(family);
      const link = (label, href) => {
        const anchor = document.createElement('a');
        anchor.className = 'button button-outline';
        anchor.href = href;
        anchor.target = '_blank';
        anchor.rel = 'noopener noreferrer';
        anchor.textContent = label;
        item.append(anchor);
      };
      link('Preview ' + d.coupon_code, url);
      item.append(makeButton('Copy coupon link', 'button-outline', async () => {
        try {
          await navigator.clipboard.writeText(url);
          document.getElementById('donationStatus').textContent = 'Coupon link copied.';
        } catch { prompt('Copy this private coupon link', url); }
      }));
      link('Share on WhatsApp', 'https://wa.me/91' + d.contact_whatsapp + '?text=' + encodeURIComponent(buildCouponMessage(family)));
      if (d.coupon_sent_at) item.append(document.createTextNode('Sent ' + formatPaymentAt(d.coupon_sent_at)));
      else item.append(makeButton('Mark sent', 'button-primary', () => reviewGift(d, 'mark-sent')));
    } else if (d.payment_status === 'approved') {
      item.append(makeButton('Issue coupon', 'button-outline', () => reviewGift(d, 'issue')));
    } else if (d.payment_status === 'pending') {
      item.append(makeButton('Review & approve', 'button-primary', () => reviewGift(d, 'approved')),
        makeButton('Reject', 'button-reject', () => reviewGift(d, 'rejected')));
    }
    list.append(item);
  }
}

function renderReport({report, expenses, donations}) {
  renderDonations(donations, report);
  const cards = document.getElementById('financeCards');
  cards.replaceChildren(...[
    [donations ? 'Verified incl. donations' : 'Verified registrations', report.combined],
    [donations ? 'Pending incl. donations' : 'Pending registrations', report.pendingCombined],
    ['Expenses', report.spent], ['Remaining balance', report.balance]
  ].map(([label, value]) => reportItem(label, value == null ? 'Unavailable' : money.format(value))));
  document.getElementById('reportUpdated').textContent = 'All registrations · Updated ' + new Date().toLocaleTimeString() + ' · Refreshes every 30 seconds';
  const wings = document.getElementById('wingReport');
  wings.replaceChildren(...report.wings.map(w => reportItem('Wing ' + w.wing,
    `${w.families} families · ${w.members} members · ${money.format(w.collected)} verified · ${money.format(w.pending)} pending (${w.pendingCount})`)));
  if (!wings.childElementCount) wings.textContent = 'No registrations yet.';
  const list = document.getElementById('expenseList');
  expenseForm.hidden = expenses === null;
  list.replaceChildren();
  if (!expenses) list.textContent = 'Ledger unavailable. Check the Supabase connection and apply supabase/pooja_expenses.sql.';
  else if (!expenses.length) list.textContent = 'No expenses recorded yet.';
  else for (const entry of expenses) {
    const item = reportItem(entry.description, entry.spent_on + ' · ' + money.format(entry.amount_paise / 100));
    item.append(makeButton('Remove', 'button-danger', () => {
      if (confirm('Remove ' + entry.description + ' from the expense ledger?')) changeExpense('DELETE', {id:entry.id});
    }));
    list.append(item);
  }
}

let savingExpense = false;
async function changeExpense(method, body) {
  if (savingExpense) return;
  savingExpense = true;
  const status = document.getElementById('expenseStatus');
  status.textContent = 'Updating the ledger...';
  try {
    const response = await fetch('/api/admin/pooja-expenses', {method, headers:{'Content-Type':'application/json'}, body:JSON.stringify(body)});
    if (response.status === 401) return showLogin('Please sign in again.');
    if (!response.ok) throw new Error((await readApiResponse(response)).error);
    if (method === 'POST') {
      expenseForm.reset();
      expenseForm.elements.date.value = todayIST();
    }
    status.textContent = 'Ledger updated.';
    if (!adminDashboard.hidden) await loadRegistrations();
  } catch (error) {
    status.textContent = error.message || 'Refresh to check the expense before retrying.';
  } finally { savingExpense = false; }
}
expenseForm.addEventListener('submit', event => {
  event.preventDefault();
  changeExpense('POST', Object.fromEntries(new FormData(expenseForm)));
});


function showLogin(message = '') {
  reportRequest++;
  loadingReport = false;
  loginForm.hidden = false;
  adminDashboard.hidden = true;
  loginStatus.textContent = message;
}

function showDashboard() {
  loginForm.hidden = true;
  adminDashboard.hidden = false;
  loginStatus.textContent = '';
}

function makeCell(value, detail, label) {
  const cell = document.createElement('td');
  if (label) cell.dataset.label = label;
  const content = document.createElement('div');
  content.className = 'cell-value';
  if (value instanceof Node) {
    content.append(value);
  } else {
    const strong = document.createElement('strong');
    strong.textContent = value || '—';
    content.append(strong);
  }
  if (detail) {
    const small = document.createElement('span');
    small.className = 'cell-detail';
    small.textContent = detail;
    content.append(small);
  }
  cell.append(content);
  return cell;
}

function makeBadge(text, status) {
  const badge = document.createElement('span');
  badge.className = `status-badge status-${status}`;
  badge.textContent = text;
  return badge;
}

function paymentStatusLabel(status) {
  if (status === 'approved') return 'Payment Verified';
  if (status === 'pending') return 'Awaiting Review';
  return 'Rejected';
}

function makeButton(text, className, handler) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = `button ${className}`;
  button.textContent = text;
  button.addEventListener('click', handler);
  return button;
}

function formatPaymentAt(value) {
  if (!value) return '';
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return 'Invalid transaction date';
  return new Intl.DateTimeFormat('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'Asia/Kolkata'
  }).format(date);
}

function paymentDateTimeInput(value) {
  if (!value) return '';
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return '';
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23'
  }).formatToParts(date).map(part => [part.type, part.value]));
  return `${parts.year}-${parts.month}-${parts.day}T${parts.hour}:${parts.minute}`;
}

function updateEditAmountPreview() {
  const memberCount = Number(editFamilyMemberCount.value);
  if (!Number.isInteger(memberCount) || memberCount < 1 || memberCount > 50) {
    editAmountPreview.textContent = 'Enter between 1 and 50 family members.';
    return;
  }
  const amount = 1200 + Math.max(0, memberCount - 4) * 200;
  editAmountPreview.textContent = `Updated contribution: ${rupees.format(amount)} (recalculated when saved)`;
}

function openEditRegistration(registration) {
  document.getElementById('editRegistrationId').value = registration.id;
  document.getElementById('editFullName').value = registration.fullName || '';
  document.getElementById('editWing').value = registration.wing || '';
  document.getElementById('editFlatNumber').value = registration.flatNumber || '';
  editFamilyMemberCount.value = String(registration.familyMemberCount || 1);
  document.getElementById('editContactWhatsapp').value = registration.contactWhatsapp || '';
  document.getElementById('legacyReference').hidden = !registration.paymentReference;
  document.getElementById('legacyReference').style.display = registration.paymentReference ? 'grid' : 'none';
  document.getElementById('editPaymentReference').value = registration.paymentReference || '';
  document.getElementById('editPaymentAt').value = paymentDateTimeInput(registration.paymentAt);
  editRegistrationStatus.textContent = '';
  updateEditAmountPreview();
  editRegistrationDialog.showModal();
  document.getElementById('editFullName').focus();
}

function closeEditRegistration() {
  if (editRegistrationDialog.open) editRegistrationDialog.close();
}

function buildCouponUrl(registration) {
  const couponUrl = new URL('/pooja-coupon.html', window.location.origin);
  couponUrl.searchParams.set('token', registration.couponToken);
  return couponUrl.href;
}

function buildCouponMessage(registration) {
  return [
    `Namaste ${registration.fullName},`,
    '',
    'Your Godrej Nest Satyanarayan Pooja dinner coupon is ready.',
    '',
    '*View your family coupon:*',
    buildCouponUrl(registration),
    '',
    'Please show your coupon when you arrive for dinner on *26 January 2027*.',
    '',
    '— Godrej Nest Cultural Team'
  ].join('\n');
}

function renderSummary() {
  const pending = registrations.filter(item => item.paymentStatus === 'pending').length;
  const approved = registrations.filter(item => item.paymentStatus === 'approved').length;
  const rejected = registrations.filter(item => item.paymentStatus === 'rejected').length;
  const sent = registrations.filter(item => item.couponSentAt).length;
  registrationSummary.replaceChildren();
  [
    ['Families', registrations.length],
    ['Members', registrations.reduce((sum, row) => sum + row.familyMemberCount, 0)],
    ['Awaiting review', pending],
    ['Payment verified', approved],
    ['Rejected', rejected],
    ['Coupons sent', sent]
  ].forEach(([label, count]) => {
    const pill = document.createElement('span');
    pill.className = `summary-pill summary-pill-${label.toLowerCase().replace(/\s+/g, '-')}`;
    const strong = document.createElement('strong');
    strong.textContent = String(count);
    pill.append(strong, ` ${label}`);
    registrationSummary.append(pill);
  });
}

function populateWingFilter() {
  const selectedWing = registrationWingFilter.value;
  const wings = [...new Set(registrations.map(item => String(item.wing || '').trim()).filter(Boolean))]
    .sort((a, b) => a.localeCompare(b, 'en', { sensitivity: 'base' }));
  registrationWingFilter.replaceChildren(new Option('All wings', ''));
  wings.forEach(wing => registrationWingFilter.add(new Option(wing, wing)));
  registrationWingFilter.value = wings.some(wing => wing.toLowerCase() === selectedWing.toLowerCase()) ? selectedWing : '';
}

function getFilteredRegistrations() {
  const searchTerm = registrationSearch.value.trim().toLowerCase();
  const selectedWing = registrationWingFilter.value.toLowerCase();
  const selectedPaymentStatus = registrationPaymentFilter.value;
  const selectedCouponStatus = registrationCouponFilter.value;

  return registrations.filter(registration => {
    const matchesSearch = !searchTerm || [
      registration.fullName,
      registration.wing,
      registration.flatNumber,
      registration.contactWhatsapp,
      registration.paymentReference,
      registration.couponCode
    ].some(value => String(value || '').toLowerCase().includes(searchTerm));
    const matchesWing = !selectedWing || String(registration.wing || '').toLowerCase() === selectedWing;
    const matchesPayment = !selectedPaymentStatus || registration.paymentStatus === selectedPaymentStatus;
    const hasCoupon = Boolean(registration.couponCode);
    const isShared = Boolean(registration.couponSentAt);
    const matchesCoupon = !selectedCouponStatus ||
      (selectedCouponStatus === 'shared' && isShared) ||
      (selectedCouponStatus === 'not-shared' && hasCoupon && !isShared) ||
      (selectedCouponStatus === 'not-issued' && !hasCoupon);
    return matchesSearch && matchesWing && matchesPayment && matchesCoupon;
  });
}

function renderRows() {
  registrationRows.replaceChildren();
  if (registrations.length === 0) {
    registrationFilterResults.textContent = '';
    const row = document.createElement('tr');
    row.className = 'empty-row-wrap';
    const cell = document.createElement('td');
    cell.colSpan = 9;
    cell.className = 'empty-row';
    cell.textContent = 'No family registrations yet.';
    row.append(cell);
    registrationRows.append(row);
    return;
  }

  const filteredRegistrations = getFilteredRegistrations();
  registrationFilterResults.textContent = `Showing ${filteredRegistrations.length} of ${registrations.length} families.`;
  if (filteredRegistrations.length === 0) {
    const row = document.createElement('tr');
    row.className = 'empty-row-wrap';
    const cell = document.createElement('td');
    cell.colSpan = 9;
    cell.className = 'empty-row';
    cell.textContent = 'No family registrations match these filters.';
    row.append(cell);
    registrationRows.append(row);
    return;
  }

  filteredRegistrations.forEach(registration => {
    const row = document.createElement('tr');
    row.append(
      makeCell(registration.fullName, `Submitted ${formatPaymentAt(registration.createdAt)}`, 'Family'),
      makeCell(registration.wing || '—', `Flat ${registration.flatNumber || '—'}`, 'Wing / flat'),
      makeCell(`${registration.familyMemberCount} people`, rupees.format(registration.totalAmountRupees), 'People / amount'),
      makeCell(registration.contactWhatsapp ? `+91 ${registration.contactWhatsapp}` : 'No number supplied', '', 'WhatsApp'),
      makeCell(formatPaymentAt(registration.paymentAt) || 'Time unavailable', registration.paymentReference || 'Reported by family', 'Payment time (IST)'),
      makeCell(makeBadge(paymentStatusLabel(registration.paymentStatus), registration.paymentStatus), '', 'Payment status'),
      makeCell(registration.couponCode ? makeCouponCode(registration.couponCode) : '—', '', 'Dinner coupon serial'),
      makeCell(
        registration.couponSentAt ? makeBadge('Sent', 'approved') : registration.couponCode ? makeBadge('Not sent', 'pending') : '—',
        registration.couponSentAt
          ? `Serial ${registration.couponCode} · sent ${formatPaymentAt(registration.couponSentAt)}`
          : registration.couponCode ? `Serial ${registration.couponCode} has not been shared yet` : '',
        'Coupon sent status'
      ),
      makeActions(registration)
    );
    registrationRows.append(row);
  });
}
function makeCouponCode(code) {
  const element = document.createElement('span');
  element.className = 'coupon-code';
  element.textContent = code;
  return element;
}

function makeActions(registration) {
  const cell = document.createElement('td');
  cell.dataset.label = 'Actions';
  const actions = document.createElement('div');
  actions.className = 'row-actions';
  if (registration.paymentStatus === 'pending') {
    actions.append(
      makeButton('Approve + coupon', 'button-primary', () => updateRegistration(registration.id, 'approve')),
      makeButton('Reject', 'button-reject', () => updateRegistration(registration.id, 'reject'))
    );
  } else if (registration.paymentStatus === 'approved' && registration.couponCode) {
    if (registration.couponToken) {
      const previewLink = document.createElement('a');
      previewLink.className = 'button button-outline';
      previewLink.textContent = 'Preview coupon';
      previewLink.href = buildCouponUrl(registration);
      previewLink.target = '_blank';
      previewLink.rel = 'noopener noreferrer';
      actions.append(previewLink);

      actions.append(makeButton('Copy link', 'button-outline', async () => {
        try {
          await navigator.clipboard.writeText(buildCouponUrl(registration));
          dashboardStatus.classList.add('is-success');
          dashboardStatus.textContent = 'Private coupon link copied.';
        } catch {
          dashboardStatus.classList.remove('is-success');
          dashboardStatus.textContent = 'Could not copy the coupon link. Open Preview coupon and copy its address.';
        }
      }));
    } else {
      const warning = document.createElement('span');
      warning.className = 'cell-detail';
      warning.textContent = 'Run the updated Pooja migration to create a private coupon link.';
      actions.append(warning);
    }

    if (registration.couponToken && /^[6-9]\d{9}$/.test(registration.contactWhatsapp || '')) {
      const shareLink = document.createElement('a');
      shareLink.className = 'button button-share';
      shareLink.textContent = 'Open WhatsApp';
      shareLink.href = `https://wa.me/91${encodeURIComponent(registration.contactWhatsapp)}?text=${encodeURIComponent(buildCouponMessage(registration))}`;
      shareLink.target = '_blank';
      shareLink.rel = 'noopener noreferrer';
      shareLink.addEventListener('click', () => {
        dashboardStatus.classList.add('is-success');
        dashboardStatus.textContent = 'WhatsApp opened. Send the private coupon link, then return and mark it sent.';
      });
      actions.append(shareLink);
    } else if (!/^[6-9]\d{9}$/.test(registration.contactWhatsapp || '')) {
      const warning = document.createElement('span');
      warning.className = 'cell-detail';
      warning.textContent = 'No valid WhatsApp number; share manually.';
      actions.append(warning);
    }
    if (!registration.couponSentAt && registration.couponToken) {
      actions.append(makeButton('Mark serial sent', 'button-primary', () => updateRegistration(registration.id, 'mark-sent')));
    }
  }
  if (/^[6-9]\d{9}$/.test(registration.contactWhatsapp || '')) {
    const reminder = document.createElement('a');
    const template = {
      pending: ['Payment reminder', `We are checking your ${rupees.format(registration.totalAmountRupees)} contribution. Please confirm the payment date and time in IST. If you have already paid, please do not pay again.`],
      approved: ['Dinner reminder', `Please bring your family dinner coupon for ${registration.familyMemberCount} people on 26 January 2027. Dinner is between A and B Wing. Please show your coupon QR at the entrance.`],
      rejected: ['Review reminder', 'We could not verify your payment. Please contact the Cultural Team with the date and time of your payment before trying again.']
    }[registration.paymentStatus];
    reminder.textContent = template[0] + ' ? WhatsApp';
    reminder.className = 'button button-outline';
    reminder.target = '_blank';
    reminder.rel = 'noopener noreferrer';
    reminder.href = 'https://wa.me/91' + registration.contactWhatsapp + '?text=' + encodeURIComponent(
      `Namaste ${registration.fullName},\nGodrej Nest Satyanarayan Pooja\n${template[1]}\nGodrej Nest Cultural Team`);
    actions.append(reminder);
  }
  actions.append(
    makeButton('Edit', 'button-outline', () => openEditRegistration(registration)),
    makeButton('Delete', 'button-danger', () => deleteRegistration(registration))
  );
  cell.append(actions);
  return cell;
}

async function readApiResponse(response) {
  const text = await response.text();
  try {
    return text ? JSON.parse(text) : {};
  } catch {
    if (response.status === 404) {
      throw new Error('The admin service is not available on this deployment. Please contact the Cultural Team.');
    }
    throw new Error('The admin service returned an unexpected response. Please try again later.');
  }
}

async function loadRegistrations(quiet = false) {
  const request = ++reportRequest;
  loadingReport = true;
  if (quiet !== true) {
    dashboardStatus.classList.remove('is-success');
    dashboardStatus.textContent = 'Loading family registrations…';
  }
  try {
    const response = await fetch('/api/admin/pooja-registrations', { cache: 'no-store' });
    const result = await readApiResponse(response);
    if (request !== reportRequest) return;
    if (response.status === 401) {
      showLogin('Please sign in to continue.');
      return;
    }
    if (!response.ok) throw new Error(result.error || 'Could not load registrations.');
    registrations = result.registrations;
    showDashboard();
    renderSummary();
    renderReport(result);
    populateWingFilter();
    renderRows();
    if (quiet !== true) dashboardStatus.textContent = '';
  } catch (error) {
    if (request !== reportRequest) return;
    if (quiet === true) document.getElementById('reportUpdated').textContent = 'Refresh failed. Showing previous totals.';
    else showLogin(error.message || 'Could not load registrations.');
  } finally {
    if (request === reportRequest) loadingReport = false;
  }
}

setInterval(() => {
  if (!adminDashboard.hidden && !document.hidden && !loadingReport && !savingExpense &&
      !document.querySelector('dialog[open]')) loadRegistrations(true);
}, 30000);

async function updateRegistration(id, action) {
  const confirmText = action === 'approve'
    ? 'Approve this payment and issue a unique dinner coupon for this family?'
    : action === 'reject'
      ? 'Reject this payment? The family will not receive a dinner coupon.'
      : `Confirm that you shared dinner coupon serial ${registrations.find(item => item.id === id)?.couponCode || 'unknown'}?`;
  if (!window.confirm(confirmText)) return;

  dashboardStatus.classList.remove('is-success');
  dashboardStatus.textContent = 'Updating registration…';
  try {
    const response = await fetch('/api/admin/pooja-registrations', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, action })
    });
    const result = await readApiResponse(response);
    if (response.status === 401) {
      showLogin('Your admin session expired. Please sign in again.');
      return;
    }
    if (!response.ok) throw new Error(result.error || 'Could not update this registration.');
    const successMessage = action === 'approve'
      ? `Payment verified. Dinner coupon ${result.registration.couponCode} issued.`
      : action === 'reject'
        ? 'Payment rejected.'
        : `Serial ${result.registration.couponCode} marked sent.`;
    await loadRegistrations();
    dashboardStatus.classList.add('is-success');
    dashboardStatus.textContent = successMessage;
  } catch (error) {
    dashboardStatus.classList.remove('is-success');
    dashboardStatus.textContent = error.message || 'Could not update this registration.';
  }
}

async function deleteRegistration(registration) {
  const confirmText = `Permanently delete the registration for ${registration.fullName}?${registration.couponToken ? ' Its private coupon link will stop working.' : ''}`;
  if (!window.confirm(confirmText)) return;

  dashboardStatus.classList.remove('is-success');
  dashboardStatus.textContent = 'Deleting family registration…';
  try {
    const response = await fetch('/api/admin/pooja-registrations', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: registration.id })
    });
    const result = await readApiResponse(response);
    if (response.status === 401) {
      showLogin('Your admin session expired. Please sign in again.');
      return;
    }
    if (!response.ok) throw new Error(result.error || 'Could not delete this registration.');
    await loadRegistrations();
    dashboardStatus.classList.add('is-success');
    dashboardStatus.textContent = `Deleted the registration for ${registration.fullName}.`;
  } catch (error) {
    dashboardStatus.classList.remove('is-success');
    dashboardStatus.textContent = error.message || 'Could not delete this registration.';
  }
}

editFamilyMemberCount.addEventListener('input', updateEditAmountPreview);
document.getElementById('cancelEditRegistration').addEventListener('click', closeEditRegistration);
document.getElementById('cancelEditRegistrationFooter').addEventListener('click', closeEditRegistration);

editRegistrationForm.addEventListener('submit', async event => {
  event.preventDefault();
  editRegistrationStatus.textContent = '';
  if (!editRegistrationForm.reportValidity()) return;

  const paymentReference = document.getElementById('editPaymentReference').value.trim();
  const paymentAt = document.getElementById('editPaymentAt').value;
  if (!paymentReference && !paymentAt) {
    editRegistrationStatus.textContent = 'Keep a transaction/reference ID or the transaction date and time.';
    document.getElementById('editPaymentReference').focus();
    return;
  }

  saveRegistrationEdit.disabled = true;
  saveRegistrationEdit.textContent = 'Saving…';
  try {
    const response = await fetch('/api/admin/pooja-registrations', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        id: Number(document.getElementById('editRegistrationId').value),
        action: 'edit',
        fullName: document.getElementById('editFullName').value.trim(),
        wing: document.getElementById('editWing').value.trim(),
        flatNumber: document.getElementById('editFlatNumber').value.trim(),
        familyMemberCount: Number(editFamilyMemberCount.value),
        contactWhatsapp: document.getElementById('editContactWhatsapp').value.trim(),
        paymentReference,
        paymentAt
      })
    });
    const result = await readApiResponse(response);
    if (response.status === 401) {
      closeEditRegistration();
      showLogin('Your admin session expired. Please sign in again.');
      return;
    }
    if (!response.ok) throw new Error(result.error || 'Could not save these changes.');
    const updatedName = result.registration.fullName;
    closeEditRegistration();
    await loadRegistrations();
    dashboardStatus.classList.add('is-success');
    dashboardStatus.textContent = `Updated the registration for ${updatedName}.`;
  } catch (error) {
    editRegistrationStatus.textContent = error.message || 'Could not save these changes.';
  } finally {
    saveRegistrationEdit.disabled = false;
    saveRegistrationEdit.textContent = 'Save changes';
  }
});

loginForm.addEventListener('submit', async event => {
  event.preventDefault();
  loginStatus.textContent = 'Signing in…';
  try {
    const response = await fetch('/api/admin/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password: document.getElementById('adminPassword').value })
    });
    const result = await readApiResponse(response);
    if (!response.ok) throw new Error(result.error || 'Could not sign in.');
    document.getElementById('adminPassword').value = '';
    await loadRegistrations();
  } catch (error) {
    loginStatus.textContent = error.message || 'Could not sign in.';
  }
});

document.getElementById('refreshRegistrations').addEventListener('click', loadRegistrations);
document.getElementById('logoutAdmin').addEventListener('click', async () => {
  try {
    const response = await fetch('/api/admin/logout', { method: 'POST' });
    if (!response.ok) throw new Error('Could not sign out. Please try again.');
    registrations = [];
    showLogin('You have signed out.');
  } catch (error) {
    dashboardStatus.textContent = error.message || 'Could not sign out.';
  }
});

[registrationSearch, registrationWingFilter, registrationPaymentFilter, registrationCouponFilter].forEach(control => {
  control.addEventListener(control === registrationSearch ? 'input' : 'change', renderRows);
});
document.getElementById('clearRegistrationFilters').addEventListener('click', () => {
  registrationSearch.value = '';
  registrationWingFilter.value = '';
  registrationPaymentFilter.value = '';
  registrationCouponFilter.value = '';
  renderRows();
  registrationSearch.focus();
});

showLogin();
loadRegistrations();
