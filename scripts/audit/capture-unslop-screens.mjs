#!/usr/bin/env node
/**
 * TS-102 — Captura visual y telemetría DOM anti-IA (unslop) para todas las vistas de talentus-scout-fe.
 *
 * - Usa exclusivamente datos 100% ficticios/mock interceptados en navegador (cumplimiento LOPNNA Art. 65).
 * - No requiere backend Spring Boot ni base de datos PostgreSQL/Neon.
 * - Captura viewport Desktop (1440x900) y Mobile (390x844) para las ~24 rutas de app.routes.ts.
 * - Exporta telemetría DOM/CSS cruzada con .agents/skills/unslop/references/signs.md en telemetry.json.
 *
 * Uso:
 *   node scripts/audit/capture-unslop-screens.mjs [--base-url http://localhost:4200] [--out unslop-audit-captures]
 */

import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';

const args = process.argv.slice(2);
const getArg = (flag, fallback) => {
  const idx = args.indexOf(flag);
  return idx !== -1 && args[idx + 1] ? args[idx + 1] : fallback;
};

const BASE_URL = getArg('--base-url', 'http://localhost:4200').replace(/\/$/, '');
const OUT_DIR = path.resolve(getArg('--out', 'unslop-audit-captures'));

fs.mkdirSync(OUT_DIR, { recursive: true });

// ============================================================================
// Datos 100% ficticios para auditoría visual (LOPNNA Art. 65 — cero datos reales)
// ============================================================================

const MOCK_SPORTS = [
  {
    code: 'FOOTBALL',
    name: 'Fútbol',
    lateralityLabel: 'Pierna hábil',
    displayOrder: 1,
    positions: [
      { id: 'pos-1', name: 'Delantero Centro', displayOrder: 1 },
      { id: 'pos-2', name: 'Extremo Derecho', displayOrder: 2 },
      { id: 'pos-3', name: 'Mediocentro Ofensivo', displayOrder: 3 },
      { id: 'pos-4', name: 'Defensa Central', displayOrder: 4 },
      { id: 'pos-5', name: 'Portero', displayOrder: 5 }
    ]
  },
  {
    code: 'FUTSAL',
    name: 'Futsal',
    lateralityLabel: 'Pierna hábil',
    displayOrder: 2,
    positions: [
      { id: 'pos-6', name: 'Pívot', displayOrder: 1 },
      { id: 'pos-7', name: 'Ala', displayOrder: 2 },
      { id: 'pos-8', name: 'Cierre', displayOrder: 3 }
    ]
  },
  {
    code: 'VOLLEYBALL',
    name: 'Voleibol',
    lateralityLabel: 'Mano dominante',
    displayOrder: 3,
    positions: [
      { id: 'pos-9', name: 'Punta Receptor', displayOrder: 1 },
      { id: 'pos-10', name: 'Armador', displayOrder: 2 },
      { id: 'pos-11', name: 'Central', displayOrder: 3 }
    ]
  },
  {
    code: 'BASKETBALL',
    name: 'Básquetbol',
    lateralityLabel: 'Mano dominante',
    displayOrder: 4,
    positions: [
      { id: 'pos-12', name: 'Base', displayOrder: 1 },
      { id: 'pos-13', name: 'Escolta', displayOrder: 2 },
      { id: 'pos-14', name: 'Alero', displayOrder: 3 }
    ]
  },
  {
    code: 'BASEBALL',
    name: 'Béisbol',
    lateralityLabel: 'Brazo de lanzamiento',
    displayOrder: 5,
    positions: [
      { id: 'pos-15', name: 'Campocorto (SS)', displayOrder: 1 },
      { id: 'pos-16', name: 'Lanzador (P)', displayOrder: 2 },
      { id: 'pos-17', name: 'Receptor (C)', displayOrder: 3 }
    ]
  },
  {
    code: 'WATER_POLO',
    name: 'Waterpolo',
    lateralityLabel: 'Mano dominante',
    displayOrder: 6,
    positions: [
      { id: 'pos-18', name: 'Boya', displayOrder: 1 },
      { id: 'pos-19', name: 'Extremo', displayOrder: 2 }
    ]
  },
  {
    code: 'TENNIS',
    name: 'Tenis',
    lateralityLabel: 'Mano hábil',
    displayOrder: 7,
    positions: [
      { id: 'pos-20', name: 'Singles', displayOrder: 1 },
      { id: 'pos-21', name: 'Dobles', displayOrder: 2 }
    ]
  }
];

const MOCK_CLUBS = [
  {
    id: 'club-miranda-01',
    name: 'Deportivo Miranda Sub-16',
    federationCode: 'FVF-MIR-204',
    city: 'Caracas',
    state: 'Miranda',
    country: 'Venezuela',
    logoUrl: null,
    verifiedOfficial: true,
    createdAt: '2026-08-12T10:00:00Z',
    athletesCount: 42,
    scoutsCount: 4,
    sportCodes: ['FOOTBALL', 'FUTSAL'],
    sportNames: ['Fútbol', 'Futsal']
  },
  {
    id: 'club-caracas-02',
    name: 'Academia Metropolitana Caracas',
    federationCode: 'FVF-CCS-118',
    city: 'Caracas',
    state: 'Distrito Capital',
    country: 'Venezuela',
    logoUrl: null,
    verifiedOfficial: true,
    createdAt: '2026-09-02T14:30:00Z',
    athletesCount: 68,
    scoutsCount: 7,
    sportCodes: ['FOOTBALL', 'VOLLEYBALL', 'BASKETBALL'],
    sportNames: ['Fútbol', 'Voleibol', 'Básquetbol']
  },
  {
    id: 'club-santiago-03',
    name: 'Club Deportivo Providencia',
    federationCode: 'ANFP-RM-089',
    city: 'Santiago',
    state: 'Región Metropolitana',
    country: 'Chile',
    logoUrl: null,
    verifiedOfficial: false,
    createdAt: '2026-10-15T12:00:00Z',
    athletesCount: 19,
    scoutsCount: 2,
    sportCodes: ['FOOTBALL', 'TENNIS'],
    sportNames: ['Fútbol', 'Tenis']
  }
];

