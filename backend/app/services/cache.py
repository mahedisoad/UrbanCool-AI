from cachetools import TTLCache

# TTLs per 04_ARCHITECTURE.md: weather 10 min, air 30 min, geocode 24 h
weather_cache: TTLCache[tuple[float, float], dict] = TTLCache(maxsize=500, ttl=600)
air_cache: TTLCache[tuple[float, float], dict] = TTLCache(maxsize=500, ttl=1800)
geocode_cache: TTLCache[str, list] = TTLCache(maxsize=1000, ttl=86400)


def coord_key(lat: float, lon: float) -> tuple[float, float]:
    """Round coordinates to 2 decimal places (~1.1 km) for cache keys."""
    return (round(lat, 2), round(lon, 2))
