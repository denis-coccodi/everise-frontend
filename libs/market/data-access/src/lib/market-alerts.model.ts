import { MarketAlert, MarketAlertSettings, MarketAlerts, MarketRegions } from '@everise/core/api-types';

// The market alerts page's state: the member's alerts and how many they may
// keep, the regions to pick places from, the form open ('new', an alert's
// id, or none), and how the last load and save went.
export interface MarketAlertsState {
  alerts: MarketAlert[];
  limits: MarketAlerts['limits'] | null;
  regions: MarketRegions['regions'];
  loadState: 'loading' | 'loaded' | 'error';
  loadError: string;
  editing: 'new' | string | null;
  saving: boolean;
  saveError: string;
}

export const initialMarketAlertsState: MarketAlertsState = {
  alerts: [],
  limits: null,
  regions: [],
  loadState: 'loading',
  loadError: '',
  editing: null,
  saving: false,
  saveError: '',
};

// What saving the form sends: a new alert names its item; a change doesn't.
export type MarketAlertSave =
  { id: string; settings: MarketAlertSettings } | { item: number; settings: MarketAlertSettings };
