const { validSession } = require('../../lib/admin-auth');
const { saveExpense, removeExpense } = require('../../lib/supabase');

module.exports = async (req, res) => {
  if (!validSession(req)) return res.status(401).json({ error: 'Please sign in again.' });
  const { description, amount, date, id } = req.body || {};
  try {
    if (req.method === 'POST') {
      if (typeof description !== 'string' || !description.trim() || description.trim().length > 120 ||
          typeof amount !== 'string' || !/^\d{1,8}(\.\d{1,2})?$/.test(amount) || Number(amount) <= 0 ||
          typeof date !== 'string' || !/^\d{4}-\d\d-\d\d$/.test(date) || !Number.isFinite(Date.parse(date)) ||
          new Date(date).toISOString().slice(0, 10) !== date) {
        return res.status(400).json({ error: 'Enter a description, a valid date and a positive amount with up to two decimal places.' });
      }
      await saveExpense({ description: description.trim(), amount_paise: Math.round(Number(amount) * 100), spent_on: date });
    } else if (req.method === 'DELETE') {
      if (!Number.isSafeInteger(id) || id < 1) return res.status(400).json({ error: 'Invalid expense.' });
      await removeExpense(id);
    } else return res.status(405).json({ error: 'Method not allowed.' });
    return res.status(200).json({ ok: true });
  } catch {
    return res.status(503).json({ error: 'Expense update failed. Refresh to check the ledger before retrying.' });
  }
};