const MOCK_ATHLETE_SUMMARY = {
  id: 'ath-mock-001',
  firstName: 'Gabriel',
  lastName: 'Pérez',
  fullName: 'Gabriel Pérez',
  birthDate: '2010-06-15',
  age: 16,
  sportCode: 'FOOTBALL',
  sportName: 'Fútbol',
  lateralityLabel: 'Pierna hábil',
  primaryPosition: 'Delantero Centro',
  secondaryPosition: 'Extremo Derecho',
  preferredFoot: 'DERECHO',
  nationality: 'Venezolana',
  secondaryPassports: 'Español (UE)',
  currentClub: MOCK_CLUBS[0],
  federationLicenseNumber: 'CCS-2026-9841',
  heightCm: 174.5,
  weightKg: 63.0,
  bio: 'Delantero con movilidad entre líneas, buena lectura en transiciones rápidas y definición con ambas piernas en Torneo Distrital de Caracas.',
  instagramUrl: 'https://instagram.com/gabrielperez.mock',
  youtubeUrl: 'https://youtube.com/watch?v=dQw4w9WgXcQ',
  slug: 'gabriel-perez-10',
  isPublic: true,
  subscriptionStatus: 'ACTIVE',
  subscriptionEndDate: '2027-06-15T00:00:00Z',
  canAccessRadar: true,
  visibleInScoutDirectory: true,
  hasIdentityDocument: true,
  legalVerificationStatus: 'APPROVED',
  legalVerifiedAt: '2026-11-10T15:00:00Z'
};

const MOCK_ATHLETE_2 = {
  ...MOCK_ATHLETE_SUMMARY,
  id: 'ath-mock-002',
  firstName: 'Sofía',
  lastName: 'Mendoza',
  fullName: 'Sofía Mendoza',
  birthDate: '2011-03-22',
  age: 15,
  sportCode: 'VOLLEYBALL',
  sportName: 'Voleibol',
  lateralityLabel: 'Mano dominante',
  primaryPosition: 'Punta Receptor',
  secondaryPosition: 'Opuesto',
  preferredFoot: 'DERECHO',
  heightCm: 171.0,
  weightKg: 58.0,
  slug: 'sofia-mendoza-vb',
  subscriptionStatus: 'INACTIVE',
  legalVerificationStatus: 'PENDING_REVIEW'
};

const MOCK_PUBLIC_ATHLETE = {
  id: 'ath-mock-001',
  slug: 'gabriel-perez-10',
  firstName: 'Gabriel',
  lastName: 'Pérez',
  fullName: 'Gabriel Pérez',
  age: 16,
  birthDate: '2010-06-15',
  gender: 'MALE',
  sportCode: 'FOOTBALL',
  sportName: 'Fútbol',
  lateralityLabel: 'Pierna hábil',
  primaryPosition: 'Delantero Centro',
  secondaryPosition: 'Extremo Derecho',
  preferredFoot: 'DERECHO',
  nationality: 'Venezolana',
  secondaryPassports: 'Español (UE)',
  bio: 'Delantero con movilidad entre líneas, buena lectura en transiciones rápidas y definición con ambas piernas en Torneo Distrital de Caracas.',
  club: {
    name: 'Deportivo Miranda Sub-16',
    city: 'Caracas',
    state: 'Miranda',
    country: 'Venezuela'
  },
  metrics: {
    heightCm: 174.5,
    weightKg: 63.0,
    medicalCertified: true,
    medicalCertifierInfo: 'Centro Médico Deportivo Caracas'
  },
  badges: [
    {
      type: 'FEDERATION_LICENSE',
      title: 'Federado Oficial — Asoc. Fútbol de Caracas',
      verified: true,
      organizationName: 'Asociación de Fútbol de Caracas',
      verifiedAt: '2026-10-15T12:00:00Z'
    },
    {
      type: 'CLUB_AFFILIATION',
      title: 'Plantel Activo — Deportivo Miranda Sub-16',
      verified: true,
      organizationName: 'Deportivo Miranda',
      verifiedAt: '2026-10-18T12:00:00Z'
    },
    {
      type: 'MEDICAL_ANTHRO',
      title: 'Biometría Certificada 2026',
      verified: true,
      organizationName: 'Centro Médico Deportivo Caracas',
      verifiedAt: '2026-11-01T12:00:00Z'
    }
  ],
  videos: [
    {
      id: 'vid-mock-01',
      title: 'Goles y transiciones — Torneo Clausura Sub-16',
      category: 'HIGHLIGHTS',
      playbackUrl: '',
      thumbnailUrl: '',
      durationSeconds: 94
    }
  ],
  socialLinks: {
    instagramUrl: 'https://instagram.com/gabrielperez.mock',
    youtubeUrl: 'https://youtube.com/watch?v=dQw4w9WgXcQ'
  },
  hasActiveSubscription: true
};

const MOCK_USERS = {
  TUTOR: {
    id: 'usr-tutor-01',
    email: 'carlos.perez@mock-talentus.test',
    fullName: 'Carlos Pérez',
    phoneNumber: '+584121234567',
    role: 'TUTOR',
    status: 'ACTIVE',
    isProfileCompleted: true,
    bulkImportEnabled: false
  },
  SCOUT_PENDING: {
    id: 'usr-scout-pending',
    email: 'pedro.ramos@mock-club.test',
    fullName: 'Pedro Ramos',
    phoneNumber: '+584141112233',
    role: 'SCOUT',
    status: 'PENDING_VERIFICATION',
    scoutVerificationStatus: 'PENDING',
    organizationName: 'Academia Metropolitano FC',
    isProfileCompleted: true,
    bulkImportEnabled: false
  },
  SCOUT_APPROVED: {
    id: 'usr-scout-01',
    email: 'manuel.silva@mock-caracasfc.test',
    fullName: 'Manuel Silva',
    phoneNumber: '+584149876543',
    role: 'SCOUT',
    status: 'ACTIVE',
    scoutVerificationStatus: 'APPROVED',
    organizationName: 'Caracas FC — Scouting Formativo',
    isProfileCompleted: true,
    bulkImportEnabled: true,
    interestedSportCodes: ['FOOTBALL', 'FUTSAL'],
    interestedSportNames: ['Fútbol', 'Futsal']
  },
  ADMIN: {
    id: 'usr-admin-01',
    email: 'admin@mock-talentus.test',
    fullName: 'Dirección Operativa Talentus',
    phoneNumber: '+584120000001',
    role: 'ADMIN',
    status: 'ACTIVE',
    isProfileCompleted: true,
    bulkImportEnabled: true
  },
  SOCIAL_INCOMPLETE: {
    id: 'usr-social-01',
    email: 'andrea.gomez@mock-talentus.test',
    fullName: 'Andrea Gómez',
    phoneNumber: '',
    role: 'TUTOR',
    status: 'ACTIVE',
    isProfileCompleted: false,
    bulkImportEnabled: false
  }
};

