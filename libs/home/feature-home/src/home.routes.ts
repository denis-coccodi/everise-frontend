import { Routes } from '@angular/router';
import { AboutComponent } from './about/about.component';
import { HomeComponent } from './home/home.component';

export const HOME_ROUTES: Routes = [
  {
    path: '',
    title: 'Home',
    // Open to everyone: guests see the global feed, where roulette results
    // are posted; "Your Feed" needs an account.
    component: HomeComponent,
  },
];

// Who the free company is and what the site offers, open to everyone.
export const ABOUT_ROUTES: Routes = [{ path: '', title: 'About Everise', component: AboutComponent }];
