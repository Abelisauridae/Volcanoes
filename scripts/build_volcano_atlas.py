#!/usr/bin/env python3

from __future__ import annotations

import argparse
import json
import math
import subprocess
from collections import defaultdict
from datetime import datetime, timezone
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
DATA_DIR = ROOT / "data"
RAW_DIR = DATA_DIR / "raw"

HOLOCENE_URL = (
    "https://webservices.volcano.si.edu/geoserver/GVP-VOTW/ows"
    "?service=WFS&version=1.0.0&request=GetFeature"
    "&typeName=GVP-VOTW:Smithsonian_VOTW_Holocene_Volcanoes"
    "&outputFormat=application/json"
)
PLEISTOCENE_URL = (
    "https://webservices.volcano.si.edu/geoserver/GVP-VOTW/ows"
    "?service=WFS&version=1.0.0&request=GetFeature"
    "&typeName=GVP-VOTW:Smithsonian_VOTW_Pleistocene_Volcanoes"
    "&outputFormat=application/json"
)
ERUPTIONS_URL = (
    "https://webservices.volcano.si.edu/geoserver/GVP-VOTW/ows"
    "?service=WFS&version=1.0.0&request=GetFeature"
    "&typeName=GVP-VOTW:Smithsonian_VOTW_Holocene_Eruptions"
    "&outputFormat=application/json"
)
LAND_URL = (
    "https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/"
    "ne_110m_land.geojson"
)

RAW_FILES = {
    "holocene": (RAW_DIR / "gvp-holocene-volcanoes.json", HOLOCENE_URL),
    "pleistocene": (RAW_DIR / "gvp-pleistocene-volcanoes.json", PLEISTOCENE_URL),
    "eruptions": (RAW_DIR / "gvp-holocene-eruptions.json", ERUPTIONS_URL),
    "land": (RAW_DIR / "natural-earth-land.geojson", LAND_URL),
}


def fetch_file(path: Path, url: str, refresh: bool) -> None:
    if path.exists() and not refresh:
        return
    path.parent.mkdir(parents=True, exist_ok=True)
    try:
        subprocess.run(["curl", "-Lsf", "-o", str(path), url], check=True)
    except subprocess.CalledProcessError as error:
        raise RuntimeError(
            f"Unable to refresh {path.name} from {url}. "
            "If you are in a restricted environment, download the raw files into "
            "data/raw/ first and rerun without --refresh."
        ) from error


def load_json(path: Path):
    with path.open() as handle:
        return json.load(handle)


def slugify(value: str) -> str:
    cleaned = []
    for char in (value or "").lower():
        if char.isalnum():
            cleaned.append(char)
        else:
            cleaned.append("-")
    slug = "".join(cleaned)
    while "--" in slug:
        slug = slug.replace("--", "-")
    return slug.strip("-")


def compact_text(value: str | None) -> str:
    if not value:
        return ""
    return " ".join(value.replace("\r", " ").replace("\n", " ").split())


def trim_text(value: str | None, limit: int) -> str:
    text = compact_text(value)
    if len(text) <= limit:
        return text
    shortened = text[:limit].rsplit(" ", 1)[0].strip()
    return f"{shortened}..."


def round_number(value, digits=4):
    if value is None:
        return None
    return round(float(value), digits)


def lat_lon_to_xyz(latitude: float, longitude: float) -> list[float]:
    lat = math.radians(latitude)
    lon = math.radians(longitude)
    cos_lat = math.cos(lat)
    return [
        round_number(cos_lat * math.cos(lon), 6),
        round_number(math.sin(lat), 6),
        round_number(cos_lat * math.sin(lon), 6),
    ]


def tectonic_group(value: str | None) -> str:
    text = compact_text(value)
    if not text:
        return "Unknown"
    if "/" in text:
        return text.split("/", 1)[0].strip()
    return text


def elevation_bucket(elevation: int | float | None) -> str:
    if elevation is None:
        return "Unknown"
    if elevation < 0:
        return "Below sea level"
    if elevation < 1000:
        return "0-999 m"
    if elevation < 2000:
        return "1000-1999 m"
    if elevation < 3000:
        return "2000-2999 m"
    if elevation < 4000:
        return "3000-3999 m"
    return "4000+ m"


