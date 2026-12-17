// ==========================================================================
// OZMO INNOVATIONS — INTERNAL OZMO PRODUCTS MODULE (e.g., EMEY CHAT)
// ==========================================================================

import { requireSupabaseClient } from './supabase-client.js';
import { isValidHttpUrl, slugify } from './components.js';
import { deleteStoragePaths, resolveImageUrls } from './storage.js';

export async function fetchProducts({ publishedOnly = false, search = '' } = {}) {
  const supabase = requireSupabaseClient();

  let query = supabase
    .from('products')
    .select(`
      *,
      product_images ( id, storage_path, caption, display_order )
    `)
    .order('display_order', { ascending: true })
    .order('created_at', { ascending: false });

  if (publishedOnly) {
    query = query.eq('is_published', true);
  }
  if (search.trim()) {
    const clean = search.replace(/[,()%*]/g, ' ').trim();
    query = query.or(`name.ilike.%${clean}%,tagline.ilike.%${clean}%,description.ilike.%${clean}%`);
  }

  const { data, error } = await query;
  if (error) throw new Error(error.message);

  const products = data || [];
  const allPaths = products
    .flatMap((pr) => [pr.logo_path, ...(pr.product_images || []).map((img) => img.storage_path)])
    .filter(Boolean);
  const signedMap = await resolveImageUrls(allPaths);

  return products.map((pr) => ({
    ...pr,
    logo_url: pr.logo_path ? signedMap[pr.logo_path] || null : null,
    images: (pr.product_images || [])
      .sort((a, b) => a.display_order - b.display_order)
      .map((img) => ({
        ...img,
        url: signedMap[img.storage_path] || null,
      })),
  }));
}

export async function fetchProductById(productId) {
  const supabase = requireSupabaseClient();
  const [prodRes, imgRes] = await Promise.all([
    supabase.from('products').select('*').eq('id', productId).single(),
    supabase
      .from('product_images')
      .select('*')
      .eq('product_id', productId)
      .order('display_order', { ascending: true }),
  ]);

  if (prodRes.error || !prodRes.data) {
    throw new Error(prodRes.error?.message || 'Product not found.');
  }

  const product = prodRes.data;
  const images = imgRes.data || [];
  const signedMap = await resolveImageUrls([
    product.logo_path,
    ...images.map((i) => i.storage_path),
  ]);

  return {
    ...product,
    logo_url: product.logo_path ? signedMap[product.logo_path] || null : null,
    images: images.map((img) => ({
      ...img,
      url: signedMap[img.storage_path] || null,
    })),
  };
}

export async function saveProduct({ productId = null, payload }) {
  const supabase = requireSupabaseClient();
  if (!payload.name || payload.name.trim().length < 2) {
    throw new Error('Product name must be at least 2 characters.');
  }

  for (const [label, url] of [
    ['Website URL', payload.website_url],
    ['Demo URL', payload.demo_url],
    ['Video URL', payload.video_url],
  ]) {
    if (url && !isValidHttpUrl(url)) {
      throw new Error(`${label} must start with http:// or https://`);
    }
  }

  const record = {
    name: payload.name.trim(),
    tagline: payload.tagline?.trim() || null,
    description: payload.description?.trim() || null,
    logo_path: payload.logo_path || null,
    features: Array.isArray(payload.features) ? payload.features : [],
    website_url: payload.website_url?.trim() || null,
    demo_url: payload.demo_url?.trim() || null,
    video_url: payload.video_url?.trim() || null,
    pricing_info: payload.pricing_info?.trim() || null,
    status: payload.status || 'active',
    is_published: Boolean(payload.is_published),
    display_order: Number.isFinite(Number(payload.display_order)) ? Number(payload.display_order) : 0,
  };

  if (productId) {
    const { data, error } = await supabase
      .from('products')
      .update(record)
      .eq('id', productId)
      .select()
      .single();
    if (error) throw new Error(error.message);
    return data;
  }

  record.slug = `${slugify(payload.name)}-${Math.random().toString(36).slice(2, 5)}`;
  const { data, error } = await supabase
    .from('products')
    .insert(record)
    .select()
    .single();
  if (error) throw new Error(error.message);
  return data;
}

export async function addProductImages(productId, items = []) {
  if (!items.length) return [];
  const supabase = requireSupabaseClient();
  const rows = items.map((item, idx) => ({
    product_id: productId,
    storage_path: item.path,
    caption: item.caption || null,
    display_order: item.display_order ?? idx,
  }));
  const { data, error } = await supabase.from('product_images').insert(rows).select();
  if (error) throw new Error(error.message);
  return data || [];
}

export async function removeProductImage(imageRecord) {
  const supabase = requireSupabaseClient();
  const { error } = await supabase.from('product_images').delete().eq('id', imageRecord.id);
  if (error) throw new Error(error.message);
  if (imageRecord.storage_path) {
    try {
      await deleteStoragePaths([imageRecord.storage_path]);
    } catch (err) {
      console.warn('Storage cleanup note:', err.message);
    }
  }
}

export async function deleteProduct(productId) {
  const supabase = requireSupabaseClient();
  const existing = await fetchProductById(productId);
  const paths = [existing.logo_path, ...(existing.images || []).map((i) => i.storage_path)].filter(Boolean);

  const { error } = await supabase.from('products').delete().eq('id', productId);
  if (error) throw new Error(error.message);

  if (paths.length > 0) {
    try {
      await deleteStoragePaths(paths);
    } catch (err) {
      console.warn('Product storage cleanup note:', err.message);
    }
  }
}
