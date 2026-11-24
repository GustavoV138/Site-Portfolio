import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { TranslatePipe } from '../../shared/pipes/translate.pipe';
import { ProjectsService } from '../../core/services/projects.service';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [CommonModule, TranslatePipe],
  templateUrl: './home.component.html',
})
export class HomeComponent {
  readonly projectsService = inject(ProjectsService);
  readonly firstProject = this.projectsService.firstProject;
  readonly emailUrl = 'mailto:joao.g138@gmail.com';
  readonly whatsappUrl = 'https://wa.me/5581987666079';
}
