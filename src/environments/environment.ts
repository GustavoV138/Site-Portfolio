export const environment = {
  production: true,
  // TODO: Substituir pelo domínio público real do portfólio.
  siteUrl: 'https://TODO.example',
  ogImagePath: '/assets/og-image.svg',
  resumeUrl: null as string | null,
  backendApis: {
    // URL base do backend no Render (free tier)
    clinicalScheduling: 'https://sistema-agendamento-de-consultas.onrender.com',
    // TODO: Substituir pela URL real do Mini CRM API no Render quando disponível
    miniCrm: 'https://mini-crm-api.onrender.com',
  },
};
