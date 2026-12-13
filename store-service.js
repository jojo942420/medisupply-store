'use strict';

const dek450Service = "https://br-wild-truth-bd6upfbt-dek450store.compute.c-8.us-east-2.aws.neon.tech";
const staticCatalogIds = new Set(products.map(product => product.id));
const dek450CatalogReady = fetch(dek450Service + '/api/catalog', {
  signal: AbortSignal.timeout(8000),
}).then(async response => {
  if (!response.ok) return false;
  const records = await response.json();
  if (!Array.isArray(records) || records.some(product => !product ||
      typeof product.id !== "string" || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(product.id) ||
      typeof product.name !== "string" || typeof product.category !== "string" ||
      !Array.isArray(product.photos) || !product.photos.length ||
      product.photos.some(photo => !photo || typeof photo.src !== "string" || !photo.src ||
        !/^(?:\/?assets\/|https?:\/\/)/i.test(photo.src)))) return false;
  if (new Set(records.map(product => product.id)).size !== records.length) return false;
  products.splice(0, products.length, ...records);
  return true;
}).catch(() => false);
