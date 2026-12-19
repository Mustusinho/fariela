"""Build the optional local place index; see README for source URLs and licensing."""
import csv
import io
import json
import sys
import zipfile
from pathlib import Path

cities_zip, countries_geojson, airports_csv = sys.argv[1:]
out = Path("public/atlas")
out.mkdir(exist_ok=True)


def save(name, value):
    (out / name).write_text(json.dumps(value, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")


# Integer thousandths of a degree; keep islands, holes and shared borders.
polygons = []
for feature in json.loads(Path(countries_geojson).read_text(encoding="utf-8"))["features"]:
    code = feature["properties"]["ISO_A2_EH"]
    if code == "-99":
        continue
    geometry = feature["geometry"]
    parts = geometry["coordinates"] if geometry["type"] == "MultiPolygon" else [geometry["coordinates"]]
    for part in parts:
        rings = [[round(n * 1000) for point in ring for n in point[:2]] for ring in part]
        x, y = rings[0][::2], rings[0][1::2]
        polygons.append([code, min(x), min(y), max(x), max(y), rings])
save("borders.json", polygons)

# Rank homonyms by population; omit neighborhoods and historical settlements.
cities = []
with zipfile.ZipFile(cities_zip) as archive, archive.open("cities15000.txt") as raw:
    for row in csv.reader(io.TextIOWrapper(raw, encoding="utf-8"), delimiter="\t", quoting=csv.QUOTE_NONE):
        if row[7] == "PPL" or row[7].startswith(("PPLA", "PPLC", "PPLG")):
            cities.append((int(row[14]), [row[1], row[8], round(float(row[4]), 4), round(float(row[5]), 4), row[17]]))
save("cities.json", [city for _, city in sorted(cities, reverse=True)])

airports = []
with open(airports_csv, encoding="utf-8") as raw:
    for row in csv.DictReader(raw):
        if row["scheduled_service"] == "yes" and row["iata_code"] and row["type"].endswith("_airport"):
            airports.append([row["name"], row["iso_country"], round(float(row["latitude_deg"]), 4),
                             round(float(row["longitude_deg"]), 4), row["iata_code"]])
save("airports.json", airports)
