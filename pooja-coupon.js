const couponMain = document.getElementById('couponMain');
const couponLoading = document.getElementById('couponLoading');
const couponError = document.getElementById('couponError');
const couponErrorMessage = document.getElementById('couponErrorMessage');
const dinnerCoupon = document.getElementById('dinnerCoupon');
const token = new URLSearchParams(window.location.search).get('token') || '';

function showCouponError(message) {
  couponLoading.hidden = true;
  dinnerCoupon.hidden = true;
  couponErrorMessage.textContent = message;
  couponError.hidden = false;
  couponMain.setAttribute('aria-busy', 'false');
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
    couponLoading.hidden = true;
    dinnerCoupon.hidden = false;
    couponMain.setAttribute('aria-busy', 'false');
    requestAnimationFrame(() => dinnerCoupon.classList.add('is-visible'));
  } catch (error) {
    showCouponError(error.message || 'Could not load this coupon. Please try again later.');
  }
}

loadCoupon();
