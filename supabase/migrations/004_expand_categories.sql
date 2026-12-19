-- ============================================================================
-- OZMO INNOVATIONS — 004 EXPAND PROJECT CATEGORIES (INDUSTRY VERTICALS)
-- Safe to run if 001_initial_schema.sql was already applied earlier.
-- ============================================================================

alter table public.projects
  drop constraint if exists projects_category_check;

alter table public.projects
  add constraint projects_category_check check (
    category in (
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
      'Other'
    )
  );
