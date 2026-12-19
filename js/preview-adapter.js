// ==========================================================================
// OZMO INNOVATIONS — PRE-SUPABASE LOCAL PERSISTENCE ADAPTER
// Active ONLY when js/env.js has not yet been configured with SUPABASE_URL.
// Persists session + portfolio changes + quotations in localStorage so
// refreshes and navigation work seamlessly; bypassed once Supabase is connected.
// ==========================================================================

const PREVIEW_USER_KEY = 'ozmo_preview_user_id';
const PREVIEW_DB_KEY = 'ozmo_preview_db_v4';
const SESSION_PREF_KEY = 'ozmo_auth_session_only';

function readStoredUserId() {
  if (window.sessionStorage.getItem(SESSION_PREF_KEY) === '1') {
    return window.sessionStorage.getItem(PREVIEW_USER_KEY);
  }
  return window.localStorage.getItem(PREVIEW_USER_KEY) || window.sessionStorage.getItem(PREVIEW_USER_KEY);
}

function writeStoredUserId(userId) {
  if (!userId) {
    window.localStorage.removeItem(PREVIEW_USER_KEY);
    window.sessionStorage.removeItem(PREVIEW_USER_KEY);
    return;
  }
  if (window.sessionStorage.getItem(SESSION_PREF_KEY) === '1') {
    window.sessionStorage.setItem(PREVIEW_USER_KEY, userId);
    window.localStorage.removeItem(PREVIEW_USER_KEY);
  } else {
    window.localStorage.setItem(PREVIEW_USER_KEY, userId);
    window.sessionStorage.removeItem(PREVIEW_USER_KEY);
  }
}

const nowIso = () => new Date().toISOString();

const previewCredentials = new Map([
  ['admin@ozmoinnovations.com', 'Dual@1983'],
  ['rajendra@ozmoinnovations.com', 'Rajendra@2026'],
]);