const MOCK_PAYMENT_CONFIG = {
  recipientBank: 'Banco Mercantil (0105)',
  recipientPhone: '0412-000-0000',
  recipientIdDocument: 'J-50000000-1',
  recipientAccountHolder: 'Talentus Scout C.A.',
  pagoMovilEnabled: true,
  binanceManualEnabled: true,
  binancePayId: '987654321',
  binanceNetwork: 'TRC20',
  zelleEnabled: true,
  zelleEmail: 'pagos@mock-talentus.test',
  zelleAccountHolder: 'Talentus Scout LLC',
  vexpayEnabled: false,
  vexpayConfigured: false,
  detectedCountryCode: 'VE',
  detectedCountryName: 'Venezuela',
  mercadoPagoEnabled: true,
  mercadoPagoConfigured: true,
  clpFallbackRate: 950,
  plans: [
    {
      id: 'PRO_MONTHLY',
      name: 'Pase Pro Mensual',
      priceUsd: 5.0,
      durationDays: 30,
      maxVideos: 5,
      hasRadarViews: true,
      hasPdfCv: true,
      description: 'Visibilidad en directorio de scouts, radar de vistas y descarga de CV deportivo.',
      isActive: true,
      countryCode: 'VE',
      currencyCode: 'USD',
      localPrice: 5.0
    },
    {
      id: 'SEASON_PASS_6M',
      name: 'Pase de Temporada (6 meses)',
      priceUsd: 24.0,
      durationDays: 180,
      maxVideos: 10,
      hasRadarViews: true,
      hasPdfCv: true,
      description: 'Cobertura completa de temporada federada con ahorro del 20%.',
      isActive: true,
      countryCode: 'VE',
      currencyCode: 'USD',
      localPrice: 24.0
    },
    {
      id: 'ANNUAL_PRO',
      name: 'Pase Anual Federado',
      priceUsd: 42.0,
      durationDays: 365,
      maxVideos: 15,
      hasRadarViews: true,
      hasPdfCv: true,
      description: 'Acompañamiento anual completo en vitrina internacional y multicertificación.',
      isActive: true,
      countryCode: 'VE',
      currencyCode: 'USD',
      localPrice: 42.0
    }
  ]
};

const MOCK_DIRECTORY_PAGE = {
  content: [
    {
      id: 'ath-mock-001',
      firstName: 'Gabriel',
      lastName: 'Pérez',
      birthDate: '2010-06-15',
      birthYear: 2010,
      category: 'Sub-16',
      sportCode: 'FOOTBALL',
      sportName: 'Fútbol',
      lateralityLabel: 'Pierna hábil',
      primaryPosition: 'Delantero Centro',
      secondaryPosition: 'Extremo Derecho',
      preferredFoot: 'DERECHO',
      heightCm: 174.5,
      weightKg: 63.0,
      nationality: 'Venezolana',
      secondaryPassports: 'Español (UE)',
      hasEuropeanPassport: true,
      clubId: 'club-miranda-01',
      clubName: 'Deportivo Miranda Sub-16',
      slug: 'gabriel-perez-10',
      verifiedBadgesCount: 3,
      hasVideo: true,
      featuredVideoTitle: 'Goles y transiciones Sub-16',
      medicalCertifiedMetrics: true,
      residenceCountry: 'Venezuela',
      updatedAt: '2026-12-10T10:00:00Z'
    },
    {
      id: 'ath-mock-003',
      firstName: 'Matías',
      lastName: 'Herrera',
      birthDate: '2009-09-04',
      birthYear: 2009,
      category: 'Sub-17',
      sportCode: 'FOOTBALL',
      sportName: 'Fútbol',
      lateralityLabel: 'Pierna hábil',
      primaryPosition: 'Mediocentro Ofensivo',
      preferredFoot: 'ZURDO',
      heightCm: 178.0,
      weightKg: 67.5,
      nationality: 'Chilena',
      hasEuropeanPassport: false,
      clubId: 'club-santiago-03',
      clubName: 'Club Deportivo Providencia',
      slug: 'matias-herrera-09',
      verifiedBadgesCount: 2,
      hasVideo: true,
      featuredVideoTitle: 'Asistencias y balón parado',
      medicalCertifiedMetrics: false,
      residenceCountry: 'Chile',
      updatedAt: '2026-12-12T10:00:00Z'
    },
    {
      id: 'ath-mock-004',
      firstName: 'Valentina',
      lastName: 'Rojas',
      birthDate: '2010-11-18',
      birthYear: 2010,
      category: 'Sub-16',
      sportCode: 'TENNIS',
      sportName: 'Tenis',
      lateralityLabel: 'Mano hábil',
      primaryPosition: 'Singles',
      preferredFoot: 'DERECHO',
      sportAttributes: {
        backhandType: 'DOS_MANOS',
        preferredSurface: 'ARCILLA',
        utrRanking: 8.4,
        playModality: 'AMBAS',
        playStyle: 'ALL_COURT'
      },
      heightCm: 168.0,
      weightKg: 55.0,
      nationality: 'Venezolana',
      secondaryPassports: 'Italiano',
      hasEuropeanPassport: true,
      clubId: 'club-caracas-02',
      clubName: 'Academia Metropolitana Caracas',
      slug: 'valentina-rojas-tenis',
      verifiedBadgesCount: 1,
      hasVideo: false,
      medicalCertifiedMetrics: false,
      residenceCountry: 'Venezuela',
      updatedAt: '2026-12-14T10:00:00Z'
    }
  ],
  totalElements: 3,
  totalPages: 1,
  size: 12,
  number: 0,
  first: true,
  last: true,
  empty: false
};

