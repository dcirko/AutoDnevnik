import { sections } from './vehicles/vehicle-sections';
import { Routes } from '@angular/router';
import { Login } from './auth/login';
import { Profile } from './auth/profile';
import { About } from './public/about';
import { Home } from './public/home';
import { NewsDetail } from './public/news-detail';
import { NewsList } from './public/news-list';
import { Registration } from './registration/registration';
import { VehicleDetail } from './vehicles/vehicle-detail';
import { VehicleForm } from './vehicles/vehicle-form';
import { VehicleList } from './vehicles/vehicle-list';

export const routes: Routes = [
  { path: '', pathMatch: 'full', title: 'AutoDnevnik', component: Home },
  { path: 'o-projektu', title: 'O projektu | AutoDnevnik', component: About },
  { path: 'vijesti', title: 'Vijesti i savjeti | AutoDnevnik', component: NewsList },
  { path: 'vijesti/:id', title: 'Vijest | AutoDnevnik', component: NewsDetail },
  { path: 'registracija', title: 'Registracija | AutoDnevnik', component: Registration },
  { path: 'prijava', title: 'Prijava | AutoDnevnik', component: Login },
  { path: 'profil', title: 'Moj profil | AutoDnevnik', component: Profile },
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
    title: 'Nova vijest | AutoDnevnik',
    loadComponent: () =>
      import('./cms/cms-article-form').then(({ CmsArticleForm }) => CmsArticleForm),
  },
  {
    path: 'urednistvo/:id/uredi',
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
  { path: 'vozila/novo', title: 'Dodaj vozilo | AutoDnevnik', component: VehicleForm },
  { path: 'vozila/:id/uredi', title: 'Uredi vozilo | AutoDnevnik', component: VehicleForm },
  {
    path: 'vozila/:id/evidencije',
    title: 'Evidencije vozila | AutoDnevnik',
    loadComponent: () =>
      import('./vehicles/vehicle-records').then(({ VehicleRecords }) => VehicleRecords),
  },
  { path: 'vozila/:id', title: 'Vozilo | AutoDnevnik', component: VehicleDetail },
];