function createSeedDb() {
  return {
    profiles: [
      {
        id: 'preview-admin-1',
        full_name: 'OZMO Admin',
        email: 'admin@ozmoinnovations.com',
        role: 'admin',
        is_active: true,
        last_login_at: nowIso(),
        created_at: '2026-01-10T09:00:00Z',
      },
      {
        id: 'preview-staff-rajendra',
        full_name: 'RAJENDRA',
        email: 'rajendra@ozmoinnovations.com',
        role: 'staff',
        is_active: true,
        last_login_at: nowIso(),
        created_at: '2026-02-14T10:30:00Z',
      },
    ],
    projects: [
      {
        id: 'proj-vela-boutique',
        title: 'VELA Boutique',
        slug: 'vela-boutique',
        client_name: 'VELA Boutique',
        short_description: 'Luxury fashion & resortwear boutique storefront with curated collections and lookbook UX.',
        full_description: 'VELA Boutique is an editorial luxury fashion storefront built by OZMO Innovations, featuring refined serif typography, collection browsing, wishlist, and shopping bag workflows.',
        category: 'Boutique & Fashion',
        status: 'completed',
        thumbnail_path: 'assets/images/sites/vela-boutique.jpg',
        logo_path: null,
        technologies: ['HTML5', 'CSS3', 'JavaScript', 'E-commerce'],
        completion_date: '2026-10-15',
        website_demo_url: 'https://demo-vela-boutique-z88d.vercel.app',
        app_store_url: null,
        play_store_url: null,
        video_demo_url: null,
        is_featured: true,
        is_published: true,
        display_order: 1,
        view_count: 54,
        created_at: '2026-10-18T10:00:00Z',
        updated_at: '2026-12-12T10:00:00Z',
      },
      {
        id: 'proj-noolu-boutique',
        title: 'Noolu Boutique',
        slug: 'noolu-boutique',
        client_name: 'Noolu Ethnic Luxury',
        short_description: 'Ethnic luxury boutique e-commerce website featuring sarees, lehengas, kurtas, and festive edits.',
        full_description: 'Noolu Boutique showcases Silk Mark certified handloom weaves, royal zardozi couture, wishlist & cart flows, and pan-India COD/shipping storefronts.',
        category: 'Boutique & Fashion',
        status: 'completed',
        thumbnail_path: 'assets/images/sites/noolu-boutique.jpg',
        logo_path: null,
        technologies: ['Web Storefront', 'E-commerce', 'Vercel', 'Responsive UI'],
        completion_date: '2026-11-28',
        website_demo_url: 'https://noolu-boutique-web.vercel.app',
        app_store_url: null,
        play_store_url: null,
        video_demo_url: null,
        is_featured: true,
        is_published: true,
        display_order: 2,
        view_count: 49,
        created_at: '2026-11-29T10:00:00Z',
        updated_at: '2026-12-16T10:00:00Z',
      },
      {
        id: 'proj-prime-go-drive',
        title: 'Prime Go Drive',
        slug: 'prime-go-drive',
        client_name: 'Prime Go Mobility',
        short_description: 'Luxury & executive car rental portal across Kerala with live fleet tariff & instant WhatsApp booking.',
        full_description: 'Prime Go Drive delivers an executive car rental booking experience across 14 districts in Kerala, showcasing chauffeur-driven & self-drive tariffs, pick-up hub search, and instant WhatsApp reservations.',
        category: 'Website Development',
        status: 'completed',
        thumbnail_path: 'assets/images/sites/prime-go-drive.jpg',
        logo_path: null,
        technologies: ['React', 'Tailwind CSS', 'WhatsApp Booking', 'SEO'],
        completion_date: '2026-09-20',
        website_demo_url: 'https://www.primegodrive.com',
        app_store_url: null,
        play_store_url: null,
        video_demo_url: null,
        is_featured: true,
        is_published: true,
        display_order: 3,
        view_count: 61,
        created_at: '2026-09-22T10:00:00Z',
        updated_at: '2026-12-14T10:00:00Z',
      },
      {
        id: 'proj-kl16-garage',
        title: 'KL16 Garage',
        slug: 'kl16-garage',
        client_name: 'KL16 Garage & Infinity Detailing',
        short_description: 'Premium car & bike detailing studio website with ceramic protection showcase and appointment booking.',
        full_description: 'Built for KL16 Garage & Infinity Detailing Studio to highlight luxury vehicle care, ceramic coating packages, service gallery, and instant appointment scheduling.',
        category: 'Website Development',
        status: 'completed',
        thumbnail_path: 'assets/images/sites/kl16-garage.jpg',
        logo_path: null,
        technologies: ['HTML5', 'CSS3', 'JavaScript', 'Booking UI'],
        completion_date: '2026-08-12',
        website_demo_url: 'https://www.kl16garage.com',
        app_store_url: null,
        play_store_url: null,
        video_demo_url: null,
        is_featured: true,
        is_published: true,
        display_order: 4,
        view_count: 47,
        created_at: '2026-08-15T10:00:00Z',
        updated_at: '2026-12-10T10:00:00Z',
      },
      {
        id: 'proj-dental-clinic',
        title: 'City Dental Clinic',
        slug: 'city-dental-clinic',
        client_name: 'City Dental Clinic, Trivandrum',
        short_description: 'Calm, patient-first dental clinic website with treatment explorer, doctor profiles, and consultation booking.',
        full_description: 'Editorial healthcare experience built for City Dental Clinic featuring serene clinical aesthetics, treatment guides, doctor credentials, and live appointment availability.',
        category: 'Hospital & Healthcare',
        status: 'completed',
        thumbnail_path: 'assets/images/sites/dental-clinic.jpg',
        logo_path: null,
        technologies: ['Web Design', 'JavaScript', 'Appointment Flow', 'Vercel'],
        completion_date: '2026-11-04',
        website_demo_url: 'https://dental-clinic-demo-weld-two.vercel.app',
        app_store_url: null,
        play_store_url: null,
        video_demo_url: null,
        is_featured: true,
        is_published: true,
        display_order: 5,
        view_count: 43,
        created_at: '2026-11-06T10:00:00Z',
        updated_at: '2026-12-13T10:00:00Z',
      },
      {
        id: 'proj-pluto-gaming',
        title: 'Plutoz Gaming',
        slug: 'plutoz-gaming',
        client_name: 'Plutoz Gaming Arena',
        short_description: 'Interactive 3D tactical combat & gaming showcase website powered by OZMO Innovations.',
        full_description: 'Plutoz Gaming delivers a bold interactive arena experience featuring realm previews, lore sections, trailer showcase, and squad progression UI.',
        category: 'Website Development',
        status: 'completed',
        thumbnail_path: 'assets/images/sites/pluto-gaming.jpg',
        logo_path: null,
        technologies: ['WebGL', 'JavaScript', 'Interactive Motion', 'Vercel'],
        completion_date: '2026-11-18',
        website_demo_url: 'https://pluto-gaming-website.vercel.app',
        app_store_url: null,
        play_store_url: null,
        video_demo_url: null,
        is_featured: true,
        is_published: true,
        display_order: 6,
        view_count: 52,
        created_at: '2026-11-20T10:00:00Z',
        updated_at: '2026-12-15T10:00:00Z',
      },
      {
        id: 'proj-ozmo-elevate',
        title: 'OZMO Elevate Academy',
        slug: 'ozmo-elevate-academy',
        client_name: 'OZMO Elevate',
        short_description: 'IT & Tech Education academy platform showcasing academies, mentors, impact, and cohort admissions.',
        full_description: 'OZMO Elevate Academy presents Kerala’s premier IT, design, and AI engineering tracks with mentor highlights, cohort application workflows, and student outcomes.',
        category: 'School & Education',
        status: 'completed',
        thumbnail_path: 'assets/images/sites/ozmo-elevate.jpg',
        logo_path: null,
        technologies: ['Web Platform', 'Lead Capture', 'WhatsApp Integration'],
        completion_date: '2026-09-10',
        website_demo_url: 'https://www.ozmoelevate.com',
        app_store_url: null,
        play_store_url: null,
        video_demo_url: null,
        is_featured: true,
        is_published: true,
        display_order: 7,
        view_count: 58,
        created_at: '2026-09-12T10:00:00Z',
        updated_at: '2026-12-14T10:00:00Z',
      },
      {
        id: 'proj-emey-chat',
        title: 'Emey Chat',
        slug: 'emey-chat-project',
        client_name: 'OZMO Innovations',
        short_description: 'AI-powered WhatsApp & omnichannel customer message automation platform.',
        full_description: 'EMEY CHAT automates WhatsApp conversations, instant AI replies, consultation booking, and lead qualification with sub-second latency and QR linking.',
        category: 'AI Automation',
        status: 'ongoing',
        thumbnail_path: 'assets/images/sites/emey-chat.jpg',
        logo_path: null,
        technologies: ['AI Agents', 'WhatsApp API', 'Firebase', 'Automation'],
        completion_date: null,
        website_demo_url: 'https://emeychat.firebaseapp.com',
        app_store_url: null,
        play_store_url: null,
        video_demo_url: null,
        is_featured: true,
        is_published: true,
        display_order: 8,
        view_count: 66,
        created_at: '2026-11-01T10:00:00Z',
        updated_at: '2026-12-16T10:00:00Z',
      },
      {
        id: 'proj-book-rent',
        title: 'PageRent Book Rental',
        slug: 'pagerent-book-rental',
        client_name: 'PageRent Library',
        short_description: 'Physical book rental web application with curated library browsing, plans, and doorstep pickup.',
        full_description: 'PageRent is a curated physical book rental web platform supporting multilingual EN/ML browsing, weekly & monthly reading plans, UV-sanitized catalog tracking, and doorstep pickup scheduling.',
        category: 'Web Application',
        status: 'completed',
        thumbnail_path: 'assets/images/sites/book-rent.jpg',
        logo_path: null,
        technologies: ['Web Application', 'Supabase', 'Subscription Plans', 'Vercel'],
        completion_date: '2026-12-01',
        website_demo_url: 'https://book-rental-demo-web.vercel.app',
        app_store_url: null,
        play_store_url: null,
        video_demo_url: null,
        is_featured: true,
        is_published: true,
        display_order: 9,
        view_count: 45,
        created_at: '2026-12-02T10:00:00Z',
        updated_at: '2026-12-16T10:00:00Z',
      },
      {
        id: 'proj-nbi',
        title: 'NBI — Notice Board India',
        slug: 'nbi',
        client_name: 'Notice Board India',
        short_description: 'School & institution communication platform connecting admins, teachers, parents, and students.',
        full_description: 'Notice Board India (NBI) delivers dedicated Institution, Teacher/Staff, and Parent/Student portals to manage announcements, classes, progress tracking, and campus updates.',
        category: 'School & Education',
        status: 'ongoing',
        thumbnail_path: 'assets/images/sites/notice-board-india.jpg',
        logo_path: null,
        technologies: ['Firebase', 'Web Application', 'Role Portals', 'Realtime'],
        completion_date: null,
        website_demo_url: 'https://notice-board-india.firebaseapp.com',
        app_store_url: null,
        play_store_url: null,
        video_demo_url: null,
        is_featured: true,
        is_published: true,
        display_order: 10,
        view_count: 39,
        created_at: '2026-10-12T10:00:00Z',
        updated_at: '2026-12-17T10:00:00Z',
      },
      {
        id: 'proj-toyday',
        title: 'ToyDay Toys Store',
        slug: 'toyday-toys-store',
        client_name: 'ToyDay',
        short_description: 'Heirloom toys & Montessori e-commerce store with Gift Finder, collections, wishlist, and cart.',
        full_description: 'ToyDay is a vibrant online toy store crafted for beechwood classics, organic cotton plushies, and Montessori playsets, featuring a smart Gift Finder and fast checkout.',
        category: 'Toys & Retail',
        status: 'completed',
        thumbnail_path: 'assets/images/sites/toyday-toys.jpg',
        logo_path: null,
        technologies: ['E-commerce', 'Gift Finder', 'Vercel', 'Responsive UI'],
        completion_date: '2026-12-08',
        website_demo_url: 'https://toyday-web.vercel.app',
        app_store_url: null,
        play_store_url: null,
        video_demo_url: null,
        is_featured: true,
        is_published: true,
        display_order: 11,
        view_count: 41,
        created_at: '2026-12-09T10:00:00Z',
        updated_at: '2026-12-17T10:00:00Z',
      },
      {
        id: 'proj-raigon-arts',
        title: 'Raigon Arts',
        slug: 'raigon-arts',
        client_name: 'Raigon Art Gallery & Frames',
        short_description: 'Curated wall art, teak & polyresin framing collections, and instant WhatsApp art ordering platform.',
        full_description: 'Raigon Arts presents custom framing categories including solid teak, pine, MDF collage frames, acrylic & clear glass artworks with direct WhatsApp order inquiries.',
        category: 'Website Development',
        status: 'completed',
        thumbnail_path: 'assets/images/sites/raigon-arts.jpg',
        logo_path: null,
        technologies: ['E-commerce', 'HTML5', 'CSS3', 'WhatsApp Connect'],
        completion_date: '2026-12-10',
        website_demo_url: 'https://raigonart.com',
        app_store_url: null,
        play_store_url: null,
        video_demo_url: null,
        is_featured: true,
        is_published: true,
        display_order: 12,
        view_count: 44,
        created_at: '2026-12-11T10:00:00Z',
        updated_at: '2026-12-18T10:00:00Z',
      },
      {
        id: 'proj-irani-restaurant',
        title: 'Irani Restaurant',
        slug: 'irani-restaurant',
        client_name: 'Irani Shangumugham',
        short_description: 'Coastal Arabian dining website featuring interactive menu, table reservation, and culinary gallery.',
        full_description: 'Built for Irani Shangumugham in Thiruvananthapuram to showcase signature Arabian Mandi, coastal dining ambience, interactive menu browsing, and online table reservations.',
        category: 'Restaurant & Food',
        status: 'completed',
        thumbnail_path: 'assets/images/sites/restaurant-web.jpg',
        logo_path: null,
        technologies: ['Web Design', 'JavaScript', 'Table Booking', 'Vercel'],
        completion_date: '2026-12-12',
        website_demo_url: 'https://restaurant-web-three-rho.vercel.app',
        app_store_url: null,
        play_store_url: null,
        video_demo_url: null,
        is_featured: true,
        is_published: true,
        display_order: 13,
        view_count: 46,
        created_at: '2026-12-12T10:00:00Z',
        updated_at: '2026-12-19T10:00:00Z',
      },
      {
        id: 'proj-cutting-bro-salon',
        title: 'Cutting Bro Unisex Salon',
        slug: 'cutting-bro-salon',
        client_name: 'Cutting Bro Studio, Kowdiar',
        short_description: 'Modern unisex salon & grooming website with seasonal offers, service menu, stylists, and slot booking.',
        full_description: 'Architectural unisex grooming experience featuring precision service pricing, seasonal offer showcases, stylist directory, and instant time-slot booking.',
        category: 'Salon & Wellness',
        status: 'completed',
        thumbnail_path: 'assets/images/sites/unisex-salon.jpg',
        logo_path: null,
        technologies: ['Web Application', 'Slot Booking', 'Vercel', 'Responsive UI'],
        completion_date: '2026-12-14',
        website_demo_url: 'https://salon-web-ecru-alpha.vercel.app',
        app_store_url: null,
        play_store_url: null,
        video_demo_url: null,
        is_featured: true,
        is_published: true,
        display_order: 14,
        view_count: 40,
        created_at: '2026-12-14T10:00:00Z',
        updated_at: '2026-12-19T10:00:00Z',
      },
      {
        id: 'proj-vyron-gym',
        title: 'Vyron Fitness Gym',
        slug: 'vyron-gym',
        client_name: 'Vyron Fitness Performance Club',
        short_description: 'High-impact fitness club website showcasing training programs, coaches, activities, and memberships.',
        full_description: 'Vyron Fitness Performance Club website built for strength, conditioning, and turf coaching programs with trainer profiles and club membership enrollment.',
        category: 'Gym & Fitness',
        status: 'completed',
        thumbnail_path: 'assets/images/sites/vyron-gym.jpg',
        logo_path: null,
        technologies: ['Web Design', 'Membership Lead Flow', 'Vercel', 'Motion UI'],
        completion_date: '2026-12-15',
        website_demo_url: 'https://vyron-gym-alpha.vercel.app',
        app_store_url: null,
        play_store_url: null,
        video_demo_url: null,
        is_featured: true,
        is_published: true,
        display_order: 15,
        view_count: 42,
        created_at: '2026-12-15T10:00:00Z',
        updated_at: '2026-12-19T10:00:00Z',
      },
      {
        id: 'proj-ama-garage',
        title: 'AMA Garage',
        slug: 'ama-garage',
        client_name: 'AMA Automotive Services',
        short_description: 'End-to-end mobile service booking, job-card tracking, and workshop operations platform.',
        full_description: 'AMA Garage is a mobile-first automotive service management application engineered by OZMO Innovations. Customers schedule vehicle servicing and track live repair stages.',
        category: 'Mobile Application',
        status: 'completed',
        thumbnail_path: 'assets/images/garage-mobile.svg',
        logo_path: null,
        technologies: ['Flutter', 'Supabase', 'PostgreSQL', 'Push Notifications'],
        completion_date: '2026-06-15',
        website_demo_url: null,
        app_store_url: null,
        play_store_url: null,
        video_demo_url: null,
        is_featured: false,
        is_published: true,
        display_order: 16,
        view_count: 37,
        created_at: '2026-06-20T10:00:00Z',
        updated_at: '2026-11-10T10:00:00Z',
      },
      {
        id: 'proj-apex-builders',
        title: 'Apex Builders & Site Tracker',
        slug: 'apex-builders-tracker',
        client_name: 'Apex Urban Developers',
        short_description: 'Construction progress tracker, unit inventory showcase, and buyer site-visit app.',
        full_description: 'Built for property developers and builders to track floor-by-floor milestones, daily material logs, and real-time unit availability.',
        category: 'Builders & Real Estate',
        status: 'completed',
        thumbnail_path: 'assets/images/builders-realestate.jpg',
        logo_path: null,
        technologies: ['Web App', 'Flutter', 'Supabase', 'Storage'],
        completion_date: '2026-11-05',
        website_demo_url: null,
        app_store_url: null,
        play_store_url: null,
        video_demo_url: null,
        is_featured: false,
        is_published: true,
        display_order: 17,
        view_count: 34,
        created_at: '2026-11-06T10:00:00Z',
        updated_at: '2026-12-11T10:00:00Z',
      },
      {
        id: 'proj-meenkari',
        title: 'Meenkari',
        slug: 'meenkari',
        client_name: 'Meenkari Fresh',
        short_description: 'On-demand fresh seafood commerce mobile application with live order tracking.',
        full_description: 'Mobile commerce and hyperlocal delivery platform connecting coastal catch directly with household orders.',
        category: 'Mobile Application',
        status: 'ongoing',
        thumbnail_path: 'assets/images/restaurant-food.svg',
        logo_path: null,
        technologies: ['Flutter', 'Supabase', 'Payment Gateway'],
        completion_date: null,
        website_demo_url: null,
        app_store_url: null,
        play_store_url: null,
        video_demo_url: null,
        is_featured: false,
        is_published: true,
        display_order: 18,
        view_count: 21,
        created_at: '2026-10-28T10:00:00Z',
        updated_at: '2026-12-04T10:00:00Z',
      },
      {
        id: 'proj-sync',
        title: 'Sync',
        slug: 'sync',
        client_name: 'Internal / Enterprise',
        short_description: 'Custom staff attendance, task coordination, and workforce management software.',
        full_description: 'Sync streamlines team check-ins, leave approvals, shift scheduling, and productivity reporting.',
        category: 'Custom Software',
        status: 'ongoing',
        thumbnail_path: 'assets/images/web-agency-saas.svg',
        logo_path: null,
        technologies: ['PostgreSQL', 'Supabase', 'Webhooks', 'JavaScript'],
        completion_date: null,
        website_demo_url: null,
        app_store_url: null,
        play_store_url: null,
        video_demo_url: null,
        is_featured: false,
        is_published: true,
        display_order: 19,
        view_count: 14,
        created_at: '2026-11-15T10:00:00Z',
        updated_at: '2026-12-08T10:00:00Z',
      },
    ],
    project_images: [
      { id: 'img-vela-1', project_id: 'proj-vela-boutique', storage_path: 'assets/images/sites/vela-boutique.jpg', caption: 'VELA Boutique — Editorial Storefront', display_order: 0 },
      { id: 'img-noolu-1', project_id: 'proj-noolu-boutique', storage_path: 'assets/images/sites/noolu-boutique.jpg', caption: 'Noolu Boutique — Ethnic Luxury', display_order: 0 },
      { id: 'img-prime-1', project_id: 'proj-prime-go-drive', storage_path: 'assets/images/sites/prime-go-drive.jpg', caption: 'Prime Go Drive — Kerala Car Rental', display_order: 0 },
      { id: 'img-kl16-1', project_id: 'proj-kl16-garage', storage_path: 'assets/images/sites/kl16-garage.jpg', caption: 'KL16 Garage — Detailing Studio', display_order: 0 },
      { id: 'img-dental-1', project_id: 'proj-dental-clinic', storage_path: 'assets/images/sites/dental-clinic.jpg', caption: 'City Dental Clinic', display_order: 0 },
      { id: 'img-pluto-1', project_id: 'proj-pluto-gaming', storage_path: 'assets/images/sites/pluto-gaming.jpg', caption: 'Plutoz Gaming Arena', display_order: 0 },
      { id: 'img-elevate-1', project_id: 'proj-ozmo-elevate', storage_path: 'assets/images/sites/ozmo-elevate.jpg', caption: 'OZMO Elevate Academy', display_order: 0 },
      { id: 'img-emey-1', project_id: 'proj-emey-chat', storage_path: 'assets/images/sites/emey-chat.jpg', caption: 'EMEY CHAT AI Automation', display_order: 0 },
      { id: 'img-book-1', project_id: 'proj-book-rent', storage_path: 'assets/images/sites/book-rent.jpg', caption: 'PageRent Book Rental', display_order: 0 },
      { id: 'img-nbi-1', project_id: 'proj-nbi', storage_path: 'assets/images/sites/notice-board-india.jpg', caption: 'Notice Board India', display_order: 0 },
      { id: 'img-toyday-1', project_id: 'proj-toyday', storage_path: 'assets/images/sites/toyday-toys.jpg', caption: 'ToyDay Toys Store', display_order: 0 },
      { id: 'img-raigon-1', project_id: 'proj-raigon-arts', storage_path: 'assets/images/sites/raigon-arts.jpg', caption: 'Raigon Arts Framing & Gallery', display_order: 0 },
      { id: 'img-irani-1', project_id: 'proj-irani-restaurant', storage_path: 'assets/images/sites/restaurant-web.jpg', caption: 'Irani Restaurant Dining', display_order: 0 },
      { id: 'img-salon-1', project_id: 'proj-cutting-bro-salon', storage_path: 'assets/images/sites/unisex-salon.jpg', caption: 'Cutting Bro Unisex Salon', display_order: 0 },
      { id: 'img-vyron-1', project_id: 'proj-vyron-gym', storage_path: 'assets/images/sites/vyron-gym.jpg', caption: 'Vyron Fitness Gym', display_order: 0 },
    ],
    project_links: [
      { id: 'lnk-1', project_id: 'proj-vela-boutique', label: 'Collection Pages Route', url: 'https://demo-vela-boutique-z88d.vercel.app/pages', link_type: 'website', display_order: 0 },
    ],
    services: [
      {
        id: 'srv-1',
        name: 'Website Development',
        slug: 'website-development',
        icon: 'globe',
        short_description: 'High-performance corporate and marketing websites engineered for conversion and brand authority.',
        detailed_description: 'Custom responsive websites built with clean architecture, technical SEO foundations, fast asset delivery, and modular content management.',
        benefits: ['Responsive across all devices', 'Technical SEO & fast page loads', 'Tailored brand visual system'],
        technologies: ['HTML5', 'CSS3', 'JavaScript', 'Supabase'],
        is_featured: true,
        is_published: true,
        display_order: 1,
      },
      {
        id: 'srv-2',
        name: 'Web Application Development',
        slug: 'web-application-development',
        icon: 'layout-dashboard',
        short_description: 'Full-stack SaaS portals, internal operations dashboards, and custom enterprise web platforms.',
        detailed_description: 'Scalable web applications featuring role-based access control, real-time data synchronization, and responsive workflows.',
        benefits: ['Role-based security & RLS', 'Scalable cloud backend', 'Maintainable architecture'],
        technologies: ['TypeScript', 'PostgreSQL', 'Supabase', 'REST APIs'],
        is_featured: true,
        is_published: true,
        display_order: 2,
      },
      {
        id: 'srv-3',
        name: 'Mobile App Development',
        slug: 'mobile-app-development',
        icon: 'smartphone',
        short_description: 'Native and cross-platform Android and iOS mobile applications built for everyday reliability.',
        detailed_description: 'End-to-end mobile engineering covering UX architecture, push notifications, and App Store / Play Store release support.',
        benefits: ['Android & iOS support', 'Smooth native interactions', 'Store deployment readiness'],
        technologies: ['Flutter', 'Swift', 'Kotlin', 'Supabase'],
        is_featured: true,
        is_published: true,
        display_order: 3,
      },
      {
        id: 'srv-4',
        name: 'Shopify Development',
        slug: 'shopify-development',
        icon: 'shopping-bag',
        short_description: 'Custom Shopify storefronts, theme engineering, and high-converting commerce experiences.',
        detailed_description: 'Tailored Shopify builds including bespoke Liquid sections, app integrations, and catalog structuring.',
        benefits: ['Custom storefront UI', 'Conversion-focused checkout', 'Inventory integrations'],
        technologies: ['Shopify', 'Liquid', 'JavaScript'],
        is_featured: false,
        is_published: true,
        display_order: 4,
      },
      {
        id: 'srv-5',
        name: 'E-commerce Development',
        slug: 'ecommerce-development',
        icon: 'store',
        short_description: 'End-to-end online commerce platforms with custom catalog, payment, and order workflows.',
        detailed_description: 'Full-featured e-commerce architectures supporting multi-category catalogs and secure payment gateways.',
        benefits: ['Secure payment integration', 'Order workflows', 'Mobile-first shopping UX'],
        technologies: ['Shopify', 'Stripe', 'PostgreSQL'],
        is_featured: false,
        is_published: true,
        display_order: 5,
      },
      {
        id: 'srv-6',
        name: 'Digital Marketing',
        slug: 'digital-marketing',
        icon: 'megaphone',
        short_description: 'Full-funnel digital growth strategy, brand positioning, and measurable acquisition campaigns.',
        detailed_description: 'Integrated digital campaigns uniting creative storytelling, landing page alignment, and analytics tracking.',
        benefits: ['Targeted acquisition', 'Funnel alignment', 'Transparent reporting'],
        technologies: ['Meta Business Suite', 'Google Analytics'],
        is_featured: false,
        is_published: true,
        display_order: 6,
      },
      {
        id: 'srv-7',
        name: 'Meta Ads Management',
        slug: 'meta-ads-management',
        icon: 'target',
        short_description: 'Performance-driven Facebook and Instagram advertising managed for lead generation and ROAS.',
        detailed_description: 'Structured Meta ad account management including creative testing, pixel/CAPI tracking, and retargeting sequences.',
        benefits: ['Conversion API tracking', 'Creative testing', 'Lead funnel optimization'],
        technologies: ['Meta Ads Manager', 'Meta CAPI'],
        is_featured: false,
        is_published: true,
        display_order: 7,
      },
      {
        id: 'srv-8',
        name: 'AI Automation',
        slug: 'ai-automation',
        icon: 'workflow',
        short_description: 'Intelligent workflow automation connecting CRMs, messaging channels, and internal operations.',
        detailed_description: 'Custom AI automation pipelines reducing repetitive manual work across lead qualification and support routing.',
        benefits: ['Reduced manual ops', '24/7 automated workflows', 'Tool integrations'],
        technologies: ['OpenAI', 'Webhooks', 'Edge Functions'],
        is_featured: true,
        is_published: true,
        display_order: 8,
      },
      {
        id: 'srv-9',
        name: 'AI Chatbot Development',
        slug: 'ai-chatbot-development',
        icon: 'bot',
        short_description: 'Context-aware conversational assistants for customer support, booking, and lead capture.',
        detailed_description: 'Domain-trained AI chatbots deployed across web and messaging channels with human sales handoff.',
        benefits: ['Instant responses', 'Lead qualification', 'Human handoff'],
        technologies: ['LLMs', 'WhatsApp Cloud API', 'PostgreSQL'],
        is_featured: true,
        is_published: true,
        display_order: 9,
      },
      {
        id: 'srv-10',
        name: 'Custom Software Development',
        slug: 'custom-software-development',
        icon: 'cpu',
        short_description: 'Bespoke internal tools, workforce management software, and tailored business platforms.',
        detailed_description: 'Purpose-built software systems designed around unique operational requirements and multi-team workflows.',
        benefits: ['Tailored workflows', 'Full data ownership', 'Built to scale'],
        technologies: ['PostgreSQL', 'Supabase', 'APIs'],
        is_featured: false,
        is_published: true,
        display_order: 10,
      },
    ],
    service_projects: [
      { id: 'sp-1', service_id: 'srv-1', project_id: 'proj-prime-go-drive' },
      { id: 'sp-2', service_id: 'srv-1', project_id: 'proj-kl16-garage' },
      { id: 'sp-3', service_id: 'srv-1', project_id: 'proj-pluto-gaming' },
      { id: 'sp-4', service_id: 'srv-1', project_id: 'proj-ozmo-elevate' },
      { id: 'sp-5', service_id: 'srv-1', project_id: 'proj-dental-clinic' },
      { id: 'sp-6', service_id: 'srv-1', project_id: 'proj-raigon-arts' },
      { id: 'sp-7', service_id: 'srv-1', project_id: 'proj-irani-restaurant' },
      { id: 'sp-8', service_id: 'srv-1', project_id: 'proj-cutting-bro-salon' },
      { id: 'sp-9', service_id: 'srv-1', project_id: 'proj-vyron-gym' },
      { id: 'sp-10', service_id: 'srv-2', project_id: 'proj-book-rent' },
      { id: 'sp-11', service_id: 'srv-2', project_id: 'proj-nbi' },
      { id: 'sp-12', service_id: 'srv-3', project_id: 'proj-ama-garage' },
      { id: 'sp-13', service_id: 'srv-3', project_id: 'proj-meenkari' },
      { id: 'sp-14', service_id: 'srv-5', project_id: 'proj-vela-boutique' },
      { id: 'sp-15', service_id: 'srv-5', project_id: 'proj-noolu-boutique' },
      { id: 'sp-16', service_id: 'srv-5', project_id: 'proj-toyday' },
      { id: 'sp-17', service_id: 'srv-8', project_id: 'proj-emey-chat' },
      { id: 'sp-18', service_id: 'srv-9', project_id: 'proj-emey-chat' },
      { id: 'sp-19', service_id: 'srv-10', project_id: 'proj-sync' },
      { id: 'sp-20', service_id: 'srv-10', project_id: 'proj-apex-builders' },
    ],
    products: [
      {
        id: 'prod-emey-chat',
        name: 'EMEY CHAT',
        slug: 'emey-chat',
        tagline: 'AI-powered omnichannel customer communication and automation platform.',
        description: 'EMEY CHAT is an AI-powered omnichannel customer communication and automation platform built by OZMO Innovations to unify WhatsApp & web conversations, automate instant AI responses, and streamline sales and support workflows.',
        logo_path: null,
        features: [
          'Official WhatsApp & Omnichannel unified inbox',
          'Sub-800ms AI-powered automated replies and routing',
          '30s QR linking & Meta Verified workflow support',
          'Lead qualification, consultation booking & portfolio sharing',
          'Real-time conversation visibility & analytics',
        ],
        website_url: 'https://emeychat.firebaseapp.com',
        demo_url: 'https://emeychat.firebaseapp.com',
        video_url: null,
        pricing_info: 'Starter, Growth & Enterprise SaaS Tiers',
        status: 'active',
        is_published: true,
        display_order: 1,
        created_at: '2026-09-01T10:00:00Z',
      },
    ],
    product_images: [
      {
        id: 'pimg-1',
        product_id: 'prod-emey-chat',
        storage_path: 'assets/images/sites/emey-chat.jpg',
        caption: 'EMEY CHAT — Live Platform Showcase',
        display_order: 0,
      },
    ],
    quotations: [
      {
        id: 'qt-sample-1',
        quote_number: 'QT-2026-101',
        client_name: 'Noolu Couture Team',
        client_company: 'Noolu Ethnic Luxury',
        client_email: 'client@example.com',
        client_phone: '+91 98000 00000',
        project_type: 'Website Development',
        project_title: 'Custom Boutique E-Commerce Storefront',
        currency: 'INR',
        tax_percent: 18,
        discount_percent: 0,
        timeline: '4 – 5 Weeks',
        payment_terms: '50% Advance · 30% Design & Staging Approval · 20% Launch',
        notes: 'Includes responsive mobile & desktop UI, catalog management, WhatsApp order integration, and 30 days post-launch support.',
        items: [
          { title: 'UI/UX Design & Brand Layout', description: 'Custom editorial design system across desktop & mobile', qty: 1, unit_price: 15000 },
          { title: 'Storefront Engineering & Catalog', description: 'Product filters, lookbook collections, cart & checkout flow', qty: 1, unit_price: 30000 },
          { title: 'Deployment, SEO & Training', description: 'Domain SSL setup, technical SEO, and admin walkthrough', qty: 1, unit_price: 5000 },
        ],
        subtotal: 50000,
        total: 59000,
        status: 'sent',
        created_by: 'preview-staff-rajendra',
        created_at: new Date(Date.now() - 86400000).toISOString(),
        updated_at: new Date(Date.now() - 86400000).toISOString(),
      },
    ],
    staff_activity: [
      {
        id: 'act-1',
        user_id: 'preview-staff-rajendra',
        activity_type: 'project_presented',
        project_id: 'proj-raigon-arts',
        service_id: null,
        product_id: null,
        target_label: 'Raigon Arts',
        created_at: new Date(Date.now() - 10 * 60 * 1000).toISOString(),
      },
      {
        id: 'act-2',
        user_id: 'preview-staff-rajendra',
        activity_type: 'demo_clicked',
        project_id: 'proj-vyron-gym',
        service_id: null,
        product_id: null,
        target_label: 'Vyron Fitness Gym',
        created_at: new Date(Date.now() - 34 * 60 * 1000).toISOString(),
      },
      {
        id: 'act-3',
        user_id: 'preview-staff-rajendra',
        activity_type: 'product_viewed',
        project_id: null,
        service_id: null,
        product_id: 'prod-emey-chat',
        target_label: 'EMEY CHAT',
        created_at: new Date(Date.now() - 2 * 3600 * 1000).toISOString(),
      },
    ],
    project_views: [
      {
        id: 'pv-1',
        project_id: 'proj-raigon-arts',
        viewer_id: 'preview-staff-rajendra',
        view_mode: 'presentation',
        created_at: new Date(Date.now() - 10 * 60 * 1000).toISOString(),
      },
      {
        id: 'pv-2',
        project_id: 'proj-irani-restaurant',
        viewer_id: 'preview-staff-rajendra',
        view_mode: 'details',
        created_at: new Date(Date.now() - 45 * 60 * 1000).toISOString(),
      },
    ],
  };
}

