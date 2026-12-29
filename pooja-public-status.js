const communityPanel = document.getElementById('communityPanel');
const communityList = document.getElementById('communityRegistrations');
const communityStatus = document.getElementById('communityStatus');

function addStat(id, label, value) {
  const card = document.createElement('article');
  card.className = 'community-stat';
  const number = document.createElement('strong');
  number.id = id;
  number.textContent = String(value);
  const caption = document.createElement('span');
  caption.textContent = label;
  card.append(number, caption);
  return card;
}

function renderCommunity(data) {
  const stats = document.getElementById('communityStats');
  stats.replaceChildren(
    addStat('communityFamiliesTotal', 'Families registered', data.totals.families),
    addStat('communityPeopleTotal', 'People registered', data.totals.people),
    addStat('communityPaymentsApproved', 'Payments verified', data.totals.paymentsApproved),
    addStat('communityCouponsSent', 'Dinner coupons sent', data.totals.couponsSent)
  );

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
    identity.append(name);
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
