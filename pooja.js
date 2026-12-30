const form = document.getElementById('poojaRegistrationForm');
const familyMemberCountInput = document.getElementById('familyMemberCount');
const additionalMemberCountInput = document.getElementById('additionalMemberCount');
const totalAmount = document.getElementById('totalAmount');
const amountBreakdown = document.getElementById('amountBreakdown');
const paymentReference = document.getElementById('paymentReference');
const paymentAt = document.getElementById('paymentAt');
const submitButton = document.getElementById('submitRegistration');
const formStatus = document.getElementById('formStatus');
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
  maximumFractionDigits: 0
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

additionalMemberCountInput.addEventListener('input', () => {
  document.getElementById('paymentConfirmed').checked = false;
  updateAmount();
});
updateAmount();

const familyProgressFields = ['fullName', 'wing', 'flatNumber', 'contactWhatsapp', 'additionalMemberCount']
  .map(id => document.getElementById(id))
  .filter(Boolean);
const paymentConfirmedInput = document.getElementById('paymentConfirmed');

function updateRegistrationProgress(allComplete = false) {
  if (!registrationProgressSteps.length) return;
  const familyComplete = familyProgressFields.length > 0 && familyProgressFields.every(field => field.value.trim() && field.checkValidity());
  const paymentComplete = familyComplete && Boolean(paymentReference.value.trim() && paymentConfirmedInput?.checked);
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

[...familyProgressFields, paymentReference, paymentAt, paymentConfirmedInput].filter(Boolean).forEach(field => {
  field.addEventListener('input', () => updateRegistrationProgress());
  field.addEventListener('change', () => updateRegistrationProgress());
});
updateRegistrationProgress();

form.addEventListener('submit', async event => {
  event.preventDefault();
  formStatus.classList.remove('is-error');
  formStatus.textContent = '';

  if (!form.reportValidity()) return;
  if (!paymentReference.value.trim()) {
    formStatus.classList.add('is-error');
    formStatus.textContent = 'Enter a transaction/reference ID.';
    paymentReference.focus();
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
        familyMemberCount: Number(familyMemberCountInput.value) + Number(additionalMemberCountInput.value),
        contactWhatsapp: document.getElementById('contactWhatsapp').value.trim(),
        paymentReference: paymentReference.value.trim(),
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
    if (!response.ok) throw new Error(result.error || 'Could not submit your registration.');
    const successMessage = `Thank you, ${result.fullName}. Your registration is received for ${result.familyMemberCount} people. Contribution: ${rupees.format(result.totalAmountRupees)}. The Cultural Team will verify your payment.`;
    formStatus.textContent = successMessage;
    successDialogMessage.textContent = successMessage;
    updateRegistrationProgress(true);
    successDialog.showModal();
    form.reset();
    additionalMemberCountInput.value = '0';
    updateAmount();
  } catch (error) {
    formStatus.classList.add('is-error');
    formStatus.textContent = error.message || 'Could not submit your registration. Please try again.';
  } finally {
    submitButton.disabled = false;
    submitButton.innerHTML = 'Submit family registration <span aria-hidden="true">↗</span>';
  }
});

document.getElementById('closeRegistrationSuccess').addEventListener('click', () => {
  successDialog.close();
  updateRegistrationProgress();
});