function loadPreviewDb() {
  try {
    const raw = window.localStorage.getItem(PREVIEW_DB_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.projects)) {
        if (!Array.isArray(parsed.quotations)) parsed.quotations = createSeedDb().quotations;
        return parsed;
      }
    }
  } catch {
    // Fallback to seed
  }
  const fresh = createSeedDb();
  savePreviewDb(fresh);
  return fresh;
}

function savePreviewDb(db) {
  try {
    window.localStorage.setItem(PREVIEW_DB_KEY, JSON.stringify(db));
  } catch {
    // Ignore quota errors
  }
}

const previewDb = loadPreviewDb();

function enrichRow(table, row) {
  if (!row) return row;
  const copy = { ...row };
  if (table === 'service_projects') {
    copy.services = previewDb.services.find((s) => s.id === row.service_id) || null;
    copy.projects = previewDb.projects.find((p) => p.id === row.project_id) || null;
  }
  if (table === 'services') {
    copy.service_projects = previewDb.service_projects
      .filter((sp) => sp.service_id === row.id)
      .map((sp) => ({
        ...sp,
        projects: previewDb.projects.find((p) => p.id === sp.project_id) || null,
      }));
  }
  if (table === 'products') {
    copy.product_images = previewDb.product_images.filter((img) => img.product_id === row.id);
  }
  if (table === 'staff_activity') {
    copy.profiles = previewDb.profiles.find((p) => p.id === row.user_id) || null;
    copy.projects = previewDb.projects.find((p) => p.id === row.project_id) || null;
    copy.services = previewDb.services.find((s) => s.id === row.service_id) || null;
    copy.products = previewDb.products.find((pr) => pr.id === row.product_id) || null;
  }
  if (table === 'project_views') {
    copy.projects = previewDb.projects.find((p) => p.id === row.project_id) || null;
  }
  if (table === 'quotations') {
    copy.profiles = previewDb.profiles.find((p) => p.id === row.created_by) || null;
  }
  return copy;
}

