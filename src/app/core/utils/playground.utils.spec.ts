import { describe, expect, it } from 'vitest';
import { extractJsonPath, generateScenarioVars, resolveTemplates } from './playground.utils';

describe('playground utils', () => {
  it('resolveTemplates rejects unresolved variables and resolves nested values', () => {
    expect(() =>
      resolveTemplates({ path: '/{{missing}}' }, {}),
    ).toThrow('Variável não resolvida');
    expect(resolveTemplates({ path: '/{{id}}', body: '{{name}}' }, { id: '42', name: 'Ana' }))
      .toEqual({ path: '/42', body: 'Ana' });
  });

  it('extractJsonPath supports dot and array index notation', () => {
    expect(extractJsonPath({ data: { items: [{ id: 'abc' }] } }, 'data.items[0].id'))
      .toBe('abc');
  });

  it('generates scenario vars once and supports futureDateAfter', () => {
    const vars = generateScenarioVars([
      { name: 'day1', generator: 'futureDate' },
      { name: 'day2', generator: 'futureDateAfter:day1:1' },
      { name: 'phone', generator: 'phone' },
    ]);
    expect(vars['day1']).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(vars['phone']).toMatch(/^819\d{8}$/);
  });
});
