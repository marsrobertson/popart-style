// Paid and shipped notes. From orders@moneyfromthefuture.com.
// On the Workers free plan Cloudflare only delivers to verified destination addresses.
import { SHOP } from './shop.js';

const FROM = { email: 'orders@moneyfromthefuture.com', name: 'Pop Art Mixer' };

function money(order) {
  const sign = { GBP: '£', EUR: '€', USD: '$' }[order.currency] || '';
  return sign + (Number.isInteger(order.price) ? order.price : order.price.toFixed(2)) + (sign ? '' : ' ' + order.currency);
}

function lines(order, kind) {
  const where = [order.shippingAddress && order.shippingAddress.city, order.shippingAddress && order.shippingAddress.country].filter(Boolean).join(', ');
  const head = [
    order.ref,
    order.sizeLabel || order.size,
    money(order),
    order.name || '',
    order.email || '',
    where,
  ].filter(Boolean);
  if (kind === 'paid') {
    return {
      buyerSubject: `Your print is paid, ${order.ref}`,
      buyer: [`Your print is paid.`, ...head, `We'll print it and post it to the address you gave.`].join('\n'),
      ownerSubject: `New print ${order.ref}, ${money(order)}`,
      owner: [`New paid print. It is a Gelato draft until you approve it.`, ...head, `Search Gelato for ${order.ref}.`].join('\n'),
    };
  }
  const track = order.tracking ? `Tracking: ${order.tracking}` : 'No tracking link yet.';
  return {
    buyerSubject: `Your print is on the way, ${order.ref}`,
    buyer: [`Your print is on the way.`, ...head, track].join('\n'),
    ownerSubject: `Posted ${order.ref}`,
    owner: [`This print is on the way.`, ...head, track].join('\n'),
  };
}

async function one(env, to, subject, text) {
  await env.EMAIL.send({
    to,
    from: FROM,
    replyTo: SHOP.notify,
    subject,
    text,
  });
}

// Sends the buyer and the shop note for `kind` ('paid' or 'shipped'). Skips anyone already mailed.
export async function mailOrder(env, order, kind, saveOrder) {
  if (!env.EMAIL || !order || order.test) return;
  order.mailed = order.mailed || {};
  const copy = lines(order, kind);
  const jobs = [];
  if (SHOP.notify && !order.mailed[kind + ':owner']) jobs.push(['owner', SHOP.notify, copy.ownerSubject, copy.owner]);
  if (order.email && order.email !== SHOP.notify && !order.mailed[kind + ':buyer']) jobs.push(['buyer', order.email, copy.buyerSubject, copy.buyer]);
  let changed = false;
  for (const [who, to, subject, text] of jobs) {
    try {
      await one(env, to, subject, text);
      order.mailed[kind + ':' + who] = Date.now();
      changed = true;
    } catch (e) {
      order.mailError = String(e && e.message || e).slice(0, 300);
      console.error('mail', who, order.ref, order.mailError);
    }
  }
  if (changed || order.mailError) await saveOrder(env, order);
}