function createQueryBuilder(table) {
  const state = {
    mode: 'select',
    filters: [],
    orExpr: null,
    orders: [],
    rangeFrom: null,
    rangeTo: null,
    limitNum: null,
    headOnly: false,
    wantCount: false,
    wantSingle: false,
    payload: null,
  };

  const execute = () => {
    if (!previewDb[table]) previewDb[table] = [];
    const rows = previewDb[table];

    if (state.mode === 'insert') {
      const items = Array.isArray(state.payload) ? state.payload : [state.payload];
      const inserted = items.map((item) => {
        const rec = {
          id: item.id || `${table}-${Math.random().toString(36).slice(2, 9)}`,
          created_at: nowIso(),
          updated_at: nowIso(),
          view_count: 0,
          ...item,
        };
        rows.push(rec);
        if (table === 'project_views') {
          const p = previewDb.projects.find((x) => x.id === rec.project_id);
          if (p) p.view_count = (p.view_count || 0) + 1;
        }
        return enrichRow(table, rec);
      });
      savePreviewDb(previewDb);
      return {
        data: state.wantSingle ? inserted[0] : inserted,
        error: null,
      };
    }

    if (state.mode === 'update') {
      const matched = rows.filter((r) => state.filters.every((fn) => fn(r)));
      matched.forEach((r) => {
        Object.assign(r, state.payload, { updated_at: nowIso() });
      });
      savePreviewDb(previewDb);
      const enriched = matched.map((r) => enrichRow(table, r));
      return {
        data: state.wantSingle ? enriched[0] || null : enriched,
        error: null,
      };
    }

    if (state.mode === 'delete') {
      const keep = [];
      const deleted = [];
      for (const r of rows) {
        if (state.filters.every((fn) => fn(r))) deleted.push(r);
        else keep.push(r);
      }
      previewDb[table] = keep;
      savePreviewDb(previewDb);
      return { data: deleted, error: null };
    }

    let result = rows.map((r) => enrichRow(table, r));
    if (state.filters.length) {
      result = result.filter((r) => state.filters.every((fn) => fn(r)));
    }
    if (state.orExpr) {
      const clauses = state.orExpr.split(',');
      result = result.filter((r) =>
        clauses.some((clause) => {
          const m = clause.match(/^([^.]+)\.ilike\.%(.*)%$/i);
          if (!m) return true;
          const val = String(r[m[1]] || '').toLowerCase();
          return val.includes(m[2].toLowerCase());
        })
      );
    }
    if (state.orders.length) {
      result.sort((a, b) => {
        for (const { col, ascending } of state.orders) {
          const av = a[col] ?? '';
          const bv = b[col] ?? '';
          if (av < bv) return ascending ? -1 : 1;
          if (av > bv) return ascending ? 1 : -1;
        }
        return 0;
      });
    }

    const totalCount = result.length;
    if (state.rangeFrom !== null && state.rangeTo !== null) {
      result = result.slice(state.rangeFrom, state.rangeTo + 1);
    } else if (state.limitNum !== null) {
      result = result.slice(0, state.limitNum);
    }

    if (state.headOnly) {
      return { data: null, count: totalCount, error: null };
    }
    if (state.wantSingle) {
      if (!result[0]) return { data: null, error: { message: 'Record not found in preview data.' } };
      return { data: result[0], error: null };
    }
    return {
      data: result,
      count: state.wantCount ? totalCount : undefined,
      error: null,
    };
  };

  const builder = {
    select(_cols = '*', opts = {}) {
      if (opts?.head) state.headOnly = true;
      if (opts?.count) state.wantCount = true;
      return builder;
    },
    insert(payload) {
      state.mode = 'insert';
      state.payload = payload;
      return builder;
    },
    update(payload) {
      state.mode = 'update';
      state.payload = payload;
      return builder;
    },
    delete() {
      state.mode = 'delete';
      return builder;
    },
    eq(col, val) {
      state.filters.push((r) => r[col] === val);
      return builder;
    },
    or(expr) {
      state.orExpr = expr;
      return builder;
    },
    order(col, opts = {}) {
      state.orders.push({ col, ascending: opts.ascending !== false });
      return builder;
    },
    range(from, to) {
      state.rangeFrom = from;
      state.rangeTo = to;
      return builder;
    },
    limit(n) {
      state.limitNum = n;
      return builder;
    },
    single() {
      state.wantSingle = true;
      return Promise.resolve(execute());
    },
    then(resolve, reject) {
      return Promise.resolve(execute()).then(resolve, reject);
    },
  };

  return builder;
}

