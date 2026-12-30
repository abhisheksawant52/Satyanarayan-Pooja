const form = document.getElementById('poojaRegistrationForm');
const familyMemberCountInput = document.getElementById('familyMemberCount');
const additionalMemberCountInput = document.getElementById('additionalMemberCount');
const donationAmount = document.getElementById('donationAmount');
const amountInput = donationAmount || additionalMemberCountInput;
let donationsReady = false;
let donationCheckFailed = false;
const totalAmount = document.getElementById('totalAmount');
const amountBreakdown = document.getElementById('amountBreakdown');
const paymentState = document.getElementById('paymentState');
const paymentAt = document.getElementById('paymentAt');
const submitButton = document.getElementById('submitRegistration');
const submitLabel = submitButton.innerHTML;
const formStatus = document.getElementById('formStatus');
const duplicateDialog = document.getElementById('duplicateDialog');
document.getElementById('closeDuplicate')?.addEventListener('click', () => duplicateDialog.close());
duplicateDialog?.addEventListener('close', () => document.getElementById('fullName').focus());
const successDialog = document.getElementById('registrationSuccessDialog');
const successDialogMessage = document.getElementById('registrationSuccessMessage');
const registrationProgressSteps = [...document.querySelectorAll('[data-registration-step]')];

const BASE_AMOUNT_RUPEES = 1200;
const INCLUDED_MEMBERS = 4;
const EXTRA_MEMBER_AMOUNT_RUPEES = 200;
const localizedNumber = new Intl.NumberFormat('en-IN');
const rupees = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 0, maximumFractionDigits: donationAmount ? 2 : 0
});

function amountForMembers(memberCount) {
  return BASE_AMOUNT_RUPEES + Math.max(0, memberCount - INCLUDED_MEMBERS) * EXTRA_MEMBER_AMOUNT_RUPEES;
}

// Preserve the recipient and app identifier from the original printed QR.
const upiBase = 'upi://pay?pa=abhisheksawant51@okicici&pn=Abhishek%20Sawant&aid=uGICAgICg39_OAQ';
const upiId = document.getElementById('upiId');
upiId.value = new URL(upiBase).searchParams.get('pa');
document.getElementById('copyUpi').addEventListener('click', async () => {
  const status = document.getElementById('copyStatus');
  try {
    await navigator.clipboard.writeText(upiId.value);
    status.textContent = 'UPI ID copied';
  } catch {
    upiId.select();
    status.textContent = 'Select and copy the UPI ID above.';
  }
});

function updateCheckout(amount) {
  const apps = document.getElementById('upiApps');
  document.getElementById('upiCheckout').hidden = !amount;
  if (!amount) return;
  const uri = upiBase + '&am=' + amount.toFixed(2) + '&cu=INR';
  const android = /Android/i.test(navigator.userAgent);
  const ios = /iPhone|iPad|iPod/i.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  apps.hidden = !(android || ios);
  if (!apps.hidden) {
    // Target the selected app explicitly so Android's default UPI handler cannot take over.
    const appLink = (packageName, iosPrefix) => android
      ? uri.replace('upi:', 'intent:') + '#Intent;scheme=upi;package=' + packageName + ';end'
      : uri.replace('upi://pay', iosPrefix);
    const google = document.getElementById('payGoogle');
    document.getElementById('googleLabel').textContent = 'Pay ' + rupees.format(amount) + ' with Google Pay';
    google.href = appLink('com.google.android.apps.nbu.paisa.user', 'gpay://upi/pay');
    document.getElementById('payPhonePe').href = appLink('com.phonepe.app', 'phonepe://pay');
    document.getElementById('payPaytm').href = appLink('net.one97.paytm', 'paytmmp://upi/pay');
    const whatsapp = document.getElementById('payWhatsApp');
    whatsapp.hidden = !android;
    if (android) whatsapp.href = appLink('com.whatsapp');
    document.getElementById('manualAmount').textContent = rupees.format(amount);
  }
  if (typeof qrcode !== 'function') return;
  const qr = qrcode(0, 'M');
  qr.addData(uri);
  qr.make();
  document.getElementById('upiQr').src = qr.createDataURL(6, 24);
  document.getElementById('upiFrame').hidden = false;
}

