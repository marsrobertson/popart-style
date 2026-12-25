// Shop settings used by the order server. These prices are what Stripe charges: the page shows them,
// but a price sent by the browser is never trusted. Prices are in major units (55 = €55.00).
// Placeholders: set your own before going live.
import config from '../config.json' with { type: 'json' };

export const SHOP = {
  currencies: ['EUR', 'GBP', 'USD'],
  defaultCurrency: 'EUR',
  productName: 'Pop Art Mixer print',
  // Standard poster paper, w × h in cm. The print fills the sheet edge to edge: each tile stretches to the paper's
  // shape with its design centred, and the print file is made at exactly this size.
  // The sizes and prices themselves are in config.json, which the page shows too.
  // GBP is the ladder: 15, 25, 40. EUR and USD are that ladder at 1 GBP = 1.1926 EUR = 1.2774 USD, rounded up.
  sizes: config.products.find(p => p.id === 'poster').sizes,
  // A real €1 / £1 / $1 payment for testing the whole flow in live mode. Hidden: it only appears on the private link
  // /?test=<TEST_KEY> (TEST_KEY is a Worker secret). Orders for it are marked test: true and are not printed.
  testSize: { id: 'test', label: 'Test order', w: 29.7, h: 42, prices: { EUR: 1, GBP: 1, USD: 1 }, test: true },
  // One flat delivery rate shown at checkout. 0 = free delivery.
  shipping: { label: 'Tracked delivery', prices: { EUR: 0, GBP: 0, USD: 0 } },
  // ISO country codes Stripe will accept a delivery address from. Check your printer ships to all of them.
  // Switzerland is off: its post is the dear one, and it would raise the euro price for everyone else.
  countries: ['GB', 'IE', 'FR', 'DE', 'NL', 'BE', 'LU', 'AT', 'ES', 'PT', 'IT', 'PL', 'CZ', 'DK', 'SE', 'FI', 'NO', 'US', 'CA'],
  // Shown when a buyer picks a country outside `countries`. Nothing is charged.
  contact: 'marsxrobertson@gmail.com',
  // Paid and shipped notes go here, and to the email the buyer typed at Stripe.
  notify: 'moneyfromthefuture@gmail.com',
  // Visitor's country (from Cloudflare) → currency picked for them. Anyone can change it with the picker.
  countryCurrency: { GB: 'GBP', GG: 'GBP', JE: 'GBP', IM: 'GBP', US: 'USD', CA: 'USD', AU: 'USD', NZ: 'USD' },
  // Print on demand with Gelato (worker/printer.js). Needs the GELATO_API_KEY secret.
  printer: {
    // Gelato product id per size: portrait poster, Premium matte paper (200 gsm uncoated). Built from Gelato's
    // published naming pattern; check they exist with GET /api/admin/gelato/check (see README).
    products: {
      A4: 'flat_product_pf_a4_pt_200-gsm-uncoated_cl_4-0_ct_none_prt_none_sft_none_set_none_ver',
      A3: 'flat_product_pf_a3_pt_200-gsm-uncoated_cl_4-0_ct_none_prt_none_sft_none_set_none_ver',
      A2: 'flat_product_pf_a2_pt_200-gsm-uncoated_cl_4-0_ct_none_prt_none_sft_none_set_none_ver',
    },
    // 'draft': each paid order waits in your Gelato dashboard until you press approve (start here).
    // 'order': printed and posted straight away.
    orderType: 'draft',
    shipmentMethodUid: '', // '' = Gelato's default
    dpi: 150, // print file resolution; capped at 4096 px a side (the largest canvas iPhones can draw)
  },
  // Unpaid orders are deleted after this many days; paid ones are kept.
  unpaidDays: 7,
};

// The discount for animals punched into portals (config.json, "discount"). The count comes from the browser and could be
// made up, so the most anyone can get is what the formula allows, never more than `max`. index.html has the same sum.
export function percentOff(n) {
  const d = config.discount;
  if (!d.on || !Number.isInteger(n) || n < 1) return 0;
  let sum = 0;
  for (let i = 0, step = d.first; i < Math.min(n, 1000); i++, step *= d.keep) sum += step;
  return Math.round(Math.min(d.max, sum) * 100) / 100;
}
