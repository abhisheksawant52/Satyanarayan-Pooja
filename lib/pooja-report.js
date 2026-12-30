const writeExcel = require('write-excel-file/node');

function summarize(rows, expenses, donations = []) {
  const wings = new Map();
  const empty = () => ({ families: 0, members: 0, collected: 0, pending: 0, pendingCount: 0 });
  const totals = empty();
  for (const row of rows) {
    const wing = row.wing.trim().toUpperCase();
    if (!wings.has(wing)) wings.set(wing, { wing, ...empty() });
    for (const item of [totals, wings.get(wing)]) {
      item.families++;
      item.members += row.familyMemberCount;
      if (row.paymentStatus === 'approved') item.collected += row.totalAmountRupees;
      if (row.paymentStatus === 'pending') {
        item.pending += row.totalAmountRupees;
        item.pendingCount++;
      }
    }
  }
  const paise = expenses?.reduce((sum, row) => sum + Number(row.amount_paise), 0);
  const donationSum = status => donations?.reduce((sum, row) =>
    sum + (row.payment_status === status ? Number(row.amount_paise) : 0), 0) ?? 0;
  const verified = donationSum('approved');
  const awaiting = donationSum('pending');
  return { ...totals, donationsVerified: donations ? verified / 100 : null,
    donationsPending: donations ? awaiting / 100 : null,
    combined: (totals.collected * 100 + verified) / 100,
    pendingCombined: (totals.pending * 100 + awaiting) / 100,
    spent: expenses ? paise / 100 : null,
    balance: expenses && donations ? (totals.collected * 100 + verified - paise) / 100 : null,
    wings: [...wings.values()].sort((a,b) => a.wing.localeCompare(b.wing, 'en', { numeric:true })) };
}

function workbook(rows, expenses, report, donations = []) {
  const amounts = item => [item.families, item.members, item.collected, item.pendingCount, item.pending];
  const stats = ['Families', 'Members', 'Collected INR', 'Pending families', 'Pending INR'];
  const sheets = {
    Overview: [['Families','Members','Registration INR','Pending families','Pending registrations INR','Verified donations INR','Pending donations INR','Total verified INR','Expenses INR', 'Balance INR'], [...amounts(report), report.donationsVerified ?? 'Unavailable', report.donationsPending ?? 'Unavailable', donations ? report.combined : 'Unavailable', report.spent ?? 'Unavailable', report.balance ?? 'Unavailable']],
    Wings: [['Wing', ...stats], ...report.wings.map(w => [w.wing, ...amounts(w)])],
    Registrations: [['Family', 'Wing', 'Flat', 'Members', 'WhatsApp', 'Amount INR', 'Payment', 'Paid at (IST)', 'Coupon', 'Coupon sent'],
      ...rows.map(r => [r.fullName, r.wing, r.flatNumber, r.familyMemberCount, r.contactWhatsapp, r.totalAmountRupees,
        r.paymentStatus, r.paymentAt ? new Date(r.paymentAt).toLocaleString('en-IN', {timeZone:'Asia/Kolkata'}) : '',
        r.couponCode, r.couponSentAt ? 'Yes' : 'No'])],
    Donations: [['Donor','Wing','Flat','WhatsApp','Donation INR','Payment','Paid at (IST)','Diners requested','Coupon','Sent'],
      ...(donations ? donations.map(d => [d.family_name, d.wing, d.flat_number, d.contact_whatsapp,
        d.amount_paise / 100, d.payment_status, new Date(d.payment_at).toLocaleString('en-IN',{timeZone:'Asia/Kolkata'}),d.family_member_count,d.coupon_code,d.coupon_sent_at ? 'Yes' : 'No']) : [['Unavailable']])],
    Expenses: [['Date', 'Description', 'Amount INR'], ...(expenses ? expenses.map(e => [e.spent_on, e.description, e.amount_paise / 100]) : [['Unavailable']])]
  };
  const data = Object.values(sheets).map(sheet => sheet.map((row, i) => row.map(value => ({
    type: typeof value === 'number' ? Number : String, value: value ?? '',
    ...(i ? {} : {fontWeight:'bold', backgroundColor:'#70293E', color:'#FFFFFF'})
  }))));
  return writeExcel(data, { buffer:true, sheets:Object.keys(sheets),
    columns:data.map(sheet => sheet[0].map((_,i) => ({width: Math.min(45, Math.max(16, ...sheet.map(row => String(row[i]?.value ?? '').length + 3)))}))) });
}
module.exports = { summarize, workbook };
