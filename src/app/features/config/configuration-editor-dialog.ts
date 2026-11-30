import { Component, inject, signal } from '@angular/core';
import {
  FormArray,
  FormBuilder,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatOptionModule } from '@angular/material/core';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';

import { apiErrorMessage } from '../../core/api/api-error';
import { CareerConfigurationsService } from '../../core/api/career-configurations.service';
import {
  CareerConfigurationDetail,
  CriterionScope,
  EvaluationCriterion,
  Requirement,
} from '../../core/models/career-config.models';

export type EditorMode = 'create' | 'edit' | 'view';

export interface ConfigurationEditorData {
  mode: EditorMode;
  careerId: string;
  careerName: string;
  academicPeriodId: string;
  academicPeriodName: string;
  configurationId?: string;
  cloneFrom?: CareerConfigurationDetail;
}

@Component({
  selector: 'app-configuration-editor-dialog',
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
    MatSlideToggleModule,
  ],
  templateUrl: './configuration-editor-dialog.html',
  styleUrl: './configuration-editor-dialog.scss',
})
export class ConfigurationEditorDialog {
  private readonly formBuilder = inject(FormBuilder);
  private readonly configurations = inject(CareerConfigurationsService);
  private readonly dialogRef = inject(MatDialogRef<ConfigurationEditorDialog>);
  protected readonly data = inject<ConfigurationEditorData>(MAT_DIALOG_DATA);

  protected readonly isView = this.data.mode === 'view';
  protected readonly loading = signal(false);
  protected readonly saving = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly version = signal<number | null>(
    this.data.mode === 'create' ? null : (this.data.cloneFrom?.version ?? null),
  );

  protected readonly form = this.formBuilder.group({
    requiredHours: [this.data.cloneFrom?.requiredHours ?? 480, [Validators.required, Validators.min(1)]],
    description: [this.data.cloneFrom?.description ?? ''],
    requirements: this.formBuilder.array([]),
    evaluationCriteria: this.formBuilder.array([]),
  });

  protected readonly title =
    this.data.mode === 'create'
      ? 'Nueva configuración'
      : this.data.mode === 'edit'
        ? 'Editar borrador'
        : 'Detalle de la configuración';

  constructor() {
    if (this.data.configurationId) {
      this.loading.set(true);
      this.configurations.getConfiguration(this.data.configurationId).subscribe({
        next: (detail) => {
          this.applyDetail(detail);
          this.loading.set(false);

          if (this.isView) {
            this.form.disable();
          }
        },
        error: (error: unknown) => {
          this.loading.set(false);
          this.errorMessage.set(
            apiErrorMessage(error, 'No se pudo cargar la configuración.'),
          );
        },
      });

      return;
    }

    if (this.data.cloneFrom) {
      this.applyDetail(this.data.cloneFrom);
    }
  }

  protected get requirements(): FormArray {
    return this.form.controls.requirements;
  }

  protected get evaluationCriteria(): FormArray {
    return this.form.controls.evaluationCriteria;
  }

  protected get requirementGroups(): FormGroup[] {
    return this.requirements.controls as FormGroup[];
  }

  protected get criterionGroups(): FormGroup[] {
    return this.evaluationCriteria.controls as FormGroup[];
  }

  protected addRequirement(): void {
    this.requirements.push(this.buildRequirementGroup());
  }

  protected removeRequirement(index: number): void {
    this.requirements.removeAt(index);
  }

  protected addCriterion(): void {
    this.evaluationCriteria.push(this.buildCriterionGroup());
  }

  protected removeCriterion(index: number): void {
    this.evaluationCriteria.removeAt(index);
  }

  protected close(): void {
    this.dialogRef.close(false);
  }

  protected save(): void {
    if (this.isView) {
      return;
    }

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.saving.set(true);
    this.errorMessage.set(null);

    const raw = this.form.getRawValue();
    const requirements = this.requirementGroups.map((group) => {
      const value = group.getRawValue();
      const requiresDocument = Boolean(value.requiresDocument);

      return {
        name: (value.name ?? '').trim(),
        description: (value.description ?? '').trim() || null,
        requiresDocument,
        isMandatory: Boolean(value.isMandatory),
        allowedFormats: requiresDocument
          ? (value.allowedFormats ?? '').trim() || null
          : null,
        maxSizeMb: requiresDocument ? (value.maxSizeMb ?? null) : null,
      } satisfies Requirement;
    });

    const criteria = this.criterionGroups.map((group) => {
      const value = group.getRawValue();

      return {
        name: (value.name ?? '').trim(),
        description: (value.description ?? '').trim() || null,
        scope: value.scope as CriterionScope,
        maxScore: Number(value.maxScore),
      } satisfies EvaluationCriterion;
    });

    const description = (raw.description ?? '').trim() || null;
    const requiredHours = Number(raw.requiredHours);

    if (this.data.mode === 'edit' && this.data.configurationId) {
      this.configurations
        .updateConfiguration(this.data.configurationId, {
          requiredHours,
          description,
          requirements,
          evaluationCriteria: criteria,
        })
        .subscribe({
          next: () => this.dialogRef.close(true),
          error: (error: unknown) => this.fail(error),
        });

      return;
    }

    this.configurations
      .createConfiguration({
        careerId: this.data.careerId,
        academicPeriodId: this.data.academicPeriodId,
        requiredHours,
        description,
        requirements,
        evaluationCriteria: criteria,
      })
      .subscribe({
        next: () => this.dialogRef.close(true),
        error: (error: unknown) => this.fail(error),
      });
  }

  private fail(error: unknown): void {
    this.saving.set(false);
    this.errorMessage.set(
      apiErrorMessage(error, 'No se pudo guardar la configuración. Intente nuevamente.'),
    );
  }

  private applyDetail(detail: CareerConfigurationDetail): void {
    if (this.data.mode !== 'create') {
      this.version.set(detail.version);
    }

    this.form.patchValue({
      requiredHours: detail.requiredHours,
      description: detail.description ?? '',
    });

    this.requirements.clear();
    detail.requirements.forEach((requirement) =>
      this.requirements.push(this.buildRequirementGroup(requirement)),
    );

    this.evaluationCriteria.clear();
    detail.evaluationCriteria.forEach((criterion) =>
      this.evaluationCriteria.push(this.buildCriterionGroup(criterion)),
    );
  }

  private buildRequirementGroup(requirement?: Requirement): FormGroup {
    return this.formBuilder.group({
      name: [requirement?.name ?? '', [Validators.required, Validators.maxLength(150)]],
      description: [requirement?.description ?? '', [Validators.maxLength(1000)]],
      requiresDocument: [requirement?.requiresDocument ?? true],
      isMandatory: [requirement?.isMandatory ?? true],
      allowedFormats: [requirement?.allowedFormats ?? 'pdf', [Validators.maxLength(100)]],
      maxSizeMb: [requirement?.maxSizeMb ?? 5, [Validators.min(1), Validators.max(100)]],
    });
  }

  private buildCriterionGroup(criterion?: EvaluationCriterion): FormGroup {
    return this.formBuilder.group({
      name: [criterion?.name ?? '', [Validators.required, Validators.maxLength(150)]],
      description: [criterion?.description ?? '', [Validators.maxLength(1000)]],
      scope: [criterion?.scope ?? ('Company' as CriterionScope), [Validators.required]],
      maxScore: [criterion?.maxScore ?? 20, [Validators.required, Validators.min(0.01)]],
    });
  }
}
