// @ts-nocheck

import imageMap from '../assets/imageMap';

// Create quick lookup maps to support case-insensitive and basename lookups
const lowerMap = {};
const baseMap = {};
for (const k of Object.keys(imageMap || {})) {
  lowerMap[k.toLowerCase()] = imageMap[k];
  // basename without directories
  const base = k.split('/').pop();
  baseMap[base] = imageMap[k];
  baseMap[base.toLowerCase()] = imageMap[k];
}

export function getImageSource(ref) {
  if (!ref) return null;

  // If ref is already a require() result or object, return as-is
  if (typeof ref === 'number' || typeof ref === 'object') return ref;

  const name = String(ref).trim();
  if (!name) return null;

  // Direct exact match
  if (imageMap[name]) return imageMap[name];

  // Lowercase key match
  const lower = name.toLowerCase();
  if (lowerMap[lower]) return lowerMap[lower];

  // Basename match (strip any paths)
  const basename = name.split(/[\\/]/).pop();
  if (baseMap[basename]) return baseMap[basename];
  if (baseMap[basename.toLowerCase()]) return baseMap[basename.toLowerCase()];

  // If it's a full URL, return { uri }
  if (/^https?:\/\//i.test(name)) return { uri: name };

  // Otherwise treat it as a relative/backend path and return as uri
  return { uri: name };
}

export default getImageSource;