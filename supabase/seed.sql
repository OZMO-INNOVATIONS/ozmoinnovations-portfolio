-- ============================================================================
-- OZMO INNOVATIONS — OPTIONAL INITIAL SEED DATA
-- Contains:
--   1. Initial 10 Company Services
--   2. Initial OZMO Product: EMEY CHAT
--   3. Initial 11 known OZMO Projects (status & category only; no invented URLs,
--      screenshots, testimonials, metrics, or descriptions)
-- ============================================================================

-- 1. COMPANY SERVICES (10)
insert into public.services (
  name, slug, icon, short_description, detailed_description,
  benefits, technologies, is_featured, is_published, display_order
) values
  (
    'Website Development',
    'website-development',
    'globe',
    'High-performance corporate and marketing websites engineered for conversion and brand authority.',
    'Custom responsive websites built with clean architecture, technical SEO foundations, fast asset delivery, and modular content management.',
    array['Responsive across all devices', 'Technical SEO & fast page loads', 'Tailored brand visual system'],
    array['HTML5', 'CSS3', 'JavaScript', 'Supabase', 'Vercel'],
    true, true, 1
  ),
  (
    'Web Application Development',
    'web-application-development',
    'layout-dashboard',
    'Full-stack SaaS portals, internal operations dashboards, and custom enterprise web platforms.',
    'Scalable web applications featuring role-based access control, real-time data synchronization, clean API architecture, and responsive workflows.',
    array['Role-based security & RLS', 'Scalable cloud backend', 'Maintainable modular architecture'],
    array['TypeScript', 'PostgreSQL', 'Supabase', 'REST APIs', 'Edge Functions'],
    true, true, 2
  ),
  (
    'Mobile App Development',
    'mobile-app-development',
    'smartphone',
    'Native and cross-platform Android and iOS mobile applications built for everyday reliability.',
    'End-to-end mobile engineering covering UX architecture, offline-ready state sync, push notifications, and App Store / Play Store release support.',
    array['Android & iOS support', 'Smooth native interactions', 'Store deployment readiness'],
    array['Flutter', 'React Native', 'Swift', 'Kotlin', 'Supabase'],
    true, true, 3
  ),
  (
    'Shopify Development',
    'shopify-development',
    'shopping-bag',
    'Custom Shopify storefronts, theme engineering, and high-converting commerce experiences.',
    'Tailored Shopify builds including bespoke Liquid sections, app integrations, checkout optimization, and catalog structuring.',
    array['Custom storefront UI', 'Conversion-focused checkout', 'Inventory & app integrations'],
    array['Shopify', 'Liquid', 'JavaScript', 'Storefront API'],
    false, true, 4
  ),
  (
    'E-commerce Development',
    'ecommerce-development',
    'store',
    'End-to-end online commerce platforms with custom catalog, payment, and order workflows.',
    'Full-featured e-commerce architectures built to support multi-category catalogs, secure payment gateways, and automated order notifications.',
    array['Secure payment integration', 'Order & inventory workflows', 'Mobile-first shopping UX'],
    array['Shopify', 'Stripe', 'PostgreSQL', 'Webhooks'],
    false, true, 5
  ),
  (
    'Digital Marketing',
    'digital-marketing',
    'megaphone',
    'Full-funnel digital growth strategy, brand positioning, and measurable acquisition campaigns.',
    'Integrated digital campaigns uniting creative storytelling, landing page alignment, audience segmentation, and analytics tracking.',
    array['Targeted audience acquisition', 'Creative & funnel alignment', 'Transparent campaign reporting'],
    array['Meta Business Suite', 'Google Analytics', 'Tag Manager'],
    false, true, 6
  ),
  (
    'Meta Ads Management',
    'meta-ads-management',
    'target',
    'Performance-driven Facebook and Instagram advertising managed for lead generation and ROAS.',
    'Structured Meta ad account management including creative testing, pixel/CAPI tracking setup, retargeting sequences, and weekly optimization.',
    array['Conversion API & pixel tracking', 'Iterative creative testing', 'Lead & sales funnel optimization'],
    array['Meta Ads Manager', 'Meta CAPI', 'Analytics'],
    false, true, 7
  ),
  (
    'AI Automation',
    'ai-automation',
    'workflow',
    'Intelligent workflow automation connecting CRMs, messaging channels, and internal operations.',
    'Custom AI automation pipelines that reduce repetitive manual work across lead qualification, support routing, and data synchronization.',
    array['Reduced manual operations', '24/7 automated workflows', 'Seamless tool integrations'],
    array['OpenAI', 'Webhooks', 'Supabase Edge Functions', 'APIs'],
    true, true, 8
  ),
  (
    'AI Chatbot Development',
    'ai-chatbot-development',
    'bot',
    'Context-aware conversational assistants for customer support, booking, and lead capture.',
    'Domain-trained AI chatbots deployed across web and messaging channels with structured escalation to human sales or support teams.',
    array['Instant customer responses', 'Lead capture & qualification', 'Human handoff workflows'],
    array['LLMs', 'WhatsApp Cloud API', 'WebSockets', 'PostgreSQL'],
    true, true, 9
  ),
  (
    'Custom Software Development',
    'custom-software-development',
    'cpu',
    'Bespoke internal tools, workforce management software, and tailored business platforms.',
    'Purpose-built software systems designed around unique operational requirements, security policies, and multi-team workflows.',
    array['Tailored to exact workflows', 'Full data ownership', 'Built for long-term scale'],
    array['PostgreSQL', 'Supabase', 'APIs', 'Cloud Infrastructure'],
    false, true, 10
  )
