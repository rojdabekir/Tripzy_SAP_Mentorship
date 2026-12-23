import { Routes } from '@angular/router';
import { Landing } from './pages/landing/landing';
import { MainLayout } from './layout/main-layout/main-layout';
import { Home } from './pages/home/home';
import { Profile } from './pages/profile/profile';
import { Explore } from './pages/explore/explore';
import { MyTrips } from './pages/my-trips/my-trips';
import { Favourites } from './pages/favourites/favourites';
import { Dashboard } from './pages/dashboard/dashboard';
import { Overview } from './pages/dashboard/overview/overview';
import { Reservations } from './pages/dashboard/reservations/reservations';
import { Activities } from './pages/dashboard/activities/activities';
import { Budget } from './pages/dashboard/budget/budget';
import { Notes } from './pages/dashboard/notes/notes';
import { Checklist } from './pages/dashboard/checklist/checklist';
import { MapPage } from './pages/dashboard/map-page/map-page';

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
      {
        path: 'dashboard/:tripId',
        component: Dashboard,
        children: [
          { path: '', component: Overview, data: { title: 'Dashboard' } },
          { path: 'reservations', component: Reservations, data: { title: 'Reservations' } },
          { path: 'activities', component: Activities, data: { title: 'Activities' } },
          { path: 'budget', component: Budget, data: { title: 'Budget' } },
          { path: 'notes', component: Notes, data: { title: 'Notes' } },
          { path: 'checklist', component: Checklist, data: { title: 'Checklist' } },
          { path: 'map', component: MapPage, data: { title: 'Map' } },
        ],
      },
    ],
  },
  { path: '**', redirectTo: '' },
];
