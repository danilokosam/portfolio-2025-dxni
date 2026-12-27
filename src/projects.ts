export type Project = {
  id: string;
  name: string;
  type: 'Websites' | 'Apps' | '3D & games';
  summary: string;
  stack: string[];
  architecture: string;
  detail: string;
  site?: string;
  repo?: string;
  es: Pick<Project, 'summary' | 'architecture' | 'detail'>;
};
export const projects: Project[] = [
  {
    id: 'bandas',
    name: 'Samaniego Suena',
    type: '3D & games',
    summary:
      'Explore a Colombian band competition in 3D and listen to each section of the orchestra.',
    stack: ['Astro', 'Three.js', 'Web Audio', 'TypeScript'],
    architecture:
      'Astro builds the chapter text and competition history. Each chapter defines a camera path through a Three.js scene, so the same town, musicians and parade ground can be seen from several angles.',
    detail:
      'I synthesize each instrumental section once in an offline audio context and keep the loops in memory. Visitors can mix the sections while the camera moves, without making the animation loop schedule every note.',
    repo: 'bandas-musicales-samaniego',
    site: 'https://bandas-samaniego.pages.dev/',
    es: {
      summary:
        'Explora en 3D un concurso colombiano de bandas y escucha cada sección de la orquesta.',
      architecture:
        'Astro genera el texto de los capítulos y la historia del concurso. Cada capítulo define un recorrido de cámara por una escena de Three.js, así el mismo pueblo, los músicos y la zona del desfile se ven desde varios ángulos.',
      detail:
        'Sintetizo cada sección instrumental una sola vez en un contexto de audio offline y guardo los bucles en memoria. Se pueden mezclar las secciones mientras la cámara se mueve, sin que el bucle de animación programe cada nota.',
    },
  },
  {
    id: 'it',
    name: 'Infortécnica',
    type: 'Websites',
    summary:
      'A proposed redesign for a Madrid IT company, with a technical library and an interactive server rack.',
    stack: ['Astro', 'Three.js', 'GSAP', 'Lenis', 'Tailwind CSS', 'Bun'],
    architecture:
      'Astro validates Markdown collections at build time. Route templates preserve existing WordPress URLs, and a post-build check compares the generated paths with the original site.',
    detail:
      'One configuration describes the server rack for both the illustration and the Three.js model. Capable devices load the interactive version. GSAP handles section entrances and Lenis smooths scrolling.',
    site: 'https://infortecnica-web.pages.dev/',
    es: {
      summary:
        'Propuesta de rediseño para una empresa informática de Madrid, con biblioteca técnica y un rack de servidores interactivo.',
      architecture:
        'Astro valida las colecciones de Markdown al compilar. Las plantillas de rutas conservan las URL existentes de WordPress y una comprobación posterior compara las rutas generadas con las del sitio original.',
      detail:
        'Una sola configuración describe el rack de servidores para la ilustración y para el modelo de Three.js. Los dispositivos capaces cargan la versión interactiva. GSAP anima la entrada de las secciones y Lenis suaviza el desplazamiento.',
    },
  },
  {
    id: 'vet',
    name: 'Huella',
    type: 'Websites',
    summary:
      'A veterinary landing page that helps pet owners find urgent care or book a visit via WhatsApp.',
    stack: ['Astro', 'TypeScript', 'GSAP', 'Tailwind CSS', 'Zod', 'Playwright'],
    architecture:
      'Astro generates a static page from clinic data. Reusable components share the contact details, so the appointment and emergency actions stay in sync.',
    detail:
      'Zod validates appointment details before the site creates a WhatsApp message. GSAP and ScrollTrigger load later for the animated sections. Vitest checks logic and Playwright exercises the page in a browser.',
    repo: 'veterinary-landing',
    site: 'https://veterinary-landing-xi.vercel.app/',
    es: {
      summary:
        'Landing veterinaria que ayuda a encontrar atención urgente o reservar una visita por WhatsApp.',
      architecture:
        'Astro genera una página estática a partir de los datos de la clínica. Los componentes reutilizables comparten los datos de contacto, así las acciones de cita y de urgencias siempre coinciden.',
      detail:
        'Zod valida los datos de la cita antes de crear el mensaje de WhatsApp. GSAP y ScrollTrigger se cargan después para las secciones animadas. Vitest comprueba la lógica y Playwright prueba la página en un navegador.',
    },
  },
  {
    id: 'carnaval',
    name: 'Carnaval de Samaniego',
    type: '3D & games',
    summary:
      'An independent festival guide with a virtual parade and a workshop for building carnival floats.',
    stack: ['Astro', 'Three.js', 'GSAP', 'Cloudflare Pages'],
    architecture:
      'Astro generates the program from a central TypeScript data file. Separate browser modules handle the parade, face painting and float workshop, keeping the schedule independent of the interactive scenes.',
    detail:
      'Three.js builds the floats from reusable parts. GSAP coordinates movement through the page, while the dates and event descriptions can change without editing the animation code.',
    site: 'https://carnaval-samaniego.pages.dev/',
    es: {
      summary:
        'Guía independiente del festival con un desfile virtual y un taller para construir carrozas de carnaval.',
      architecture:
        'Astro genera el programa desde un archivo central de datos en TypeScript. Módulos independientes gestionan el desfile, la pintura facial y el taller de carrozas, de modo que el calendario no depende de las escenas interactivas.',
      detail:
        'Three.js construye las carrozas con piezas reutilizables. GSAP coordina el movimiento por la página, mientras que las fechas y descripciones se pueden cambiar sin tocar el código de animación.',
    },
  },
  {
    id: 'b2b',
    name: 'B2B Wholesale',
    type: 'Apps',
    summary:
      'An ordering portal that turns customer-specific prices and daily orders into preparation lists and delivery notes.',
    stack: ['Next.js', 'TypeScript', 'Drizzle ORM', 'Supabase', 'PostgreSQL', 'Zod', 'React PDF'],
    architecture:
      'A modular monolith runs in one Next.js application. Each business module uses hexagonal architecture. Domain rules live in plain TypeScript, use cases define the interfaces they need, and adapters connect those interfaces to external services.',
    detail:
      'Server Actions pass requests to the modules. Drizzle handles PostgreSQL persistence, Supabase manages sign-in and storage, and a PDF adapter produces delivery documents. Pricing rules can be tested independently of the UI.',
    repo: 'B2B-vdani',
    site: 'https://b2b-vdani.vercel.app/',
    es: {
      summary:
        'Portal de pedidos que convierte precios por cliente y pedidos diarios en listas de preparación y albaranes.',
      architecture:
        'Un monolito modular funciona en una sola aplicación Next.js. Cada módulo de negocio usa arquitectura hexagonal: las reglas de dominio son TypeScript puro, los casos de uso definen las interfaces que necesitan y los adaptadores las conectan con servicios externos.',
      detail:
        'Las Server Actions pasan las peticiones a los módulos. Drizzle gestiona la persistencia en PostgreSQL, Supabase el acceso y el almacenamiento, y un adaptador de PDF genera los documentos de entrega. Las reglas de precios se prueban sin depender de la interfaz.',
    },
  },
  {
    id: 'medianoche',
    name: 'Medianoche en Samaniego',
    type: '3D & games',
    summary: 'A five-chapter browser horror game set in Samaniego on New Year’s Eve.',
    stack: ['Phaser', 'TypeScript', 'Vite'],
    architecture:
      'A Phaser scene coordinates exploration and encounters. TypeScript modules describe locations, story clues, creatures and sound, with a separate overlay for the interface.',
    detail:
      'The player solves riddles and collects offerings across five chapters. Touch and keyboard controls lead through the same story, keeping the game playable on phones and desktops.',
    site: 'https://medianoche-en-samaniego.pages.dev/',
    es: {
      summary:
        'Juego de terror de navegador en cinco capítulos, ambientado en Samaniego en Nochevieja.',
      architecture:
        'Una escena de Phaser coordina la exploración y los encuentros. Los módulos de TypeScript describen lugares, pistas, criaturas y sonido, con una capa aparte para la interfaz.',
      detail:
        'El jugador resuelve acertijos y reúne ofrendas a lo largo de cinco capítulos. Los controles táctiles y de teclado siguen la misma historia, así que se puede jugar en móvil y en ordenador.',
    },
  },
  {
    id: 'career',
    name: 'Career Flow',
    type: 'Apps',
    summary:
      'Track job applications, chart monthly progress and export a shortlist to a spreadsheet.',
    stack: ['Next.js', 'TypeScript', 'Supabase', 'Clerk', 'TanStack Query', 'Recharts', 'Zod'],
    architecture:
      'Clerk handles email and social sign-in. The Next.js dashboard uses TanStack Query for server data, Supabase for persistence and Zod to validate application records.',
    detail:
      'Recharts turns records into monthly trends. Search, filters and CSV or Excel export support a second workflow for people who review applications outside the dashboard.',
    repo: 'career-flow',
    site: 'https://careerflow.lol/',
    es: {
      summary:
        'Sigue tus candidaturas, visualiza el progreso mensual y exporta una selección a una hoja de cálculo.',
      architecture:
        'Clerk gestiona el acceso con correo y redes sociales. El panel de Next.js usa TanStack Query para los datos del servidor, Supabase para guardarlos y Zod para validar las candidaturas.',
      detail:
        'Recharts convierte los registros en tendencias mensuales. La búsqueda, los filtros y la exportación a CSV o Excel facilitan revisar las candidaturas fuera del panel.',
    },
  },
  {
    id: 'chat',
    name: 'Real-Time Chat',
    type: 'Apps',
    summary: 'Instant messaging with authenticated conversations and customizable profiles.',
    stack: ['React', 'Node.js', 'Socket.IO', 'MongoDB', 'Express', 'Zustand', 'Cloudinary'],
    architecture:
      'A React client uses Zustand to share conversation state. The Node.js and Express backend handles JWT authentication and persistence in MongoDB.',
    detail:
      'Socket.IO delivers live updates to connected clients. Cloudinary hosts profile images so the messaging service can work with image URLs.',
    repo: 'chat-app',
    site: 'https://chat-app-ten-livid-46.vercel.app',
    es: {
      summary: 'Mensajería instantánea con conversaciones autenticadas y perfiles personalizables.',
      architecture:
        'Un cliente React usa Zustand para compartir el estado de las conversaciones. El backend de Node.js y Express gestiona la autenticación JWT y la persistencia en MongoDB.',
      detail:
        'Socket.IO envía las actualizaciones en directo a los clientes conectados. Cloudinary aloja las imágenes de perfil, así el servicio de mensajería solo trabaja con sus URL.',
    },
  },
];
