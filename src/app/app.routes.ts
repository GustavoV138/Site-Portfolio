import { Routes } from '@angular/router';
import { HomeComponent } from './features/home/home.component';
import { NotFoundComponent } from './features/not-found/not-found.component';

export const routes: Routes = [
  {
    path: '',
    component: HomeComponent,
  },
  {
    path: 'playground',
    redirectTo: 'playground/clinical-scheduling-api',
    pathMatch: 'full',
  },
  {
    path: 'playground/:projectId',
    loadComponent: () =>
      import('./features/playground/playground.component').then((m) => m.PlaygroundComponent),
  },
  {
    path: '**',
    component: NotFoundComponent,
  },
];
