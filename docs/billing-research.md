# Billing: Research and Proposal

Status: research and proposal, pending owner decisions (section 7).
Date of research: 2026-12-28.
Branch: `billing-research` (from `dev`). Doc only, no code.

## 1. Owner requirements

- Free trial: 1 week per family.
- Paid plan after the trial: 100 UAH or $2 per month.
- Preferred provider: monobank. Open to other suggestions.

## 2. Monobank acquiring: what the API supports

Source: monobank API documentation (monobank.ua/api-docs), and the monobank acquiring webhook docs.

Confirmed from the docs:
- **Recurring payments exist.** `POST /api/merchant/subscription/create` creates a subscription. Parameters: `amount` (minor units), `ccy` (default 980 = UAH), `redirectUrl`, `webHookUrls`, `interval` (`1d`, `2w`, `1m`, `1y`), `validity`.
- The response contains a payment page link. The customer authorizes and pays the first charge there. Later charges are taken by monobank on the interval.
- `GET /api/merchant/subscription/status` returns subscription status. `GET /api/merchant/subscription/payments` returns charge history.
- Webhooks: monobank sends signed (ECDSA, `X-Sign` header) POST callbacks. The public key comes from `GET /api/merchant/pubkey`. Delivery order is not guaranteed; use `modifiedDate` to decide which state is current. Retries: up to 3 attempts.
- Test environment exists (test token from api.monobank.ua).

Not confirmed (must be checked with monobank before building):
- **Trial period.** The subscription create method has no trial parameter. A trial has to be run by the app: no subscription is created during the 7 days, and the subscription is created when the trial ends.
- **USD pricing.** The docs show UAH (980) as the default and do not list USD (840) as supported for acquiring. The $2 price would need a USD merchant account or a UAH price that is converted. Ask monobank.
- **Cancellation API.** Documented status and payment history endpoints exist. A cancel endpoint was not confirmed in the pages read.
- **Settlement and payout terms** for a sole proprietor or a company, and fees (not found in the pages read).

## 3. Options compared

Monobank fits the UAH price directly. The main constraint is the USD price, and whether monobank accepts Ukrainian sellers is not an issue (it is a Ukrainian bank).

| Option | Fits 100 UAH | Fits $2 | Subscriptions | Trial | Seller eligibility (Ukraine) | Notes |
|---|---|---|---|---|---|---|
| **monobank acquiring** | Yes | Unconfirmed (USD) | Yes (API) | App-side | Yes, Ukrainian bank | Preferred by owner. Check USD and fees. |
| LiqPay (Privat) | Yes | Unconfirmed | Yes (regular payments) | App-side | Yes | Not researched in depth. Candidate fallback. |
| WayForPay | Yes | Unconfirmed | Yes (regular payments) | App-side | Yes | Not researched in depth. Candidate fallback. |
| Stripe | No | No | Yes | Yes | **No.** Ukraine is not on the supported-countries list; a company abroad is needed | Sources: stripe.com/global (as cited by two third-party guides, not checked on the official page). |
| Paddle | Unlikely (sells in USD/EUR) | Yes | Yes | Yes | "Not excluded" for Ukraine, not confirmed | Merchant of record: handles VAT/tax abroad. Ask before building. |
| Creem | Unknown | Yes | Yes | Yes | Accepts Ukraine, but banking partners may restrict payouts to personal accounts | Merchant of record. |
| Polar | Unknown | Yes | Yes | Yes | Ukraine not on its list (per tiun comparison) | Not a fit unless the list changes. |
| Freemius | Unknown | Yes | Yes | Yes | Listed as supported (per tiun comparison) | Built for WordPress/plugin sellers; check fit. |
| Gumroad | Unknown | Yes | Yes | Yes | PayPal only for Ukraine (per tiun comparison) | Fee and payout limits to check. |

Lemon Squeezy closed to new sellers on 16 November 2026 (per tiun comparison). Do not plan on it.

