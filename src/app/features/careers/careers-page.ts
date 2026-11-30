import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { debounceTime, distinctUntilChanged } from 'rxjs';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatTableModule } from '@angular/material/table';
import { MatTabsModule } from '@angular/material/tabs';

import { apiErrorMessage } from '../../core/api/api-error';
import { CareersService } from '../../core/api/careers.service';
import {
  AcademicPeriod,
  Career,
  PERIOD_STATUS_LABELS,
} from '../../core/models/career.models';
import { CareerFormDialog, CareerDialogData } from './career-form-dialog';
import { PeriodDialogData, PeriodFormDialog } from './period-form-dialog';

@Component({
  selector: 'app-careers-page',
  imports: [
    ReactiveFormsModule,
    MatButtonModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatPaginatorModule,
    MatProgressBarModule,
    MatTableModule,
    MatTabsModule,
  ],
  templateUrl: './careers-page.html',
  styleUrl: './careers-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CareersPage {
  private readonly careersService = inject(CareersService);
  private readonly dialog = inject(MatDialog);
  private readonly snackBar = inject(MatSnackBar);

  protected readonly careerColumns = ['code', 'name', 'isActive', 'actions'];
  protected readonly periodColumns = ['code', 'name', 'dates', 'status', 'actions'];

  protected readonly careers = signal<Career[]>([]);
  protected readonly careerTotal = signal(0);
  protected readonly careerPage = signal(1);
  protected readonly careerPageSize = signal(10);
  protected readonly careerLoading = signal(false);
  protected readonly careerSearch = signal('');
  protected readonly searchControl = new FormControl('', { nonNullable: true });

  protected readonly periods = signal<AcademicPeriod[]>([]);
  protected readonly periodTotal = signal(0);
  protected readonly periodPage = signal(1);
  protected readonly periodPageSize = signal(10);
  protected readonly periodLoading = signal(false);

  protected readonly periodStatusLabels = PERIOD_STATUS_LABELS;

  constructor() {
    this.searchControl.valueChanges
      .pipe(debounceTime(300), distinctUntilChanged(), takeUntilDestroyed())
      .subscribe((value) => {
        this.careerSearch.set(value);
        this.careerPage.set(1);
        this.loadCareers();
      });

    this.loadCareers();
    this.loadPeriods();
  }

  protected loadCareers(): void {
    this.careerLoading.set(true);

    this.careersService
      .getCareers({
        page: this.careerPage(),
        pageSize: this.careerPageSize(),
        search: this.careerSearch() || undefined,
      })
      .subscribe({
        next: (result) => {
          this.careers.set(result.items);
          this.careerTotal.set(result.totalItems);
          this.careerLoading.set(false);
        },
        error: (error: unknown) => {
          this.careerLoading.set(false);
          this.notify(apiErrorMessage(error, 'No se pudieron cargar las carreras.'));
        },
      });
  }

  protected loadPeriods(): void {
    this.periodLoading.set(true);

    this.careersService
      .getAcademicPeriods({
        page: this.periodPage(),
        pageSize: this.periodPageSize(),
      })
      .subscribe({
        next: (result) => {
          this.periods.set(result.items);
          this.periodTotal.set(result.totalItems);
          this.periodLoading.set(false);
        },
        error: (error: unknown) => {
          this.periodLoading.set(false);
          this.notify(apiErrorMessage(error, 'No se pudieron cargar los periodos.'));
        },
      });
  }

  protected onCareerPage(event: PageEvent): void {
    this.careerPage.set(event.pageIndex + 1);
    this.careerPageSize.set(event.pageSize);
    this.loadCareers();
  }

  protected onPeriodPage(event: PageEvent): void {
    this.periodPage.set(event.pageIndex + 1);
    this.periodPageSize.set(event.pageSize);
    this.loadPeriods();
  }

  protected openCareer(career: Career | null): void {
    this.dialog
      .open(CareerFormDialog, {
        width: '520px',
        data: { career } satisfies CareerDialogData,
      })
      .afterClosed()
      .subscribe((saved) => {
        if (saved) {
          this.notify(career ? 'Carrera actualizada.' : 'Carrera creada.');
          this.loadCareers();
        }
      });
  }

  protected openPeriod(period: AcademicPeriod | null): void {
    this.dialog
      .open(PeriodFormDialog, {
        width: '560px',
        data: { period } satisfies PeriodDialogData,
      })
      .afterClosed()
      .subscribe((saved) => {
        if (saved) {
          this.notify(period ? 'Periodo actualizado.' : 'Periodo creado.');
          this.loadPeriods();
        }
      });
  }

  protected periodStatusLabel(status: AcademicPeriod['status']): string {
    return PERIOD_STATUS_LABELS[status];
  }

  protected formatDate(value: string): string {
    const [year, month, day] = value.split('-');
    return `${day}/${month}/${year}`;
  }

  private notify(message: string): void {
    this.snackBar.open(message, 'Cerrar', { duration: 3500 });
  }
}
