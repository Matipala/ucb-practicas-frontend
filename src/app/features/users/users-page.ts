import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { combineLatest, debounceTime, distinctUntilChanged, forkJoin } from 'rxjs';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSelectModule } from '@angular/material/select';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatTableModule } from '@angular/material/table';

import { apiErrorMessage } from '../../core/api/api-error';
import { CareersService } from '../../core/api/careers.service';
import { UsersService } from '../../core/api/users.service';
import { Career } from '../../core/models/career.models';
import { Role, User } from '../../core/models/user.models';
import { UserDialogData, UserFormDialog } from './user-form-dialog';

@Component({
  selector: 'app-users-page',
  imports: [
    ReactiveFormsModule,
    MatButtonModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatPaginatorModule,
    MatProgressBarModule,
    MatSelectModule,
    MatTableModule,
  ],
  templateUrl: './users-page.html',
  styleUrl: './users-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class UsersPage {
  private readonly usersService = inject(UsersService);
  private readonly careersService = inject(CareersService);
  private readonly dialog = inject(MatDialog);
  private readonly snackBar = inject(MatSnackBar);

  protected readonly columns = ['user', 'roles', 'careers', 'isActive', 'actions'];

  protected readonly users = signal<User[]>([]);
  protected readonly total = signal(0);
  protected readonly page = signal(1);
  protected readonly pageSize = signal(10);
  protected readonly loading = signal(false);

  protected readonly roles = signal<Role[]>([]);
  protected readonly careerOptions = signal<Career[]>([]);

  protected readonly searchControl = new FormControl('', { nonNullable: true });
  protected readonly roleFilter = new FormControl('', { nonNullable: true });
  protected readonly careerFilter = new FormControl('', { nonNullable: true });

  constructor() {
    combineLatest([
      this.searchControl.valueChanges.pipe(debounceTime(300), distinctUntilChanged()),
      this.roleFilter.valueChanges,
      this.careerFilter.valueChanges,
    ])
      .pipe(takeUntilDestroyed())
      .subscribe(() => {
        this.page.set(1);
        this.loadUsers();
      });

    this.loadFilters();
    this.loadUsers();
  }

  protected loadUsers(): void {
    this.loading.set(true);

    this.usersService
      .getUsers({
        page: this.page(),
        pageSize: this.pageSize(),
        search: this.searchControl.value || undefined,
        roleCode: this.roleFilter.value || undefined,
        careerId: this.careerFilter.value || undefined,
      })
      .subscribe({
        next: (result) => {
          this.users.set(result.items);
          this.total.set(result.totalItems);
          this.loading.set(false);
        },
        error: (error: unknown) => {
          this.loading.set(false);
          this.notify(apiErrorMessage(error, 'No se pudieron cargar los usuarios.'));
        },
      });
  }

  protected onPage(event: PageEvent): void {
    this.page.set(event.pageIndex + 1);
    this.pageSize.set(event.pageSize);
    this.loadUsers();
  }

  protected openUser(user: User | null): void {
    this.dialog
      .open(UserFormDialog, {
        width: '720px',
        data: { user } satisfies UserDialogData,
      })
      .afterClosed()
      .subscribe((saved) => {
        if (saved) {
          this.notify(user ? 'Usuario actualizado.' : 'Usuario creado.');
          this.loadUsers();
        }
      });
  }

  protected careerNames(user: User): string {
    if (user.careers.length === 0) {
      return '—';
    }

    return user.careers.map((career) => career.careerName).join(', ');
  }

  private loadFilters(): void {
    forkJoin({
      roles: this.usersService.getRoles(),
      careers: this.careersService.getCareers({ pageSize: 100, isActive: true }),
    }).subscribe({
      next: ({ roles, careers }) => {
        this.roles.set(roles);
        this.careerOptions.set(careers.items);
      },
      error: (error: unknown) => {
        this.notify(apiErrorMessage(error, 'No se pudieron cargar los filtros.'));
      },
    });
  }

  private notify(message: string): void {
    this.snackBar.open(message, 'Cerrar', { duration: 3500 });
  }
}