const MOCK_SCOUT_NETWORK = {
  content: [
    {
      scoutProfileId: 'sp-01',
      userId: 'usr-scout-02',
      fullName: 'Ricardo Contreras',
      organizationName: 'Caracas FC — Scouting Formativo',
      clubId: 'club-caracas-02',
      clubVerifiedOfficial: true,
      scoutRole: 'Coordinador Scouting Sub-17',
      country: 'Venezuela',
      state: 'Distrito Capital',
      linkedinUrl: 'https://linkedin.com/in/ricardo-mock',
      sameClubAsViewer: true,
      whatsappAvailable: true,
      emailAvailable: true,
      interestedSportCodes: ['FOOTBALL'],
      interestedSportNames: ['Fútbol'],
      createdAt: '2026-10-01T10:00:00Z'
    },
    {
      scoutProfileId: 'sp-02',
      userId: 'usr-scout-03',
      fullName: 'Camila Valdés',
      organizationName: 'Club Deportivo Providencia',
      clubId: 'club-santiago-03',
      clubVerifiedOfficial: false,
      scoutRole: 'Directora de Reclutamiento Juvenil',
      country: 'Chile',
      state: 'Región Metropolitana',
      sameClubAsViewer: false,
      whatsappAvailable: true,
      emailAvailable: true,
      interestedSportCodes: ['FOOTBALL', 'VOLLEYBALL'],
      interestedSportNames: ['Fútbol', 'Voleibol'],
      createdAt: '2026-10-20T10:00:00Z'
    }
  ],
  totalElements: 2,
  totalPages: 1,
  size: 12,
  number: 0,
  first: true,
  last: true,
  empty: false
};

const MOCK_TECH_ANALYSES = [
  {
    id: 'ta-01',
    athleteId: 'ath-mock-001',
    scoutUserId: 'usr-scout-01',
    scoutFullName: 'Manuel Silva',
    scoutRole: 'Scout Sub-17',
    organizationName: 'Caracas FC — Scouting Formativo',
    strengths: [
      { title: 'Desmarque de ruptura', description: 'Ataca el espacio entre central y lateral con buena sincronía.' },
      { title: 'Primer toque orientado', description: 'Controla perfilado bajo presión para rematar rápido.' }
    ],
    improvementAreas: [
      { title: 'Juego aéreo defensivo', description: 'Mejorar temporización en despejes de pelota parada.' }
    ],
    scoutingVerdict: 'Perfil con proyección para seguimiento semestral en categoría Sub-17.',
    editableByCurrentUser: true,
    deletableByCurrentUser: true,
    createdAt: '2026-12-01T14:00:00Z',
    updatedAt: '2026-12-01T14:00:00Z'
  }
];

const MOCK_ADMIN_SCOUTS = {
  content: [
    {
      scoutProfileId: 'sp-pend-01',
      userId: 'usr-sp-01',
      fullName: 'Javier Morales',
      email: 'javier.morales@mock-academia.test',
      phoneNumber: '+584145550199',
      organizationName: 'Academia Puerto Cabello',
      scoutRole: 'Scout Categorías Menores',
      credentialsDocumentUrl: '/assets/branding/ts-imagotipo-color.png',
      idDocumentType: 'CEDULA',
      idDocumentNumber: 'V-18445210',
      verificationStatus: 'PENDING',
      bulkImportEnabled: false,
      interestedSportCodes: ['FOOTBALL'],
      interestedSportNames: ['Fútbol'],
      createdAt: '2026-12-16T09:15:00Z'
    }
  ],
  totalElements: 1,
  totalPages: 1,
  size: 10,
  number: 0
};

const MOCK_ADMIN_PAYMENTS = [
  {
    id: 'pay-01',
    athleteId: 'ath-mock-001',
    athleteName: 'Gabriel Pérez',
    planId: 'PRO_MONTHLY',
    planName: 'Pase Pro Mensual',
    method: 'PAGO_MOVIL',
    amountUsd: 5.0,
    amountVes: 265.5,
    bcvExchangeRate: 53.1,
    referenceNumber: '00489122',
    status: 'PENDING_AUDIT',
    createdAt: '2026-12-18T11:30:00Z',
    payerEmail: 'carlos.perez@mock-talentus.test',
    payerName: 'Carlos Pérez'
  }
];

const MOCK_LEGAL_VERIFICATIONS = {
  content: [
    {
      athleteId: 'ath-mock-002',
      athleteFirstName: 'Sofía',
      athleteLastName: 'Mendoza',
      athleteFullName: 'Sofía Mendoza',
      athleteSlug: 'sofia-mendoza-vb',
      birthDate: '2011-03-22',
      athleteAge: 15,
      primaryPosition: 'Punta Receptor',
      nationality: 'Venezolana',
      athleteDocType: 'PARTIDA_NACIMIENTO',
      athleteDocNumber: 'PN-2011-88412',
      athleteDocFileUrl: '/assets/branding/ts-imagotipo-color.png',
      tutorId: 'usr-tutor-01',
      tutorFullName: 'Carlos Pérez',
      tutorEmail: 'carlos.perez@mock-talentus.test',
      tutorPhoneNumber: '+584121234567',
      tutorRelationshipType: 'PADRE',
      tutorDocType: 'CEDULA',
      tutorDocNumber: 'V-14998231',
      tutorDocFileUrl: '/assets/branding/ts-imagotipo-color.png',
      submittedAt: '2026-12-17T16:20:00Z',
      status: 'PENDING_REVIEW'
    }
  ],
  totalElements: 1,
  totalPages: 1,
  size: 10,
  number: 0,
  first: true,
  last: true,
  empty: false
};

// ============================================================================
// Router de mocks HTTP (intercepta todo /api/v1/**)
// ============================================================================

