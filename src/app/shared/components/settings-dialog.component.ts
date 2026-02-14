import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatDialogRef, MatDialogModule } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { ApiService } from '../../core/services/api.service';

@Component({
  selector: 'app-settings-dialog',
  standalone: true,
  imports: [FormsModule, MatDialogModule, MatFormFieldModule, MatInputModule, MatButtonModule],
  template: `
    <h2 mat-dialog-title>Settings</h2>
    <mat-dialog-content>
      <mat-form-field appearance="outline" class="full-width">
        <mat-label>Backend URL</mat-label>
        <input matInput [(ngModel)]="backendUrl"
               placeholder="http://localhost:8080"
               (keyup.enter)="save()">
        <mat-hint>Leave empty for same-origin (when served by Spring Boot)</mat-hint>
      </mat-form-field>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button mat-dialog-close>Cancel</button>
      <button mat-flat-button color="primary" (click)="save()">Save</button>
    </mat-dialog-actions>
  `,
  styles: [`
    .full-width { width: 100%; }
    mat-dialog-content { min-width: 350px; }
  `],
})
export class SettingsDialogComponent {
  private api = inject(ApiService);
  private dialogRef = inject(MatDialogRef<SettingsDialogComponent>);

  backendUrl = this.api.backendUrl();

  save(): void {
    this.api.setBackendUrl(this.backendUrl.trim());
    this.dialogRef.close(true);
  }
}
