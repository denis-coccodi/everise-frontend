import { computed, inject } from '@angular/core';
import { tapResponse } from '@ngrx/operators';
import { patchState, signalStore, withComputed, withHooks, withMethods, withState } from '@ngrx/signals';
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import { MarketAlert } from '@everise/core/api-types';
import { serverMessage } from '@everise/core/forms';
import { exhaustMap, forkJoin, mergeMap, pipe, switchMap, tap } from 'rxjs';
import { MarketAlertSave, initialMarketAlertsState } from './market-alerts.model';
import { MarketService } from './market.service';

// The market alerts page: the member's alerts, adding, changing and
// deleting them, and the regions their places are picked from. Provided
// by the page.
export const MarketAlertsStore = signalStore(
  withState(initialMarketAlertsState),
  withComputed((store) => ({
    // Room for another alert.
    canAdd: computed(() => store.alerts().length < (store.limits()?.alerts ?? 0)),
  })),
  withMethods((store, service = inject(MarketService)) => ({
    load: rxMethod<void>(
      pipe(
        tap(() => patchState(store, { loadState: 'loading', loadError: '' })),
        switchMap(() =>
          forkJoin([service.alerts(), service.regions()]).pipe(
            tapResponse({
              next: ([{ alerts, limits }, { regions }]) =>
                patchState(store, { alerts, limits, regions, loadState: 'loaded' }),
              error: (error: unknown) => patchState(store, { loadState: 'error', loadError: serverMessage(error) }),
            }),
          ),
        ),
      ),
    ),
    // Opens the form for a new alert or one to change; null closes it.
    edit(editing: 'new' | string | null) {
      patchState(store, { editing, saveError: '' });
    },
    save: rxMethod<MarketAlertSave>(
      pipe(
        tap(() => patchState(store, { saving: true, saveError: '' })),
        exhaustMap((save) =>
          ('id' in save
            ? service.updateAlert(save.id, save.settings)
            : service.addAlert({ item: save.item, ...save.settings })
          ).pipe(
            tapResponse({
              next: ({ alert }) =>
                patchState(store, {
                  alerts:
                    'id' in save
                      ? store.alerts().map((a) => (a.id === alert.id ? alert : a))
                      : [...store.alerts(), alert],
                  saving: false,
                  editing: null,
                }),
              error: (error: unknown) => patchState(store, { saving: false, saveError: serverMessage(error) }),
            }),
          ),
        ),
      ),
    ),
    remove: rxMethod<MarketAlert>(
      pipe(
        mergeMap((alert) =>
          service.deleteAlert(alert.id).pipe(
            tapResponse({
              next: () =>
                patchState(store, {
                  alerts: store.alerts().filter((a) => a.id !== alert.id),
                  editing: store.editing() === alert.id ? null : store.editing(),
                }),
              error: (error: unknown) => patchState(store, { saveError: serverMessage(error) }),
            }),
          ),
        ),
      ),
    ),
  })),
  withHooks({
    onInit(store) {
      store.load();
    },
  }),
);
