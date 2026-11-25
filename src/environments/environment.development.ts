export const environment = {
  production: false,
  siteUrl: 'http://localhost:4200',
  ogImagePath: '/assets/og-image.svg',
  resumeUrl: null as string | null,
  backendApis: {
    // Em desenvolvimento local podemos apontar para o Render ou localhost:8080
    clinicalScheduling: 'https://sistema-agendamento-de-consultas.onrender.com',
    // TODO: Substituir pela URL real do Mini CRM API no Render quando disponível
    miniCrm: 'https://mini-crm-api.onrender.com',
  },
};
