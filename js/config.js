// ==========================================================================
// OZMO INNOVATIONS — APPLICATION CONFIGURATION & CONSTANTS
// ==========================================================================

export const STORAGE_BUCKET = 'ozmo-projects';

export const PROJECT_CATEGORIES = [
  'Website Development',
  'Web Application',
  'Mobile Application',
  'Shopify / E-commerce',
  'Digital Marketing',
  'AI Automation',
  'Custom Software',
  'Restaurant & Food',
  'Boutique & Fashion',
  'School & Education',
  'Builders & Real Estate',
  'Hospital & Healthcare',
  'Gym & Fitness',
  'Salon & Wellness',
  'Toys & Retail',
  'Other',
];

export const STAFF_FILTER_CATEGORIES = [
  { key: 'all', label: 'All Projects' },
  { key: 'Website Development', label: 'Websites' },
  { key: 'Web Application', label: 'Web Apps' },
  { key: 'Mobile Application', label: 'Mobile Apps' },
  { key: 'Shopify / E-commerce', label: 'Shopify' },
  { key: 'Digital Marketing', label: 'Digital Marketing' },
  { key: 'AI Automation', label: 'AI Automation' },
  { key: 'Custom Software', label: 'Custom Software' },
  { key: 'Restaurant & Food', label: 'Restaurant & Food' },
  { key: 'Boutique & Fashion', label: 'Boutique & Fashion' },
  { key: 'School & Education', label: 'School & Education' },
  { key: 'Builders & Real Estate', label: 'Builders & Real Estate' },
  { key: 'Hospital & Healthcare', label: 'Hospital & Healthcare' },
  { key: 'Gym & Fitness', label: 'Gym & Fitness' },
  { key: 'Salon & Wellness', label: 'Salon & Wellness' },
  { key: 'Toys & Retail', label: 'Toys & Retail' },
];

export const OZMO_CONTACT = {
  company: 'OZMO Innovations',
  tagline: 'Software Development, Websites, Mobile Apps & AI Automation',
  email: 'hello@ozmoinnovations.com',
  phone: '+91 7012160065',
  rawPhone: '7012160065',
  website: 'https://www.ozmoinnovations.com',
};

export const PROJECT_STATUSES = [
  { value: 'completed', label: 'Completed' },
  { value: 'ongoing', label: 'Ongoing' },
];

export const PRODUCT_STATUSES = [
  { value: 'active', label: 'Active' },
  { value: 'coming_soon', label: 'Coming Soon' },
];

export const SERVICE_ICON_OPTIONS = [
  'globe',
  'layout-dashboard',
  'smartphone',
  'shopping-bag',
  'store',
  'megaphone',
  'target',
  'workflow',
  'bot',
  'cpu',
  'code-2',
  'layers',
  'sparkles',
  'shield-check',
];

export const ACTIVITY_LABELS = {
  project_opened: 'Opened project',
  project_presented: 'Presented project',
  demo_clicked: 'Opened live demo',
  product_viewed: 'Viewed product',
  service_viewed: 'Viewed service',
};

export function getSupabaseConfig() {
  const env = window.__OZMO_ENV__ || {};
  return {
    url: (env.SUPABASE_URL || '').trim(),
    anonKey: (env.SUPABASE_ANON_KEY || '').trim(),
  };
}

export function isSupabaseConfigured() {
  const { url, anonKey } = getSupabaseConfig();
  return (
    Boolean(url) &&
    Boolean(anonKey) &&
    !url.includes('YOUR_PROJECT_REF') &&
    !anonKey.includes('YOUR_SUPABASE_ANON_KEY') &&
    /^https:\/\/.+\.supabase\.co/.test(url)
  );
}
