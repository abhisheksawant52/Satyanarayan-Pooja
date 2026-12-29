const couponMain = document.getElementById('couponMain');
const couponLoading = document.getElementById('couponLoading');
const couponError = document.getElementById('couponError');
const couponErrorMessage = document.getElementById('couponErrorMessage');
const dinnerCoupon = document.getElementById('dinnerCoupon');
const couponActions = document.getElementById('couponActions');
const couponTicket = document.querySelector('.coupon-ticket');
const couponFront = document.querySelector('.ticket-front');
const couponBack = document.getElementById('couponBack');
const flipCouponButton = document.getElementById('flipCoupon');
const token = new URLSearchParams(window.location.search).get('token') || '';

function showCouponError(message) {
  couponLoading.hidden = true;
  dinnerCoupon.hidden = true;
  couponActions.hidden = true;
  couponErrorMessage.textContent = message;
  couponError.hidden = false;
  couponMain.setAttribute('aria-busy', 'false');
}

function setCouponFlipped(flipped) {
  couponTicket.classList.toggle('is-flipped', flipped);
  flipCouponButton.setAttribute('aria-pressed', String(flipped));
  flipCouponButton.textContent = flipped ? 'Back to coupon ↶' : 'See serial & event details ↻';
  couponFront.setAttribute('aria-hidden', String(flipped));
  couponFront.inert = flipped;
  couponBack.setAttribute('aria-hidden', String(!flipped));
  couponBack.inert = !flipped;
}

async function loadCoupon() {
  if (!/^[a-f0-9]{32,64}$/.test(token)) {
    showCouponError('Please ask the Cultural Team to share the private coupon link again.');
    return;
  }

  try {
    const response = await fetch(`/api/pooja-coupon?token=${encodeURIComponent(token)}`, { cache: 'no-store' });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || 'Please ask the Cultural Team to share a current coupon link.');

    const coupon = result.coupon;
    document.getElementById('couponFullName').textContent = coupon.fullName;
    document.getElementById('couponFamilyInfo').textContent = `${coupon.familyMemberCount} people · ${coupon.wing} Wing · Flat ${coupon.flatNumber}`;
    document.getElementById('couponCode').textContent = coupon.couponCode;
    setCouponFlipped(false);
    couponLoading.hidden = true;
    dinnerCoupon.hidden = false;
    couponActions.hidden = false;
    couponMain.setAttribute('aria-busy', 'false');
    requestAnimationFrame(() => dinnerCoupon.classList.add('is-visible'));
  } catch (error) {
    showCouponError(error.message || 'Could not load this coupon. Please try again later.');
  }
}

flipCouponButton.addEventListener('click', () => {
  setCouponFlipped(!couponTicket.classList.contains('is-flipped'));
});

loadCoupon();
