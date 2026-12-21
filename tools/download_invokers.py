import os
import re
import requests
from bs4 import BeautifulSoup

BASE = "https://www.invokerscompanion.app"
LIST_URL = f"{BASE}/heroes"
OUTPUT_DIR = "invokers_images"

os.makedirs(OUTPUT_DIR, exist_ok=True)

headers = {
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)"
}

response = requests.get(LIST_URL, headers=headers, timeout=30)
response.raise_for_status()

soup = BeautifulSoup(response.text, "html.parser")

# Récupère les liens du type /heroes/nom-de-l-invoker
hero_links = set()

for a in soup.find_all("a", href=True):
    match = re.match(r"^/heroes/([a-z0-9-]+)$", a["href"])
    if match:
        hero_links.add(match.group(1))

print(f"{len(hero_links)} Invokers trouvés.")

downloaded = 0
failed = []

for slug in sorted(hero_links):
    image_url = f"{BASE}/img/heroes/{slug}.webp"
    file_path = os.path.join(OUTPUT_DIR, f"{slug}.webp")

    if os.path.exists(file_path):
        continue

    try:
        image = requests.get(image_url, headers=headers, timeout=30)
        image.raise_for_status()

        with open(file_path, "wb") as f:
            f.write(image.content)

        downloaded += 1
        print(f"OK : {slug}")

    except requests.RequestException as error:
        failed.append(slug)
        print(f"Échec : {slug} — {error}")

print(f"\nTerminé : {downloaded} images téléchargées.")
if failed:
    print(f"Échecs : {failed}")