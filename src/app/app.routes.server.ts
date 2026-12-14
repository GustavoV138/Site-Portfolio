import { RenderMode, ServerRoute } from '@angular/ssr';
import { PROJECTS_DATA } from './data/projects.data';

export const serverRoutes: ServerRoute[] = [
  {
    path: '',
    renderMode: RenderMode.Prerender,
  },
  {
    path: 'playground/:projectId',
    renderMode: RenderMode.Prerender,
    getPrerenderParams: async () => PROJECTS_DATA.map((project) => ({ projectId: project.id })),
  },
  {
    path: '**',
    renderMode: RenderMode.Prerender,
  },
];
