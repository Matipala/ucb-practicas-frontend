import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { forkJoin } from 'rxjs';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatDialog } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSelectModule } from '@angular/material/select';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatTableModule } from '@angular/material/table';

import { apiErrorMessage } from '../../core/api/api-error';
import { ConfirmDialog, ConfirmDialogData } from '../../shared/dialogs/confirm-dialog/confirm-dialog';
import { CareerConfigurationsService } from '../../core/api/career-configurations.service';
import { CareersService } from '../../core/api/careers.service';
import { AuthService } from '../../core/auth/auth.service';
import {
  CareerConfigurationSummary,
  ConfigurationStatus,
  CONFIG_STATUS_LABELS,
} from '../../core/models/career-config.models';
import { AcademicPeriod, Career } from '../../core/models/career.models';
import {
  ConfigurationEditorDialog,
  ConfigurationEditorData,
  EditorMode,
} from './configuration-editor-dialog';

@Component({
  selector: 'app-career-config-page',
  imports: [
    MatButtonModule,
    MatCardModule,
    MatFormFieldModule,
    MatIconModule,
    MatProgressBarModule,
    MatSelectModule,
    MatTableModule,
  ],
  templateUrl: './career-config-page.html',
  styleUrl: './career-config-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CareerConfigPage {
  private readonly careersService = inject(CareersService);
  private readonly configurationsService = inject(CareerConfigurationsService);
  private readonly auth = inject(AuthService);
  private readonly dialog = inject(MatDialog);
  private readonly snackBar = inject(MatSnackBar);

  protected readonly columns = [
    'version',
    'status',
    'requiredHours',
    'counts',
    'activatedAt',
    'actions',
  ];

  protected readonly careerOptions = signal<Career[]>([]);
  protected readonly periodOptions = signal<AcademicPeriod[]>([]);
  protected readonly selectedCareerId = signal('');
  protected readonly selectedPeriodId = signal('');
  protected readonly versions = signal<CareerConfigurationSummary[]>([]);
  protected readonly loadingFilters = signal(true);
  protected readonly loadingVersions = signal(false);

  protected readonly selectedCareer = computed(
    () => this.careerOptions().find((career) => career.id === this.selectedCareerId()) ?? null,
  );
  protected readonly selectedPeriod = computed(
    () => this.periodOptions().find((period) => period.id === this.selectedPeriodId()) ?? null,
  );
  protected readonly active = computed(
    () => this.versions().find((version) => version.status === 'Active') ?? null,
  );
  protected readonly draft = computed(
    () => this.versions().find((version) => version.status === 'Draft') ?? null,
  );
  protected readonly canWrite = computed(() =>
    this.auth.hasRoleInCareer('CAREER_TEACHER', this.selectedCareerId()),
  );

  constructor() {
    forkJoin({
      careers: this.careersService.getCareers({ pageSize: 100, isActive: true }),
      periods: this.careersService.getAcademicPeriods({ pageSize: 100 }),
    }).subscribe({
      next: ({ careers, periods }) => {
        this.careerOptions.set(careers.items);
        this.periodOptions.set(periods.items);

        const career = careers.items[0];
        const period =
          periods.items.find((candidate) => candidate.status === 'Active') ?? periods.items[0];

        if (career) {
          this.selectedCareerId.set(career.id);
        }

        if (period) {
          this.selectedPeriodId.set(period.id);
        }

        this.loadingFilters.set(false);
        this.loadVersions();
      },
      error: (error: unknown) => {
        this.loadingFilters.set(false);
        this.notify(apiErrorMessage(error, 'No se pudieron cargar las carreras y periodos.'));
      },
    });
  }

  protected onCareerChange(careerId: string): void {
    this.selectedCareerId.set(careerId);
    this.loadVersions();
  }

  protected onPeriodChange(periodId: string): void {
    this.selectedPeriodId.set(periodId);
    this.loadVersions();
  }

  protected loadVersions(): void {
    const careerId = this.selectedCareerId();
    const periodId = this.selectedPeriodId();

    if (!careerId || !periodId) {
      this.versions.set([]);
      return;
    }

    this.loadingVersions.set(true);

    this.configurationsService.getConfigurations(careerId, periodId).subscribe({
      next: (versions) => {
        this.versions.set(versions);
        this.loadingVersions.set(false);
      },
      error: (error: unknown) => {
        this.loadingVersions.set(false);
        this.notify(apiErrorMessage(error, 'No se pudo cargar la configuración.'));
      },
    });
  }

  protected openCreate(): void {
    this.openEditor('create');
  }

  protected openNewVersion(): void {
    const active = this.active();

    if (!active) {
      return;
    }

    this.configurationsService.getConfiguration(active.id).subscribe({
      next: (detail) =>
        this.openEditor('create', {
          cloneFrom: detail,
        }),
      error: (error: unknown) =>
        this.notify(apiErrorMessage(error, 'No se pudo preparar la nueva versión.')),
    });
  }

  protected openEdit(configuration: CareerConfigurationSummary): void {
    this.openEditor('edit', { configurationId: configuration.id });
  }

  protected openView(configuration: CareerConfigurationSummary): void {
    this.openEditor('view', { configurationId: configuration.id });
  }

  protected activate(configuration: CareerConfigurationSummary): void {
    this.dialog
      .open(ConfirmDialog, {
        width: '540px',
        maxWidth: '92vw',
        data: {
          title: `Activar configuración v${configuration.version}`,
          subtitle: `${configuration.careerName} · ${configuration.academicPeriodCode}`,
          message:
            'Al activarla, será la configuración vigente para las nuevas ' +
            'prácticas de esta carrera y periodo.',
          details: [
            `${configuration.requiredHours} horas · ` +
              `${configuration.requirementCount} requisitos · ` +
              `${configuration.evaluationCriterionCount} criterios`,
            'La versión vigente anterior, si existe, quedará archivada.',
            'Las prácticas ya registradas conservan la configuración con la que nacieron.',
          ],
          confirmLabel: 'Sí, activar',
          cancelLabel: 'Cancelar',
          icon: 'task_alt',
        } satisfies ConfirmDialogData,
      })
      .afterClosed()
      .subscribe((confirmed) => {
        if (!confirmed) {
          return;
        }

        this.configurationsService.activateConfiguration(configuration.id).subscribe({
          next: () => {
            this.notify(`Versión ${configuration.version} activada.`);
            this.loadVersions();
          },
          error: (error: unknown) =>
            this.notify(apiErrorMessage(error, 'No se pudo activar la configuración.')),
        });
      });
  }

  protected statusLabel(status: ConfigurationStatus): string {
    return CONFIG_STATUS_LABELS[status];
  }

  protected formatDate(value: string | null): string {
    if (!value) {
      return '—';
    }

    return new Intl.DateTimeFormat('es-BO', {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(new Date(value));
  }

  private openEditor(
    mode: EditorMode,
    options: { configurationId?: string; cloneFrom?: ConfigurationEditorData['cloneFrom'] } = {},
  ): void {
    const career = this.selectedCareer();
    const period = this.selectedPeriod();

    if (!career || !period) {
      return;
    }

    this.dialog
      .open(ConfigurationEditorDialog, {
        width: '980px',
        maxWidth: '95vw',
        maxHeight: '92vh',
        disableClose: true,
        data: {
          mode,
          careerId: career.id,
          careerName: career.name,
          academicPeriodId: period.id,
          academicPeriodName: `${period.code} · ${period.name}`,
          ...options,
        } satisfies ConfigurationEditorData,
      })
      .afterClosed()
      .subscribe((saved) => {
        if (saved) {
          this.notify('Configuración guardada como borrador.');
          this.loadVersions();
        }
      });
  }

  private notify(message: string): void {
    this.snackBar.open(message, 'Cerrar', { duration: 3500 });
  }
}
