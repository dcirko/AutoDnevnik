import { confirmChanges } from './discard-dialog';
import { NotFound } from './public/not-found';
import { sections } from './vehicles/vehicle-sections';
import { Routes } from '@angular/router';
import { Login } from './auth/login';
import { Home } from './public/home';
import { NewsList } from './public/news-list';
import { VehicleList } from './vehicles/vehicle-list';

export const routes: Routes = [
  { path: '', pathMatch: 'full', title: 'AutoDnevnik', component: Home },
  {
    path: 'o-projektu',
    title: 'O projektu | AutoDnevnik',
    loadComponent: () => import('./public/about').then((m) => m.About),
  },
  { path: 'vijesti', title: 'Vijesti i savjeti | AutoDnevnik', component: NewsList },
  {
    path: 'vijesti/:id',
    title: 'Vijest | AutoDnevnik',
    loadComponent: () => import('./public/news-detail').then((m) => m.NewsDetail),
  },
  {
    path: 'registracija',
    title: 'Registracija | AutoDnevnik',
    loadComponent: () => import('./registration/registration').then((m) => m.Registration),
  },
  { path: 'prijava', title: 'Prijava | AutoDnevnik', component: Login },
  {
    path: 'profil',
    title: 'Moj profil | AutoDnevnik',
    loadComponent: () => import('./auth/profile').then((m) => m.Profile),
  },
  {
    path: 'administracija/kategorije',
    title: 'Administracija kategorija | AutoDnevnik',
    loadComponent: () =>
      import('./cms/admin-categories').then(({ AdminCategories }) => AdminCategories),
  },
  {
    path: 'administracija/korisnici',
    title: 'Administracija korisnika | AutoDnevnik',
    loadComponent: () => import('./cms/admin-users').then(({ AdminUsers }) => AdminUsers),
  },
  {
    path: 'urednistvo',
    title: 'Uredništvo vijesti | AutoDnevnik',
    loadComponent: () =>
      import('./cms/cms-article-list').then(({ CmsArticleList }) => CmsArticleList),
  },
  {
    path: 'urednistvo/novo',
    canDeactivate: [confirmChanges],
    title: 'Nova vijest | AutoDnevnik',
    loadComponent: () =>
      import('./cms/cms-article-form').then(({ CmsArticleForm }) => CmsArticleForm),
  },
  {
    path: 'urednistvo/:id/uredi',
    canDeactivate: [confirmChanges],
    title: 'Uredi vijest | AutoDnevnik',
    loadComponent: () =>
      import('./cms/cms-article-form').then(({ CmsArticleForm }) => CmsArticleForm),
  },
  { path: 'vozila', title: 'Moja vozila | AutoDnevnik', component: VehicleList },
  {
    path: 'planer',
    title: 'Planer putovanja | AutoDnevnik',
    loadComponent: () => import('./vehicles/trip-planner').then(({ TripPlanner }) => TripPlanner),
  },
  ...sections.map((section) => ({
    path: 'vozila/' + section.path,
    title: section.title + ' | AutoDnevnik',
    loadComponent: () => import('./vehicles/vehicle-section').then((m) => m.VehicleSection),
  })),
  {
    path: 'vozila/novo',
    title: 'Dodaj vozilo | AutoDnevnik',
    loadComponent: () => import('./vehicles/vehicle-form').then((m) => m.VehicleForm),
    canDeactivate: [confirmChanges],
  },
  {
    path: 'vozila/:id/uredi',
    title: 'Uredi vozilo | AutoDnevnik',
    loadComponent: () => import('./vehicles/vehicle-form').then((m) => m.VehicleForm),
    canDeactivate: [confirmChanges],
  },
  {
    path: 'vozila/:id/evidencije',
    title: 'Evidencije vozila | AutoDnevnik',
    loadComponent: () =>
      import('./vehicles/vehicle-records').then(({ VehicleRecords }) => VehicleRecords),
  },
  {
    path: 'vozila/:id',
    title: 'Vozilo | AutoDnevnik',
    loadComponent: () => import('./vehicles/vehicle-detail').then((m) => m.VehicleDetail),
  },
  { path: '**', title: 'Stranica nije pronađena | AutoDnevnik', component: NotFound },
];