Recommendation (for discussion):
1. Use **monobank** for the UAH plan (100 UAH per month). This matches the owner's preference and needs no foreign company.
2. For the $2 plan, do not build it yet. First confirm with monobank whether USD acquiring is possible for this merchant. If not, sell in UAH only.
3. Keep **LiqPay or WayForPay** as the fallback if monobank cannot do recurring billing for the account type, or cannot do USD.
4. Merchant-of-record services (Paddle, Creem) are only worth it if the app is sold to customers outside Ukraine. They take tax handling off the owner's hands at a higher fee.

## 4. Trial design (proposal)

- A family starts a 7-day trial when the family is created. No card is needed.
- The trial applies to the whole family (all members get full access), not per member.
- Day 5: in-app reminder for the family's parent. Day 7: access becomes read-only or limited (exact rule to be decided, see section 7).
- To continue, the parent pays through the monobank subscription page. The subscription is created at that point.
- Trial is one per family. It is stored on the family record and cannot be restarted by deleting and recreating members.

## 5. Billing data model (proposal)

- `family.billing`: `status` (`trial`, `active`, `past_due`, `cancelled`, `expired`), `trialEndsAt`, `currentPeriodEnd`, `provider` (`monobank`), `subscriptionId`, `currency` (`UAH`/`USD`), `amount`.
- Store the monobank subscription id and status. Do not store card tokens in the app database unless the provider requires it and the storage is secured. The SDK docs call the card token a credential; treat it the same way.
- Every webhook is verified with the ECDSA signature, stored, and processed once (idempotent by subscription id and `modifiedDate`).
- Log billing events with the domain-event rules from `docs/logging-spec.md` (section 3.4). Never log card data or tokens (section 3.6).

## 6. Risks and points for the owner

- **Tax.** Income from subscriptions is taxable. The form of business (sole proprietor, company) decides the tax regime. Confirm with an accountant before launch. This research does not cover tax.
- **Price in UAH vs USD.** A fixed UAH price moves with the exchange rate when shown in USD. Decide which one is the price.
- **Refunds and disputes.** Monobank's refund and dispute process needs to be read before launch.
- **Public launch dependency.** Billing depends on the auth and environment specs (`docs/auth-strategy.md`, `docs/database-separation.md`). Family and member records must be trustworthy before money is attached to them.

## 7. Open questions for the owner

1. **Currency:** only UAH for now, or do you also need USD? If USD, monobank must confirm it can accept USD for this merchant.
2. **Trial limits:** at the end of 7 days, what happens: full lock, read-only, or limited features?
3. **Price source:** is 100 UAH the fixed price, with $2 as the USD equivalent for display only?
4. **Business form:** sole proprietor (FOP) or company? This affects which providers can sign you up and how payouts work.
5. **Fallback:** is LiqPay or WayForPay acceptable if monobank does not fit?
6. **Customers outside Ukraine:** will the app be sold outside Ukraine? If yes, consider a merchant of record.
7. **Who owns the monobank merchant account** (you personally or a company), and who can receive settlements?

## 8. Next steps (not started)

1. Ask monobank support: USD acquiring for this merchant; trial handling; cancel endpoint; fees; payouts.
2. Test the subscription flow end to end in the monobank test environment (test token), with a dev database.
3. Write the implementation spec after owner answers section 7.

## 9. Sources

- monobank API docs, acquiring, subscription methods: https://monobank.ua/api-docs/acquiring/methods/subscription
- monobank API docs, subscription create: https://monobank.ua/api-docs/acquiring/methods/subscription/post--api--merchant--subscription--create
- monobank acquiring webhooks: https://api.monobank.ua/docs/acquiring.html
- Stripe availability and trial docs (via third-party summaries): https://stripe.com/global (not opened directly); https://docs.stripe.com/billing/subscriptions/trials/compare
- Country seller-eligibility comparison (third-party, dated 2026-11-26): https://tiun.io/blog/stripe-not-available-in-my-country
- Ukraine-specific guides (third-party): https://alignlabs.dev/guides/stripe-payoneer-wise-for-ukrainian-companies, https://lytvynov-production.com/ru/guides/bilinh-i-pidpysky-saas

Confidence: monobank subscription endpoints are from the official docs. Stripe, Paddle, Creem, Polar, Freemius, Gumroad eligibility is from third-party comparisons and must be checked on each provider's own page before a decision.
