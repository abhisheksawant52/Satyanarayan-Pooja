const couponMain = document.getElementById('couponMain');
const couponLoading = document.getElementById('couponLoading');
const couponError = document.getElementById('couponError');
const couponErrorMessage = document.getElementById('couponErrorMessage');
const dinnerCoupon = document.getElementById('dinnerCoupon');
const couponActions = document.getElementById('couponActions');
const couponActionStatus = document.getElementById('couponActionStatus');
const couponTicket = document.querySelector('.coupon-ticket');
const couponFront = document.querySelector('.ticket-front');
const couponBack = document.getElementById('couponBack');
const flipCouponButton = document.getElementById('flipCoupon');
const token = new URLSearchParams(window.location.search).get('token') || '';
let couponLink = window.location.href;
let couponCode = '';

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
    couponCode = coupon.couponCode;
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

document.getElementById('shareCoupon').addEventListener('click', async () => {
  const shareData = {
    title: 'Godrej Nest Satyanarayan Pooja dinner coupon',
    text: `Here is your dinner coupon for ${document.getElementById('couponFullName').textContent}. Dinner shared with our Godrej Nest community. Serial number: ${couponCode}`,
    url: couponLink
  };
  try {
    if (navigator.share) {
      await navigator.share(shareData);
      couponActionStatus.textContent = 'Coupon link shared.';
    } else {
      await navigator.clipboard.writeText(couponLink);
      couponActionStatus.textContent = 'Private coupon link copied. You can paste it into a message.';
    }
  } catch (error) {
    if (error.name !== 'AbortError') couponActionStatus.textContent = 'Could not share the link. Copy it from the address bar.';
  }
});

document.getElementById('copyCouponCode').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(couponCode);
    couponActionStatus.textContent = 'Coupon serial number copied.';
  } catch {
    couponActionStatus.textContent = 'Could not copy the serial number. Select it on the coupon to copy.';
  }
});

document.getElementById('printCoupon').addEventListener('click', () => window.print());

loadCoupon();
