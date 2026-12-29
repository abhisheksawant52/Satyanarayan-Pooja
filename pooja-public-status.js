const communityPanel = document.getElementById('communityPanel');
const communityList = document.getElementById('communityRegistrations');
const communityStatus = document.getElementById('communityStatus');

function addStat(id, label, value) {
  const card = document.createElement('article');
  card.className = 'community-stat';
  const number = document.createElement('strong');
  number.id = id;
  number.textContent = String(value);
  number.dataset.count = String(value);
  const caption = document.createElement('span');
  caption.textContent = label;
  card.append(number, caption);
  return card;
}

function animateCount(element, nextValue) {
  const currentValue = Number(element.dataset.count);
  element.dataset.count = String(nextValue);
  if (!Number.isFinite(currentValue)) {
    element.textContent = String(nextValue);
    element.classList.add('is-loaded');
    return;
  }
  if (currentValue === nextValue) return;

  const startedAt = performance.now();
  const duration = 650;
  element.classList.add('is-counting');
  function step(now) {
    const progress = Math.min((now - startedAt) / duration, 1);
    const eased = 1 - Math.pow(1 - progress, 3);
    element.textContent = String(Math.round(currentValue + (nextValue - currentValue) * eased));
    if (progress < 1) requestAnimationFrame(step);
    else element.classList.remove('is-counting');
  }
  requestAnimationFrame(step);
}

function renderCommunity(data) {
  const stats = document.getElementById('communityStats');
  const values = [
    ['communityFamiliesTotal', 'Families registered', data.totals.families],
    ['communityPeopleTotal', 'People registered', data.totals.people],
    ['communityPaymentsApproved', 'Payment verified', data.totals.paymentsApproved],
    ['communityCouponsSent', 'Dinner coupons sent', data.totals.couponsSent]
  ];
  if (!stats.dataset.loaded) {
    stats.replaceChildren(...values.map(([id, label, value]) => addStat(id, label, value)));
    stats.dataset.loaded = 'true';
  } else {
    values.forEach(([id, , value]) => animateCount(document.getElementById(id), value));
  }

  communityList.replaceChildren();
  if (!data.families.length) {
    const empty = document.createElement('li');
    empty.className = 'community-empty';
    empty.textContent = 'No family registrations yet.';
    communityList.append(empty);
    return;
  }

  data.families.forEach(family => {
    const item = document.createElement('li');
    item.className = 'community-row';

    const identity = document.createElement('div');
    identity.className = 'community-identity';
    const name = document.createElement('strong');
    name.textContent = family.fullName;
    const badges = document.createElement('div');
    badges.className = 'community-badges';
    const paymentBadge = document.createElement('span');
    paymentBadge.className = `community-badge community-payment-${family.paymentStatus}`;
    paymentBadge.textContent = family.paymentStatus === 'approved'
      ? 'Payment verified'
      : family.paymentStatus === 'rejected' ? 'Payment not verified' : 'Payment under review';
    const couponBadge = document.createElement('span');
    couponBadge.className = `community-badge ${family.couponSent ? 'community-coupon-sent' : 'community-coupon-pending'}`;
    couponBadge.textContent = family.couponSent ? 'Dinner coupon shared' : 'Dinner coupon not shared yet';
    badges.append(paymentBadge, couponBadge);
    identity.append(name, badges);
    const count = document.createElement('span');
    count.className = 'community-count';
    count.textContent = `${family.familyMemberCount} ${family.familyMemberCount === 1 ? 'person' : 'people'}`;
    item.append(identity, count);
    communityList.append(item);
  });
}

async function refreshCommunity() {
  if (document.hidden) return;
  try {
    const response = await fetch('/api/pooja-public-status', { cache: 'no-store' });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || 'Could not load the live registration list.');
    renderCommunity(result);
    communityStatus.textContent = `Live community registrations · updated ${new Intl.DateTimeFormat('en-IN', { timeStyle: 'short' }).format(new Date())}`;
  } catch (error) {
    communityStatus.textContent = error.message || 'Live registration details are temporarily unavailable.';
  }
}

if (communityPanel && communityList && communityStatus) {
  refreshCommunity();
  window.setInterval(refreshCommunity, 60_000);
  document.addEventListener('visibilitychange', refreshCommunity);
}