def vei_bucket(vei: int | None) -> str:
    if vei is None:
        return "Unknown"
    if vei <= 1:
        return "VEI 0-1"
    if vei <= 3:
        return "VEI 2-3"
    if vei <= 5:
        return "VEI 4-5"
    return "VEI 6+"


def classify_style(primary_type: str, landform: str, max_vei: int | None) -> str:
    label = f"{primary_type} {landform}".lower()
    if any(term in label for term in ["maar", "tuff cone", "tuff ring"]):
        return "Hydrovolcanic"
    if any(term in label for term in ["shield", "fissure", "volcanic field"]):
        return "Effusive"
    if any(term in label for term in ["caldera", "lava dome"]):
        return "Highly explosive"
    if any(term in label for term in ["stratovolcano", "complex", "compound", "cone"]):
        if max_vei is not None and max_vei >= 6:
            return "Highly explosive"
        return "Mixed explosive"
    if max_vei is not None and max_vei >= 5:
        return "Highly explosive"
    if max_vei is not None and max_vei >= 2:
        return "Mixed explosive"
    if max_vei is not None and max_vei <= 1:
        return "Effusive"
    return "Unclassified"


def classify_status(epoch: str, evidence: str, observed_eruptions: int) -> str:
    if epoch == "Pleistocene":
        return "Extinct"
    if evidence in {"Eruption Observed", "Unrest / Holocene"} or observed_eruptions > 0:
        return "Active"
    return "Dormant"


def historical_bucket(epoch: str, observed_eruptions: int, confirmed_eruptions: int) -> str:
    if epoch == "Pleistocene":
        return "Pleistocene only"
    if observed_eruptions > 0:
        return "Observed eruptions"
    if confirmed_eruptions > 0:
        return "Holocene, not observed"
    return "No confirmed Holocene eruptions"


def prominence_score(status: str, max_vei: int | None, eruptions_total: int, observed_total: int, latest_year):
    score = eruptions_total * 1.35 + observed_total * 2.2
    if max_vei is not None:
        score += max_vei * 7.5
    if status == "Active":
        score += 28
    elif status == "Dormant":
        score += 14
    else:
        score += 4
    if latest_year:
        score += max(0, latest_year - 1800) * 0.02
    return round(score, 2)


def extract_land_rings(land_geojson):
    rings = []
    for feature in land_geojson.get("features", []):
        geometry = feature.get("geometry") or {}
        coordinates = geometry.get("coordinates") or []
        if geometry.get("type") == "Polygon":
            polygons = [coordinates]
        elif geometry.get("type") == "MultiPolygon":
            polygons = coordinates
        else:
            continue
        for polygon in polygons:
            if not polygon:
                continue
            exterior_ring = polygon[0]
            rings.append(
                [[round_number(lon, 4), round_number(lat, 4)] for lon, lat in exterior_ring]
            )
    return rings


def build_eruption_index(features):
    eruption_index = defaultdict(
        lambda: {
            "confirmed_count": 0,
            "uncertain_count": 0,
            "observed_count": 0,
            "latest_year": None,
            "earliest_year": None,
            "max_vei": None,
            "latest_items": [],
            "largest_items": [],
        }
    )

    for feature in features:
        props = feature.get("properties") or {}
        volcano_number = props.get("Volcano_Number")
        if volcano_number is None:
            continue

        is_confirmed = compact_text(props.get("Activity_Type")) == "Confirmed Eruption"
        evidence = compact_text(props.get("StartEvidenceMethod"))
        start_year = props.get("StartDateYear")
        end_year = props.get("EndDateYear")
        vei = props.get("ExplosivityIndexMax")

        item = {
            "eruption_number": props.get("Eruption_Number"),
            "year": start_year,
            "end_year": end_year,
            "vei": vei,
            "activity_type": compact_text(props.get("Activity_Type")),
            "area": compact_text(props.get("ActivityArea")),
            "method": evidence,
        }

        bucket = eruption_index[volcano_number]
        if is_confirmed:
            bucket["confirmed_count"] += 1
        else:
            bucket["uncertain_count"] += 1

        if evidence.startswith("Observations"):
            bucket["observed_count"] += 1

        if start_year is not None:
            if bucket["latest_year"] is None or start_year > bucket["latest_year"]:
                bucket["latest_year"] = start_year
            if bucket["earliest_year"] is None or start_year < bucket["earliest_year"]:
                bucket["earliest_year"] = start_year

        if vei is not None and (bucket["max_vei"] is None or vei > bucket["max_vei"]):
            bucket["max_vei"] = vei

        bucket["latest_items"].append(item)
        bucket["largest_items"].append(item)

    for stats in eruption_index.values():
        stats["latest_items"].sort(
            key=lambda item: (
                item["year"] is None,
                -(item["year"] or -999999),
                -(item["vei"] or -1),
            )
        )
        stats["largest_items"].sort(
            key=lambda item: (
                item["vei"] is None,
                -(item["vei"] or -1),
                -(item["year"] or -999999),
            )
        )
        latest = stats["latest_items"][:3]
        largest = stats["largest_items"][:2]
        merged = []
        seen = set()
        for item in latest + largest:
            key = item["eruption_number"]
            if key in seen:
                continue
            seen.add(key)
            merged.append(item)
        stats["highlights"] = merged[:4]
        del stats["latest_items"]
        del stats["largest_items"]

    return eruption_index


