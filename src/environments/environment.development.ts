export const environment = {
  production: false,
  backendApis: {
    // Em desenvolvimento local podemos apontar para o Render ou localhost:8080
    clinicalScheduling: 'https://clinical-scheduling-api.onrender.com',
    // TODO: Substituir pela URL real do Mini CRM API no Render quando disponível
    miniCrm: 'https://mini-crm-api.onrender.com',
  },
};
