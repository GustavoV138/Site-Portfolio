import { Injectable, signal, computed } from '@angular/core';
import { Project } from '../models/project.model';
import { PROJECTS_DATA } from '../../data/projects.data';

@Injectable({
  providedIn: 'root',
})
export class ProjectsService {
  private readonly _projects = signal<Project[]>(PROJECTS_DATA);

  readonly projects = this._projects.asReadonly();
  readonly totalProjects = computed(() => this._projects().length);
  readonly firstProject = computed(() => this._projects()[0] || null);

  getProjectById(id: string): Project | undefined {
    return this._projects().find((p) => p.id === id);
  }
}
