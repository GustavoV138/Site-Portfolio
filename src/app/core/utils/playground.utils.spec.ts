import { describe, expect, it } from 'vitest';
import {
  extractJsonPath,
  generateScenarioVars,
  resolveTemplates,
  tokenizeJson,
} from './playground.utils';

describe('playground utils', () => {
  it('resolveTemplates rejects unresolved variables and resolves nested structures', () => {
    expect(() => resolveTemplates({ path: '/{{missing}}' }, {})).toThrow('Variável não resolvida');
    expect(
      resolveTemplates(
        {
          path: '/items/{{id}}',
          headers: { 'X-User': '{{name}}' },
          list: ['{{id}}', { nested: '{{name}}' }],
          count: 3,
        },
        { id: '42', name: 'Ana' },
      ),
    ).toEqual({
      path: '/items/42',
      headers: { 'X-User': 'Ana' },
      list: ['42', { nested: 'Ana' }],
      count: 3,
    });
  });

  it('extractJsonPath supports dot, array index, and missing/primitive guards', () => {
    expect(extractJsonPath({ data: { items: [{ id: 'abc' }] } }, 'data.items[0].id')).toBe('abc');
    expect(extractJsonPath({ name: 'Ana' }, 'name.length')).toBeUndefined();
    expect(extractJsonPath(null, 'id')).toBeUndefined();
  });

  it('generates all contract vars once and supports futureDateAfter', () => {
    const vars = generateScenarioVars([
      { name: 'day1', generator: 'futureDate' },
      { name: 'day2', generator: 'futureDateAfter:day1:2' },
      { name: 'phone', generator: 'phone' },
      { name: 'email', generator: 'email' },
      { name: 'password', generator: 'password' },
      { name: 'fullName', generator: 'fullName' },
    ]);

    expect(vars['day1']).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(vars['day2']).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    const d1 = new Date(`${String(vars['day1'])}T12:00:00`);
    const d2 = new Date(`${String(vars['day2'])}T12:00:00`);
    expect(Math.round((d2.getTime() - d1.getTime()) / 86_400_000)).toBe(2);

    expect(vars['phone']).toMatch(/^819\d{8}$/);
    expect(vars['email']).toMatch(/^demo\.[a-z0-9]{8}@example\.com$/);
    expect(String(vars['password']).length).toBeGreaterThanOrEqual(14);
    expect(String(vars['fullName'])).toMatch(/^\S+ \S+$/);
  });

  it('rejects unsupported generators', () => {
    expect(() => generateScenarioVars([{ name: 'bad', generator: 'unknownGen' }])).toThrow(
      'Gerador não suportado',
    );
  });

  it('tokenizes JSON into typed tokens', () => {
    const tokens = tokenizeJson('{"ok": true, "count": 2, "err": null}');
    expect(tokens.some((t) => t.type === 'key' && t.value === '"ok"')).toBe(true);
    expect(tokens.some((t) => t.type === 'boolean' && t.value === 'true')).toBe(true);
    expect(tokens.some((t) => t.type === 'number' && t.value === '2')).toBe(true);
    expect(tokens.some((t) => t.type === 'null' && t.value === 'null')).toBe(true);
  });
});
