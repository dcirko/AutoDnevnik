import { Routes } from '@angular/router';
import { Login } from './auth/login';
import { Profile } from './auth/profile';
import { Registration } from './registration/registration';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'registracija' },
  { path: 'registracija', title: 'Registracija | AutoDnevnik', component: Registration },
  { path: 'prijava', title: 'Prijava | AutoDnevnik', component: Login },
  { path: 'profil', title: 'Moj profil | AutoDnevnik', component: Profile },
];
