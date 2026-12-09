import numpy as np

# Priority weights per 04_ARCHITECTURE.md
WEIGHT_NDVI = 0.50
WEIGHT_LST = 0.35
WEIGHT_BUILT = 0.15
METHOD_VERSION = "1.0.0"

# Green class NDVI thresholds
NDVI_HIGH = 0.50
NDVI_MODERATE = 0.30
NDVI_LOW = 0.15


def percentile_minmax_norm(values: np.ndarray) -> np.ndarray:
    """Normalize finite values to [0, 1] after clipping to 2nd-98th percentiles."""
    out = np.full(values.shape, np.nan, dtype=np.float32)
    valid = np.isfinite(values)
    if not np.any(valid):
        return out

    finite = values[valid]
    low = float(np.percentile(finite, 2))
    high = float(np.percentile(finite, 98))
    if high <= low:
        out[valid] = 0.5
        return out

    clipped = np.clip(finite, low, high)
    out[valid] = (clipped - low) / (high - low)
    return out


def classify_green(mean_ndvi: float | None) -> str:
    """Classify green cover by mean NDVI."""
    if mean_ndvi is None or not np.isfinite(mean_ndvi):
        return "unknown"
    if mean_ndvi >= NDVI_HIGH:
        return "high"
    if mean_ndvi >= NDVI_MODERATE:
        return "moderate"
    if mean_ndvi >= NDVI_LOW:
        return "low"
    return "little_none"


def compute_priority_score(
    ndvi_norm: float | None,
    lst_norm: float | None,
    built_share: float,
    is_water: bool,
) -> float | None:
    """Compute 0-100 priority score; water cells or missing inputs return None."""
    if is_water:
        return None
    if ndvi_norm is None or lst_norm is None:
        return None
    if not (np.isfinite(ndvi_norm) and np.isfinite(lst_norm)):
        return None
    score = 100.0 * (
        WEIGHT_NDVI * (1.0 - ndvi_norm)
        + WEIGHT_LST * lst_norm
        + WEIGHT_BUILT * built_share
    )
    return round(float(np.clip(score, 0.0, 100.0)), 1)


def recommend_action(
    *,
    green_class: str,
    built_share: float,
    bare_grass_share: float,
    priority_score: float | None,
    is_water: bool,
) -> str:
    """Return cell intervention recommendation per 04_ARCHITECTURE.md."""
    if is_water:
        return "none"
    if green_class == "high":
        return "protect existing green"
    if priority_score is None:
        return "none"
    if built_share >= 0.6 and priority_score >= 60.0:
        return "green roof candidate"
    if bare_grass_share >= 0.3 and priority_score >= 60.0:
        return "plant trees"
    if 0.1 <= bare_grass_share < 0.3 and priority_score >= 50.0:
        return "pocket park candidate"
    return "none"
