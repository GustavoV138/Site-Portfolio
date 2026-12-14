export interface SkillCategory {
  label: { pt: string; en: string };
  items: string[];
}

export const SKILLS_DATA: SkillCategory[] = [
  { label: { pt: 'Linguagens', en: 'Languages' }, items: ['Java 17+'] },
  {
    label: { pt: 'Frameworks', en: 'Frameworks' },
    items: ['Spring Boot', 'Spring Security', 'JWT', 'JPA/Hibernate'],
  },
  {
    label: { pt: 'Bancos de dados', en: 'Databases' },
    items: ['PostgreSQL', 'MySQL', 'SQL Server', 'H2'],
  },
  {
    label: { pt: 'Infra e DevOps', en: 'Infrastructure & DevOps' },
    items: ['Docker', 'Flyway', 'Maven'],
  },
  { label: { pt: 'Ferramentas', en: 'Tools' }, items: ['OpenAPI/Swagger', 'Git'] },
];
