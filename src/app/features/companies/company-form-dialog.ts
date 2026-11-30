import { Component, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';

import { apiErrorMessage } from '../../core/api/api-error';
import { CompaniesService } from '../../core/api/companies.service';
import { Company, CompanyRequest } from '../../core/models/company.models';

export interface CompanyDialogData {
  company: Company | null;
}

@Component({
  selector: 'app-company-form-dialog',
  imports: [
    ReactiveFormsModule,
    MatButtonModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatProgressSpinnerModule,
    MatSlideToggleModule,
  ],
  templateUrl: './company-form-dialog.html',
  styleUrl: './company-form-dialog.scss',
})
export class CompanyFormDialog {
  private readonly formBuilder = inject(NonNullableFormBuilder);
  private readonly companies = inject(CompaniesService);
  private readonly dialogRef = inject(MatDialogRef<CompanyFormDialog>);
  protected readonly data = inject<CompanyDialogData>(MAT_DIALOG_DATA);

  protected readonly isEdit = this.data.company !== null;
  protected readonly saving = signal(false);
  protected readonly errorMessage = signal<string | null>(null);

  protected readonly form = this.formBuilder.group({
    legalName: [
      this.data.company?.legalName ?? '',
      [Validators.required, Validators.maxLength(200)],
    ],
    tradeName: [this.data.company?.tradeName ?? '', [Validators.maxLength(200)]],
    taxId: [this.data.company?.taxId ?? '', [Validators.required, Validators.maxLength(20)]],
    sector: [this.data.company?.sector ?? '', [Validators.maxLength(100)]],
    city: [this.data.company?.city ?? '', [Validators.maxLength(100)]],
    address: [this.data.company?.address ?? '', [Validators.maxLength(250)]],
    phone: [this.data.company?.phone ?? '', [Validators.maxLength(30)]],
    contactEmail: [
      this.data.company?.contactEmail ?? '',
      [Validators.email, Validators.maxLength(254)],
    ],
    isActive: [this.data.company?.isActive ?? true],
  });

  protected normalizeTaxId(): void {
    const taxId = this.form.controls.taxId.value.trim().toUpperCase();

    if (taxId !== this.form.controls.taxId.value) {
      this.form.controls.taxId.setValue(taxId);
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
    const payload: CompanyRequest = {
      legalName: raw.legalName.trim(),
      tradeName: raw.tradeName.trim() || null,
      taxId: raw.taxId.trim().toUpperCase(),
      sector: raw.sector.trim() || null,
      city: raw.city.trim() || null,
      address: raw.address.trim() || null,
      phone: raw.phone.trim() || null,
      contactEmail: raw.contactEmail.trim() || null,
      isActive: raw.isActive,
    };

    const request = this.data.company
      ? this.companies.updateCompany(this.data.company.id, payload)
      : this.companies.createCompany(payload);

    request.subscribe({
      next: () => this.dialogRef.close(true),
      error: (error: unknown) => {
        this.saving.set(false);
        this.errorMessage.set(
          apiErrorMessage(error, 'No se pudo guardar la empresa. Intente nuevamente.'),
        );
      },
    });
  }
}