async function installApiMocks(page, authProfile) {
  await page.route('**/api/v1/**', async (route) => {
    const req = route.request();
    const url = new URL(req.url());
    const pathname = url.pathname;
    const method = req.method();

    const json = (data, status = 200) =>
      route.fulfill({
        status,
        contentType: 'application/json; charset=utf-8',
        body: JSON.stringify(data)
      });

    // Auth & OAuth
    if (pathname === '/api/v1/auth/me') {
      if (authProfile && MOCK_USERS[authProfile]) {
        return json(MOCK_USERS[authProfile]);
      }
      return json({ message: 'No autorizado' }, 401);
    }
    if (pathname === '/api/v1/auth/oauth-config') {
      return json({
        googleEnabled: true,
        googleClientId: 'mock-google-client-id.apps.googleusercontent.com',
        microsoftEnabled: false,
        microsoftClientId: ''
      });
    }
    if (pathname === '/api/v1/auth/verify-email') {
      return json({
        token: 'mock-verified-jwt',
        userId: 'usr-tutor-01',
        email: 'carlos.perez@mock-talentus.test',
        fullName: 'Carlos Pérez',
        role: 'TUTOR'
      });
    }
    if (pathname.startsWith('/api/v1/auth/tutor/')) {
      return json({
        valid: true,
        tutorFullName: 'Carlos Pérez',
        tutorEmail: 'carlos.perez@mock-talentus.test',
        athleteFullName: 'Gabriel Pérez',
        organizationName: 'Deportivo Miranda Sub-16'
      });
    }

    // Sports & Clubs
    if (pathname === '/api/v1/sports') return json(MOCK_SPORTS);
    if (pathname === '/api/v1/clubs') return json(MOCK_CLUBS);

    // Public Athlete & Certifications
    if (pathname.startsWith('/api/v1/athletes/public/')) return json(MOCK_PUBLIC_ATHLETE);
    if (pathname.startsWith('/api/v1/certifications/token/') || pathname.startsWith('/api/v1/certifications/public/')) {
      return json({
        token: 'mock-token-2026',
        athleteId: 'ath-mock-001',
        athleteFullName: 'Gabriel Pérez',
        athleteCategory: 'Sub-16',
        athleteClubName: 'Deportivo Miranda Sub-16',
        athletePosition: 'Delantero Centro',
        badgeType: 'MEDICAL_ANTHRO',
        badgeTypeLabel: 'Certificación Antropométrica y Médica',
        title: 'Evaluación Biométrica Semestral 2026',
        description: 'Validación oficial de talla, peso y aptitud deportiva.',
        targetEmail: 'dra.martinez@mock-centro.test',
        targetName: 'Dra. Elena Martínez',
        targetOrganization: 'Centro Médico Deportivo Caracas',
        expiresAt: '2027-01-15T23:59:59Z',
        expired: false,
        alreadyCompleted: false
      });
    }

    // Tutor Dashboard
    if (pathname === '/api/v1/athletes/my-athletes') return json([MOCK_ATHLETE_SUMMARY, MOCK_ATHLETE_2]);
    if (pathname === '/api/v1/athletes/radar') {
      return json({
        totalViewsLast30Days: 28,
        totalViewsLast7Days: 11,
        totalVideoPlays: 14,
        totalWhatsappClicks: 3,
        recentActivities: [
          {
            scoutOrganization: 'Caracas FC — Scouting Formativo',
            activityType: 'PROFILE_VIEW',
            athleteName: 'Gabriel Pérez',
            createdAt: '2026-12-18T14:20:00Z'
          },
          {
            scoutOrganization: 'Club Deportivo Providencia',
            activityType: 'VIDEO_PLAY',
            athleteName: 'Gabriel Pérez',
            createdAt: '2026-12-17T19:05:00Z'
          }
        ]
      });
    }
    if (/^\/api\/v1\/athletes\/[^/]+\/videos$/.test(pathname)) {
      return json([
        {
          id: 'vid-mock-01',
          athleteId: 'ath-mock-001',
          title: 'Goles y transiciones — Torneo Clausura Sub-16',
          category: 'HIGHLIGHTS',
          status: 'READY',
          durationSeconds: 94,
          createdAt: '2026-11-28T10:00:00Z'
        }
      ]);
    }
    if (pathname.startsWith('/api/v1/certifications/athlete/')) {
      return json([
        {
          id: 'cert-01',
          athleteId: 'ath-mock-001',
          badgeType: 'FEDERATION_LICENSE',
          requestMethod: 'DOCUMENT_UPLOAD',
          status: 'APPROVED',
          title: 'Ficha Federativa Asociación de Caracas 2026',
          createdAt: '2026-10-12T10:00:00Z',
          completedAt: '2026-10-15T12:00:00Z'
        }
      ]);
    }

    // Payments
    if (pathname === '/api/v1/payments/config') return json(MOCK_PAYMENT_CONFIG);
    if (pathname === '/api/v1/payments/bcv-rate') {
      return json({ officialRate: 53.1, date: '2026-12-19', source: 'BCV Oficial', cached: true });
    }
    if (pathname === '/api/v1/payments/history') return json(MOCK_ADMIN_PAYMENTS);
    if (/^\/api\/v1\/payments\/athlete\/[^/]+\/status$/.test(pathname)) {
      return json({
        athleteId: 'ath-mock-001',
        hasActiveSubscription: true,
        planName: 'Pase Pro Mensual',
        status: 'ACTIVE',
        endDate: '2027-06-15T00:00:00Z'
      });
    }

    // Scout Directory, Network, Bulk Import, Technical Analyses
    if (pathname === '/api/v1/scouts/directory') return json(MOCK_DIRECTORY_PAGE);
    if (pathname === '/api/v1/scouts/directory/birth-years') return json([2008, 2009, 2010, 2011, 2012]);
    if (pathname === '/api/v1/scouts/log-view') return json({}, 204);
    if (pathname === '/api/v1/scouts/network/filters') {
      return json({
        organizations: [
          { name: 'Caracas FC — Scouting Formativo', clubId: 'club-caracas-02', verifiedOfficial: true },
          { name: 'Club Deportivo Providencia', clubId: 'club-santiago-03', verifiedOfficial: false }
        ],
        countries: ['Venezuela', 'Chile', 'Colombia'],
        viewerOrganizationName: 'Caracas FC — Scouting Formativo',
        canFilterSameClub: true
      });
    }
    if (pathname === '/api/v1/scouts/network') return json(MOCK_SCOUT_NETWORK);
    if (pathname === '/api/v1/scout/profile/network-settings') {
      return json({
        organizationName: 'Caracas FC — Scouting Formativo',
        scoutRole: 'Scout Sub-17',
        country: 'Venezuela',
        state: 'Distrito Capital',
        showInNetwork: true,
        showWhatsappInNetwork: true,
        showEmailInNetwork: true,
        interestedSportCodes: ['FOOTBALL', 'FUTSAL'],
        interestedSportNames: ['Fútbol', 'Futsal']
      });
    }
    if (/^\/api\/v1\/scout\/athletes\/[^/]+\/technical-analyses$/.test(pathname)) {
      return json(MOCK_TECH_ANALYSES);
    }
    if (pathname === '/api/v1/scout/bulk-import/jobs') {
      return json([
        {
          id: 'job-01',
          organizationName: 'Caracas FC — Scouting Formativo',
          sourceType: 'FILE_EXCEL',
          fileName: 'plantilla_sub16_2026.xlsx',
          status: 'COMPLETED',
          totalRows: 24,
          processedRows: 24,
          successfulRows: 22,
          failedRows: 2,
          createdAt: '2026-12-15T10:00:00Z',
          updatedAt: '2026-12-15T10:02:00Z'
        }
      ]);
    }

    // Admin endpoints
    if (pathname === '/api/v1/admin/scouts/pending' || pathname === '/api/v1/admin/scouts') {
      return json(MOCK_ADMIN_SCOUTS);
    }
    if (pathname === '/api/v1/admin/payments/summary') {
      return json({
        pendingAuditCount: 1,
        approvedCount: 18,
        rejectedCount: 2,
        totalRevenueUsd: 215.0,
        activeSubscriptionsCount: 16
      });
    }
    if (pathname === '/api/v1/admin/payments/pending') return json(MOCK_ADMIN_PAYMENTS);
    if (pathname === '/api/v1/admin/payments/history') {
      return json({
        content: MOCK_ADMIN_PAYMENTS,
        totalElements: 1,
        totalPages: 1,
        size: 10,
        number: 0
      });
    }
    if (pathname === '/api/v1/admin/discount-codes' || pathname === '/api/v1/admin/discount-codes/available') {
      return json({
        content: [
          {
            id: 'dc-01',
            code: 'CARACAS2026',
            discountPercent: 25,
            isActive: true,
            currentUses: 4,
            maxUses: 50,
            expiresAt: '2027-01-31T23:59:59Z'
          }
        ],
        totalElements: 1,
        totalPages: 1,
        size: 10,
        number: 0
      });
    }
    if (pathname === '/api/v1/admin/plans') return json(MOCK_PAYMENT_CONFIG.plans);
    if (pathname === '/api/v1/admin/legal-verifications/pending') return json(MOCK_LEGAL_VERIFICATIONS);
    if (pathname === '/api/v1/admin/legal-verifications/metrics') {
      return json({ pendingCount: 4, approvedCount: 41, rejectedCount: 2 });
    }
    if (pathname === '/api/v1/admin/clubs/stats') {
      return json({
        totalClubs: 3,
        verifiedClubs: 2,
        pendingClubs: 1,
        totalAffiliatedAthletes: 129
      });
    }
    if (pathname === '/api/v1/admin/clubs') {
      return json({
        content: MOCK_CLUBS,
        totalElements: MOCK_CLUBS.length,
        totalPages: 1,
        size: 10,
        number: 0
      });
    }
    if (pathname === '/api/v1/admin/certifications/pending') return json([]);

    // Fallback seguro
    if (method === 'GET') return json([]);
    return json({ ok: true });
  });
}

