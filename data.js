/* ==========================================================================
   BASE DE DATOS CENTRALIZADA Y REACTIVIDAD EN SESIÓN - CICLO URBANO
   Conecta Residentes, Administración y Personal de Traslado en tiempo real
   ========================================================================== */

export const appState = {
  currentSegment: 'residentes',
  selectedMaterialId: 'plastico',
  materialSearchQuery: '',
  selectedSectorId: 'sec-marina',
  adminZoneFilter: 'TODAS',
  adminStatusFilter: 'TODOS',
  selectedFieldMaterial: 'plastico',
  fieldWeightKg: 4,
  aiRouteOptimized: false,
  lastSnapshot: null,

  materials: [
    {
      id: 'plastico',
      name: 'Plástico',
      shortDesc: 'Botellas PET, envases de limpieza y tapas',
      accepted: [
        'Botellas de agua, gaseosas y jugos (PET 1)',
        'Envases rígidos de shampoo, detergente y yogurt',
        'Tapas plásticas y bidones limpios'
      ],
      rejected: [
        'Bolsas de un solo uso muy sucias o con grasa',
        'Tecnopor (poliestireno expandido)',
        'Envases de productos tóxicos o solventes'
      ],
      preparation: 'Vacía todo el líquido, enjuaga ligeramente con poca agua, aplasta la botella para reducir volumen y coloca su tapa.',
      deliverySteps: [
        '1. Separa en una bolsa transparente o reutilizable.',
        '2. Confirma tu horario en el panel de cuadra.',
        '3. Entrega en mano al operario o deposita en el punto vecinal.'
      ],
      keywords: ['plastico', 'botella', 'pet', 'envase', 'shampoo', 'detergente', 'tecnopor', 'bolsa']
    },
    {
      id: 'papel',
      name: 'Papel',
      shortDesc: 'Hojas bond, cuadernos, periódicos y revistas',
      accepted: [
        'Hojas impresas o escritas, cuadernos sin espiral',
        'Periódicos, revistas, folletos y sobres sin ventana plástica',
        'Libros en desuso'
      ],
      rejected: [
        'Papel higiénico, servilletas o papel toalla usado',
        'Papel carbón, plastificado o adhesivo',
        'Vouchers térmicos de compras'
      ],
      preparation: 'Mantén el papel completamente seco y limpio. Retira grapas grandes, clips metálicos o espirales plásticos.',
      deliverySteps: [
        '1. Apila las hojas sin arrugar en exceso.',
        '2. Átalas con pabilo o guárdalas en una bolsa seca.',
        '3. Evita exponerlas a la lluvia o humedad exterior.'
      ],
      keywords: ['papel', 'hoja', 'cuaderno', 'periodico', 'revista', 'servilleta', 'libro']
    },
    {
      id: 'carton',
      name: 'Cartón',
      shortDesc: 'Cajas de empaque, cartulina y tubos de cartón',
      accepted: [
        'Cajas de encomiendas, electrodomésticos y mudanza',
        'Cajas de cereales, medicinas y empaques limpios',
        'Tubos de papel higiénico o de cocina'
      ],
      rejected: [
        'Cajas de pizza manchadas con aceite o queso',
        'Cartón mojado, con moho o restos orgánicos',
        'Envases Tetra Pak con residuos líquidos'
      ],
      preparation: 'Desarma y aplana todas las cajas para ahorrar espacio en el vehículo de recolección. Retira cintas adhesivas gruesas.',
      deliverySteps: [
        '1. Desarma las cajas por sus pliegues.',
        '2. Apila y amarra en paquetes manejables.',
        '3. Entrega directamente al personal identificado.'
      ],
      keywords: ['carton', 'caja', 'pizza', 'empaque', 'tetrapak']
    },
    {
      id: 'vidrio',
      name: 'Vidrio',
      shortDesc: 'Botellas de bebidas, frascos de conservas y perfumes',
      accepted: [
        'Botellas de vidrio de jugos, salsas o bebidas',
        'Frascos de café, mermelada y conservas',
        'Envases de vidrio transparente, verde o ámbar'
      ],
      rejected: [
        'Espejos, lunas de ventanas o parabrisas',
        'Focos, tubos fluorescentes y cerámica/loza',
        'Vidrio templado o pirex roto'
      ],
      preparation: 'Enjuaga el interior para evitar malos olores y retira las tapas metálicas. Si hay piezas trizadas, envuélvelas en papel grueso.',
      deliverySteps: [
        '1. Coloca los frascos en una caja rígida o bolsa resistente.',
        '2. Advierte al operario si contiene vidrio frágil.',
        '3. Nunca lo mezcles suelto con papel o plástico.'
      ],
      keywords: ['vidrio', 'botella', 'frasco', 'espejo', 'foco', 'ventana', 'ceramica']
    },
    {
      id: 'raee',
      name: 'Pequeños RAEE',
      shortDesc: 'Aparatos eléctricos y electrónicos pequeños en desuso',
      accepted: [
        'Licuadoras, tostadoras, planchas, cafeteras y secadoras',
        'Celulares, cargadores, cables, teclados y mouses',
        'Radios portátiles, controles remotos y juguetes electrónicos'
      ],
      rejected: [
        'Refrigeradoras o lavadoras de gran volumen (requieren cita especial)',
        'Baterías de auto o pilas sulfatadas sueltas',
        'Pantallas CRT rotas con fuga'
      ],
      preparation: 'Desconecta el aparato, limpia el polvo superficial y retira las pilas AA/AAA si las tuviera para entregarlas por separado.',
      deliverySteps: [
        '1. Enrolla los cables y asegúralos.',
        '2. Declara el aparato en tu recojo vecinal.',
        '3. Entrega en mano para su traslado seguro al centro RAEE.'
      ],
      keywords: ['raee', 'electrico', 'electronico', 'licuadora', 'celular', 'cargador', 'cable', 'plancha', 'tostadora', 'pilas']
    }
  ],

  sectors: [
    {
      id: 'sec-marina',
      street: 'Av. La Marina (Cdra. 12 - 18)',
      zone: 'Zona Norte',
      days: 'Martes y Viernes',
      timeWindow: '08:30 AM - 10:30 AM',
      reminderActive: true
    },
    {
      id: 'sec-libertad',
      street: 'Jr. Libertad (Cdra. 1 - 6)',
      zone: 'Zona Centro',
      days: 'Lunes y Jueves',
      timeWindow: '09:00 AM - 11:00 AM',
      reminderActive: false
    },
    {
      id: 'sec-pinos',
      street: 'Calle Los Pinos (Sector Parque)',
      zone: 'Zona Sur',
      days: 'Miércoles y Sábado',
      timeWindow: '10:00 AM - 12:00 PM',
      reminderActive: false
    },
    {
      id: 'sec-universitaria',
      street: 'Av. Universitaria (Cdra. 4 - 10)',
      zone: 'Zona Oeste',
      days: 'Martes y Sábado',
      timeWindow: '08:00 AM - 10:00 AM',
      reminderActive: false
    }
  ],

  // Totales ingresados por zona (se actualizan en vivo cuando Traslado registra recojos)
  zonesInventory: [
    { zone: 'Zona Norte', plastico: 320, papel: 210, carton: 290, vidrio: 185, raee: 95 },
    { zone: 'Zona Centro', plastico: 280, papel: 245, carton: 310, vidrio: 160, raee: 110 },
    { zone: 'Zona Sur', plastico: 195, papel: 150, carton: 205, vidrio: 140, raee: 65 },
    { zone: 'Zona Oeste', plastico: 240, papel: 180, carton: 230, vidrio: 155, raee: 80 }
  ],

  collectionPoints: [
    { id: 'pv-1', name: 'Punto Vecinal Parque Media Luna', zone: 'Zona Norte', capacityPct: 86, status: 'Requiere Recojo', lastUpdated: 'Hace 15 min' },
    { id: 'pv-2', name: 'Punto Vecinal Plaza Libertad', zone: 'Zona Centro', capacityPct: 54, status: 'Operativo', lastUpdated: 'Hace 40 min' },
    { id: 'pv-3', name: 'Punto Vecinal Los Pinos', zone: 'Zona Sur', capacityPct: 74, status: 'Capacidad Alta', lastUpdated: 'Hace 1 hora' },
    { id: 'pv-4', name: 'Punto Vecinal Boulevar Universitaria', zone: 'Zona Oeste', capacityPct: 38, status: 'Operativo', lastUpdated: 'Hace 2 horas' }
  ],

  // Cola de viviendas confirmadas hoy para el Personal de Traslado
  householdsQueue: [
    {
      id: 'viv-101',
      address: 'Av. La Marina 1420, Dpto. 302',
      zone: 'Zona Norte',
      resident: 'Elena Paredes',
      declaredMaterial: 'plastico',
      declaredLabel: 'Plástico y Cartón',
      estimatedKg: 6,
      distanceKm: 0.4,
      priority: 2,
      status: 'pendiente'
    },
    {
      id: 'viv-102',
      address: 'Jr. Libertad 315',
      zone: 'Zona Centro',
      resident: 'Carlos Mendoza',
      declaredMaterial: 'raee',
      declaredLabel: 'Pequeños RAEE (Licuadora)',
      estimatedKg: 5,
      distanceKm: 1.8,
      priority: 1,
      status: 'pendiente'
    },
    {
      id: 'viv-103',
      address: 'Av. La Marina 1680',
      zone: 'Zona Norte',
      resident: 'Sofía Quispe',
      declaredMaterial: 'vidrio',
      declaredLabel: 'Vidrio (Frascos)',
      estimatedKg: 8,
      distanceKm: 0.7,
      priority: 2,
      status: 'pendiente'
    },
    {
      id: 'viv-104',
      address: 'Calle Los Pinos 240',
      zone: 'Zona Sur',
      resident: 'Jorge Salazar',
      declaredMaterial: 'carton',
      declaredLabel: 'Cartón aplastado',
      estimatedKg: 9,
      distanceKm: 2.3,
      priority: 3,
      status: 'pendiente'
    }
  ],

  // Historial cronológico centralizado para auditoría y reclamos
  pickupHistory: [
    {
      id: 'REC-904',
      date: '2026-12-11',
      time: '08:42 AM',
      address: 'Av. La Marina 1210',
      zone: 'Zona Norte',
      material: 'Plástico',
      weightKg: 7,
      status: 'Recojo Exitoso',
      operator: 'Unidad #04 (L. Rojas)'
    },
    {
      id: 'REC-903',
      date: '2026-12-11',
      time: '08:19 AM',
      address: 'Jr. Libertad 210',
      zone: 'Zona Centro',
      material: 'Sin entrega',
      weightKg: 0,
      status: 'Domicilio Ausente',
      operator: 'Unidad #04 (L. Rojas)'
    },
    {
      id: 'REC-902',
      date: '2026-12-10',
      time: '10:15 AM',
      address: 'Av. Universitaria 620',
      zone: 'Zona Oeste',
      material: 'Pequeños RAEE',
      weightKg: 4,
      status: 'Recojo Exitoso',
      operator: 'Unidad #02 (M. Torres)'
    },
    {
      id: 'REC-901',
      date: '2026-12-10',
      time: '09:30 AM',
      address: 'Calle Los Pinos 118',
      zone: 'Zona Sur',
      material: 'Papel',
      weightKg: 11,
      status: 'Recojo Exitoso',
      operator: 'Unidad #02 (M. Torres)'
    }
  ],

  // Reclamos vecinales para verificación cruzada en Administración
  claims: [
    {
      id: 'RCL-41',
      date: '2026-12-11',
      address: 'Jr. Libertad 210',
      zone: 'Zona Centro',
      resident: 'Mario Vargas',
      reason: 'Vecino indica que la unidad no pasó por su puerta.',
      verified: false
    },
    {
      id: 'RCL-40',
      date: '2026-12-10',
      address: 'Calle Los Pinos 490',
      zone: 'Zona Sur',
      resident: 'Lucía Chávez',
      reason: 'Demora de 20 minutos respecto a la ventana horaria.',
      verified: false
    }
  ]
};

/**
 * Guarda una instantánea profunda para permitir "Deshacer" (Prevención de errores)
 */
export function saveUndoSnapshot() {
  appState.lastSnapshot = JSON.parse(JSON.stringify({
    zonesInventory: appState.zonesInventory,
    collectionPoints: appState.collectionPoints,
    householdsQueue: appState.householdsQueue,
    pickupHistory: appState.pickupHistory,
    claims: appState.claims
  }));
}

/**
 * Restaura la última instantánea guardada
 */
export function restoreUndoSnapshot() {
  if (!appState.lastSnapshot) return false;
  appState.zonesInventory = appState.lastSnapshot.zonesInventory;
  appState.collectionPoints = appState.lastSnapshot.collectionPoints;
  appState.householdsQueue = appState.lastSnapshot.householdsQueue;
  appState.pickupHistory = appState.lastSnapshot.pickupHistory;
  appState.claims = appState.lastSnapshot.claims;
  appState.lastSnapshot = null;
  return true;
}
