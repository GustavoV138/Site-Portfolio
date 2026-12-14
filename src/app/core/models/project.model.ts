import { I18n } from './i18n.model';

export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

export type GeneratorType =
  | 'futureDate'
  | `futureDateAfter:${string}:${number}`
  | 'phone'
  | 'email'
  | 'password'
  | 'fullName'
  | string;

export interface ProjectAuth {
  type: 'jwt';
  registerPath: string;
  loginPath: string;
  credentialsTemplate: Record<string, unknown>;
  tokenPath: string;
}

export interface CodeSnippet {
  title: string;
  language: string;
  code: string;
  todo?: boolean;
}

export interface Diagram {
  title: string;
  assetPath: string;
  todo?: boolean;
}

export interface ScenarioVar {
  name: string;
  generator: GeneratorType;
}

export interface RequestConfig {
  method: HttpMethod;
  path: string;
  query?: Record<string, string | number | boolean>;
  headers?: Record<string, string>;
  body?: unknown;
}

export interface VarSave {
  varName: string;
  jsonPath: string;
}

export interface StepExpect {
  status: number[];
}

export interface FallbackResponse {
  status: number;
  body: unknown;
}

export interface Step {
  id: string;
  title: I18n;
  explain: I18n;
  request: RequestConfig;
  auth: 'none' | 'bearer';
  save?: VarSave[];
  expect?: StepExpect;
  fallbackResponse: FallbackResponse;
}

export interface Scenario {
  id: string;
  title: I18n;
  description: I18n;
  vars?: ScenarioVar[];
  steps: Step[];
}

export interface Project {
  id: string;
  name: string;
  summary: I18n;
  problem: I18n;
  tags: string[];
  repoUrl?: string;
  docsUrl?: string;
  baseUrl: string;
  healthPath: string;
  auth?: ProjectAuth;
  highlights: I18n[];
  codeSnippets: CodeSnippet[];
  diagrams: Diagram[];
  scenarios: Scenario[];
}