function updateAmount() {
  if (donationAmount) {
    const valid = donationAmount.validity.valid && /^\d{1,8}(?:\.\d{1,2})?$/.test(donationAmount.value);
    const amount = valid ? Number(donationAmount.value) : null;
    totalAmount.textContent = valid ? rupees.format(amount) : '\u2014';
    amountBreakdown.textContent = donationCheckFailed ? 'Donations unavailable. Please reload or contact the Cultural Team.'
      : !donationsReady ? 'Checking donation availability...'
      : valid ? 'Voluntary contribution' : 'Enter a positive amount with up to two decimal places.';
    updateCheckout(donationsReady ? amount : null);
    submitButton.disabled = !donationsReady || !valid;
    return;
  }
  const additionalMembers = Number(additionalMemberCountInput.value);
  if (!additionalMemberCountInput.value || !Number.isInteger(additionalMembers) || additionalMembers < 0 || additionalMembers > 46) {
    updateCheckout(null);
    totalAmount.textContent = '—';
    totalAmount.classList.remove('is-updating');
    amountBreakdown.textContent = 'Enter between 0 and 46 additional family members';
    return;
  }

  const amount = amountForMembers(INCLUDED_MEMBERS + additionalMembers);
  updateCheckout(amount);
  totalAmount.textContent = rupees.format(amount);
  totalAmount.classList.remove('is-updating');
  void totalAmount.offsetWidth;
  totalAmount.classList.add('is-updating');
  amountBreakdown.textContent = additionalMembers
    ? `${rupees.format(BASE_AMOUNT_RUPEES)} base + ${localizedNumber.format(additionalMembers)} × ${rupees.format(EXTRA_MEMBER_AMOUNT_RUPEES)} extra`
    : 'Includes the first 4 people';
}

amountInput.addEventListener('input', () => {
  paymentConfirmedInput.checked = false;
  if (paymentStage !== 'pending') {
    setPaymentStage('pending');
  }
  updateAmount();
});
updateAmount();

const familyProgressFields = ['fullName', 'wing', 'flatNumber', 'contactWhatsapp', amountInput.id, 'donationDinnerCount']
  .map(id => document.getElementById(id))
  .filter(Boolean);
const paymentConfirmedInput = document.getElementById('paymentConfirmed');

let paymentStage = 'pending';
function updateRegistrationProgress(allComplete = false) {
  if (!registrationProgressSteps.length) return;
  const familyComplete = familyProgressFields.length > 0 && familyProgressFields.every(field => field.value.trim() && field.checkValidity());
  const paymentComplete = familyComplete && Boolean(paymentStage === 'done' && paymentAt.value && paymentConfirmedInput?.checked);
  const currentStep = allComplete ? 4 : paymentComplete ? 3 : familyComplete ? 2 : 1;

  registrationProgressSteps.forEach((step, index) => {
    const number = index + 1;
    const marker = step.querySelector('.progress-marker');
    const complete = allComplete || number < currentStep;
    step.classList.toggle('is-complete', complete);
    step.classList.toggle('is-current', number === currentStep && !allComplete);
    if (number === currentStep && !allComplete) step.setAttribute('aria-current', 'step');
    else step.removeAttribute('aria-current');
    if (marker) marker.textContent = complete ? '✓' : String(number);
  });
}

[...familyProgressFields, paymentState, paymentAt, paymentConfirmedInput].filter(Boolean).forEach(field => {
  field.addEventListener('input', () => updateRegistrationProgress());
  field.addEventListener('change', () => updateRegistrationProgress());
});
updateRegistrationProgress();

// Browser focus only signals a possible return. Only the team can verify payment.
const paymentReturn = document.getElementById('paymentReturn');

const draftKey = donationAmount ? 'pooja-2027-donation' : 'pooja-2027-payment';

let leftCheckout = false;

