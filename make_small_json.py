import json
from datetime import datetime
from pathlib import Path


SOURCE_FILE = Path("games (1).json")
OUTPUT_FILE = Path("steam_d3_dashboard") / "games_last5years.json"
DATE_FORMAT = "%b %d, %Y"
USED_FIELDS = (
    "name",
    "release_date",
    "price",
    "positive",
    "negative",
    "peak_ccu",
    "genres",
    "header_image",
)


def parse_release_year(release_date):
    if not release_date:
        return None

    try:
        return datetime.strptime(release_date, DATE_FORMAT).year
    except ValueError:
        return None


def main():
    with SOURCE_FILE.open("r", encoding="utf-8") as file:
        games_dict = json.load(file)

    current_year = datetime.now().year
    min_year = current_year - 5
    filtered_games = []
    skipped_games = 0

    for appid, game in games_dict.items():
        release_year = parse_release_year(game.get("release_date"))

        if release_year is None:
            skipped_games += 1
            continue

        if release_year >= min_year:
            dashboard_game = {field: game.get(field) for field in USED_FIELDS}
            dashboard_game["appID"] = appid
            filtered_games.append(dashboard_game)

    OUTPUT_FILE.parent.mkdir(parents=True, exist_ok=True)

    with OUTPUT_FILE.open("w", encoding="utf-8") as file:
        json.dump(filtered_games, file, ensure_ascii=False, indent=2)

    print("Ukupno igara u zadnjih 5 godina:", len(filtered_games))
    print("Preskoceno zbog neispravnog ili praznog datuma:", skipped_games)
    print("Napravljen je", OUTPUT_FILE)


if __name__ == "__main__":
    main()
