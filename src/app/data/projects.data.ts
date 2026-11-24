import { Project } from '../core/models/project.model';
import { environment } from '../../environments/environment';

// ---------------------------------------------------------------------------
// Helpers de tipo — garante que o ambiente tem as chaves esperadas sem cast
// ---------------------------------------------------------------------------
type Apis = typeof environment.backendApis;

export const PROJECTS_DATA: Project[] = [
  {
    id: 'clinical-scheduling-api',
    name: 'Sistema de Agendamento Clínico',
    summary: {
      pt: 'API RESTful para gestão de clínicas e consultórios: autenticação JWT stateless, agendamento com prevenção de conflitos de horário, cadastro inteligente de pacientes e módulo financeiro.',
      en: 'RESTful API for clinic and office management: stateless JWT authentication, scheduling with slot conflict prevention, smart patient registration, and integrated financial module.',
    },
    problem: {
      pt: 'Clínicas perdem tempo e dinheiro com agenda conflitante, cadastros duplicados de pacientes e pagamentos desconectados das consultas.',
      en: 'Clinics lose time and money with conflicting schedules, duplicate patient registrations, and payments disconnected from consultations.',
    },
    tags: [
      'Java 21',
      'Spring Boot',
      'Spring Security',
      'JWT',
      'JPA/Hibernate',
      'PostgreSQL',
      'Flyway',
      'OpenAPI',
    ],
    // TODO: Substituir pela URL real do repositório no GitHub quando disponível
    repoUrl: 'https://github.com/GustavoV138/sistema-agendamento-de-consultas',
    docsUrl: `${environment.backendApis.clinicalScheduling}/swagger-ui/index.html`,
    baseUrl: environment.backendApis.clinicalScheduling,
    healthPath: '/health',
    auth: {
      type: 'jwt',
      registerPath: '/auth/register',
      loginPath: '/auth/login',
      credentialsTemplate: {
        name: 'Demo Visitor',
        email: 'demo_{{random}}@portfolio.com',
        password: 'DemoPassword123!',
      },
      tokenPath: 'token',
    },
    highlights: [
      {
        pt: 'Autenticação stateless com Spring Security e JWT (HMAC-256, 12h de validade)',
        en: 'Stateless authentication with Spring Security and JWT (HMAC-256, 12h validity)',
      },
      {
        pt: 'Reaproveitamento automático de pacientes (mesmo telefone + nome + data de nascimento) para evitar duplicidade',
        en: 'Automatic patient reuse (matching phone + name + birth date) to prevent duplicates',
      },
      {
        pt: 'Prevenção de conflito de agenda: janela mínima de 1 hora entre consultas, retorna 409',
        en: 'Schedule conflict prevention: minimum 1-hour window between appointments, returning 409',
      },
      {
        pt: 'Erros padronizados no formato RFC 7807 (ProblemDetail) via @RestControllerAdvice',
        en: 'Standardized error responses in RFC 7807 (ProblemDetail) format via @RestControllerAdvice',
      },
      {
        pt: 'IDs NanoID de 21 caracteres no lugar de inteiros sequenciais',
        en: '21-character NanoIDs instead of sequential integers',
      },
      {
        pt: 'Organização package-by-feature (appointment, patient, payment, auth, user)',
        en: 'Package-by-feature organization (appointment, patient, payment, auth, user)',
      },
    ],
    codeSnippets: [
      {
        title: 'AppointmentService - Validação de Conflito de Horário',
        language: 'java',
        code: `// TODO: Trecho do AppointmentService que valida conflito de horário
// O desenvolvedor fornecerá o trecho oficial de código Java na próxima etapa.
@Service
public class AppointmentService {

    private final AppointmentRepository appointmentRepository;
    private final PatientService patientService;

    public AppointmentService (AppointmentRepository appointmentRepository, PatientService patientService) {
        this.appointmentRepository = appointmentRepository;
        this.patientService = patientService;
    }

    public AppointmentResponseDTO createAppointment (AppointmentRequestDTO request) {

        verifyDateAvailability(request.startAppointment());

        Patient patient = patientService.createPatient(new PatientRequestDTO(
                request.patientName(),
                request.patientPhoneNumber(),
                request.patientBirthday())
        );

        Appointment appointment = new Appointment();

        appointment.setTitle(request.title());
        if(request.description().isPresent()) appointment.setDescription(request.description().get());
        appointment.setStartAppointment(request.startAppointment());
        appointment.setPatient(patient);

        Appointment saved = appointmentRepository.save(appointment);

        return toAppointmentResponse(saved);
    }
        
    private void verifyDateAvailability(LocalDateTime startAppointment) {
        Optional<Appointment> byStartAppointment = appointmentRepository.findByStartAppointment(startAppointment.minusHours(1), startAppointment);

        if(byStartAppointment.isPresent()) throw new AppointmentStartTimeNotAvailableException();
    }
  }`,
      },
    ],
    diagrams: [
      {
        title: 'Diagrama Entidade-Relacionamento (ERD)',
        // TODO: Substituir pelo arquivo SVG real fornecido pelo desenvolvedor
        assetPath: 'assets/diagrams/clinical-scheduling-erd.svg',
      },
    ],
    scenarios: [
      {
        id: 'flow-appointment-to-payment',
        title: {
          pt: 'Do agendamento ao pagamento',
          en: 'From scheduling to payment',
        },
        description: {
          pt: 'Fluxo ponta a ponta: cria consulta, gera pagamento, liquida via PIX, encerra o atendimento e audita as finanças.',
          en: 'End-to-end flow: creates appointment, issues payment, settles via PIX, completes consultation, and audits finances.',
        },
        vars: [
          {
            name: 'day',
            generator: 'futureDate',
          },
        ],
        steps: [
          {
            id: 'step-a1-create-appointment',
            title: {
              pt: '1. Criar agendamento inicial',
              en: '1. Create initial appointment',
            },
            explain: {
              pt: 'Envia os dados da consulta e do paciente. O backend cria o agendamento com status ACTIVE e gera um NanoID.',
              en: 'Submits consultation and patient data. The backend creates the appointment with ACTIVE status and NanoID.',
            },
            request: {
              method: 'POST',
              path: '/appointment',
              body: {
                title: 'Consulta Odontológica Inicial',
                description: 'Avaliação geral e limpeza',
                startAppointment: '{{day}}T14:30:00',
                patientName: 'Fernanda Lima',
                patientPhoneNumber: '81999991122',
                patientBirthday: '1994-03-22',
              },
            },
            auth: 'bearer',
            save: [
              {
                varName: 'appointmentId',
                jsonPath: 'id',
              },
            ],
            expect: {
              status: [201],
            },
            fallbackResponse: {
              status: 201,
              body: {
                id: 'apt_V1StGXR8_Z5jdHi6B',
                title: 'Consulta Odontológica Inicial',
                description: 'Avaliação geral e limpeza',
                situation: 'ACTIVE',
                startAppointment: '14:30 - 20/11/2026',
                endAppointment: null,
                patient: {
                  id: 'pat_N9aK21xLM0Pz84Wq7',
                  name: 'Fernanda Lima',
                  phoneNumber: '81999991122',
                  birthday: '1994-03-22',
                },
                createdAt: '2026-11-23T14:52:00Z',
              },
            },
          },
          {
            id: 'step-a2-create-payment',
            title: {
              pt: '2. Gerar cobrança financeira',
              en: '2. Generate financial charge',
            },
            explain: {
              pt: 'Gera uma fatura vinculada ao agendamento no valor de R$ 250,00 na modalidade PIX (pendente).',
              en: 'Generates an invoice linked to the appointment for $250.00 via PIX (pending).',
            },
            request: {
              method: 'POST',
              path: '/payment',
              query: {
                appointmentId: '{{appointmentId}}',
              },
              body: {
                value: 250.0,
                paymentType: 'PIX',
                isDone: false,
              },
            },
            auth: 'bearer',
            save: [
              {
                varName: 'paymentId',
                jsonPath: 'id',
              },
            ],
            expect: {
              status: [201],
            },
            fallbackResponse: {
              status: 201,
              body: {
                id: 'pay_K7hG42mNP9Ls18Qw5',
                appointmentId: 'apt_V1StGXR8_Z5jdHi6B',
                value: 250.0,
                paymentType: 'PIX',
                isDone: false,
                createdAt: '2026-11-23T14:52:10Z',
              },
            },
          },
          {
            id: 'step-a3-confirm-payment',
            title: {
              pt: '3. Confirmar liquidação do pagamento',
              en: '3. Confirm payment settlement',
            },
            explain: {
              pt: 'Simula o webhook de confirmação bancária, marcando o pagamento como concluído (isDone: true).',
              en: 'Simulates the banking webhook confirmation, marking the payment as settled (isDone: true).',
            },
            request: {
              method: 'PATCH',
              path: '/payment/{{paymentId}}/confirm',
            },
            auth: 'bearer',
            expect: {
              status: [200, 204],
            },
            fallbackResponse: {
              status: 200,
              body: {
                id: 'pay_K7hG42mNP9Ls18Qw5',
                appointmentId: 'apt_V1StGXR8_Z5jdHi6B',
                value: 250.0,
                paymentType: 'PIX',
                isDone: true,
                confirmedAt: '2026-11-23T14:52:20Z',
              },
            },
          },
          {
            id: 'step-a4-complete-appointment',
            title: {
              pt: '4. Concluir atendimento da consulta',
              en: '4. Complete consultation attendance',
            },
            explain: {
              pt: 'Transiciona a consulta de ACTIVE para COMPLETED e preenche automaticamente o horário final.',
              en: 'Transitions appointment from ACTIVE to COMPLETED and sets the ending timestamp automatically.',
            },
            request: {
              method: 'PATCH',
              path: '/appointment/complete/{{appointmentId}}',
            },
            auth: 'bearer',
            expect: {
              status: [200, 204],
            },
            fallbackResponse: {
              status: 200,
              body: {
                id: 'apt_V1StGXR8_Z5jdHi6B',
                situation: 'COMPLETED',
                startAppointment: '14:30 - 20/11/2026',
                endAppointment: '15:15 - 20/11/2026',
                updatedAt: '2026-11-23T15:15:00Z',
              },
            },
          },
          {
            id: 'step-a5-get-payments',
            title: {
              pt: '5. Auditar pagamentos quitados',
              en: '5. Audit settled payments',
            },
            explain: {
              pt: 'Recupera o histórico financeiro do agendamento, comprovando que o saldo foi quitado.',
              en: 'Retrieves the financial history of the appointment, verifying full settlement.',
            },
            request: {
              method: 'GET',
              path: '/appointment/{{appointmentId}}/payments',
            },
            auth: 'bearer',
            expect: {
              status: [200],
            },
            fallbackResponse: {
              status: 200,
              body: {
                appointmentId: 'apt_V1StGXR8_Z5jdHi6B',
                totalValue: 250.0,
                isFullyPaid: true,
                payments: [
                  {
                    id: 'pay_K7hG42mNP9Ls18Qw5',
                    value: 250.0,
                    paymentType: 'PIX',
                    isDone: true,
                    confirmedAt: '2026-11-23T14:52:20Z',
                  },
                ],
              },
            },
          },
        ],
      },
      {
        id: 'schedule-conflict-prevention',
        title: {
          pt: 'Prevenção de conflito de horário',
          en: 'Schedule conflict prevention',
        },
        description: {
          pt: 'Verifica a regra de negócio de intervalo mínimo de 1 hora. Ao tentar agendar com 30 minutos de diferença, a API retorna 409 Conflict.',
          en: 'Checks the 1-hour minimum slot business rule. When attempting to book 30 minutes apart, the API returns 409 Conflict.',
        },
        vars: [
          {
            name: 'day',
            generator: 'futureDate',
          },
        ],
        steps: [
          {
            id: 'step-b1-first-booking',
            title: {
              pt: '1. Agendar Paciente A para 10:00',
              en: '1. Book Patient A for 10:00',
            },
            explain: {
              pt: 'Realiza a primeira reserva para o Paciente A às 10:00 com sucesso (HTTP 201).',
              en: 'Makes the first reservation for Patient A at 10:00 successfully (HTTP 201).',
            },
            request: {
              method: 'POST',
              path: '/appointment',
              body: {
                title: 'Consulta Ortopédica Paciente A',
                description: 'Avaliação preventiva',
                startAppointment: '{{day}}T10:00:00',
                patientName: 'Carlos Eduardo',
                patientPhoneNumber: '81988882233',
                patientBirthday: '1988-06-14',
              },
            },
            auth: 'bearer',
            expect: {
              status: [201],
            },
            fallbackResponse: {
              status: 201,
              body: {
                id: 'apt_C4rl0s_Jk82N19Xp',
                title: 'Consulta Ortopédica Paciente A',
                situation: 'ACTIVE',
                startAppointment: '10:00 - 20/11/2026',
                endAppointment: null,
                patient: {
                  name: 'Carlos Eduardo',
                  phoneNumber: '81988882233',
                },
                createdAt: '2026-11-23T14:53:00Z',
              },
            },
          },
          {
            id: 'step-b2-conflict-booking',
            title: {
              pt: '2. Tentar agendar Paciente B para 10:30 (Conflito)',
              en: '2. Attempt booking Patient B for 10:30 (Conflict)',
            },
            explain: {
              pt: 'Dispara agendamento com 30min de diferença. A API detecta a sobreposição e retorna RFC 7807 com código 409.',
              en: 'Triggers booking with a 30-minute interval. The API detects the slot overlap and returns RFC 7807 with status 409.',
            },
            request: {
              method: 'POST',
              path: '/appointment',
              body: {
                title: 'Consulta Ortopédica Paciente B',
                description: 'Avaliação de coluna',
                startAppointment: '{{day}}T10:30:00',
                patientName: 'Mariana Souza',
                patientPhoneNumber: '81977773344',
                patientBirthday: '1992-11-05',
              },
            },
            auth: 'bearer',
            expect: {
              status: [409],
            },
            fallbackResponse: {
              status: 409,
              body: {
                type: 'https://api.clinica.com/errors/appointment-conflict',
                title: 'Conflito de Horário',
                status: 409,
                detail:
                  'AppointmentStartTimeNotAvailableException: Horário indisponível. Já existe consulta ativa dentro da janela mínima de 1 hora.',
                instance: '/appointment',
                timestamp: '2026-11-23T14:53:15Z',
              },
            },
          },
        ],
      },
      {
        id: 'patient-reuse-no-duplicates',
        title: {
          pt: 'Reaproveitamento de paciente (sem duplicar)',
          en: 'Patient reuse (no duplicates)',
        },
        description: {
          pt: 'Demonstra a lógica inteligente que evita pacientes repetidos no banco caso nome, telefone e data de nascimento coincidam.',
          en: 'Demonstrates smart deduplication avoiding duplicate patient records when name, phone, and birth date match.',
        },
        vars: [
          {
            name: 'day1',
            generator: 'futureDate',
          },
          {
            name: 'day2',
            generator: 'futureDateAfter:day1:1',
          },
          {
            name: 'phone',
            generator: 'phone',
          },
        ],
        steps: [
          {
            id: 'step-c1-first-appointment',
            title: {
              pt: '1. Criar primeiro agendamento da paciente',
              en: '1. Create first appointment for patient',
            },
            explain: {
              pt: 'Cadastra o primeiro agendamento no dia 1. A paciente Fernanda Lima é inserida na base.',
              en: 'Books first appointment on day 1. Patient Fernanda Lima is inserted into database.',
            },
            request: {
              method: 'POST',
              path: '/appointment',
              body: {
                title: 'Consulta Preventiva Anual',
                description: 'Exames laboratoriais gerais',
                startAppointment: '{{day1}}T09:00:00',
                patientName: 'Fernanda Lima',
                patientPhoneNumber: '{{phone}}',
                patientBirthday: '1994-03-22',
              },
            },
            auth: 'bearer',
            expect: {
              status: [201],
            },
            fallbackResponse: {
              status: 201,
              body: {
                id: 'apt_R0ut1n3_1_X90z',
                situation: 'ACTIVE',
                startAppointment: '09:00 - 20/11/2026',
                patient: {
                  id: 'pat_F3rn4nd4_L1m4_81',
                  name: 'Fernanda Lima',
                  phoneNumber: '{{phone}}',
                  birthday: '1994-03-22',
                },
                createdAt: '2026-11-23T14:53:30Z',
              },
            },
          },
          {
            id: 'step-c2-second-appointment',
            title: {
              pt: '2. Criar segundo agendamento com mesmos dados',
              en: '2. Create second appointment with same data',
            },
            explain: {
              pt: 'Agenda nova consulta no dia 2 para os mesmos dados. O backend detecta a paciente existente e a reutiliza.',
              en: 'Books new appointment on day 2 for same data. The backend detects existing patient and reuses the record.',
            },
            request: {
              method: 'POST',
              path: '/appointment',
              body: {
                title: 'Consulta de Retorno',
                description: 'Apresentação de resultados',
                startAppointment: '{{day2}}T15:00:00',
                patientName: 'Fernanda Lima',
                patientPhoneNumber: '{{phone}}',
                patientBirthday: '1994-03-22',
              },
            },
            auth: 'bearer',
            expect: {
              status: [201],
            },
            fallbackResponse: {
              status: 201,
              body: {
                id: 'apt_R0ut1n3_2_Y81w',
                situation: 'ACTIVE',
                startAppointment: '15:00 - 21/11/2026',
                patient: {
                  id: 'pat_F3rn4nd4_L1m4_81',
                  name: 'Fernanda Lima',
                  phoneNumber: '{{phone}}',
                  birthday: '1994-03-22',
                },
                createdAt: '2026-11-23T14:53:40Z',
              },
            },
          },
          {
            id: 'step-c3-verify-single-patient',
            title: {
              pt: '3. Consultar paciente e validar unicidade',
              en: '3. Query patient and validate uniqueness',
            },
            explain: {
              pt: 'Faz GET /patient/{{phone}} comprovando que existe UM ÚNICO registro com ambas as consultas associadas.',
              en: 'Performs GET /patient/{{phone}} proving that only ONE patient record exists with both appointments attached.',
            },
            request: {
              method: 'GET',
              path: '/patient/{{phone}}',
            },
            auth: 'bearer',
            expect: {
              status: [200],
            },
            fallbackResponse: {
              status: 200,
              body: {
                id: 'pat_F3rn4nd4_L1m4_81',
                name: 'Fernanda Lima',
                phoneNumber: '{{phone}}',
                birthday: '1994-03-22',
                totalAppointments: 2,
                appointments: [
                  {
                    id: 'apt_R0ut1n3_1_X90z',
                    situation: 'ACTIVE',
                  },
                  {
                    id: 'apt_R0ut1n3_2_Y81w',
                    situation: 'ACTIVE',
                  },
                ],
              },
            },
          },
        ],
      },
      {
        id: 'security-and-standard-errors',
        title: {
          pt: 'Segurança e erros padronizados',
          en: 'Security and standardized errors',
        },
        description: {
          pt: 'Evidencia a proteção JWT stateless (401/403), validação estrita com detalhamento de campos inválidos (400) e 404 padronizado em RFC 7807.',
          en: 'Demonstrates stateless JWT security (401/403), strict validation with field error details (400), and RFC 7807 404 response.',
        },
        steps: [
          {
            id: 'step-d1-unauthorized',
            title: {
              pt: '1. Acessar endpoint protegido sem token',
              en: '1. Access protected endpoint without token',
            },
            explain: {
              pt: 'Chama endpoint seguro com auth "none". O Spring Security intercepta e rejeita com 401 ou 403.',
              en: 'Calls secure endpoint with auth "none". Spring Security intercepts and rejects with 401 or 403.',
            },
            request: {
              method: 'GET',
              path: '/appointment/ACTIVE',
            },
            auth: 'none',
            expect: {
              status: [401, 403],
            },
            fallbackResponse: {
              status: 401,
              body: {
                type: 'https://api.clinica.com/errors/unauthorized',
                title: 'Não Autorizado',
                status: 401,
                detail: 'Full authentication is required to access this resource.',
                instance: '/appointment/ACTIVE',
                timestamp: '2026-11-23T14:54:00Z',
              },
            },
          },
          {
            id: 'step-d2-bad-request',
            title: {
              pt: '2. Enviar dados inválidos (400 ProblemDetail)',
              en: '2. Send invalid payload (400 ProblemDetail)',
            },
            explain: {
              pt: 'Submete título em branco e data fora do padrão. A API responde 400 identificando exatamente cada campo reprovado.',
              en: 'Submits blank title and malformed date. The API responds 400 identifying exactly which fields failed validation.',
            },
            request: {
              method: 'POST',
              path: '/appointment',
              body: {
                title: '',
                description: 'Payload com falhas propositais',
                startAppointment: 'data-invalida',
                patientName: '',
                patientPhoneNumber: '123',
              },
            },
            auth: 'bearer',
            expect: {
              status: [400],
            },
            fallbackResponse: {
              status: 400,
              body: {
                type: 'https://api.clinica.com/errors/validation-error',
                title: 'Erro de Validação nos Campos',
                status: 400,
                detail: 'A validação dos dados de entrada falhou. Verifique os campos indicados.',
                instance: '/appointment',
                invalidParams: [
                  {
                    field: 'title',
                    reason: 'O título não pode estar em branco',
                  },
                  {
                    field: 'startAppointment',
                    reason: 'Formato de data/hora inválido (esperado formato ISO-8601)',
                  },
                  {
                    field: 'patientName',
                    reason: 'O nome do paciente é obrigatório',
                  },
                  {
                    field: 'patientPhoneNumber',
                    reason: 'O número de telefone deve conter exatamente 11 dígitos',
                  },
                ],
                timestamp: '2026-11-23T14:54:10Z',
              },
            },
          },
          {
            id: 'step-d3-not-found',
            title: {
              pt: '3. Consultar recurso inexistente (404 Not Found)',
              en: '3. Query non-existent resource (404 Not Found)',
            },
            explain: {
              pt: 'Consulta paciente com telefone 00000000000. O backend lança PatientPhoneNumberNotFoundException tratada como 404.',
              en: 'Queries patient with non-existent phone 00000000000. The backend throws PatientPhoneNumberNotFoundException mapped to 404.',
            },
            request: {
              method: 'GET',
              path: '/patient/00000000000',
            },
            auth: 'bearer',
            expect: {
              status: [404],
            },
            fallbackResponse: {
              status: 404,
              body: {
                type: 'https://api.clinica.com/errors/patient-not-found',
                title: 'Paciente Não Encontrado',
                status: 404,
                detail:
                  'PatientPhoneNumberNotFoundException: Paciente com telefone 00000000000 não encontrado no sistema.',
                instance: '/patient/00000000000',
                timestamp: '2026-11-23T14:54:20Z',
              },
            },
          },
        ],
      },
    ],
  },

  // =========================================================================
  // PROJETO 2 — Mini CRM API
  // =========================================================================
  {
    id: 'mini-crm',
    name: 'Mini CRM API',
    summary: {
      pt: 'API REST para gerenciamento de clientes e seus contatos, com relacionamento um-para-muitos e persistência em memória.',
      en: 'REST API for managing customers and their contacts, featuring a one-to-many relationship and in-memory persistence.',
    },
    problem: {
      pt: 'Centralizar clientes e seus múltiplos canais de contato (telefone, e-mail etc.) de forma simples e consultável.',
      en: 'Centralise customers and their multiple contact channels (phone, e-mail, etc.) in a simple, queryable way.',
    },
    tags: ['Java 21', 'Spring Boot', 'Spring Data JPA', 'H2', 'Maven', 'REST'],
    // TODO: Substituir pela URL real do repositório no GitHub quando disponível
    repoUrl: 'https://github.com/todo/mini-crm-api',
    docsUrl: `${(environment.backendApis as Apis).miniCrm}/swagger-ui/index.html`,
    baseUrl: (environment.backendApis as Apis).miniCrm,
    healthPath: '/health',
    // Sem autenticação — todos os endpoints são públicos
    highlights: [
      {
        pt: 'Modelagem um-para-muitos com JPA (Cliente → Contatos)',
        en: 'One-to-many modelling with JPA (Customer → Contacts)',
      },
      {
        pt: 'Banco H2 em memória: zero configuração, ideal para demonstração',
        en: 'In-memory H2 database: zero configuration, ideal for demos',
      },
      {
        pt: 'Arquitetura em camadas (controller, repository, model)',
        en: 'Layered architecture (controller, repository, model)',
      },
      {
        pt: 'Validação com Bean Validation e erros no formato RFC 7807',
        en: 'Input validation via Bean Validation with RFC 7807 error format',
      },
    ],
    codeSnippets: [
      {
        // TODO: Substituir pelo trecho real do CustomerController / CustomerService
        title: 'CustomerController – Criação de cliente e vínculo de contato',
        language: 'java',
        code: `// TODO: Trecho real do CustomerController a ser fornecido pelo desenvolvedor
@RestController
@RequestMapping("/clientes")
public class CustomerController {

    private final CustomerService customerService;

    public CustomerController(CustomerService customerService) {
        this.customerService = customerService;
    }

    @PostMapping
    public ResponseEntity<CustomerResponseDTO> create(@Valid @RequestBody CustomerRequestDTO dto) {
        return ResponseEntity.status(HttpStatus.CREATED).body(customerService.create(dto));
    }

    @PostMapping("/{id}/contatos")
    public ResponseEntity<ContactResponseDTO> addContact(
            @PathVariable Long id,
            @Valid @RequestBody ContactRequestDTO dto) {
        return ResponseEntity.status(HttpStatus.CREATED).body(customerService.addContact(id, dto));
    }

    @GetMapping("/{id}/contatos")
    public ResponseEntity<List<ContactResponseDTO>> getContacts(@PathVariable Long id) {
        return ResponseEntity.ok(customerService.getContacts(id));
    }

    @GetMapping
    public ResponseEntity<List<CustomerResponseDTO>> listAll() {
        return ResponseEntity.ok(customerService.listAll());
    }
}`,
      },
    ],
    diagrams: [
      {
        // TODO: Substituir pelo SVG real do diagrama ER do Mini CRM quando disponível
        title: 'Diagrama Entidade-Relacionamento (ERD)',
        assetPath: 'assets/diagrams/mini-crm-erd.svg',
      },
    ],
    scenarios: [
      // -----------------------------------------------------------------------
      // Cenário A — Fluxo principal: cliente e seus contatos
      // -----------------------------------------------------------------------
      {
        id: 'mini-crm-customer-contacts',
        title: {
          pt: 'Cliente e seus contatos',
          en: 'Customer and their contacts',
        },
        description: {
          pt: 'Fluxo completo: cria um cliente, vincula dois contatos (telefone e e-mail) e confirma o relacionamento nas listagens.',
          en: 'Full flow: creates a customer, links two contacts (phone and e-mail), and confirms the relationship via list queries.',
        },
        vars: [
          { name: 'name', generator: 'fullName' },
          { name: 'email', generator: 'email' },
        ],
        steps: [
          {
            id: 'mini-crm-a1-create-customer',
            title: {
              pt: '1. Criar cliente',
              en: '1. Create customer',
            },
            explain: {
              pt: 'Envia nome e e-mail gerados dinamicamente. A API persiste o cliente no H2 e retorna o ID recém-criado.',
              en: 'Sends dynamically generated name and e-mail. The API persists the customer in H2 and returns the new ID.',
            },
            request: {
              method: 'POST',
              path: '/clientes',
              body: {
                nome: '{{name}}',
                email: '{{email}}',
              },
            },
            auth: 'none',
            save: [{ varName: 'clienteId', jsonPath: 'id' }],
            expect: { status: [200, 201] },
            fallbackResponse: {
              status: 201,
              body: {
                // TODO [confirmar formato real da API]
                id: 1,
                nome: '{{name}}',
                email: '{{email}}',
              },
            },
          },
          {
            id: 'mini-crm-a2-add-phone',
            title: {
              pt: '2. Adicionar contato de telefone',
              en: '2. Add phone contact',
            },
            explain: {
              pt: 'Vincula um número de telefone ao cliente recém-criado usando o relacionamento um-para-muitos.',
              en: 'Links a phone number to the newly created customer using the one-to-many relationship.',
            },
            request: {
              method: 'POST',
              path: '/clientes/{{clienteId}}/contatos',
              body: {
                tipo: 'Telefone',
                valor: '+55 (11) 99999-9999',
              },
            },
            auth: 'none',
            expect: { status: [200, 201] },
            fallbackResponse: {
              status: 201,
              body: {
                // TODO [confirmar formato real da API]
                id: 1,
                tipo: 'Telefone',
                valor: '+55 (11) 99999-9999',
              },
            },
          },
          {
            id: 'mini-crm-a3-add-email',
            title: {
              pt: '3. Adicionar contato de e-mail',
              en: '3. Add e-mail contact',
            },
            explain: {
              pt: 'Adiciona um segundo canal de contato (e-mail) ao mesmo cliente, demonstrando a cardinalidade N da relação.',
              en: 'Adds a second contact channel (e-mail) to the same customer, demonstrating the N-side cardinality.',
            },
            request: {
              method: 'POST',
              path: '/clientes/{{clienteId}}/contatos',
              body: {
                tipo: 'E-mail',
                valor: '{{email}}',
              },
            },
            auth: 'none',
            expect: { status: [200, 201] },
            fallbackResponse: {
              status: 201,
              body: {
                // TODO [confirmar formato real da API]
                id: 2,
                tipo: 'E-mail',
                valor: '{{email}}',
              },
            },
          },
          {
            id: 'mini-crm-a4-list-contacts',
            title: {
              pt: '4. Listar os contatos do cliente',
              en: '4. List customer contacts',
            },
            explain: {
              pt: 'Recupera todos os contatos do cliente e comprova que os dois canais registrados aparecem na resposta.',
              en: "Retrieves all contacts for the customer and verifies that both registered channels appear in the response.",
            },
            request: {
              method: 'GET',
              path: '/clientes/{{clienteId}}/contatos',
            },
            auth: 'none',
            expect: { status: [200] },
            fallbackResponse: {
              status: 200,
              body: [
                // TODO [confirmar formato real da API]
                { id: 1, tipo: 'Telefone', valor: '+55 (11) 99999-9999' },
                { id: 2, tipo: 'E-mail', valor: '{{email}}' },
              ],
            },
          },
          {
            id: 'mini-crm-a5-list-customers',
            title: {
              pt: '5. Listar todos os clientes',
              en: '5. List all customers',
            },
            explain: {
              pt: 'Chama GET /clientes e verifica que o cliente criado no passo 1 está presente na coleção retornada.',
              en: 'Calls GET /clientes and verifies that the customer created in step 1 appears in the returned collection.',
            },
            request: {
              method: 'GET',
              path: '/clientes',
            },
            auth: 'none',
            expect: { status: [200] },
            fallbackResponse: {
              status: 200,
              body: [
                // TODO [confirmar formato real da API]
                { id: 1, nome: '{{name}}', email: '{{email}}' },
              ],
            },
          },
        ],
      },

      // -----------------------------------------------------------------------
      // Cenário B — Validação e erros padronizados
      // -----------------------------------------------------------------------
      {
        id: 'mini-crm-validation-errors',
        title: {
          pt: 'Validação e erros padronizados',
          en: 'Validation and standardised errors',
        },
        description: {
          pt: 'Demonstra a camada de validação (Bean Validation) com resposta RFC 7807: dados inválidos retornam 400 detalhando cada campo; ID inexistente retorna 404.',
          en: 'Demonstrates the validation layer (Bean Validation) with RFC 7807 responses: invalid data returns 400 detailing each field; non-existent ID returns 404.',
        },
        steps: [
          {
            id: 'mini-crm-b1-invalid-payload',
            title: {
              pt: '1. Enviar payload inválido (400)',
              en: '1. Send invalid payload (400)',
            },
            explain: {
              pt: 'Submete nome vazio e e-mail malformado. A API detecta ambas as violações e responde 400 com detalhes por campo.',
              en: 'Submits blank name and malformed e-mail. The API detects both violations and responds 400 with per-field details.',
            },
            request: {
              method: 'POST',
              path: '/clientes',
              body: {
                nome: '',
                email: 'isso-nao-e-email',
              },
            },
            auth: 'none',
            expect: { status: [400] },
            fallbackResponse: {
              status: 400,
              body: {
                // TODO [confirmar formato real da API — melhorias do backend necessárias]
                type: 'https://api.mini-crm.com/errors/validation-error',
                title: 'Erro de Validação nos Campos',
                status: 400,
                detail: 'A validação dos dados de entrada falhou. Verifique os campos indicados.',
                instance: '/clientes',
                invalidParams: [
                  { field: 'nome', reason: 'O nome não pode estar em branco' },
                  { field: 'email', reason: 'Formato de e-mail inválido' },
                ],
                timestamp: '2026-11-24T16:00:00Z',
              },
            },
          },
          {
            id: 'mini-crm-b2-not-found',
            title: {
              pt: '2. Consultar cliente inexistente (404)',
              en: '2. Query non-existent customer (404)',
            },
            explain: {
              pt: 'Faz GET /clientes/999999/contatos com um ID que não existe. O backend deve retornar 404 padronizado.',
              en: 'Calls GET /clientes/999999/contatos with a non-existent ID. The backend should return a standardised 404.',
            },
            request: {
              method: 'GET',
              path: '/clientes/999999/contatos',
            },
            auth: 'none',
            expect: { status: [404] },
            fallbackResponse: {
              status: 404,
              body: {
                // TODO [confirmar formato real da API — melhorias do backend necessárias]
                type: 'https://api.mini-crm.com/errors/customer-not-found',
                title: 'Cliente Não Encontrado',
                status: 404,
                detail: 'Nenhum cliente encontrado com o ID 999999.',
                instance: '/clientes/999999/contatos',
                timestamp: '2026-11-24T16:00:05Z',
              },
            },
          },
        ],
      },
    ],
  },
];