function setPaymentStage(stage) {
  paymentStage = stage;
  leftCheckout = false;
  paymentState.value = stage;
  const done = stage === 'done';
  document.getElementById('paymentHint').textContent = done
    ? 'Check the suggested IST time and correct it to match your payment app. The Cultural Team will verify the payment.'
    : 'Select Payment done only after your app confirms success.';
  document.getElementById('paymentTimeFields').hidden = !done;
  paymentAt.disabled = !done;
  if (done && !paymentAt.value) {
    // IST is UTC+05:30, independent of the device's local zone.
    paymentAt.value = new Date(Date.now() + 330 * 60000).toISOString().slice(0, 16);
  }
  paymentConfirmedInput.disabled = !done;
  if (!done) {
    paymentAt.value = '';
    paymentConfirmedInput.checked = false;
  }
  updateRegistrationProgress();
  try {
    if (stage === 'pending') {
      sessionStorage.removeItem(draftKey);
    } else {
      const fields = Object.fromEntries(familyProgressFields.map(field => [field.id, field.value]));
      sessionStorage.setItem(draftKey, JSON.stringify({ fields, stage, paymentAt: paymentAt.value, savedAt: Date.now() }));
    }
  } catch { /* Private browsing may disable storage. */ }
}

function askPaymentResult() {
  if (paymentReturn.open || document.hidden) return;
  leftCheckout = false;
  document.getElementById('returnAmount').textContent = totalAmount.textContent;
  paymentReturn.showModal();
}

function markDeparture() {
  if (paymentStage === 'initiated' && !paymentReturn.open) leftCheckout = true;
}

function checkReturn() {
  if (leftCheckout && paymentStage === 'initiated') askPaymentResult();
}

document.querySelectorAll('#upiApps a').forEach(link => {
  link.addEventListener('click', event => {
    if (paymentStage === 'done' || paymentConfirmedInput.checked) {
      event.preventDefault();
      askPaymentResult();
      return;
    }
    setPaymentStage('initiated');
  });
});
window.addEventListener('blur', markDeparture);
window.addEventListener('pagehide', markDeparture);
window.addEventListener('focus', checkReturn);
window.addEventListener('pageshow', checkReturn);
document.addEventListener('visibilitychange', () => document.hidden ? markDeparture() : checkReturn());
paymentState.addEventListener('change', () => {
  setPaymentStage(paymentState.value);
  if (paymentStage === 'done') paymentAt.focus();
});
document.getElementById('paidLater').addEventListener('click', () => paymentReturn.close());
document.getElementById('paidYes').addEventListener('click', () => {
  paymentReturn.close();
  setPaymentStage('done');
  paymentAt.focus();
});
document.getElementById('paidNo').addEventListener('click', () => {
  paymentReturn.close();
  paymentConfirmedInput.checked = false;
  setPaymentStage('pending');
  updateRegistrationProgress();
  document.getElementById('upiCheckout').scrollIntoView({ block: 'center' });
});
paymentAt.addEventListener('change', () => {
  paymentConfirmedInput.checked = false;
  if (paymentAt.value && paymentStage === 'done') setPaymentStage('done');
});
form.addEventListener('input', event => {
  if (paymentStage !== 'pending' && familyProgressFields.includes(event.target)) setPaymentStage(paymentStage);
});

function restorePaymentDraft() {
  let draft;
  try { draft = JSON.parse(sessionStorage.getItem(draftKey)); } catch { return; }
  if (!draft) return;
  if (!draft.fields || !['initiated', 'done'].includes(draft.stage) ||
      !(Date.now() - draft.savedAt < 30 * 60 * 1000)) {
    setPaymentStage('pending');
    return;
  }
  familyProgressFields.forEach(field => { field.value = draft.fields[field.id] || ''; });
  updateAmount();
  updateRegistrationProgress();
  paymentAt.value = draft.paymentAt || '';
  setPaymentStage(draft.stage);
  if (draft.stage === 'initiated') {
    leftCheckout = true;
    checkReturn();
  } else {
    paymentAt.focus();
  }
}
paymentConfirmedInput.disabled = true;
restorePaymentDraft();
if (donationAmount) {
  fetch('/api/pooja-registrations?donations=ready', {cache:'no-store'})
    .then(async response => {
      donationsReady = response.ok && (await response.json()).ready === true;
      donationCheckFailed = !donationsReady;
    })
    .catch(() => { donationCheckFailed = true; })
    .finally(updateAmount);
}

