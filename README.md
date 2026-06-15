# Steam Games Analytics Dashboard

Ovaj projekt je interaktivni dashboard za analizu Steam igara iz zadnjih pet godina. Dashboard prikazuje igre po žanru, godini izlaska, cijeni, ocjeni, broju reviewova i popularnosti.

## Funkcionalnosti

- filtriranje igara po žanru
- sortiranje top igara po reviewovima, ratingu, cijeni ili peak CCU
- slider za odabir godine
- animacija kroz godine
- kartice sa osnovnim statistikama
- grafovi napravljeni pomoću D3.js biblioteke

## Tehnologije

- HTML
- CSS
- JavaScript
- D3.js
- Python za pripremu JSON dataseta

## Dataset

Originalni dataset je bio prevelik za direktno učitavanje u browser, pa je pomoću skripte `make_small_json.py` napravljena manja verzija:

```text
steam_d3_dashboard/games_last5years.json
```

Ta verzija sadrži samo podatke koji se koriste u dashboardu.

Podaci za 2026. godinu nisu potpuni jer godina još nije završila, pa vrijednosti za 2026. mogu izgledati niže nego za ostale godine.

## Pokretanje projekta

Projekt treba pokrenuti preko lokalnog servera jer se podaci učitavaju iz JSON datoteke.

Najjednostavnije je pokrenuti projekt preko VS Code Live Servera i otvoriti:

```text
http://127.0.0.1:5500/steam_d3_dashboard/index.html
```

Druga opcija je pokretanje preko Python servera.

```bash
cd steam_d3_dashboard
python -m http.server 8000
```

Nakon toga otvoriti u browseru:

```text
http://localhost:8000
```

## Struktura projekta

```text
steam-project/
  make_small_json.py
  README.md
  steam_d3_dashboard/
    index.html
    style.css
    script.js
    games_last5years.json
```

## Napomena

Datoteka `games_last5years.json` je optimizirana verzija dataseta i koristi se za prikaz podataka u dashboardu.