def build_record(feature, source_layer: str, eruption_index):
    props = feature.get("properties") or {}
    volcano_number = props.get("Volcano_Number")
    latitude = props.get("Latitude")
    longitude = props.get("Longitude")
    if volcano_number is None or latitude is None or longitude is None:
        return None

    epoch = compact_text(props.get("Geologic_Epoch")) or ("Holocene" if source_layer == "holocene" else "Pleistocene")
    primary_type = compact_text(props.get("Primary_Volcano_Type")) or "Unknown"
    landform = compact_text(props.get("Volcanic_Landform")) or "Unknown"
    evidence = compact_text(props.get("Evidence_Category"))
    eruptions = eruption_index.get(volcano_number, {})

    confirmed_eruptions = eruptions.get("confirmed_count", 0)
    observed_eruptions = eruptions.get("observed_count", 0)
    max_vei = eruptions.get("max_vei")
    latest_eruption_year = props.get("Last_Eruption_Year") or eruptions.get("latest_year")

    style = classify_style(primary_type, landform, max_vei)
    status = classify_status(epoch, evidence, observed_eruptions)
    history = historical_bucket(epoch, observed_eruptions, confirmed_eruptions)
    tectonic_setting_full = compact_text(props.get("Tectonic_Setting"))
    tectonic = tectonic_group(tectonic_setting_full)
    elevation = props.get("Elevation")

    return {
        "id": f"volcano-{volcano_number}-{slugify(props.get('Volcano_Name') or str(volcano_number))}",
        "volcano_number": volcano_number,
        "name": compact_text(props.get("Volcano_Name")) or f"Volcano {volcano_number}",
        "country": compact_text(props.get("Country")),
        "region": compact_text(props.get("Region")),
        "subregion": compact_text(props.get("Subregion")),
        "epoch": epoch,
        "status": status,
        "historical_bucket": history,
        "tectonic_setting": tectonic,
        "tectonic_setting_full": tectonic_setting_full or "Unknown",
        "eruption_style": style,
        "landform": landform,
        "primary_type": primary_type,
        "evidence": evidence or "Unknown",
        "last_eruption_year": latest_eruption_year,
        "elevation_m": elevation,
        "elevation_bucket": elevation_bucket(elevation),
        "latitude": round_number(latitude, 4),
        "longitude": round_number(longitude, 4),
        "xyz": lat_lon_to_xyz(latitude, longitude),
        "max_vei": max_vei,
        "vei_bucket": vei_bucket(max_vei),
        "confirmed_eruptions": confirmed_eruptions,
        "uncertain_eruptions": eruptions.get("uncertain_count", 0),
        "observed_eruptions": observed_eruptions,
        "latest_confirmed_eruption_year": eruptions.get("latest_year"),
        "earliest_confirmed_eruption_year": eruptions.get("earliest_year"),
        "eruption_highlights": eruptions.get("highlights", []),
        "major_rock_type": compact_text(props.get("Major_Rock_Type")) or "Unknown",
        "geological_summary": trim_text(props.get("Geological_Summary"), 420),
        "photo": {
            "url": compact_text(props.get("Primary_Photo_Link")),
            "caption": trim_text(props.get("Primary_Photo_Caption"), 220),
            "credit": compact_text(props.get("Primary_Photo_Credit")),
        },
        "prominence_score": prominence_score(
            status,
            max_vei,
            confirmed_eruptions,
            observed_eruptions,
            latest_eruption_year,
        ),
        "source_layer": source_layer,
    }


