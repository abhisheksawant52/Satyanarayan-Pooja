const couponMain = document.getElementById('couponMain');
const couponLoading = document.getElementById('couponLoading');
const couponError = document.getElementById('couponError');
const couponErrorMessage = document.getElementById('couponErrorMessage');
const dinnerCoupon = document.getElementById('dinnerCoupon');
const couponTicket = dinnerCoupon?.querySelector('.coupon-ticket');
const token = new URLSearchParams(window.location.search).get('token') || '';
const couponReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
let couponTiltFrame = 0;

function updateCouponScrollTilt() {
  couponTiltFrame = 0;
  if (!couponTicket || couponReducedMotion) return;
  const bounds = couponTicket.getBoundingClientRect();
  const viewportCenter = window.innerHeight / 2;
  const cardCenter = bounds.top + bounds.height / 2;
  const distance = Math.max(-1, Math.min(1, (cardCenter - viewportCenter) / Math.max(viewportCenter, 1)));
  couponTicket.style.setProperty('--coupon-scroll-tilt', `${(-distance * 1.25).toFixed(2)}deg`);
}

function scheduleCouponScrollTilt() {
  if (couponTiltFrame || couponReducedMotion) return;
  couponTiltFrame = requestAnimationFrame(updateCouponScrollTilt);
}

if (!couponReducedMotion) {
  window.addEventListener('scroll', scheduleCouponScrollTilt, { passive: true });
  window.addEventListener('resize', scheduleCouponScrollTilt, { passive: true });
}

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
    if (typeof qrcode === 'function') {
      const qr = qrcode(0, 'M');
      qr.addData('GN2027:' + token);
      qr.make();
      const image = document.getElementById('couponQr');
      image.src = qr.createDataURL(8, 32);
      image.hidden = false;
    }
    couponLoading.hidden = true;
    dinnerCoupon.hidden = false;
    const envelope = document.getElementById('couponEnvelope');
    if (!couponReducedMotion && envelope?.showModal) {
      envelope.showModal();
      envelope.querySelector('button').onclick = () => envelope.close();
      setTimeout(() => envelope.close(), 2250);
    }
    couponMain.setAttribute('aria-busy', 'false');
    requestAnimationFrame(() => {
      dinnerCoupon.classList.add('is-visible');
      scheduleCouponScrollTilt();
    });
  } catch (error) {
    showCouponError(error.message || 'Could not load this coupon. Please try again later.');
  }
}

loadCoupon();
