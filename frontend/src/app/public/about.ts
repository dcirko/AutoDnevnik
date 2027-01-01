import { Icon } from '../icon';
import { inject } from '@angular/core';
import { AuthService } from '../auth/auth.service';
import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  imports: [Icon, RouterLink],
  templateUrl: './about.html',
})
export class About {
  protected readonly account = inject(AuthService).account;
}