function showerFlowers() {
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
  const layer = document.createElement('div');
  layer.className = 'flower-shower';
  layer.setAttribute('aria-hidden', 'true');
  for (let i = 0; i < 38; i++) {
    const flower = document.createElement('i');
    flower.style.setProperty('--x', Math.random() * 100 + '%');
    flower.style.setProperty('--size', 13 + Math.random() * 17 + 'px');
    flower.style.setProperty('--delay', Math.random() * 1.2 + 's');
    flower.style.setProperty('--duration', 2.2 + Math.random() * 1.4 + 's');
    flower.style.setProperty('--sway', Math.random() * 150 - 75 + 'px');
    flower.style.setProperty('--petal', ['#ffba16','#fa7191','#ff7025'][i % 3]);
    for (const angle of [0, 45, 90, 135]) {
      const pair = document.createElement('b');
      pair.style.transform = 'rotate(' + angle + 'deg)';
      flower.append(pair);
    }
    layer.append(flower);
  }
  successDialog.append(layer);
  successDialog.addEventListener('close', () => layer.remove(), { once:true });
  setTimeout(() => layer.remove(), 5000);
}

form.addEventListener('submit', async event => {
  event.preventDefault();
  formStatus.classList.remove('is-error');
  formStatus.textContent = '';

  if (submitButton.disabled || !form.reportValidity()) return;
  if (paymentStage !== 'done' || !paymentAt.value || !paymentConfirmedInput.checked) {
    formStatus.classList.add('is-error');
    formStatus.textContent = 'Confirm a successful payment and enter the payment time before submitting.';
    paymentState.focus();
    return;
  }

  submitButton.disabled = true;
  submitButton.textContent = 'Submitting…';
  try {
    const response = await fetch('/api/pooja-registrations', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fullName: document.getElementById('fullName').value.trim(),
        wing: document.getElementById('wing').value.trim(),
        flatNumber: document.getElementById('flatNumber').value.trim(),
        ...(donationAmount ? {kind: 'donation', amount: donationAmount.value,
          familyMemberCount: Number(document.getElementById('donationDinnerCount').value)}
          : {familyMemberCount: Number(familyMemberCountInput.value) + Number(additionalMemberCountInput.value)}),
        contactWhatsapp: document.getElementById('contactWhatsapp').value.trim(),
        paymentStatus: paymentStage,
        paymentAt: paymentAt.value,
        paymentConfirmed: document.getElementById('paymentConfirmed').checked
      })
    });
    const responseText = await response.text();
    let result;
    try {
      result = JSON.parse(responseText);
    } catch (error) {
      console.error('Registration API returned a non-JSON response.', response.status, responseText.slice(0, 200));
      if (response.status === 404) {
        throw new Error('The registration service is not available on this deployment. Please contact the Cultural Team.');
      }
      if (!response.ok) {
        throw new Error('The registration service could not process your request. Please try again later.');
      }
      throw new Error('The registration service returned an unexpected response. Please try again later.');
    }
    if (duplicateDialog && response.status === 409 && result.alreadyRegistered === true) {
      formStatus.textContent = result.error;
      formStatus.classList.add('is-error');
      duplicateDialog.showModal();
      return;
    }
    if (!response.ok) throw new Error(result.error || 'Could not submit the form.');
    const successMessage = donationAmount
      ? `Thank you, ${result.fullName}. Your donation of ${rupees.format(result.totalAmountRupees)} is awaiting verification by the Cultural Team.` +
        (result.familyMemberCount ? ` Your dinner coupon for ${result.familyMemberCount} will be shared on WhatsApp after approval.` : '')
      : `Thank you, ${result.fullName}. Payment done - awaiting verification. Registration received for ${result.familyMemberCount} people. Contribution: ${rupees.format(result.totalAmountRupees)}. The Cultural Team will verify your payment.`;
    formStatus.textContent = successMessage;
    successDialogMessage.textContent = successMessage;
    successDialog.showModal();
    showerFlowers();
    setPaymentStage('pending');
    form.reset();
    if (!donationAmount) additionalMemberCountInput.value = '0';
    updateAmount();
    updateRegistrationProgress(true);
  } catch (error) {
    formStatus.classList.add('is-error');
    formStatus.textContent = donationAmount
      ? (error.message?.includes('already recorded') ? error.message : 'We could not confirm your donation submission. If you paid, do not pay again. Contact the Cultural Team.')
      : error.message || 'Could not submit your registration. Please try again.';
  } finally {
    submitButton.disabled = false;
    submitButton.innerHTML = submitLabel;
    if (donationAmount) updateAmount();
  }
});

document.getElementById('closeRegistrationSuccess').addEventListener('click', () => {
  successDialog.close();
  updateRegistrationProgress();
});
