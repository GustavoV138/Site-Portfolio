import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpResponse } from '@angular/common/http';
import { firstValueFrom, timeout } from 'rxjs';
import { Project } from '../models/project.model';
import { extractJsonPath, resolveTemplates } from '../utils/playground.utils';

@Injectable({ providedIn: 'root' })
export class DemoSessionService {
  private readonly http = inject(HttpClient);
  private readonly tokens = new Map<string, string>();

  clear(projectId: string): void {
    this.tokens.delete(projectId);
  }

  hasSession(projectId: string): boolean {
    return this.tokens.has(projectId);
  }

  async ensureSession(project: Project): Promise<string> {
    const existing = this.tokens.get(project.id);
    if (existing) return existing;
    if (!project.auth) throw new Error('Este projeto não possui autenticação JWT.');

    const random = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
    const credentials = resolveTemplates(project.auth.credentialsTemplate, { random });
    const response = await firstValueFrom(
      this.http
        .post<string>(
          `${project.baseUrl}${project.auth.registerPath}`,
          credentials,
          { observe: 'response', responseType: 'text' as 'json' },
        )
        .pipe(timeout(20_000)),
    );
    const body = this.parseResponse(response.body);
    const token = extractJsonPath(body, project.auth.tokenPath);
    if (typeof token !== 'string' || !token) {
      throw new Error('A sessão demo não retornou um token válido.');
    }
    this.tokens.set(project.id, token);
    return token;
  }

  private parseResponse(body: unknown): unknown {
    if (typeof body !== 'string') return body;
    try {
      return JSON.parse(body);
    } catch {
      return body;
    }
  }
}