on conflict (slug) do nothing;

-- 2. OZMO PRODUCT: EMEY CHAT
insert into public.products (
  name, slug, tagline, description, features,
  status, is_published, display_order
) values (
  'EMEY CHAT',
  'emey-chat',
  'AI-powered omnichannel communication and automation platform.',
  'EMEY CHAT is an AI-powered omnichannel customer communication and automation platform built by OZMO Innovations to unify customer conversations, automate responses, and streamline sales and support workflows across channels.',
  array[
    'Omnichannel unified inbox',
    'AI-powered automated replies and routing',
    'Lead qualification and CRM workflow triggers',
    'Team collaboration and agent assignment',
    'Real-time conversation visibility'
  ],
  'active',
  true,
  1
)
on conflict (slug) do nothing;

-- 3. INITIAL KNOWN OZMO PROJECTS (Admin can update descriptions, media, and links)
insert into public.projects (
  title, slug, category, status, is_featured, is_published, display_order
) values
  ('AMA Garage', 'ama-garage', 'Mobile Application', 'completed', true, true, 1),
  ('Aigon Arts', 'aigon-arts', 'Web Application', 'completed', true, true, 2),
  ('KL16 Garage', 'kl16-garage', 'Website Development', 'completed', false, true, 3),
  ('OZMO Elevate Academy', 'ozmo-elevate-academy', 'Website Development', 'completed', true, true, 4),
  ('Prime Go Drive', 'prime-go-drive', 'Website Development', 'completed', false, true, 5),
  ('Ayyayyo', 'ayyayyo', 'Digital Marketing', 'completed', false, true, 6),
  ('NBI', 'nbi', 'Web Application', 'ongoing', false, true, 7),
  ('Meenkari', 'meenkari', 'Mobile Application', 'ongoing', false, true, 8),
  ('Emey Chat', 'emey-chat-project', 'AI Automation', 'ongoing', true, true, 9),
  ('Sync', 'sync', 'Custom Software', 'ongoing', false, true, 10),
  ('Bhoomirealestate', 'bhoomirealestate', 'Web Application', 'ongoing', false, true, 11)
on conflict (slug) do nothing;
