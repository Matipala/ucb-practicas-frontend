import { Component, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';

import { apiErrorMessage } from '../../core/api/api-error';
import { CareersService } from '../../core/api/careers.service';
import { Career, CareerRequest } from '../../core/models/career.models';

export interface CareerDialogData {
  career: Career | null;
}

@Component({
  selector: 'app-career-form-dialog',
  imports: [
    ReactiveFormsModule,
    MatButtonModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatProgressSpinnerModule,
    MatSlideToggleModule,
  ],
  templateUrl: './career-form-dialog.html',
  styleUrl: './career-form-dialog.scss',
})
export class CareerFormDialog {
  private readonly formBuilder = inject(NonNullableFormBuilder);
  private readonly careers = inject(CareersService);
  private readonly dialogRef = inject(MatDialogRef<CareerFormDialog>);
  protected readonly data = inject<CareerDialogData>(MAT_DIALOG_DATA);

  protected readonly isEdit = this.data.career !== null;
  protected readonly saving = signal(false);
  protected readonly errorMessage = signal<string | null>(null);

  protected readonly form = this.formBuilder.group({
    code: [
      this.data.career?.code ?? '',
      [
        Validators.required,
        Validators.maxLength(20),
        Validators.pattern(/^[A-Za-z0-9-]+$/),
      ],
    ],
    name: [this.data.career?.name ?? '', [Validators.required, Validators.maxLength(150)]],
    description: [this.data.career?.description ?? '', [Validators.maxLength(1000)]],
    isActive: [this.data.career?.isActive ?? true],
  });

  protected normalizeCode(): void {
    const code = this.form.controls.code.value.trim().toUpperCase();

    if (code !== this.form.controls.code.value) {
      this.form.controls.code.setValue(code);
    }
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

    const raw = this.form.getRawValue();
    const payload: CareerRequest = {
      code: raw.code.trim().toUpperCase(),
      name: raw.name.trim(),
      description: raw.description.trim() || null,
      isActive: raw.isActive,
    };

    const request = this.data.career
      ? this.careers.updateCareer(this.data.career.id, payload)
      : this.careers.createCareer(payload);

    request.subscribe({
      next: () => this.dialogRef.close(true),
      error: (error: unknown) => {
        this.saving.set(false);
        this.errorMessage.set(
          apiErrorMessage(error, 'No se pudo guardar la carrera. Intente nuevamente.'),
        );
      },
    });
  }
}