def dimension_counts(records, field):
    counts = defaultdict(int)
    for record in records:
        counts[record[field]] += 1
    return dict(sorted(counts.items(), key=lambda item: (-item[1], item[0])))


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument(
        "--refresh",
        action="store_true",
        help="Refresh cached source files before building.",
    )
    args = parser.parse_args()

    for path, url in RAW_FILES.values():
        fetch_file(path, url, refresh=args.refresh)

    holocene = load_json(RAW_FILES["holocene"][0])
    pleistocene = load_json(RAW_FILES["pleistocene"][0])
    eruptions = load_json(RAW_FILES["eruptions"][0])
    land = load_json(RAW_FILES["land"][0])

    eruption_index = build_eruption_index(eruptions.get("features", []))
    records = []

    for feature in holocene.get("features", []):
        record = build_record(feature, "holocene", eruption_index)
        if record:
            records.append(record)

    for feature in pleistocene.get("features", []):
        record = build_record(feature, "pleistocene", eruption_index)
        if record:
            records.append(record)

    records.sort(key=lambda record: (-record["prominence_score"], record["name"]))
    land_rings = extract_land_rings(land)

    preferred_default = next(
        (
            record["id"]
            for preferred_name in ["Etna", "Krakatau", "Vesuvius", "Kilauea"]
            for record in records
            if record["name"] == preferred_name
        ),
        records[0]["id"] if records else None,
    )

    payload = {
        "metadata": {
            "title": "Volcanoes of Earth Atlas",
            "snapshot_utc": datetime.now(timezone.utc).replace(microsecond=0).isoformat(),
            "default_selection_id": preferred_default,
            "counts": {
                "volcanoes_total": len(records),
                "holocene_total": len(holocene.get("features", [])),
                "pleistocene_total": len(pleistocene.get("features", [])),
                "eruption_records_total": len(eruptions.get("features", [])),
                "active_total": sum(record["status"] == "Active" for record in records),
                "dormant_total": sum(record["status"] == "Dormant" for record in records),
                "extinct_total": sum(record["status"] == "Extinct" for record in records),
            },
            "dimension_counts": {
                "status": dimension_counts(records, "status"),
                "tectonic_setting": dimension_counts(records, "tectonic_setting"),
                "eruption_style": dimension_counts(records, "eruption_style"),
                "elevation_bucket": dimension_counts(records, "elevation_bucket"),
                "vei_bucket": dimension_counts(records, "vei_bucket"),
                "historical_bucket": dimension_counts(records, "historical_bucket"),
            },
            "sources": [
                {
                    "title": "Smithsonian Global Volcanism Program Holocene volcanoes",
                    "url": "https://volcano.si.edu/",
                    "role": "Current volcano inventory, morphology, tectonic setting, photos, and summaries.",
                },
                {
                    "title": "Smithsonian Global Volcanism Program Holocene eruptions",
                    "url": "https://volcano.si.edu/search_eruption.cfm",
                    "role": "Confirmed eruption counts, latest activity years, and maximum VEI per volcano.",
                },
                {
                    "title": "Natural Earth 1:110m land polygons",
                    "url": "https://www.naturalearthdata.com/",
                    "role": "Low-resolution global land backdrop for the 3D Earth view.",
                },
            ],
            "notes": [
                "Status is atlas-derived: Active = observed or unrest Holocene volcano, Dormant = other Holocene volcano, Extinct = Pleistocene-only volcano.",
                "Eruption style is atlas-derived from volcano type, landform, and VEI profile to keep the browse model consistent across the full global set.",
                "Historical record groups observed eruptions separately from dated-but-unobserved Holocene activity.",
            ],
        },
        "land_rings": land_rings,
        "volcanoes": records,
    }

    json_path = DATA_DIR / "volcanoes-of-earth-atlas.json"
    js_path = DATA_DIR / "volcanoes-of-earth-atlas.js"

    json_text = json.dumps(payload, separators=(",", ":"), ensure_ascii=True)
    json_path.write_text(json_text + "\n")
    js_path.write_text(f"window.VOLCANOES_OF_EARTH_ATLAS_DATA = {json_text};\n")

    print(
        "Built volcano atlas with "
        f"{len(records)} volcanoes, {len(eruptions.get('features', []))} eruption records, "
        f"and {len(land_rings)} land rings."
    )


if __name__ == "__main__":
    main()
