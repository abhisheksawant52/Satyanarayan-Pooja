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

function updateAmount() {
  const additionalMembers = Number(additionalMemberCountInput.value);
  if (!Number.isInteger(additionalMembers) || additionalMembers < 0 || additionalMembers > 46) {
    totalAmount.textContent = '—';
    totalAmount.classList.remove('is-updating');
    amountBreakdown.textContent = 'Enter between 0 and 46 additional family members';
    return;
  }

  totalAmount.textContent = rupees.format(amountForMembers(INCLUDED_MEMBERS + additionalMembers));
  totalAmount.classList.remove('is-updating');
  void totalAmount.offsetWidth;
  totalAmount.classList.add('is-updating');
  amountBreakdown.textContent = additionalMembers
    ? `${rupees.format(BASE_AMOUNT_RUPEES)} base + ${localizedNumber.format(additionalMembers)} × ${rupees.format(EXTRA_MEMBER_AMOUNT_RUPEES)} extra`
    : 'Includes the first 4 people';
}

additionalMemberCountInput.addEventListener('input', updateAmount);
updateAmount();

const familyProgressFields = ['fullName', 'wing', 'flatNumber', 'contactWhatsapp', 'additionalMemberCount']
  .map(id => document.getElementById(id))
  .filter(Boolean);
const paymentConfirmedInput = document.getElementById('paymentConfirmed');

function updateRegistrationProgress(allComplete = false) {
  if (!registrationProgressSteps.length) return;
  const familyComplete = familyProgressFields.length > 0 && familyProgressFields.every(field => field.value.trim() && field.checkValidity());
  const paymentComplete = familyComplete && Boolean((paymentReference.value.trim() || paymentAt.value) && paymentConfirmedInput?.checked);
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
  if (!paymentReference.value.trim() && !paymentAt.value) {
    formStatus.classList.add('is-error');
    formStatus.textContent = 'Enter a transaction/reference ID or the transaction date and time.';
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
