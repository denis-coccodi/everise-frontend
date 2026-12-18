import { Routes } from '@angular/router';
import { MarketAlertsComponent } from './lib/market-alerts/market-alerts.component';

export const MARKET_ALERTS_ROUTES: Routes = [
  {
    // A member's market alerts: items to watch and the most they'd pay.
    // The app's route asks for sign-in (each alert is a member's own).
    path: '',
    title: 'Market Alerts',
    component: MarketAlertsComponent,
  },
];
