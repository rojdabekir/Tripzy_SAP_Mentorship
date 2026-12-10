import { Routes } from '@angular/router';
import { Landing } from './pages/landing/landing';
import { MainLayout } from './layout/main-layout/main-layout';
import { Home } from './pages/home/home';
import { Profile } from './pages/profile/profile';
import { Explore } from './pages/explore/explore';
import { MyTrips } from './pages/my-trips/my-trips';
import { Favourites } from './pages/favourites/favourites';
import { Dashboard } from './pages/dashboard/dashboard';

export const routes: Routes = [
  { path: '', component: Landing, pathMatch: 'full' },
  {
    path: '',
    component: MainLayout,
    children: [
      { path: 'home', component: Home },
      { path: 'profile', component: Profile },
      { path: 'explore', component: Explore },
      { path: 'my-trips', component: MyTrips },
      { path: 'favourites', component: Favourites },
      { path: 'dashboard/:tripId', component: Dashboard },
    ],
  },
  { path: '**', redirectTo: '' },
];
