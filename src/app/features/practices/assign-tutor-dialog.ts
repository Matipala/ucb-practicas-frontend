import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatOptionModule } from '@angular/material/core';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';

import { apiErrorMessage } from '../../core/api/api-error';
import { CompaniesService } from '../../core/api/companies.service';
import { PracticesService } from '../../core/api/practices.service';
import { CompanyTutor } from '../../core/models/company.models';
import { Practice } from '../../core/models/practice.models';

export interface AssignTutorDialogData {
  practice: Practice;
}

@Component({
  selector: 'app-assign-tutor-dialog',
  imports: [
    ReactiveFormsModule,
    MatButtonModule,
    MatDialogModule,
    MatFormFieldModule,
    MatIconModule,
    MatOptionModule,
    MatProgressSpinnerModule,
    MatSelectModule,
  ],
  templateUrl: './assign-tutor-dialog.html',
  styleUrl: './assign-tutor-dialog.scss',
})
export class AssignTutorDialog {
  private readonly formBuilder = inject(FormBuilder);
  private readonly practices = inject(PracticesService);
  private readonly companies = inject(CompaniesService);
  private readonly dialogRef = inject(MatDialogRef<AssignTutorDialog>);
  protected readonly data = inject<AssignTutorDialogData>(MAT_DIALOG_DATA);

  protected readonly tutors = signal<CompanyTutor[]>([]);
  protected readonly loading = signal(true);
  protected readonly saving = signal(false);
  protected readonly errorMessage = signal<string | null>(null);

  protected readonly form = this.formBuilder.group({
    tutorId: [this.data.practice.companyTutorId ?? '', [Validators.required]],
  });

  constructor() {
    this.companies.getTutors(this.data.practice.companyId).subscribe({
      next: (tutors) => {
        this.tutors.set(tutors);
        this.loading.set(false);
      },
      error: (error: unknown) => {
        this.loading.set(false);
        this.errorMessage.set(
          apiErrorMessage(error, 'No se pudieron cargar los tutores de la empresa.'),
        );
      },
    });
  }

  protected cancel(): void {
    this.dialogRef.close(false);
  }

  protected save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.saving.set(true);
    this.errorMessage.set(null);

    this.practices
      .assignTutor(this.data.practice.id, this.form.controls.tutorId.value ?? '')
      .subscribe({
        next: () => this.dialogRef.close(true),
        error: (error: unknown) => {
          this.saving.set(false);
          this.errorMessage.set(
            apiErrorMessage(error, 'No se pudo asignar el tutor.'),
          );
        },
      });
  }
}