export function createPreviewClient() {
  return {
    __isPreview: true,
    auth: {
      async getUser() {
        const userId = readStoredUserId();
        if (!userId) return { data: { user: null }, error: null };
        const profile = previewDb.profiles.find((p) => p.id === userId);
        if (!profile) {
          writeStoredUserId(null);
          return { data: { user: null }, error: null };
        }
        return {
          data: {
            user: { id: profile.id, email: profile.email },
          },
          error: null,
        };
      },
      async signInWithPassword({ email, password }) {
        const normalizedEmail = String(email || '').trim().toLowerCase();
        const expectedPw = previewCredentials.get(normalizedEmail);
        const profile = previewDb.profiles.find((p) => p.email.toLowerCase() === normalizedEmail);

        if (!profile || !expectedPw || password !== expectedPw) {
          return { data: { user: null }, error: { message: 'Invalid login credentials.' } };
        }
        if (!profile.is_active) {
          return { data: { user: null }, error: { message: 'Account is deactivated.' } };
        }

        writeStoredUserId(profile.id);
        return { data: { user: { id: profile.id, email: profile.email } }, error: null };
      },
      async signOut() {
        writeStoredUserId(null);
        return { error: null };
      },
      async resetPasswordForEmail() {
        return { error: null };
      },
      async updateUser() {
        return { error: null };
      },
      onAuthStateChange() {
        return { data: { subscription: { unsubscribe() {} } } };
      },
    },
    from(table) {
      return createQueryBuilder(table);
    },
    storage: {
      from() {
        return {
          async upload(path, blob) {
            const url = URL.createObjectURL(blob);
            return { data: { path, url }, error: null };
          },
          async remove() {
            return { data: [], error: null };
          },
          async list() {
            return { data: [], error: null };
          },
          async createSignedUrl(path) {
            return { data: { signedUrl: path }, error: null };
          },
          async createSignedUrls(paths) {
            return { data: paths.map((p) => ({ path: p, signedUrl: p })), error: null };
          },
        };
      },
    },
    functions: {
      async invoke(fnName, { body }) {
        if (fnName !== 'manage-staff') return { data: null, error: { message: 'Unknown function' } };
        if (body.action === 'create_staff') {
          const emailLower = String(body.email || '').trim().toLowerCase();
          const newProfile = {
            id: `preview-staff-${Date.now()}`,
            full_name: body.full_name,
            email: emailLower,
            role: body.role || 'staff',
            is_active: true,
            last_login_at: null,
            created_at: nowIso(),
          };
          previewDb.profiles.unshift(newProfile);
          if (body.password) previewCredentials.set(emailLower, body.password);
          savePreviewDb(previewDb);
          return { data: { profile: newProfile }, error: null };
        }
        if (body.action === 'toggle_active') {
          const target = previewDb.profiles.find((p) => p.id === body.user_id);
          if (target) target.is_active = Boolean(body.is_active);
          savePreviewDb(previewDb);
          return { data: { profile: target }, error: null };
        }
        if (body.action === 'reset_password') {
          const target = previewDb.profiles.find((p) => p.id === body.user_id);
          if (target && body.password) previewCredentials.set(target.email.toLowerCase(), body.password);
          return { data: { success: true }, error: null };
        }
        return { data: { success: true }, error: null };
      },
    },
  };
}
