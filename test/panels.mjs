// Pressing a control the way a player does: open the panel it is in, press it, and close the panel again. On the TV and on a hosting phone.
const where = a => (/^(h:)?set:/.test(a) ? 'setup' : /^(h:)?(bot|nobot|level)$/.test(a) || a === 'kick' ? 'people' : 'settings');
/** open the panel a control is in, if it isn't already */
export async function open(page, panel) {
  if (await page.$(`[data-panel=${panel}]`)) return;
  await page.locator(`[data-a=${panel}]`).first().click(); await page.waitForSelector(`[data-panel=${panel}]`);
}
export const done = page => page.click('[data-a=panelno]');
/** a: what the button does, such as 'set:teams', 'bot' or 'sound'. v: which of them, counted from 0 in a set-up row */
export async function press(page, a, v) {
  await open(page, where(a)); await page.locator(`[data-a="${a}"]${v === undefined ? '' : `[data-v="${v}"]`}`).first().click();
  if (await page.$('[data-a=panelno]')) await done(page);
}
/** what is chosen in one row of the set-up, as its place in the row */
export async function chosen(page, key) { await open(page, 'setup'); const v = await page.getAttribute(`[data-a$="set:${key}"].on`, 'data-v'); await done(page); return +v; }
/** Settings, then something that leaves it, such as 'endask', 'switchask' or 'menu' */
export async function leave(page, a) { await open(page, 'settings'); await page.click(`[data-a=${a}]`); }
