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

function makeCommunityBadge(label, icon, className) {
  const badge = document.createElement('span');
  badge.className = `community-badge ${className}`;
  const mark = document.createElement('span');
  mark.className = 'community-badge-icon';
  mark.setAttribute('aria-hidden', 'true');
  mark.textContent = icon;
  badge.append(mark, document.createTextNode(label));
  return badge;
}

function makeCommunityProgressStep(label, icon, state) {
  const step = document.createElement('li');
  step.className = `community-progress-step ${state}`;
  const marker = document.createElement('span');
  marker.className = 'community-progress-marker';
  marker.setAttribute('aria-hidden', 'true');
  marker.textContent = icon;
  const text = document.createElement('span');
  text.className = 'community-progress-label';
  text.textContent = label;
  step.append(marker, text);
  return step;
}

function renderCommunity(data) {
  const stats = document.getElementById('communityStats');
  const values = [
    ['communityFamiliesTotal', 'Families registered', data.totals.families],
    ['communityPeopleTotal', 'People count', data.totals.people],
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
    const paymentBadge = family.paymentStatus === 'approved'
      ? makeCommunityBadge('Payment verified', '✓', 'community-payment-approved')
      : family.paymentStatus === 'rejected'
        ? makeCommunityBadge('Payment not verified', '!', 'community-payment-rejected')
        : makeCommunityBadge('Payment under review', '◷', 'community-payment-pending');
    const couponBadge = family.couponSent
      ? makeCommunityBadge('Dinner coupon shared', '✓', 'community-coupon-sent')
      : makeCommunityBadge('Dinner coupon not shared yet', '…', 'community-coupon-pending');
    badges.append(paymentBadge, couponBadge);
    const paymentComplete = family.paymentStatus === 'approved';
    const paymentRejected = family.paymentStatus === 'rejected';
    const progress = document.createElement('ol');
    progress.className = 'community-progress';
    progress.setAttribute('aria-label', `Registration progress for ${family.fullName}`);
    progress.append(
      makeCommunityProgressStep('Registered', '✓', 'is-complete'),
      makeCommunityProgressStep('Payment verified', paymentRejected ? '!' : paymentComplete ? '✓' : '2', paymentRejected ? 'is-rejected' : paymentComplete ? 'is-complete' : 'is-current'),
      makeCommunityProgressStep('Coupon shared', family.couponSent ? '✓' : '3', family.couponSent ? 'is-complete' : paymentComplete ? 'is-current' : 'is-waiting')
    );
    identity.append(name, badges, progress);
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
    document.dispatchEvent(new CustomEvent('pooja-wings', { detail: result.wings || [] }));
    renderCommunity(result);
    communityStatus.textContent = `Live community registrations · updated ${new Intl.DateTimeFormat('en-IN', { timeStyle: 'short' }).format(new Date())}`;
  } catch (error) {
    document.dispatchEvent(new CustomEvent('pooja-wings', { detail: null }));
    communityStatus.textContent = error.message || 'Live registration details are temporarily unavailable.';
  }
}

if (communityPanel && communityList && communityStatus) {
  refreshCommunity();
  window.setInterval(refreshCommunity, 60_000);
  document.addEventListener('visibilitychange', refreshCommunity);
}
