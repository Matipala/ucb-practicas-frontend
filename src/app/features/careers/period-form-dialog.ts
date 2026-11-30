import { Component, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';

import { apiErrorMessage } from '../../core/api/api-error';
import { CareersService } from '../../core/api/careers.service';
import {
  AcademicPeriod,
  AcademicPeriodRequest,
  AcademicPeriodStatus,
  PERIOD_STATUS_LABELS,
} from '../../core/models/career.models';

export interface PeriodDialogData {
  period: AcademicPeriod | null;
}

@Component({
  selector: 'app-period-form-dialog',
  imports: [
    ReactiveFormsModule,
    MatButtonModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatProgressSpinnerModule,
    MatSelectModule,
  ],
  templateUrl: './period-form-dialog.html',
  styleUrl: './period-form-dialog.scss',
})
export class PeriodFormDialog {
  private readonly formBuilder = inject(NonNullableFormBuilder);
  private readonly careers = inject(CareersService);
  private readonly dialogRef = inject(MatDialogRef<PeriodFormDialog>);
  protected readonly data = inject<PeriodDialogData>(MAT_DIALOG_DATA);

  protected readonly isEdit = this.data.period !== null;
  protected readonly saving = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly statuses: AcademicPeriodStatus[] = ['Planned', 'Active', 'Closed'];
  protected readonly statusLabels = PERIOD_STATUS_LABELS;

  protected readonly form = this.formBuilder.group({
    code: [this.data.period?.code ?? '', [Validators.required, Validators.maxLength(20)]],
    name: [this.data.period?.name ?? '', [Validators.required, Validators.maxLength(80)]],
    startsOn: [this.data.period?.startsOn ?? '', [Validators.required]],
    endsOn: [this.data.period?.endsOn ?? '', [Validators.required]],
    status: [this.data.period?.status ?? ('Planned' as AcademicPeriodStatus), [Validators.required]],
  });

  protected cancel(): void {
    this.dialogRef.close(false);
  }

  protected save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.errorMessage.set(null);

    const raw = this.form.getRawValue();

    if (raw.endsOn <= raw.startsOn) {
      this.errorMessage.set('La fecha de fin debe ser posterior a la fecha de inicio.');
      return;
    }

    this.saving.set(true);

    const payload: AcademicPeriodRequest = {
      code: raw.code.trim().toUpperCase(),
      name: raw.name.trim(),
      startsOn: raw.startsOn,
      endsOn: raw.endsOn,
      status: raw.status,
    };

    const request = this.data.period
      ? this.careers.updateAcademicPeriod(this.data.period.id, payload)
      : this.careers.createAcademicPeriod(payload);

    request.subscribe({
      next: () => this.dialogRef.close(true),
      error: (error: unknown) => {
        this.saving.set(false);
        this.errorMessage.set(
          apiErrorMessage(error, 'No se pudo guardar el periodo. Intente nuevamente.'),
        );
      },
    });
  }
}
