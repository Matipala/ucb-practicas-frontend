import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';

import { AuthService } from '../../core/auth/auth.service';
import { roleLabel } from '../../core/auth/role-labels';
import { HealthService, HealthStatus } from '../../core/api/health.service';

@Component({
  selector: 'app-home',
  imports: [MatButtonModule, MatCardModule, MatIconModule, MatProgressSpinnerModule],
  templateUrl: './home.html',
  styleUrl: './home.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Home {
  private readonly healthService = inject(HealthService);
  private readonly auth = inject(AuthService);

  protected readonly user = this.auth.user;
  protected readonly roleNames = computed(() =>
    (this.auth.user()?.roles ?? []).map(roleLabel).join(' · '),
  );

  protected readonly health = signal<HealthStatus | null>(null);
  protected readonly loading = signal(false);
  protected readonly error = signal<string | null>(null);

  constructor() {
    this.refresh();
  }

  protected refresh(): void {
    this.loading.set(true);
    this.error.set(null);

    this.healthService.check().subscribe({
      next: (status) => {
        this.health.set(status);
        this.loading.set(false);
      },
      error: () => {
        this.health.set(null);
        this.error.set('No se pudo conectar con la API. Verifique que el backend esté en ejecución.');
        this.loading.set(false);
      },
    });
  }
}
