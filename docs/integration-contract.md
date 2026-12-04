# Funnel integration contract

For the partner that runs ads, landing, quiz, checkout and billing. Your **backend** talks to
the app through two signed HTTP endpoints. Browsers never call them, and nothing a browser
sends (a "thank you" page, a query string, a cookie) is ever accepted as proof of payment.

Base URL: the app's `APP_URL` (e.g. `https://app.example.com`).

## 1. Authentication: HMAC signature

Every request carries:

```
Content-Type: application/json
X-Green-Diet-Signature: t=<unix seconds>,v1=<hex HMAC-SHA256(secret, "<t>.<raw body>")>
```

- `secret` is `FUNNEL_SIGNING_SECRET`, shared out of band (at least 32 random bytes).
- Sign the **exact raw body bytes** you send.
- `t` must be within **±5 minutes** of the app's clock, otherwise the request gets `401`.
- Comparison is constant-time. Rotate the secret by deploying the new value on both sides.

Node example:

```js
import crypto from "node:crypto";
const body = JSON.stringify(event);
const t = Math.floor(Date.now() / 1000);
const v1 = crypto.createHmac("sha256", process.env.FUNNEL_SIGNING_SECRET).update(`${t}.${body}`).digest("hex");
await fetch(`${APP_URL}/api/integration/events`, {
  method: "POST",
  headers: { "content-type": "application/json", "x-green-diet-signature": `t=${t},v1=${v1}` },
  body,
});
```

## 2. `POST /api/integration/events`

One event per request, up to 64 KB.

```json
{
  "event_id": "evt_01HZX…",              // unique per event, 8–200 chars; your idempotency key
  "type": "access.granted",
  "occurred_at": "2026-12-04T10:15:00Z", // when it happened at your side (ISO 8601 with offset)
  "subscriber": { "external_id": "cus_8f2a…" },
  "data": { "current_period_end": "2027-01-04T10:15:00Z" }
}
```

`subscriber.external_id` is **your opaque id** (letters, digits, `. _ : -`, up to 200 chars).
Never send an email address, a name or a phone number in it.

### Event types

| `type` | Effect on access | `data` |
|---|---|---|
| `quiz.completed` | none; seeds preferences | `quiz` (below) |
| `access.pending` | `pending`: payment started but not confirmed; the app shows a waiting message | — |
| `access.granted` | `active` | `current_period_end` (recommended) |
| `access.renewed` | `active` with the new period | `current_period_end` |
| `access.expired` | `expired` | — |
| `access.revoked` | `expired` (refund, chargeback, fraud) | — |

The first event for a new `external_id` creates the subscriber. Even while `active`, access ends
automatically once `current_period_end` passes, so a missed `expired` event cannot leave
someone with access forever. If you omit `current_period_end`, access lasts until an
`expired` or `revoked` event arrives.

### Quiz payload (`data.quiz`, every field optional, unknown fields rejected)

| Field | Values |
|---|---|
| `locale` | `en-US`, `es-ES` |
| `units` | `metric`, `us` (independent of language) |
| `diet` | `vegan`, `vegetarian`, `mostly_plant` |
| `allergens` | any of `gluten, crustaceans, eggs, fish, peanuts, soy, milk, tree_nuts, celery, mustard, sesame, sulphites, lupin, molluscs` |
| `excluded_ingredients` | catalog ingredient ids (e.g. `mushrooms`); unknown ids are rejected |
| `meal_slots` | 1+ of `breakfast, lunch, dinner, snack` |
| `max_cook_min` | 10–120 |
| `household` | 1–8 |
| `goals` | up to 8 of `eat_more_plants, energy, weight, save_time, save_money, move_more, sleep, digestion` |
| `flavor_likes` | up to 20 short strings (cuisine ids, `spicy`) |
| `fitness_level` | `beginner`, `intermediate`, `advanced` |
| `max_impact` | `none`, `low`, `moderate`, `high` |
| `equipment` | any of `none, mat, chair, wall, dumbbells, resistance_band, step, towel` |
| `workouts_per_week` | 0–7 |
| `workout_min` | 10–60 |

Quiz answers only **seed** preferences. Once the subscriber edits their preferences in the app,
later quizzes are recorded but `ignored`. Do not send weight or other health data: there is no
field for it.

### Responses

| Status | Body | Meaning |
|---|---|---|
| `200` | `{"ok":true,"event_id":"…","outcome":"applied"}` | state changed |
| `200` | `… "outcome":"duplicate"` | this `event_id` was already processed; nothing changed |
| `200` | `… "outcome":"stale"` | an event with an equal or later `occurred_at` already decided the state |
| `200` | `… "outcome":"ignored"` | valid but nothing to do (e.g. quiz after the user edited preferences) |
| `400` | `{"error":"invalid_event","issues":[…]}` | schema error; fix and resend with the same `event_id` |
| `401` | `{"error":"invalid_signature"}` | bad or missing signature, or clock skew > 5 min |
| `413` | `{"error":"payload_too_large"}` | body over 64 KB |

**Retries:** retry `5xx` and network errors with backoff, reusing the same `event_id`. Any
`200` is final.

**Order:** delivery order does not matter. The app compares `occurred_at`, so an
`access.pending` that arrives after `access.granted` does not take access away.

## 3. `POST /api/integration/access-links`

Returns a one-time sign-in URL that you show on the thank-you page or put in the welcome email.

```json
{ "external_id": "cus_8f2a…" }
```

```json
{ "url": "https://app.example.com/auth/access?token=…", "expires_at": "2026-12-04T10:30:00.000Z" }
```

- Single use, valid for **15 minutes**. Request a new one whenever you need it, e.g. from your account page.
- `404 {"error":"unknown_subscriber"}` if no event for that `external_id` has arrived yet. Send `access.granted` (or `access.pending`) first.
- Opening the link shows a confirmation button. The token is consumed only when the person
  taps it (a POST), so mail scanners and link previews that follow links cannot use it up.
- After sign-in the app sets a 30-day HttpOnly session cookie. Access is still re-checked
  against the entitlement on every page and action.

## 4. Typical sequence

```
checkout started  → access.pending
payment confirmed → access.granted (current_period_end)  +  quiz.completed (any time)
thank-you page    → access-links → redirect the buyer to `url`
each renewal      → access.renewed (new current_period_end)
cancel / end      → access.expired      refund / chargeback → access.revoked
```

## 5. Subscriber-facing states

| Server state | What the person sees |
|---|---|
| `active` | the app |
| `pending` | "Your payment is being confirmed" on `/access` |
| `expired` | "Your subscription has ended", a renew link (`SUBSCRIPTION_MANAGE_URL`) and a data download |
| no subscriber / invalid link | how to get a new link |

`SUBSCRIPTION_MANAGE_URL` should point at your customer portal; the app links to it from
Settings and from the expired screen. The app never handles card data.

## 6. Testing

Run the app with `DEMO_MODE=true` and open `/demo`. Its buttons sign and send these exact
events to these exact endpoints, and show each response. `tests/integration.test.ts` covers
signatures, replay window, idempotency, ordering and single-use links.
