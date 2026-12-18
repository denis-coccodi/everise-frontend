import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MarketAlertsStore, MarketSearchStore } from '@everise/market/data-access';
import { ButtonComponent, MessageComponent, PanelComponent } from '@everise/ui/components';
import { MarketAlertCardComponent } from '../market-alert-card/market-alert-card.component';
import { MarketAlertFormComponent } from '../market-alert-form/market-alert-form.component';

// Market Alerts: a member's items to watch, each with the most they'd pay
// and where to look; the site tells them (and emails them, if they like)
// when one is listed for that or less. Members only (the route's guard).
@Component({
  selector: 'cdt-market-alerts',
  templateUrl: './market-alerts.component.html',
  styleUrl: './market-alerts.component.scss',
  imports: [
    ButtonComponent,
    MarketAlertCardComponent,
    MarketAlertFormComponent,
    MessageComponent,
    PanelComponent,
    RouterLink,
  ],
  providers: [MarketAlertsStore, MarketSearchStore],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MarketAlertsComponent {
  protected readonly store = inject(MarketAlertsStore);
}
