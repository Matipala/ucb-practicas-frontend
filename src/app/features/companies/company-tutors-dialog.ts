import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatOptionModule } from '@angular/material/core';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';

import { apiErrorMessage } from '../../core/api/api-error';
import { CompaniesService } from '../../core/api/companies.service';
import { UsersService } from '../../core/api/users.service';
import { Company, CompanyTutor } from '../../core/models/company.models';
import { User } from '../../core/models/user.models';

export interface CompanyTutorsDialogData {
  company: Company;
}

@Component({
  selector: 'app-company-tutors-dialog',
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
  templateUrl: './company-tutors-dialog.html',
  styleUrl: './company-tutors-dialog.scss',
})
export class CompanyTutorsDialog {
  private readonly formBuilder = inject(FormBuilder);
  private readonly companies = inject(CompaniesService);
  private readonly users = inject(UsersService);
  private readonly dialogRef = inject(MatDialogRef<CompanyTutorsDialog>);
  protected readonly data = inject<CompanyTutorsDialogData>(MAT_DIALOG_DATA);

  protected readonly tutors = signal<CompanyTutor[]>([]);
  protected readonly candidates = signal<User[]>([]);
  protected readonly loading = signal(true);
  protected readonly saving = signal(false);
  protected readonly errorMessage = signal<string | null>(null);

  protected readonly form = this.formBuilder.group({
    tutorId: ['', [Validators.required]],
    position: ['Supervisor de prácticas', [Validators.required, Validators.maxLength(120)]],
  });

  constructor() {
    this.loadTutors();

    this.users
      .getUsers({ roleCode: 'COMPANY_TUTOR', pageSize: 100, isActive: true })
      .subscribe({
        next: (result) => this.candidates.set(result.items),
        error: (error: unknown) =>
          this.errorMessage.set(
            apiErrorMessage(error, 'No se pudieron cargar los usuarios tutores.'),
          ),
      });
  }

  protected add(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.saving.set(true);
    this.errorMessage.set(null);

    const raw = this.form.getRawValue();

    this.companies
      .upsertTutor(this.data.company.id, {
        userId: raw.tutorId ?? '',
        position: (raw.position ?? '').trim(),
      })
      .subscribe({
        next: () => {
          this.saving.set(false);
          this.form.controls.tutorId.setValue('');
          this.loadTutors();
        },
        error: (error: unknown) => {
          this.saving.set(false);
          this.errorMessage.set(
            apiErrorMessage(error, 'No se pudo vincular al tutor.'),
          );
        },
      });
  }

  protected toggle(tutor: CompanyTutor): void {
    this.saving.set(true);
    this.errorMessage.set(null);

    this.companies
      .updateTutor(this.data.company.id, tutor.id, {
        position: tutor.position,
        isActive: !tutor.isActive,
      })
      .subscribe({
        next: () => {
          this.saving.set(false);
          this.loadTutors();
        },
        error: (error: unknown) => {
          this.saving.set(false);
          this.errorMessage.set(
            apiErrorMessage(error, 'No se pudo actualizar al tutor.'),
          );
        },
      });
  }

  protected close(): void {
    this.dialogRef.close();
  }

  private loadTutors(): void {
    this.loading.set(true);

    this.companies.getTutors(this.data.company.id).subscribe({
      next: (tutors) => {
        this.tutors.set(tutors);
        this.loading.set(false);
      },
      error: (error: unknown) => {
        this.loading.set(false);
        this.errorMessage.set(
          apiErrorMessage(error, 'No se pudieron cargar los tutores.'),
        );
      },
    });
  }
}
