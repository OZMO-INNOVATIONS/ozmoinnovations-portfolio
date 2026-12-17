// ==========================================================================
// OZMO INNOVATIONS — PRE-SUPABASE UI PREVIEW ADAPTER
// Active ONLY when js/env.js has not yet been configured with SUPABASE_URL.
// Lets you inspect the complete UI design, all categories, realistic visuals,
// and interactive workflows locally; bypassed once real Supabase is added.
// ==========================================================================

const PREVIEW_ROLE_KEY = 'ozmo_ui_preview_role';

export function getPreviewRole() {
  const params = new URLSearchParams(window.location.search);
  const urlRole = params.get('previewRole');
  if (urlRole === 'admin' || urlRole === 'staff') {
    window.sessionStorage.setItem(PREVIEW_ROLE_KEY, urlRole);
    return urlRole;
  }
  return window.sessionStorage.getItem(PREVIEW_ROLE_KEY) || null;
}

export function setPreviewRole(role) {
  if (role === 'admin' || role === 'staff') {
    window.sessionStorage.setItem(PREVIEW_ROLE_KEY, role);
  } else {
    window.sessionStorage.removeItem(PREVIEW_ROLE_KEY);
  }
}

const nowIso = () => new Date().toISOString();

const previewDb = {
  profiles: [
    {
      id: 'preview-admin-1',
      full_name: 'Jijin (Admin Preview)',
      email: 'admin@ozmoinnovations.com',
      role: 'admin',
      is_active: true,
      last_login_at: nowIso(),
      created_at: '2026-01-10T09:00:00Z',
    },
    {
      id: 'preview-staff-1',
      full_name: 'Arjun Menon',
      email: 'arjun.bde@ozmoinnovations.com',
      role: 'staff',
      is_active: true,
      last_login_at: nowIso(),
      created_at: '2026-02-14T10:30:00Z',
    },
    {
      id: 'preview-staff-2',
      full_name: 'Sneha Nair',
      email: 'sneha.sales@ozmoinnovations.com',
      role: 'staff',
      is_active: true,
      last_login_at: '2026-12-15T14:20:00Z',
      created_at: '2026-03-04T11:15:00Z',
    },
  ],
  projects: [
    {
      id: 'proj-ama-garage',
      title: 'AMA Garage',
      slug: 'ama-garage',
      client_name: 'AMA Automotive Services',
      short_description: 'End-to-end mobile service booking, job-card tracking, and workshop operations platform.',
      full_description: 'AMA Garage is a mobile-first automotive service management application engineered by OZMO Innovations. Customers can schedule vehicle servicing, track live repair stages, and approve estimates, while workshop managers coordinate bays and technicians seamlessly.',
      category: 'Mobile Application',
      status: 'completed',
      thumbnail_path: 'assets/images/garage-mobile.svg',
      logo_path: null,
      technologies: ['Flutter', 'Supabase', 'PostgreSQL', 'Push Notifications'],
      completion_date: '2026-06-15',
      website_demo_url: 'https://ozmoinnovations.com',
      app_store_url: 'https://apps.apple.com',
      play_store_url: 'https://play.google.com',
      video_demo_url: null,
      is_featured: true,
      is_published: true,
      display_order: 1,
      view_count: 42,
      created_at: '2026-06-20T10:00:00Z',
      updated_at: '2026-11-10T10:00:00Z',
    },
    {
      id: 'proj-spiceroute-food',
      title: 'SpiceRoute Bistro & Delivery',
      slug: 'spiceroute-bistro',
      client_name: 'SpiceRoute Hospitality',
      short_description: 'Restaurant POS, QR table ordering, kitchen display queue, and direct food delivery app.',
      full_description: 'Complete restaurant & food ordering ecosystem featuring table-side QR menus, kitchen display tickets, live delivery tracking, and zero-commission direct online orders.',
      category: 'Restaurant & Food',
      status: 'completed',
      thumbnail_path: 'assets/images/restaurant-food.svg',
      logo_path: null,
      technologies: ['Flutter', 'Web POS', 'Supabase', 'Stripe'],
      completion_date: '2026-10-14',
      website_demo_url: 'https://ozmoinnovations.com',
      app_store_url: null,
      play_store_url: 'https://play.google.com',
      video_demo_url: null,
      is_featured: true,
      is_published: true,
      display_order: 2,
      view_count: 38,
      created_at: '2026-10-16T10:00:00Z',
      updated_at: '2026-12-01T10:00:00Z',
    },
    {
      id: 'proj-vastra-boutique',
      title: 'Vastra Atelier Boutique',
      slug: 'vastra-atelier-boutique',
      client_name: 'Vastra Couture House',
      short_description: 'Luxury boutique fashion lookbook, custom blouse sizing, and Shopify commerce storefront.',
      full_description: 'Bespoke fashion boutique commerce experience combining editorial lookbooks, custom tailoring measurements, WhatsApp styling inquiries, and streamlined checkout.',
      category: 'Boutique & Fashion',
      status: 'completed',
      thumbnail_path: 'assets/images/boutique-fashion.svg',
      logo_path: null,
      technologies: ['Shopify', 'Liquid', 'JavaScript', 'Meta Pixel'],
      completion_date: '2026-09-22',
      website_demo_url: 'https://ozmoinnovations.com',
      app_store_url: null,
      play_store_url: null,
      video_demo_url: null,
      is_featured: true,
      is_published: true,
      display_order: 3,
      view_count: 31,
      created_at: '2026-09-24T10:00:00Z',
      updated_at: '2026-11-28T10:00:00Z',
    },
    {
      id: 'proj-crestwood-school',
      title: 'Crestwood Campus ERP & LMS',
      slug: 'crestwood-campus-erp',
      client_name: 'Crestwood International School',
      short_description: 'Unified school ERP, student attendance, online fees, timetable, and parent mobile app.',
      full_description: 'Comprehensive education management system handling student admissions, smart attendance, gradebooks, LMS homework submissions, bus tracking, and automated parent alerts.',
      category: 'School & Education',
      status: 'completed',
      thumbnail_path: 'assets/images/school-education.svg',
      logo_path: null,
      technologies: ['PostgreSQL', 'Supabase', 'TypeScript', 'Flutter'],
      completion_date: '2026-08-30',
      website_demo_url: 'https://ozmoinnovations.com',
      app_store_url: 'https://apps.apple.com',
      play_store_url: 'https://play.google.com',
      video_demo_url: null,
      is_featured: true,
      is_published: true,
      display_order: 4,
      view_count: 34,
      created_at: '2026-09-02T10:00:00Z',
      updated_at: '2026-12-03T10:00:00Z',
    },
    {
      id: 'proj-apex-builders',
      title: 'Apex Builders & Site Tracker',
      slug: 'apex-builders-tracker',
      client_name: 'Apex Urban Developers',
      short_description: 'Construction progress tracker, unit inventory showcase, and buyer site-visit app.',
      full_description: 'Built for property developers and builders to track floor-by-floor milestones, daily material logs, engineer photo inspections, and real-time unit availability for sales teams.',
      category: 'Builders & Real Estate',
      status: 'completed',
      thumbnail_path: 'assets/images/builders-realestate.jpg',
      logo_path: null,
      technologies: ['Web App', 'Flutter', 'Supabase', 'Storage'],
      completion_date: '2026-11-05',
      website_demo_url: 'https://ozmoinnovations.com',
      app_store_url: null,
      play_store_url: null,
      video_demo_url: null,
      is_featured: true,
      is_published: true,
      display_order: 5,
      view_count: 44,
      created_at: '2026-11-06T10:00:00Z',
      updated_at: '2026-12-11T10:00:00Z',
    },
    {
      id: 'proj-medcore-hospital',
      title: 'MedCore Hospital HMS',
      slug: 'medcore-hospital-hms',
      client_name: 'MedCore Multi-Specialty Clinic',
      short_description: 'OPD token queue, doctor scheduling, digital EMR vitals, lab reports, and patient portal.',
      full_description: 'Clinical hospital & clinic operations suite uniting OPD appointment booking, live consultation queues, patient vitals & digital prescriptions, and automated lab report alerts.',
      category: 'Hospital & Healthcare',
      status: 'completed',
      thumbnail_path: 'assets/images/hospital-healthcare.svg',
      logo_path: null,
      technologies: ['PostgreSQL', 'Supabase RLS', 'Web App', 'WhatsApp API'],
      completion_date: '2026-10-08',
      website_demo_url: 'https://ozmoinnovations.com',
      app_store_url: null,
      play_store_url: null,
      video_demo_url: null,
      is_featured: false,
      is_published: true,
      display_order: 6,
      view_count: 27,
      created_at: '2026-10-10T10:00:00Z',
      updated_at: '2026-12-06T10:00:00Z',
    },
    {
      id: 'proj-ironpulse-gym',
      title: 'IronPulse Gym & Member App',
      slug: 'ironpulse-gym-app',
      client_name: 'IronPulse Fitness Studio',
      short_description: 'QR gate check-ins, membership auto-renewals, workout logs, and trainer class bookings.',
      full_description: 'All-in-one gym and fitness studio platform with biometric/QR member check-in, coach scheduling, nutrition tracking, and automated subscription billing.',
      category: 'Gym & Fitness',
      status: 'completed',
      thumbnail_path: 'assets/images/gym-fitness.svg',
      logo_path: null,
      technologies: ['Flutter', 'Stripe', 'Supabase', 'QR Check-In'],
      completion_date: '2026-09-12',
      website_demo_url: 'https://ozmoinnovations.com',
      app_store_url: 'https://apps.apple.com',
      play_store_url: 'https://play.google.com',
      video_demo_url: null,
      is_featured: false,
      is_published: true,
      display_order: 7,
      view_count: 26,
      created_at: '2026-09-14T10:00:00Z',
      updated_at: '2026-11-30T10:00:00Z',
    },
    {
      id: 'proj-aigon-arts',
      title: 'Aigon Arts',
      slug: 'aigon-arts',
      client_name: 'Aigon Arts Collective',
      short_description: 'Curated digital showcase and custom web application for bespoke art commerce.',
      full_description: 'Aigon Arts combines an editorial portfolio experience with a custom web application for managing exhibitions, artist catalogs, and collector inquiries.',
      category: 'Web Application',
      status: 'completed',
      thumbnail_path: 'assets/images/web-agency-saas.svg',
      logo_path: null,
      technologies: ['HTML5', 'CSS3', 'JavaScript', 'Supabase', 'Stripe'],
      completion_date: '2026-07-02',
      website_demo_url: 'https://ozmoinnovations.com',
      app_store_url: null,
      play_store_url: null,
      video_demo_url: null,
      is_featured: true,
      is_published: true,
      display_order: 8,
      view_count: 35,
      created_at: '2026-07-05T10:00:00Z',
      updated_at: '2026-10-18T12:00:00Z',
    },
    {
      id: 'proj-kl16-garage',
      title: 'KL16 Garage',
      slug: 'kl16-garage',
      client_name: 'KL16 Auto Studio',
      short_description: 'High-conversion automotive studio website with service showcase and booking inquiries.',
      full_description: 'Built for KL16 Garage to present detailing packages, custom builds, and instant appointment requests with fast mobile performance.',
      category: 'Website Development',
      status: 'completed',
      thumbnail_path: 'assets/images/garage-mobile.svg',
      logo_path: null,
      technologies: ['HTML5', 'CSS3', 'JavaScript', 'SEO'],
      completion_date: '2026-05-12',
      website_demo_url: 'https://ozmoinnovations.com',
      app_store_url: null,
      play_store_url: null,
      video_demo_url: null,
      is_featured: false,
      is_published: true,
      display_order: 9,
      view_count: 24,
      created_at: '2026-05-14T10:00:00Z',
      updated_at: '2026-09-01T10:00:00Z',
    },
    {
      id: 'proj-ozmo-elevate',
      title: 'OZMO Elevate Academy',
      slug: 'ozmo-elevate-academy',
      client_name: 'OZMO Elevate',
      short_description: 'Modern EdTech website and cohort enrollment experience for software engineering programs.',
      full_description: 'OZMO Elevate Academy showcases industry-ready training tracks, mentorship cohorts, curriculum breakdowns, and seamless student admissions.',
      category: 'Website Development',
      status: 'completed',
      thumbnail_path: 'assets/images/school-education.svg',
      logo_path: null,
      technologies: ['HTML5', 'CSS3', 'JavaScript', 'Supabase'],
      completion_date: '2026-08-18',
      website_demo_url: 'https://ozmoinnovations.com',
      app_store_url: null,
      play_store_url: null,
      video_demo_url: null,
      is_featured: false,
      is_published: true,
      display_order: 10,
      view_count: 29,
      created_at: '2026-08-20T10:00:00Z',
      updated_at: '2026-11-22T10:00:00Z',
    },
    {
      id: 'proj-prime-go-drive',
      title: 'Prime Go Drive',
      slug: 'prime-go-drive',
      client_name: 'Prime Go Mobility',
      short_description: 'Clean fleet showcase and reservation website for self-drive & chauffeur rentals.',
      full_description: 'Designed to convert travelers and corporate clients with transparent fleet browsing, instant availability inquiries, and mobile-first UX.',
      category: 'Website Development',
      status: 'completed',
      thumbnail_path: 'assets/images/web-agency-saas.svg',
      logo_path: null,
      technologies: ['HTML5', 'CSS3', 'JavaScript'],
      completion_date: '2026-04-28',
      website_demo_url: 'https://ozmoinnovations.com',
      app_store_url: null,
      play_store_url: null,
      video_demo_url: null,
      is_featured: false,
      is_published: true,
      display_order: 11,
      view_count: 19,
      created_at: '2026-05-01T10:00:00Z',
      updated_at: '2026-08-12T10:00:00Z',
    },
    {
      id: 'proj-ayyayyo',
      title: 'Ayyayyo',
      slug: 'ayyayyo',
      client_name: 'Ayyayyo Brand',
      short_description: 'Full-funnel digital marketing and Meta Ads growth campaign architecture.',
      full_description: 'Performance marketing, creative positioning, and conversion tracking built to scale consumer engagement and campaign ROI.',
      category: 'Digital Marketing',
      status: 'completed',
      thumbnail_path: 'assets/images/boutique-fashion.svg',
      logo_path: null,
      technologies: ['Meta Ads', 'Google Analytics', 'Conversion API'],
      completion_date: '2026-09-05',
      website_demo_url: null,
      app_store_url: null,
      play_store_url: null,
      video_demo_url: null,
      is_featured: false,
      is_published: true,
      display_order: 12,
      view_count: 15,
      created_at: '2026-09-06T10:00:00Z',
      updated_at: '2026-11-02T10:00:00Z',
    },
    {
      id: 'proj-vastra-shopify',
      title: 'Vastra Couture Shopify Plus',
      slug: 'vastra-shopify-plus',
      client_name: 'Vastra Retail',
      short_description: 'Custom Shopify storefront with multi-currency checkout, lookbooks, and inventory sync.',
      full_description: 'High-converting Shopify commerce architecture built with custom Liquid sections, fast collection filtering, and automated order tracking.',
      category: 'Shopify / E-commerce',
      status: 'completed',
      thumbnail_path: 'assets/images/boutique-fashion.svg',
      logo_path: null,
      technologies: ['Shopify', 'Liquid', 'Storefront API', 'WhatsApp Alerts'],
      completion_date: '2026-10-25',
      website_demo_url: 'https://ozmoinnovations.com',
      app_store_url: null,
      play_store_url: null,
      video_demo_url: null,
      is_featured: false,
      is_published: true,
      display_order: 13,
      view_count: 22,
      created_at: '2026-10-26T10:00:00Z',
      updated_at: '2026-12-05T10:00:00Z',
    },
    {
      id: 'proj-nbi',
      title: 'NBI',
      slug: 'nbi',
      client_name: 'NBI Enterprise',
      short_description: 'Enterprise web application for multi-branch operational workflows and reporting.',
      full_description: 'Ongoing enterprise web platform uniting role-based workflows, structured approvals, and real-time operational dashboards.',
      category: 'Web Application',
      status: 'ongoing',
      thumbnail_path: 'assets/images/web-agency-saas.svg',
      logo_path: null,
      technologies: ['TypeScript', 'PostgreSQL', 'Supabase', 'REST APIs'],
      completion_date: null,
      website_demo_url: null,
      app_store_url: null,
      play_store_url: null,
      video_demo_url: null,
      is_featured: false,
      is_published: true,
      display_order: 14,
      view_count: 17,
      created_at: '2026-10-12T10:00:00Z',
      updated_at: '2026-12-01T10:00:00Z',
    },
    {
      id: 'proj-meenkari',
      title: 'Meenkari',
      slug: 'meenkari',
      client_name: 'Meenkari Fresh',
      short_description: 'On-demand fresh seafood commerce mobile application with live order tracking.',
      full_description: 'Mobile commerce and hyperlocal delivery platform connecting coastal catch directly with household orders and scheduled slots.',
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
      display_order: 15,
      view_count: 21,
      created_at: '2026-10-28T10:00:00Z',
      updated_at: '2026-12-04T10:00:00Z',
    },
    {
      id: 'proj-emey-chat',
      title: 'Emey Chat',
      slug: 'emey-chat-project',
      client_name: 'OZMO Innovations',
      short_description: 'AI-powered omnichannel customer communication and workflow automation engine.',
      full_description: 'Proprietary AI automation platform unifying WhatsApp, web chat, and CRM routing with intelligent conversational assistants.',
      category: 'AI Automation',
      status: 'ongoing',
      thumbnail_path: 'assets/images/emey-chat-ai.svg',
      logo_path: null,
      technologies: ['AI Agents', 'WhatsApp API', 'Supabase', 'Edge Functions'],
      completion_date: null,
      website_demo_url: 'https://ozmoinnovations.com',
      app_store_url: null,
      play_store_url: null,
      video_demo_url: null,
      is_featured: true,
      is_published: true,
      display_order: 16,
      view_count: 48,
      created_at: '2026-11-01T10:00:00Z',
      updated_at: '2026-12-10T10:00:00Z',
    },
    {
      id: 'proj-sync',
      title: 'Sync',
      slug: 'sync',
      client_name: 'Internal / Enterprise',
      short_description: 'Custom staff attendance, task coordination, and workforce management software.',
      full_description: 'Sync streamlines team check-ins, leave approvals, shift scheduling, and productivity reporting for growing teams.',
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
      display_order: 17,
      view_count: 14,
      created_at: '2026-11-15T10:00:00Z',
      updated_at: '2026-12-08T10:00:00Z',
    },
    {
      id: 'proj-bhoomirealestate',
      title: 'Bhoomirealestate',
      slug: 'bhoomirealestate',
      client_name: 'Bhoomi Properties',
      short_description: 'Real estate property discovery, map filtering, and broker lead management platform.',
      full_description: 'A modern real estate listing web application designed for verified property discovery, rich media tours, and instant agent inquiry routing.',
      category: 'Builders & Real Estate',
      status: 'ongoing',
      thumbnail_path: 'assets/images/builders-realestate.svg',
      logo_path: null,
      technologies: ['JavaScript', 'PostgreSQL', 'Supabase', 'Maps API'],
      completion_date: null,
      website_demo_url: null,
      app_store_url: null,
      play_store_url: null,
      video_demo_url: null,
      is_featured: false,
      is_published: false,
      display_order: 18,
      view_count: 9,
      created_at: '2026-12-02T10:00:00Z',
      updated_at: '2026-12-14T10:00:00Z',
    },
  ],
  project_images: [
    {
      id: 'img-1',
      project_id: 'proj-ama-garage',
      storage_path: 'assets/images/garage-mobile.svg',
      caption: 'Customer Service Booking & Job-Card Status',
      display_order: 0,
    },
    {
      id: 'img-2',
      project_id: 'proj-spiceroute-food',
      storage_path: 'assets/images/restaurant-food.svg',
      caption: 'Restaurant POS, Kitchen Queue & Live Order Tracking',
      display_order: 0,
    },
    {
      id: 'img-3',
      project_id: 'proj-apex-builders',
      storage_path: 'assets/images/builders-realestate.jpg',
      caption: 'Builders Portal & Site Progress Studio View',
      display_order: 0,
    },
    {
      id: 'img-4',
      project_id: 'proj-apex-builders',
      storage_path: 'assets/images/builders-realestate.svg',
      caption: 'Construction Milestones & Field Supervisor Mobile App',
      display_order: 1,
    },
    {
      id: 'img-5',
      project_id: 'proj-emey-chat',
      storage_path: 'assets/images/emey-chat-ai.svg',
      caption: 'Omnichannel Agent Inbox & AI Routing',
      display_order: 0,
    },
  ],
  project_links: [
    {
      id: 'lnk-1',
      project_id: 'proj-ama-garage',
      label: 'Architecture Overview',
      url: 'https://ozmoinnovations.com',
      link_type: 'docs',
      display_order: 0,
    },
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
    { id: 'sp-1', service_id: 'srv-3', project_id: 'proj-ama-garage' },
    { id: 'sp-2', service_id: 'srv-3', project_id: 'proj-meenkari' },
    { id: 'sp-3', service_id: 'srv-1', project_id: 'proj-kl16-garage' },
    { id: 'sp-4', service_id: 'srv-1', project_id: 'proj-ozmo-elevate' },
    { id: 'sp-5', service_id: 'srv-1', project_id: 'proj-prime-go-drive' },
    { id: 'sp-6', service_id: 'srv-2', project_id: 'proj-aigon-arts' },
    { id: 'sp-7', service_id: 'srv-2', project_id: 'proj-crestwood-school' },
    { id: 'sp-8', service_id: 'srv-2', project_id: 'proj-medcore-hospital' },
    { id: 'sp-9', service_id: 'srv-4', project_id: 'proj-vastra-boutique' },
    { id: 'sp-10', service_id: 'srv-4', project_id: 'proj-vastra-shopify' },
    { id: 'sp-11', service_id: 'srv-5', project_id: 'proj-spiceroute-food' },
    { id: 'sp-12', service_id: 'srv-6', project_id: 'proj-ayyayyo' },
    { id: 'sp-13', service_id: 'srv-8', project_id: 'proj-emey-chat' },
    { id: 'sp-14', service_id: 'srv-10', project_id: 'proj-sync' },
    { id: 'sp-15', service_id: 'srv-10', project_id: 'proj-apex-builders' },
    { id: 'sp-16', service_id: 'srv-3', project_id: 'proj-ironpulse-gym' },
  ],
  products: [
    {
      id: 'prod-emey-chat',
      name: 'EMEY CHAT',
      slug: 'emey-chat',
      tagline: 'AI-powered omnichannel customer communication and automation platform.',
      description: 'EMEY CHAT is an AI-powered omnichannel customer communication and automation platform built by OZMO Innovations to unify customer conversations, automate responses, and streamline sales and support workflows across channels.',
      logo_path: null,
      features: [
        'Omnichannel unified inbox (WhatsApp, Web, Social)',
        'AI-powered automated replies and smart routing',
        'Lead qualification and CRM workflow triggers',
        'Team collaboration and live agent assignment',
        'Real-time conversation visibility & analytics',
      ],
      website_url: 'https://ozmoinnovations.com',
      demo_url: 'https://ozmoinnovations.com',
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
      storage_path: 'assets/images/emey-chat-ai.svg',
      caption: 'Unified Omnichannel Workspace',
      display_order: 0,
    },
  ],
  staff_activity: [
    {
      id: 'act-1',
      user_id: 'preview-staff-1',
      activity_type: 'project_presented',
      project_id: 'proj-apex-builders',
      service_id: null,
      product_id: null,
      target_label: 'Apex Builders & Site Tracker',
      created_at: new Date(Date.now() - 14 * 60 * 1000).toISOString(),
    },
    {
      id: 'act-2',
      user_id: 'preview-staff-2',
      activity_type: 'product_viewed',
      project_id: null,
      service_id: null,
      product_id: 'prod-emey-chat',
      target_label: 'EMEY CHAT',
      created_at: new Date(Date.now() - 52 * 60 * 1000).toISOString(),
    },
    {
      id: 'act-3',
      user_id: 'preview-staff-1',
      activity_type: 'demo_clicked',
      project_id: 'proj-spiceroute-food',
      service_id: null,
      product_id: null,
      target_label: 'SpiceRoute Bistro & Delivery',
      created_at: new Date(Date.now() - 3 * 3600 * 1000).toISOString(),
    },
  ],
  project_views: [
    {
      id: 'pv-1',
      project_id: 'proj-apex-builders',
      viewer_id: 'preview-staff-1',
      view_mode: 'presentation',
      created_at: new Date(Date.now() - 14 * 60 * 1000).toISOString(),
    },
    {
      id: 'pv-2',
      project_id: 'proj-spiceroute-food',
      viewer_id: 'preview-staff-1',
      view_mode: 'details',
      created_at: new Date(Date.now() - 2 * 3600 * 1000).toISOString(),
    },
  ],
};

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
    const rows = previewDb[table] || [];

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
        const role = getPreviewRole();
        if (!role) return { data: { user: null }, error: null };
        const profile =
          role === 'admin' ? previewDb.profiles[0] : previewDb.profiles[1];
        return {
          data: {
            user: { id: profile.id, email: profile.email },
          },
          error: null,
        };
      },
      async signInWithPassword({ email }) {
        const isStaff = String(email).toLowerCase().includes('staff') || String(email).toLowerCase().includes('bde');
        const profile = isStaff ? previewDb.profiles[1] : previewDb.profiles[0];
        setPreviewRole(profile.role);
        return { data: { user: { id: profile.id, email: profile.email } }, error: null };
      },
      async signOut() {
        setPreviewRole(null);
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
          const newProfile = {
            id: `preview-staff-${Date.now()}`,
            full_name: body.full_name,
            email: body.email,
            role: body.role || 'staff',
            is_active: true,
            last_login_at: null,
            created_at: nowIso(),
          };
          previewDb.profiles.unshift(newProfile);
          return { data: { profile: newProfile }, error: null };
        }
        if (body.action === 'toggle_active') {
          const target = previewDb.profiles.find((p) => p.id === body.user_id);
          if (target) target.is_active = Boolean(body.is_active);
          return { data: { profile: target }, error: null };
        }
        if (body.action === 'reset_password') {
          return { data: { success: true }, error: null };
        }
        return { data: { success: true }, error: null };
      },
    },
  };
}
