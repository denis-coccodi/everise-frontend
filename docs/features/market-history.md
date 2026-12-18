---
title: Market History
parent: Features
nav_order: 5
---

# Market History

Backend: [Market History](/docs/backend/features/market-history.html).

`/market-history` is for signed-in members. Guests see what it does and a way to sign up.

## Libraries

- **`market/feature-market`** (`MarketComponent`):
  - **The chart:** one item's price over time on every world of a region, a line per world, drawn with `<cdt-line-chart>` from the UI library. Each point is a world's median sale price that day, and lines join across days without sales.
  - **Above the chart:** the cheapest listing now, and the lowest median price today and in the days shown, with its world.
  - **`cdt-market-item-picker`:** searches items by name.
  - **`cdt-market-controls`:** the region (and Oceania), the sales (all, NQ, HQ), the days (dates or a quick range, a month by default), and a logarithmic price axis.
  - **`cdt-market-worlds`:** picks the worlds drawn, by data centre.
- **`market/data-access`:**
  - `MarketSearchStore` searches 300 ms after the last key.
  - `MarketStore` holds the item, the region, each world's days, and the worlds drawn: at most 8, by default the home world (Odin) and today's cheapest.
  - `market-series.ts` turns the histories into lines and finds the lowest prices.

## Loading a long history

The backend reads a history in steps. While it's `complete: false`, the store asks again every 2 seconds for only the days not yet received (`to` is how far back every world was read), and the chart fills in as they arrive.

## State in the address

Everything but the search is in the query string (`market-query.ts`), so a link shows anyone the same chart:

```
?item=5111&region=europe&oceania=show&worlds=odin,phoenix&quality=hq&from=2024-01-01&to=2026-10-01&scale=log
```

Only another item, region, quality or an earlier first day is read again; the rest is drawn from what's already there.

## Market Alerts

On staging only for now: behind the `market-alerts` flag. Backend: [Market alerts](/docs/backend/features/market-history.html).

`/market-alerts` is for signed-in members (`AuthGuard`). A member keeps up to 5 alerts, each an item, the most to pay per unit, the quality and where to look: up to 10 places, any mix of regions, data centres and worlds. When a listing is that price or less, the member gets a notification (and an email if they ticked it); the alert then waits until the price has gone back above theirs. Saving a change re-arms it.

- **`market/feature-market`** (`MarketAlertsComponent`, routes in `market-alerts.routes.ts`):
  - **`cdt-market-alert-card`:** an alert, whether it went off (when, the price, how many and the world), with **Change** and **Delete**.
  - **`cdt-market-alert-form`:** adds an alert or changes one, in place of its card. One form is open at a time.
  - **`cdt-market-alert-item`:** a new alert's item, searched by name with `MarketSearchStore` (the styles shared with the history's picker are in `item-search.scss`).
  - **`cdt-market-alert-places`:** a fold-out per region, with "All of" boxes for the region and each data centre, and the worlds. Past the limit it says how many to untick.
- **`market/data-access`:** `MarketAlertsStore` reads the alerts and the regions together, and adds, saves and deletes. The limits come from the API's answer (`limits`).
