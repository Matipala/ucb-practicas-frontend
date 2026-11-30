import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { combineLatest, debounceTime, distinctUntilChanged } from 'rxjs';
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
import { ConfirmDialog, ConfirmDialogData } from '../../shared/dialogs/confirm-dialog/confirm-dialog';
import { CareersService } from '../../core/api/careers.service';
import { PracticesService } from '../../core/api/practices.service';
import { AuthService } from '../../core/auth/auth.service';
import { Career } from '../../core/models/career.models';
import {
  InternshipStatus,
  MODALITY_LABELS,
  PRACTICE_STATUS_LABELS,
  Practice,
} from '../../core/models/practice.models';
import { AssignTutorDialog, AssignTutorDialogData } from './assign-tutor-dialog';
import { PracticeFormDialog, PracticeFormDialogData } from './practice-form-dialog';

@Component({
  selector: 'app-practices-page',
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
  templateUrl: './practices-page.html',
  styleUrl: './practices-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PracticesPage {
  private readonly practicesService = inject(PracticesService);
  private readonly careersService = inject(CareersService);
  private readonly auth = inject(AuthService);
  private readonly dialog = inject(MatDialog);
  private readonly snackBar = inject(MatSnackBar);

  protected readonly columns = [
    'student',
    'career',
    'company',
    'tutor',
    'dates',
    'hours',
    'status',
    'actions',
  ];

  protected readonly statuses: InternshipStatus[] = [
    'Registered',
    'InProgress',
    'Finished',
    'Approved',
    'Rejected',
    'Cancelled',
  ];
  protected readonly statusLabels = PRACTICE_STATUS_LABELS;
  protected readonly modalityLabels = MODALITY_LABELS;

  protected readonly items = signal<Practice[]>([]);
  protected readonly careers = signal<Career[]>([]);
  protected readonly total = signal(0);
  protected readonly page = signal(1);
  protected readonly pageSize = signal(10);
  protected readonly loading = signal(false);

  protected readonly searchControl = new FormControl('', { nonNullable: true });
  protected readonly statusControl = new FormControl('', { nonNullable: true });
  protected readonly careerControl = new FormControl('', { nonNullable: true });

  protected readonly canCreate = computed(() => this.auth.hasRole('STUDENT'));

  constructor() {
    this.loadCareers();

    combineLatest([
      this.searchControl.valueChanges.pipe(debounceTime(300), distinctUntilChanged()),
      this.statusControl.valueChanges,
      this.careerControl.valueChanges,
    ])
      .pipe(takeUntilDestroyed())
      .subscribe(() => {
        this.page.set(1);
        this.load();
      });

    this.load();
  }

  protected load(): void {
    this.loading.set(true);

    this.practicesService
      .getPractices({
        page: this.page(),
        pageSize: this.pageSize(),
        search: this.searchControl.value || undefined,
        status: (this.statusControl.value || undefined) as InternshipStatus | undefined,
        careerId: this.careerControl.value || undefined,
      })
      .subscribe({
        next: (result) => {
          this.items.set(result.items);
          this.total.set(result.totalItems);
          this.loading.set(false);
        },
        error: (error: unknown) => {
          this.loading.set(false);
          this.notify(apiErrorMessage(error, 'No se pudieron cargar las prácticas.'));
        },
      });
  }

  protected onPage(event: PageEvent): void {
    this.page.set(event.pageIndex + 1);
    this.pageSize.set(event.pageSize);
    this.load();
  }

  protected openNewPractice(): void {
    const user = this.auth.user();

    this.dialog
      .open(PracticeFormDialog, {
        width: '820px',
        maxHeight: '92vh',
        data: { studentName: user?.fullName ?? '' } satisfies PracticeFormDialogData,
      })
      .afterClosed()
      .subscribe((saved) => {
        if (saved) {
          this.notify('Práctica registrada.');
          this.load();
        }
      });
  }

  protected canManage(practice: Practice): boolean {
    return this.auth.hasRoleInCareer('CAREER_TEACHER', practice.careerId);
  }

  protected assignTutor(practice: Practice): void {
    this.dialog
      .open(AssignTutorDialog, {
        width: '520px',
        data: { practice } satisfies AssignTutorDialogData,
      })
      .afterClosed()
      .subscribe((saved) => {
        if (saved) {
          this.notify('Tutor asignado.');
          this.load();
        }
      });
  }

  protected approve(practice: Practice): void {
    this.dialog
      .open(ConfirmDialog, {
        width: '540px',
        maxWidth: '92vw',
        data: {
          title: 'Aprobar práctica',
          subtitle: `${practice.careerName} · ${practice.companyName}`,
          message:
            `La práctica de ${practice.studentName} será aceptada y pasará a "En curso".`,
          details: [
            'Usted quedará registrado como docente encargado del seguimiento.',
            'El estudiante y el tutor podrán continuar con el proceso.',
          ],
          confirmLabel: 'Aprobar',
          icon: 'check_circle',
        } satisfies ConfirmDialogData,
      })
      .afterClosed()
      .subscribe((confirmed) => {
        if (!confirmed) {
          return;
        }

        this.practicesService.approve(practice.id).subscribe({
          next: () => {
            this.notify('Práctica aprobada.');
            this.load();
          },
          error: (error: unknown) =>
            this.notify(apiErrorMessage(error, 'No se pudo aprobar la práctica.')),
        });
      });
  }

  protected reject(practice: Practice): void {
    this.dialog
      .open(ConfirmDialog, {
        width: '540px',
        maxWidth: '92vw',
        data: {
          title: 'Rechazar práctica',
          subtitle: `${practice.careerName} · ${practice.companyName}`,
          message:
            `La práctica de ${practice.studentName} quedará en estado "Rechazada".`,
          details: [
            'El estudiante no podrá continuar con este registro.',
            'Esta acción no se puede deshacer desde la interfaz.',
          ],
          confirmLabel: 'Sí, rechazar',
          cancelLabel: 'Cancelar',
          tone: 'danger',
          icon: 'cancel',
        } satisfies ConfirmDialogData,
      })
      .afterClosed()
      .subscribe((confirmed) => {
        if (!confirmed) {
          return;
        }

        this.practicesService.reject(practice.id).subscribe({
          next: () => {
            this.notify('Práctica rechazada.');
            this.load();
          },
          error: (error: unknown) =>
            this.notify(apiErrorMessage(error, 'No se pudo rechazar la práctica.')),
        });
      });
  }

  protected statusLabel(status: InternshipStatus): string {
    return PRACTICE_STATUS_LABELS[status];
  }

  protected statusClass(status: InternshipStatus): string {
    return status.toLowerCase();
  }

  protected modalityLabel(practice: Practice): string {
    return MODALITY_LABELS[practice.modality];
  }

  protected formatDate(value: string): string {
    const [year, month, day] = value.split('-');
    return `${day}/${month}/${year}`;
  }

  private loadCareers(): void {
    this.careersService.getCareers({ pageSize: 100, isActive: true }).subscribe({
      next: (result) => this.careers.set(result.items),
      error: () => this.careers.set([]),
    });
  }

  private notify(message: string): void {
    this.snackBar.open(message, 'Cerrar', { duration: 3500 });
  }
}
