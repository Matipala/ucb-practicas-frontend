import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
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
import { CompaniesService } from '../../core/api/companies.service';
import { Company } from '../../core/models/company.models';
import { CompanyDialogData, CompanyFormDialog } from './company-form-dialog';
import {
  CompanyTutorsDialog,
  CompanyTutorsDialogData,
} from './company-tutors-dialog';

@Component({
  selector: 'app-companies-page',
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
  templateUrl: './companies-page.html',
  styleUrl: './companies-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CompaniesPage {
  private readonly companies = inject(CompaniesService);
  private readonly dialog = inject(MatDialog);
  private readonly snackBar = inject(MatSnackBar);

  protected readonly columns = [
    'company',
    'taxId',
    'location',
    'tutors',
    'isActive',
    'actions',
  ];

  protected readonly items = signal<Company[]>([]);
  protected readonly total = signal(0);
  protected readonly page = signal(1);
  protected readonly pageSize = signal(10);
  protected readonly loading = signal(false);

  protected readonly searchControl = new FormControl('', { nonNullable: true });
  protected readonly statusControl = new FormControl('', { nonNullable: true });

  constructor() {
    combineLatest([
      this.searchControl.valueChanges.pipe(debounceTime(300), distinctUntilChanged()),
      this.statusControl.valueChanges,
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

    this.companies
      .getCompanies({
        page: this.page(),
        pageSize: this.pageSize(),
        search: this.searchControl.value || undefined,
        isActive: this.parseStatus(),
      })
      .subscribe({
        next: (result) => {
          this.items.set(result.items);
          this.total.set(result.totalItems);
          this.loading.set(false);
        },
        error: (error: unknown) => {
          this.loading.set(false);
          this.notify(apiErrorMessage(error, 'No se pudieron cargar las empresas.'));
        },
      });
  }

  protected onPage(event: PageEvent): void {
    this.page.set(event.pageIndex + 1);
    this.pageSize.set(event.pageSize);
    this.load();
  }

  protected openCompany(company: Company | null): void {
    this.dialog
      .open(CompanyFormDialog, {
        width: '680px',
        data: { company } satisfies CompanyDialogData,
      })
      .afterClosed()
      .subscribe((saved) => {
        if (saved) {
          this.notify(company ? 'Empresa actualizada.' : 'Empresa creada.');
          this.load();
        }
      });
  }

  protected openTutors(company: Company): void {
    this.dialog
      .open(CompanyTutorsDialog, {
        width: '760px',
        maxHeight: '90vh',
        data: { company } satisfies CompanyTutorsDialogData,
      })
      .afterClosed()
      .subscribe(() => this.load());
  }

  protected location(company: Company): string {
    return [company.city, company.sector].filter(Boolean).join(' · ') || '—';
  }

  private parseStatus(): boolean | undefined {
    const value = this.statusControl.value;

    if (value === 'true') {
      return true;
    }

    if (value === 'false') {
      return false;
    }

    return undefined;
  }

  private notify(message: string): void {
    this.snackBar.open(message, 'Cerrar', { duration: 3500 });
  }
}
