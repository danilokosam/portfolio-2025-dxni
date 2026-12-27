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
  },
];
