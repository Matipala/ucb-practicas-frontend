import { Component, inject, signal } from '@angular/core';
import {
  FormBuilder,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { forkJoin } from 'rxjs';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatOptionModule } from '@angular/material/core';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';

import { apiErrorMessage } from '../../core/api/api-error';
import { CareersService } from '../../core/api/careers.service';
import { CompaniesService } from '../../core/api/companies.service';
import { PracticesService } from '../../core/api/practices.service';
import { AcademicPeriod, Career } from '../../core/models/career.models';
import { Company, CompanyTutor } from '../../core/models/company.models';
import {
  MODALITY_LABELS,
  Modality,
  PracticeCreateRequest,
} from '../../core/models/practice.models';

export interface PracticeFormDialogData {
  studentName: string;
}

@Component({
  selector: 'app-practice-form-dialog',
  imports: [
    ReactiveFormsModule,
    MatButtonModule,
    MatDialogModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatOptionModule,
    MatProgressSpinnerModule,
    MatSelectModule,
  ],
  templateUrl: './practice-form-dialog.html',
  styleUrl: './practice-form-dialog.scss',
})
export class PracticeFormDialog {
  private readonly formBuilder = inject(FormBuilder);
  private readonly practices = inject(PracticesService);
  private readonly careersService = inject(CareersService);
  private readonly companiesService = inject(CompaniesService);
  private readonly dialogRef = inject(MatDialogRef<PracticeFormDialog>);
  protected readonly data = inject<PracticeFormDialogData>(MAT_DIALOG_DATA);

  protected readonly careers = signal<Career[]>([]);
  protected readonly periods = signal<AcademicPeriod[]>([]);
  protected readonly companies = signal<Company[]>([]);
  protected readonly tutors = signal<CompanyTutor[]>([]);
  protected readonly loading = signal(true);
  protected readonly loadingTutors = signal(false);
  protected readonly saving = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly modalities: Modality[] = ['Onsite', 'Remote', 'Hybrid'];
  protected readonly modalityLabels = MODALITY_LABELS;
  protected readonly today = new Date().toISOString().slice(0, 10);

  protected readonly form = this.formBuilder.group({
    careerId: ['', [Validators.required]],
    academicPeriodId: ['', [Validators.required]],
    companyId: ['', [Validators.required]],
    companyTutorId: [''],
    startDate: [this.today, [Validators.required]],
    endDate: ['', [Validators.required]],
    modality: ['Onsite' as Modality, [Validators.required]],
  });

  constructor() {
    forkJoin({
      careers: this.careersService.getCareers({ pageSize: 100, isActive: true }),
      periods: this.careersService.getAcademicPeriods({ pageSize: 100 }),
      companies: this.companiesService.getCompanies({ pageSize: 100, isActive: true }),
    }).subscribe({
      next: ({ careers, periods, companies }) => {
        this.careers.set(careers.items);
        this.periods.set(periods.items);
        this.companies.set(companies.items);

        const career = careers.items[0];
        const period =
          periods.items.find((candidate) => candidate.status === 'Active') ?? periods.items[0];
        const company = companies.items[0];

        this.form.patchValue({
          careerId: career?.id ?? '',
          academicPeriodId: period?.id ?? '',
          companyId: company?.id ?? '',
        });

        this.loading.set(false);

        if (company) {
          this.loadTutors(company.id);
        }
      },
      error: (error: unknown) => {
        this.loading.set(false);
        this.errorMessage.set(
          apiErrorMessage(error, 'No se pudieron cargar los datos para el registro.'),
        );
      },
    });

    this.form.controls.companyId.valueChanges
      .pipe(takeUntilDestroyed())
      .subscribe((companyId) => this.loadTutors(companyId ?? ''));
  }

  protected cancel(): void {
    this.dialogRef.close(false);
  }

  protected save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const raw = this.form.getRawValue();

    if ((raw.endDate ?? '') <= (raw.startDate ?? '')) {
      this.errorMessage.set('La fecha de fin debe ser posterior a la fecha de inicio.');
      return;
    }

    this.saving.set(true);
    this.errorMessage.set(null);

    const payload: PracticeCreateRequest = {
      careerId: raw.careerId ?? '',
      academicPeriodId: raw.academicPeriodId ?? '',
      companyId: raw.companyId ?? '',
      companyTutorId: raw.companyTutorId || null,
      startDate: raw.startDate ?? '',
      endDate: raw.endDate ?? '',
      modality: (raw.modality ?? 'Onsite') as Modality,
    };

    this.practices.createPractice(payload).subscribe({
      next: () => this.dialogRef.close(true),
      error: (error: unknown) => {
        this.saving.set(false);
        this.errorMessage.set(
          apiErrorMessage(error, 'No se pudo registrar la práctica. Intente nuevamente.'),
        );
      },
    });
  }

  private loadTutors(companyId: string): void {
    this.form.controls.companyTutorId.setValue('', { emitEvent: false });

    if (!companyId) {
      this.tutors.set([]);
      return;
    }

    this.loadingTutors.set(true);

    this.companiesService.getTutors(companyId).subscribe({
      next: (tutors) => {
        this.tutors.set(tutors);
        this.loadingTutors.set(false);
      },
      error: () => {
        this.tutors.set([]);
        this.loadingTutors.set(false);
      },
    });
  }
}
