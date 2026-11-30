import { Component, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { forkJoin } from 'rxjs';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';

import { apiErrorMessage } from '../../core/api/api-error';
import { CareersService } from '../../core/api/careers.service';
import { UsersService } from '../../core/api/users.service';
import { Career } from '../../core/models/career.models';
import {
  Role,
  User,
  UserCreateRequest,
  UserUpdateRequest,
} from '../../core/models/user.models';

export interface UserDialogData {
  user: User | null;
}

const CAREER_SCOPED_ROLES = ['CAREER_TEACHER', 'CAREER_DIRECTOR', 'STUDENT'];

@Component({
  selector: 'app-user-form-dialog',
  imports: [
    ReactiveFormsModule,
    MatButtonModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatProgressSpinnerModule,
    MatSelectModule,
    MatSlideToggleModule,
  ],
  templateUrl: './user-form-dialog.html',
  styleUrl: './user-form-dialog.scss',
})
export class UserFormDialog {
  private readonly formBuilder = inject(NonNullableFormBuilder);
  private readonly users = inject(UsersService);
  private readonly careersService = inject(CareersService);
  private readonly dialogRef = inject(MatDialogRef<UserFormDialog>);
  protected readonly data = inject<UserDialogData>(MAT_DIALOG_DATA);

  protected readonly isEdit = this.data.user !== null;
  protected readonly saving = signal(false);
  protected readonly loadingOptions = signal(true);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly roles = signal<Role[]>([]);
  protected readonly careerOptions = signal<Career[]>([]);
  protected readonly profile = signal(
    this.data.user?.roles[0]?.roleCode ?? 'STUDENT',
  );

  protected readonly form = this.formBuilder.group({
    email: [
      this.data.user?.email ?? '',
      [Validators.required, Validators.email, Validators.maxLength(254)],
    ],
    firstName: [
      this.data.user?.firstName ?? '',
      [Validators.required, Validators.maxLength(100)],
    ],
    lastName: [
      this.data.user?.lastName ?? '',
      [Validators.required, Validators.maxLength(100)],
    ],
    documentNumber: [this.data.user?.documentNumber ?? '', [Validators.maxLength(20)]],
    phone: [this.data.user?.phone ?? '', [Validators.maxLength(20)]],
    password: [
      '',
      this.isEdit
        ? [Validators.minLength(8), Validators.maxLength(128)]
        : [Validators.required, Validators.minLength(8), Validators.maxLength(128)],
    ],
    profile: [this.data.user?.roles[0]?.roleCode ?? 'STUDENT', [Validators.required]],
    careerId: [
      this.data.user?.roles[0]?.careerId ?? this.data.user?.careers[0]?.careerId ?? '',
    ],
    studentCode: [
      this.data.user?.careers[0]?.studentCode ?? '',
      [Validators.maxLength(30)],
    ],
    isActive: [this.data.user?.isActive ?? true],
  });

  constructor() {
    this.applyScopeValidators(this.profile());

    this.form.controls.profile.valueChanges
      .pipe(takeUntilDestroyed())
      .subscribe((roleCode) => {
        this.profile.set(roleCode);
        this.applyScopeValidators(roleCode);
      });

    forkJoin({
      roles: this.users.getRoles(),
      careers: this.careersService.getCareers({ pageSize: 100, isActive: true }),
    }).subscribe({
      next: ({ roles, careers }) => {
        this.roles.set(roles);
        this.careerOptions.set(careers.items);
        this.loadingOptions.set(false);
      },
      error: (error: unknown) => {
        this.loadingOptions.set(false);
        this.errorMessage.set(
          apiErrorMessage(error, 'No se pudieron cargar los roles y carreras.'),
        );
      },
    });
  }

  protected isScopedProfile(): boolean {
    return CAREER_SCOPED_ROLES.includes(this.profile());
  }

  protected isStudentProfile(): boolean {
    return this.profile() === 'STUDENT';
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
    const scoped = CAREER_SCOPED_ROLES.includes(raw.profile);
    const careerId = scoped ? raw.careerId || null : null;
    const studentCode = raw.profile === 'STUDENT' ? raw.studentCode.trim() || null : null;

    const roles = [{ roleCode: raw.profile, careerId }];
    const careers = careerId ? [{ careerId, studentCode }] : [];

    if (this.data.user) {
      const payload: UserUpdateRequest = {
        email: raw.email.trim(),
        firstName: raw.firstName.trim(),
        lastName: raw.lastName.trim(),
        documentNumber: raw.documentNumber.trim() || null,
        phone: raw.phone.trim() || null,
        newPassword: raw.password || null,
        isActive: raw.isActive,
        roles,
        careers,
      };

      this.users.updateUser(this.data.user.id, payload).subscribe({
        next: () => this.dialogRef.close(true),
        error: (error: unknown) => this.fail(error),
      });

      return;
    }

    const payload: UserCreateRequest = {
      email: raw.email.trim(),
      firstName: raw.firstName.trim(),
      lastName: raw.lastName.trim(),
      documentNumber: raw.documentNumber.trim() || null,
      phone: raw.phone.trim() || null,
      password: raw.password,
      isActive: raw.isActive,
      roles,
      careers,
    };

    this.users.createUser(payload).subscribe({
      next: () => this.dialogRef.close(true),
      error: (error: unknown) => this.fail(error),
    });
  }

  private fail(error: unknown): void {
    this.saving.set(false);
    this.errorMessage.set(
      apiErrorMessage(error, 'No se pudo guardar el usuario. Intente nuevamente.'),
    );
  }

  private applyScopeValidators(roleCode: string): void {
    const careerControl = this.form.controls.careerId;

    if (CAREER_SCOPED_ROLES.includes(roleCode)) {
      careerControl.addValidators(Validators.required);
    } else {
      careerControl.removeValidators(Validators.required);
      careerControl.setValue('', { emitEvent: false });
    }

    careerControl.updateValueAndValidity({ emitEvent: false });

    if (roleCode !== 'STUDENT') {
      this.form.controls.studentCode.setValue('', { emitEvent: false });
    }
  }
}
