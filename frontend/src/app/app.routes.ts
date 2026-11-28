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
  { path: 'vozila', title: 'Moja vozila | AutoDnevnik', component: VehicleList },
  { path: 'vozila/novo', title: 'Dodaj vozilo | AutoDnevnik', component: VehicleForm },
  { path: 'vozila/:id/uredi', title: 'Uredi vozilo | AutoDnevnik', component: VehicleForm },
  { path: 'vozila/:id', title: 'Vozilo | AutoDnevnik', component: VehicleDetail },
];
