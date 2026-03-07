// Tema Cuadrangular - Colores oficiales de la Iglesia Cuadrangular
export const QuadrangularTheme = {
  // Colores principales (siempre iguales)
  purple: '#6B46C1', // Morado - Jesucristo como Rey
  yellow: '#F6AD55', // Amarillo - Jesucristo como Bautizador
  red: '#E53E3E', // Rojo - Jesucristo como Salvador
  blue: '#3182CE', // Azul - Jesucristo como Sanador
  
  // Colores de fondo - DARK MODE (por defecto)
  background: {
    primary: '#0A0A0A',
    secondary: '#1A1A1A',
    card: '#2A2A2A',
  },
  text: {
    primary: '#FFFFFF',
    secondary: '#A0AEC0',
    disabled: '#4A5568',
  },
  
  // Colores de fondo - DARK MODE
  dark: {
    background: {
      primary: '#0A0A0A',
      secondary: '#1A1A1A',
      card: '#2A2A2A',
    },
    text: {
      primary: '#FFFFFF',
      secondary: '#A0AEC0',
      disabled: '#4A5568',
    },
  },
  
  // Colores de fondo - LIGHT MODE
  light: {
    background: {
      primary: '#FFFFFF',
      secondary: '#F7FAFC',
      card: '#EDF2F7',
    },
    text: {
      primary: '#1A202C',
      secondary: '#4A5568',
      disabled: '#A0AEC0',
    },
  },
  
  // Estados (siempre iguales)
  success: '#48BB78',
  warning: '#F6AD55',
  error: '#E53E3E',
  info: '#3182CE',
};

// Función helper para obtener tema según modo
export const getTheme = (isDark: boolean) => ({
  ...QuadrangularTheme,
  background: isDark ? QuadrangularTheme.dark.background : QuadrangularTheme.light.background,
  text: isDark ? QuadrangularTheme.dark.text : QuadrangularTheme.light.text,
});

// Mapeo de bloques a colores (Código Maestro)
export const BlockColors = {
  rapidas: QuadrangularTheme.red,     // Canciones rápidas - Rojo (Jesucristo Salvador)
  lentas: QuadrangularTheme.blue,     // Canciones lentas - Azul (Jesucristo Sanador)
  postPreaching: QuadrangularTheme.blue, // Post Predicación - Azul (Jesucristo Sanador)
  ofrenda: QuadrangularTheme.yellow,  // Ofrenda - Amarillo (Jesucristo Bautizador)
  final: QuadrangularTheme.purple,    // Final - Morado (Jesucristo Rey)
  others: QuadrangularTheme.yellow,   // Otros (camaleónico, color por defecto)
};

export const Texts = {
  // Navegación
  nav: {
    planner: 'Planificador',
    library: 'Biblioteca',
    profile: 'Perfil',
  },
  
  // Planificador
  planner: {
    title: 'Planificador de Culto',
    subtitle: 'Crea tu lista de adoración inteligente',
    createNew: 'Crear Nueva Lista',
    myPlaylists: 'Mis Listas',
  },
  
  // Configuración
  setup: {
    title: 'Configuración del culto',
    subtitle: 'Define la estructura del servicio',
    fastSongs: 'Canciones Rápidas',
    slowSongs: 'Canciones Lentas',
    offering: 'Ofrenda',
    closingSong: 'Canto Final',
    theme: 'Tema del Sermón',
    themePlaceholder: 'Ej: Espíritu Santo, Gracia, Santidad',
    keyPreference: 'Preferencia de Tonalidad',
    keyPlaceholder: 'Ej: G, C, D',
    skipKey: 'Dejar que IA armonice',
    continue: 'Continuar',
    songs: 'canciones',
  },
  
  // Bloques
  blocks: {
    rapidas: 'Canciones Rápidas',
    lentas: 'Canciones Lentas',
    postPreaching: 'Post Predicación',
    ofrenda: 'Ofrenda',
    final: 'Canto Final',
    others: 'Otros (Especial)',
  },
  
  // Sugerencias
  suggestions: {
    title: 'Sugerencias para ti',
    addSong: 'Agregar Canción',
    preview: 'Escuchar',
    basedOn: 'Basado en',
  },
  
  // Biblioteca
  library: {
    title: 'Mi Biblioteca',
    import: 'Importar desde YouTube',
    urlPlaceholder: 'Pega URL de YouTube aquí',
    empty: 'No hay canciones aún',
    emptySubtitle: 'Importa tu primera canción desde YouTube',
  },
  
  // Búsqueda
  search: {
    title: 'Buscar por Tema',
    subtitle: 'Encuentra canciones por contexto teológico',
    placeholder: 'Ej: "La santidad de Dios"',
    examples: [
      'Gracia y redención',
      'Unidad de la Iglesia',
      'Reconciliación padre-hijo',
      'Adoración',
    ],
  },
  
  // Perfil
  profile: {
    title: 'Perfil',
    about: 'Acerca de',
    features: 'Características',
    signOut: 'Cerrar Sesión',
  },
  
  // Auth
  auth: {
    signIn: 'Iniciar Sesión',
    signUp: 'Crear Cuenta',
    email: 'Correo electrónico',
    password: 'Contraseña',
    confirmPassword: 'Confirmar Contraseña',
    createAccount: 'Crear Cuenta',
    alreadyHaveAccount: '¿Ya tienes cuenta?',
    dontHaveAccount: '¿No tienes cuenta?',
    signInToContinue: 'Inicia sesión para continuar',
    joinWorshipList: 'Únete a Worship List',
  },
  
  // Común
  common: {
    loading: 'Cargando...',
    error: 'Error',
    success: 'Éxito',
    cancel: 'Cancelar',
    save: 'Guardar',
    delete: 'Eliminar',
    edit: 'Editar',
    add: 'Agregar',
    back: 'Volver',
  },
  
  // Metadatos de canción
  song: {
    bpm: 'BPM',
    key: 'Tonalidad',
    mood: 'Tempo',
    theme: 'Tema',
    artist: 'Artista',
    duration: 'Duración',
  },
};
