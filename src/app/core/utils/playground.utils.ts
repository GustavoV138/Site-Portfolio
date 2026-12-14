import { GeneratorType, ScenarioVar } from '../models/project.model';

export type JsonTokenType =
  'key' | 'string' | 'number' | 'boolean' | 'null' | 'punctuation' | 'whitespace' | 'plain';

export interface JsonToken {
  type: JsonTokenType;
  value: string;
}

export function resolveTemplates(value: unknown, vars: Record<string, unknown>): unknown {
  if (typeof value === 'string') {
    return value.replace(/\{\{([^{}]+)\}\}/g, (_match, name: string) => {
      if (!Object.prototype.hasOwnProperty.call(vars, name)) {
        throw new Error(`Variável não resolvida: {{${name}}}`);
      }
      const resolved = vars[name];
      return resolved === null || resolved === undefined ? '' : String(resolved);
    });
  }
  if (Array.isArray(value)) {
    return value.map((item) => resolveTemplates(item, vars));
  }
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value as Record<string, unknown>).map(([key, item]) => [
        key,
        resolveTemplates(item, vars),
      ]),
    );
  }
  return value;
}

export function generateScenarioVars(
  defs: ScenarioVar[] | undefined,
  existing: Record<string, unknown> = {},
): Record<string, unknown> {
  const vars: Record<string, unknown> = { ...existing };
  for (const def of defs ?? []) {
    vars[def.name] = generateVar(def.generator, vars);
  }
  return vars;
}

export function generateVar(generator: GeneratorType, vars: Record<string, unknown>): unknown {
  if (typeof generator === 'string' && generator.startsWith('futureDateAfter:')) {
    const [, varName, rawDays] = generator.split(':');
    const source = vars[varName];
    const sourceDate =
      typeof source === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(source)
        ? new Date(`${source}T12:00:00`)
        : new Date();
    const days = Number(rawDays);
    sourceDate.setDate(sourceDate.getDate() + (Number.isFinite(days) ? days : 1));
    return formatDate(sourceDate);
  }
  switch (generator) {
    case 'futureDate': {
      const date = new Date();
      date.setDate(date.getDate() + randomInt(2, 90));
      return formatDate(date);
    }
    case 'phone':
      return `819${randomDigits(8)}`;
    case 'email':
      return `demo.${randomAlphanumeric(8).toLowerCase()}@example.com`;
    case 'password':
      return `Demo${randomAlphanumeric(10)}!`;
    case 'fullName':
      return `${pick(['Ana', 'Bruno', 'Camila', 'Diego', 'Fernanda', 'Lucas', 'Mariana', 'Rafael'])} ${pick(['Almeida', 'Costa', 'Lima', 'Mendes', 'Oliveira', 'Pereira', 'Santos', 'Souza'])}`;
    default:
      throw new Error(`Gerador não suportado: ${generator}`);
  }
}

export function extractJsonPath(obj: unknown, path: string): unknown {
  let current = obj;
  const normalized = path
    .replace(/\[(\d+)\]/g, '.$1')
    .split('.')
    .filter(Boolean);
  for (const key of normalized) {
    if (current === null || current === undefined || typeof current !== 'object') {
      return undefined;
    }
    current = (current as Record<string, unknown>)[key];
  }
  return current;
}

/**
 * Tokenizador simples de JSON para renderização segura via template Angular (sem innerHTML).
 */
export function tokenizeJson(text: string): JsonToken[] {
  const tokens: JsonToken[] = [];
  const pattern =
    /(\s+)|("(?:\\.|[^"\\])*")(\s*:)?|(-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?)|\b(true|false)\b|\b(null)\b|([{}[\],:])|([^\s"{}[\],:]+)/g;
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(text)) !== null) {
    if (match[1]) {
      tokens.push({ type: 'whitespace', value: match[1] });
    } else if (match[2]) {
      if (match[3]) {
        tokens.push({ type: 'key', value: match[2] });
        tokens.push({ type: 'punctuation', value: match[3] });
      } else {
        tokens.push({ type: 'string', value: match[2] });
      }
    } else if (match[4]) {
      tokens.push({ type: 'number', value: match[4] });
    } else if (match[5]) {
      tokens.push({ type: 'boolean', value: match[5] });
    } else if (match[6]) {
      tokens.push({ type: 'null', value: match[6] });
    } else if (match[7]) {
      tokens.push({ type: 'punctuation', value: match[7] });
    } else if (match[8]) {
      tokens.push({ type: 'plain', value: match[8] });
    }
  }
  return tokens;
}

function formatDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function randomInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

export function randomDigits(length: number): string {
  return Array.from({ length }, () => String(randomInt(0, 9))).join('');
}

export function randomAlphanumeric(length: number): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  return Array.from({ length }, () => chars[randomInt(0, chars.length - 1)]).join('');
}

function pick(values: string[]): string {
  return values[randomInt(0, values.length - 1)];
}
