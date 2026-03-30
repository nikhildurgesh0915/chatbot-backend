const cache = require('memory-cache');

// Cache duration in milliseconds
const CACHE_DURATION = {
  SLOTS: 5 * 60 * 1000,      // 5 minutes (slots don't change often)
  EMPLOYEES: 2 * 60 * 1000,   // 2 minutes
  BOOKINGS: 30 * 1000,        // 30 seconds (frequent updates)
  STATS: 60 * 1000            // 1 minute
};

// Cache hit/miss stats
let hitCount = 0;
let missCount = 0;

const cacheService = {
  // Get cached data
  get: (key) => {
    const data = cache.get(key);
    if (data) {
      hitCount++;
      console.log(`📦 CACHE HIT: ${key}`);
    }
    return data;
  },

  // Set cached data
  set: (key, data, duration = CACHE_DURATION.BOOKINGS) => {
    cache.put(key, data, duration);
    console.log(`📦 CACHE SET: ${key} (${duration}ms)`);
  },

  // Delete cached data
  del: (key) => {
    cache.del(key);
    console.log(`📦 CACHE DELETE: ${key}`);
  },

  // Clear all cache (useful after mutations)
  clear: () => {
    cache.clear();
    console.log(`📦 CACHE CLEARED`);
  },

  // Get cache statistics
  stats: () => {
    return {
      hits: hitCount,
      misses: missCount,
      hitRate: hitCount + missCount > 0 ? (hitCount / (hitCount + missCount) * 100).toFixed(2) + '%' : 'N/A'
    };
  },

  // Get or compute with cache
  getOrSet: async (key, fetchFn, duration = CACHE_DURATION.BOOKINGS) => {
    const cached = cache.get(key);
    if (cached) {
      hitCount++;
      console.log(`📦 CACHE HIT: ${key}`);
      return cached;
    }
    missCount++;
    console.log(`📦 CACHE MISS: ${key}`);
    const data = await fetchFn();
    cache.put(key, data, duration);
    console.log(`📦 CACHE SET: ${key} (${duration}ms)`);
    return data;
  },

  // Invalidate booking-related cache
  invalidateBookings: () => {
    const keys = Object.keys(cache._cache);
    let cleared = 0;
    keys.forEach(key => {
      if (key.includes('bookings') || key.includes('slots') || key.includes('employees')) {
        cache.del(key);
        cleared++;
      }
    });
    console.log(`📦 INVALIDATED ${cleared} booking-related cache keys`);
  }
};

module.exports = cacheService;