// ============================================================================
// Telemetría DOM/CSS contra .agents/skills/unslop/references/signs.md
// ============================================================================

async function collectSlopTelemetry(page) {
  return page.evaluate(() => {
    const emojiRegex = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{2700}-\u{27BF}]/gu;
    const allEls = Array.from(document.querySelectorAll('body *'));
    const visibleEls = allEls.filter((el) => {
      const rect = el.getBoundingClientRect();
      const style = getComputedStyle(el);
      return rect.width > 0 && rect.height > 0 && style.display !== 'none' && style.visibility !== 'hidden' && parseFloat(style.opacity) > 0;
    });

    const gradientText = [];
    const coloredShadows = [];
    const backdropBlurs = [];
    const uppercaseTracked = [];
    const heavyHeadings = [];
    const transitionAll = [];
    const loopAnimations = [];
    const emojiNodes = [];
    const offGridSpacing = [];
    const fontFamilies = new Set();
    const fontWeights = new Set();
    let pillCountAboveFold = 0;
    let ctaCountAboveFold = 0;

    const isColoredShadow = (shadow) => {
      if (!shadow || shadow === 'none') return false;
      const rgbaMatches = shadow.match(/rgba?\(([^)]+)\)/g) || [];
      return rgbaMatches.some((m) => {
        const nums = m.replace(/rgba?\(|\)/g, '').split(',').map((n) => parseFloat(n.trim()));
        if (nums.length < 3) return false;
        const [r, g, b] = nums;
        return Math.max(r, g, b) - Math.min(r, g, b) > 25;
      });
    };

    const describeEl = (el) => {
      const tag = el.tagName.toLowerCase();
      const cls = typeof el.className === 'string' && el.className.trim()
        ? '.' + el.className.trim().split(/\s+/).slice(0, 2).join('.')
        : '';
      const txt = (el.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 48);
      return `${tag}${cls}${txt ? ` ("${txt}")` : ''}`;
    };

    for (const el of visibleEls) {
      const style = getComputedStyle(el);
      const rect = el.getBoundingClientRect();
      const tag = el.tagName.toLowerCase();

      fontFamilies.add(style.fontFamily.split(',')[0].replace(/['"]/g, '').trim());
      fontWeights.add(style.fontWeight);

      // Gradient text
      const bgClip = style.webkitBackgroundClip || style.backgroundClip;
      if (bgClip === 'text' && (style.webkitTextFillColor === 'rgba(0, 0, 0, 0)' || style.color === 'rgba(0, 0, 0, 0)')) {
        gradientText.push(describeEl(el));
      }

      // Colored glows/shadows
      if (isColoredShadow(style.boxShadow) || isColoredShadow(style.textShadow)) {
        if (coloredShadows.length < 25) coloredShadows.push(describeEl(el));
      }

      // Backdrop blur
      if (style.backdropFilter && style.backdropFilter !== 'none') {
        if (backdropBlurs.length < 15) backdropBlurs.push(describeEl(el));
      }

      // Uppercase tracked labels
      const ls = parseFloat(style.letterSpacing);
      if (style.textTransform === 'uppercase' && !Number.isNaN(ls) && ls >= 0.5 && (el.textContent || '').trim().length > 0 && el.children.length === 0) {
        if (uppercaseTracked.length < 20) uppercaseTracked.push(describeEl(el));
      }

      // Heavy headings
      if (/^h[1-6]$/.test(tag) && parseInt(style.fontWeight, 10) >= 700) {
        heavyHeadings.push({ tag, weight: style.fontWeight, size: style.fontSize, text: (el.textContent || '').trim().slice(0, 60) });
      }

      // Transition all
      if (style.transitionProperty && style.transitionProperty.split(',').some((p) => p.trim() === 'all')) {
        if (transitionAll.length < 15) transitionAll.push(describeEl(el));
      }

      // Infinite animations
      if (style.animationIterationCount && style.animationIterationCount.includes('infinite') && style.animationName !== 'none') {
        if (loopAnimations.length < 15) loopAnimations.push(`${describeEl(el)} [${style.animationName}]`);
      }

      // Emojis in direct text nodes
      const directText = Array.from(el.childNodes)
        .filter((n) => n.nodeType === Node.TEXT_NODE)
        .map((n) => n.textContent || '')
        .join('')
        .trim();
      if (directText && emojiRegex.test(directText)) {
        if (emojiNodes.length < 25) {
          emojiNodes.push({ el: describeEl(el), emojis: directText.match(emojiRegex) });
        }
      }

      // Above-the-fold pills & CTAs
      if (rect.top >= 0 && rect.top < 860) {
        const br = parseFloat(style.borderTopLeftRadius);
        if (br >= 99 && rect.height <= 44 && rect.width <= 340) pillCountAboveFold++;
        if ((tag === 'a' || tag === 'button') && el.classList.contains('btn')) ctaCountAboveFold++;
      }

      // 4px spacing grid sample
      for (const prop of ['paddingTop', 'paddingLeft', 'gap']) {
        const val = parseFloat(style[prop]);
        if (!Number.isNaN(val) && val > 2 && val % 4 !== 0 && offGridSpacing.length < 15) {
          offGridSpacing.push(`${describeEl(el)} ${prop}:${Math.round(val)}px`);
        }
      }
    }

    const h1 = document.querySelector('h1');
    return {
      title: document.title,
      h1Text: h1 ? h1.textContent.trim().replace(/\s+/g, ' ').slice(0, 120) : null,
      visibleElements: visibleEls.length,
      bodyBg: getComputedStyle(document.body).backgroundColor,
      fontFamilies: Array.from(fontFamilies),
      fontWeights: Array.from(fontWeights),
      pillCountAboveFold,
      ctaCountAboveFold,
      gradientTextCount: gradientText.length,
      gradientText,
      coloredShadowsCount: coloredShadows.length,
      coloredShadows: coloredShadows.slice(0, 10),
      backdropBlursCount: backdropBlurs.length,
      uppercaseTrackedCount: uppercaseTracked.length,
      uppercaseTracked: uppercaseTracked.slice(0, 10),
      heavyHeadingsCount: heavyHeadings.length,
      heavyHeadings: heavyHeadings.slice(0, 8),
      transitionAllCount: transitionAll.length,
      loopAnimationsCount: loopAnimations.length,
      loopAnimations,
      emojiCount: emojiNodes.length,
      emojiSamples: emojiNodes.slice(0, 12),
      offGridSpacingSamples: offGridSpacing.slice(0, 10)
    };
  });
}

// ============================================================================
// Matriz de las ~24 vistas de talentus-scout-fe (5 Bloques priorizados)
// ============================================================================

const ROUTES = [
  // P1 — Públicas y Conversión
  { id: '01-p1-landing', priority: 'P1', block: 'Públicas y Conversión', route: '/', auth: null },
  { id: '02-p1-bento-public', priority: 'P1', block: 'Públicas y Conversión', route: '/atleta/gabriel-perez-10', auth: null },
  { id: '02b-p1-bento-scout', priority: 'P1', block: 'Públicas y Conversión', route: '/atleta/gabriel-perez-10', auth: 'SCOUT_APPROVED' },
  { id: '03-p1-certify-public', priority: 'P1', block: 'Públicas y Conversión', route: '/certify/mock-token-2026', auth: null },

  // P2 — Portal Tutor y Monetización
  { id: '04-p2-tutor-dashboard', priority: 'P2', block: 'Portal Tutor y Monetización', route: '/dashboard', auth: 'TUTOR' },
  { id: '05-p2-checkout', priority: 'P2', block: 'Portal Tutor y Monetización', route: '/pagos', auth: 'TUTOR' },

  // P3 — Portal Scout
  { id: '06-p3-scout-directory', priority: 'P3', block: 'Portal Scout', route: '/scout/directory', auth: 'SCOUT_APPROVED' },
  { id: '07-p3-scout-network', priority: 'P3', block: 'Portal Scout', route: '/scout/network', auth: 'SCOUT_APPROVED' },
  { id: '08-p3-scout-bulk-import', priority: 'P3', block: 'Portal Scout', route: '/scout/bulk-import', auth: 'SCOUT_APPROVED' },

  // P4 — Auth y Onboarding
  { id: '09-p4-login', priority: 'P4', block: 'Auth y Onboarding', route: '/login', auth: null },
  { id: '10-p4-register-tutor', priority: 'P4', block: 'Auth y Onboarding', route: '/register-tutor', auth: null },
  { id: '11-p4-register-athlete', priority: 'P4', block: 'Auth y Onboarding', route: '/register-athlete', auth: null },
  { id: '12-p4-register-scout', priority: 'P4', block: 'Auth y Onboarding', route: '/register-scout', auth: null },
  { id: '13-p4-scout-pending-audit', priority: 'P4', block: 'Auth y Onboarding', route: '/auth/scout-pending-audit', auth: 'SCOUT_PENDING' },
  { id: '14-p4-verify-email-pending', priority: 'P4', block: 'Auth y Onboarding', route: '/auth/verify-email-pending?email=carlos.perez@mock-talentus.test', auth: null },
  { id: '15-p4-verify-email', priority: 'P4', block: 'Auth y Onboarding', route: '/auth/verify-email?token=mock-token', auth: null },
  { id: '16-p4-complete-profile', priority: 'P4', block: 'Auth y Onboarding', route: '/auth/complete-profile', auth: 'SOCIAL_INCOMPLETE' },
  { id: '17-p4-forgot-password', priority: 'P4', block: 'Auth y Onboarding', route: '/auth/forgot-password', auth: null },
  { id: '18-p4-reset-password', priority: 'P4', block: 'Auth y Onboarding', route: '/auth/reset-password?token=mock-token', auth: null },
  { id: '19-p4-tutor-activation', priority: 'P4', block: 'Auth y Onboarding', route: '/auth/activar-tutor?token=mock-token', auth: null },
  { id: '20-p4-tutor-rejection', priority: 'P4', block: 'Auth y Onboarding', route: '/auth/rechazar-tutor?token=mock-token', auth: null },

  // P5 — Panel Administrativo
  { id: '21-p5-admin-scouts', priority: 'P5', block: 'Panel Administrativo', route: '/admin/scouts', auth: 'ADMIN' },
  { id: '22-p5-admin-payments', priority: 'P5', block: 'Panel Administrativo', route: '/admin/pagos', auth: 'ADMIN' },
  { id: '23-p5-admin-legal-verification', priority: 'P5', block: 'Panel Administrativo', route: '/admin/verificacion-legal', auth: 'ADMIN' },
  { id: '24-p5-admin-clubs', priority: 'P5', block: 'Panel Administrativo', route: '/admin/clubes', auth: 'ADMIN' }
];

const VIEWPORTS = [
  { name: 'desktop', width: 1440, height: 900 },
  { name: 'mobile', width: 390, height: 844 }
];

async function navigateClientSide(page, routePath) {
  // Intentar clic en enlace del navbar o en el DOM existente (mantiene el estado de AuthService en SPA)
  const navSelector = `a[href="${routePath}"]`;
  const link = page.locator(navSelector).first();
  if ((await link.count()) > 0 && (await link.isVisible())) {
    await link.click();
    await page.waitForLoadState('networkidle').catch(() => {});
    await page.waitForTimeout(700);
    return;
  }

  // Fallback: navegación directa si no tiene guard que dependa de hidratación previa
  await page.goto(`${BASE_URL}${routePath}`, { waitUntil: 'networkidle', timeout: 30000 }).catch(() => {});
  await page.waitForTimeout(700);
}

async function run() {
  const browser = await chromium.launch({ headless: true });
  const results = [];

  try {
    // Agrupar rutas por perfil de autenticación para hidratar AuthService una vez por rol y navegar en SPA
    const byAuth = new Map();
    for (const item of ROUTES) {
      const key = item.auth || 'PUBLIC';
      if (!byAuth.has(key)) byAuth.set(key, []);
      byAuth.get(key).push(item);
    }

    for (const [authKey, items] of byAuth.entries()) {
      const context = await browser.newContext({
        viewport: { width: 1440, height: 900 },
        deviceScaleFactor: 1
      });

      if (authKey !== 'PUBLIC') {
        await context.addInitScript(() => {
          window.localStorage.setItem('talentus_token', 'mock-audit-jwt-token-2026');
        });
      } else {
        await context.addInitScript(() => {
          window.localStorage.removeItem('talentus_token');
        });
      }

      const page = await context.newPage();
      await page.route('https://accounts.google.com/**', (route) => route.abort());
      await installApiMocks(page, authKey === 'PUBLIC' ? null : authKey);

      // Si es rol autenticado, cargar "/" primero para que AuthService hidrate currentUser() vía /api/v1/auth/me
      if (authKey !== 'PUBLIC') {
        await page.goto(`${BASE_URL}/`, { waitUntil: 'networkidle', timeout: 30000 }).catch(() => {});
        await page.waitForSelector('.user-pill', { timeout: 8000 }).catch(() => {});
        await page.waitForTimeout(400);
      }

      for (const item of items) {
        const entry = {
          id: item.id,
          priority: item.priority,
          block: item.block,
          route: item.route,
          auth: authKey,
          captures: {},
          consoleErrors: []
        };

        const errors = [];
        const onConsole = (msg) => {
          if (msg.type() === 'error') errors.push(msg.text());
        };
        const onPageError = (err) => errors.push(err.message);
        page.on('console', onConsole);
        page.on('pageerror', onPageError);

        // Asegurar viewport desktop antes de navegar para que links del navbar estén visibles
        await page.setViewportSize({ width: 1440, height: 900 });

        if (authKey === 'PUBLIC' || item.route.includes('?')) {
          await page.goto(`${BASE_URL}${item.route}`, { waitUntil: 'networkidle', timeout: 30000 }).catch(() => {});
          await page.waitForTimeout(700);
        } else if (item.id === '02b-p1-bento-scout') {
          // Navegar primero al directorio y luego abrir la ficha pública del atleta en SPA
          await navigateClientSide(page, '/scout/directory');
          const athleteLink = page.locator('a[href="/atleta/gabriel-perez-10"]').first();
          if ((await athleteLink.count()) > 0) {
            await athleteLink.click();
            await page.waitForLoadState('networkidle').catch(() => {});
            await page.waitForTimeout(800);
          } else {
            await page.goto(`${BASE_URL}${item.route}`, { waitUntil: 'networkidle', timeout: 30000 }).catch(() => {});
            await page.waitForTimeout(800);
          }
        } else {
          await navigateClientSide(page, item.route);
        }

        // Captura Desktop (1440x900)
        const desktopFile = `${item.id}-desktop.png`;
        await page.screenshot({ path: path.join(OUT_DIR, desktopFile), fullPage: true });
        const telemetry = await collectSlopTelemetry(page);
        const desktopFinalUrl = page.url();

        entry.captures.desktop = {
          file: desktopFile,
          finalUrl: desktopFinalUrl,
          redirected: !desktopFinalUrl.includes(item.route.split('?')[0]) && item.route !== '/'
        };
        entry.telemetry = telemetry;

        // Captura Mobile (390x844) sobre la misma ruta ya hidratada
        await page.setViewportSize({ width: 390, height: 844 });
        await page.waitForTimeout(450);
        const mobileFile = `${item.id}-mobile.png`;
        await page.screenshot({ path: path.join(OUT_DIR, mobileFile), fullPage: true });

        entry.captures.mobile = {
          file: mobileFile,
          finalUrl: page.url(),
          redirected: !page.url().includes(item.route.split('?')[0]) && item.route !== '/'
        };

        page.off('console', onConsole);
        page.off('pageerror', onPageError);
        entry.consoleErrors = errors;
        results.push(entry);

        const redirFlag = entry.captures.desktop.redirected ? ` [REDIRECT->${new URL(desktopFinalUrl).pathname}]` : '';
        console.log(
          `[${item.priority}] ${item.id.padEnd(32)} | H1: ${(telemetry?.h1Text || '-').slice(0, 34).padEnd(34)} | grad:${telemetry?.gradientTextCount} glow:${telemetry?.coloredShadowsCount} emoji:${telemetry?.emojiCount} caps:${telemetry?.uppercaseTrackedCount} pills:${telemetry?.pillCountAboveFold}${redirFlag}`
        );
      }

      await context.close();
    }

    // Ordenar resultados por ID original
    results.sort((a, b) => a.id.localeCompare(b.id));
    const telemetryPath = path.join(OUT_DIR, 'telemetry.json');
    fs.writeFileSync(
      telemetryPath,
      JSON.stringify({ generatedAt: new Date().toISOString(), baseUrl: BASE_URL, totalRoutes: results.length, routes: results }, null, 2)
    );
    console.log(`\nCapturas completadas: ${results.length * VIEWPORTS.length} PNGs en ${OUT_DIR}`);
    console.log(`Telemetría guardada en: ${telemetryPath}`);
  } finally {
    await browser.close();
  }
}

run().catch((err) => {
  console.error('Error ejecutando captura unslop:', err);
  process.exit(1);
});
