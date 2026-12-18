import { Schemas } from './schemas';

// An item the market board sells, from XIVAPI (its icon: GET /api/market/icons/:id).
export type MarketItem = Schemas['MarketItem'];
export type MarketItemsResponse = Schemas['MarketItemsResponse'];
export type MarketItemResponse = Schemas['MarketItemResponse'];

// The regions, their data centres and worlds, and where the page starts.
export type MarketRegions = Schemas['MarketRegionsResponse'];
export type MarketRegion = MarketRegions['regions'][number];

// An item's prices a day on each world of a region (Universalis).
export type MarketHistory = Schemas['MarketHistoryResponse'];
export type MarketWorldHistory = MarketHistory['worlds'][number];
export type MarketDay = MarketWorldHistory['days'][number];
export type MarketQuality = MarketHistory['quality'];

// An item's cheapest listings now on the worlds of a region.
export type MarketListings = Schemas['MarketListingsResponse'];
export type MarketListing = MarketListings['listings'][number];

// A member's market alerts: an item, the most they'd pay per unit, a
// quality and the places to look (regions by id, data centres and worlds
// by name), and whether to email too. `paused`: it went off and waits for
// the price to go back above maxPrice; `lastHit` is the listing that did it.
export type MarketAlert = Schemas['MarketAlert'];
export type MarketAlertPlace = MarketAlert['places'][number];
export type MarketAlerts = Schemas['MarketAlertsResponse'];
export type MarketAlertResponse = Schemas['MarketAlertResponse'];
export type NewMarketAlert = Schemas['NewMarketAlert'];
export type MarketAlertSettings = Schemas['MarketAlertSettings'];
