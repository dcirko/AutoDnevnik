# 6.1.1 Usporedba VIN servisa

**14. prosinca 2026. · Zaključeno** · [Zadatak](TASKS.md#611-usporedba-vin-servisa) · [Odluka D-034](DECISIONS.md#d-034--ručni-profil-i-planer-putovanja)

**Autor je odabrao ručni unos proširenog profila vozila.** Za Astru iz Hrvatske nijedan dostupan servis nije vratio model ni gorivo. DB.VIN je dvaput pogrešno identificirao kontrolnu Hondu. Besplatni planovi preostalih kandidata imaju ograničenja uporabe ili pohrane. Uklanjanje vPIC-a i integracija HAC-ova cjenika u planer putovanja tek slijede.

## Pristup i uvjeti uporabe

| Servis | Redovita uporaba za 0 € | Prikaz, pohrana i značenje godine |
| --- | --- | --- |
| [Auto.dev](https://docs.auto.dev/v2/products/vin-decode) | Račun i Bearer ključ. [Free](https://www.auto.dev/pricing) bez kartice, 1.000 poziva mjesečno, 5 u sekundi. Na granici pozivi staju. | [Uvjeti, čl. 4.2–4.4](https://www.auto.dev/terms) ograničavaju licencu na internu uporabu i zabranjuju izvedene baze. Free isključuje produkciju za krajnje korisnike. Trajna pohrana u korisničkom profilu nije potvrđena. `vehicle.year` ne dokazuje proizvodnju. Moguć je djelomični odgovor `207` s razlogom `market_not_covered`. |
| [DB.VIN](https://db.vin/hr/api) | Bez računa i ključa. Brojčana kvota nije objavljena u [specifikaciji](https://db.vin/openapi.json). | API predviđa prikaz u aplikaciji. [Uvjeti, čl. 5–8](https://db.vin/en/terms-of-service) ne razjašnjavaju trajnu pohranu potvrđenih polja. [Pravila privatnosti](https://db.vin/en/privacy-policy) opisuju obradu VIN-a kod pružatelja. `year` označava godinu proizvodnje i može biti prazan. |
| [CarAPI.dev](https://carapi.dev/landing/vin-decoder-api) | Račun i [token u upitu](https://docs.carapi.dev/endpoints/vin-decode), samo s poslužitelja. [100 poziva mjesečno](https://docs.carapi.dev/) bez kartice, zatim `429`. Za male osobne projekte. | [Uvjeti, čl. 5 i 5.1](https://carapi.dev/terms) dopuštaju prikaz vlasniku. Za pojedinačno dodano i potvrđeno vozilo nakon najviše 30 dana treba obnoviti podatke. Za sirove i nepotvrđene odgovore najviše 24 sata. Kraći rokovi imaju prednost. `registrationDate` u Europi označava prvu registraciju, u SAD-u može označavati 1. siječnja modelne godine. |
| [NHTSA vPIC](https://vpic.nhtsa.dot.gov/api/) | Javni otvoreni podaci, bez računa, ključa ili propisane dnevne kvote. Postoji kontrola prometa. | [FAQ](https://vpic.nhtsa.dot.gov/api/home/index/faq) ne traži posebnu licencu ni registraciju. Nije naveden rok za obnovu potvrđenih polja. Pokrivenost ovisi o američkom tržištu. `ModelYear` je modelna godina. |

## Stvarni pozivi

Prvo je ispitan Auto.dev, zatim DB.VIN uz postojeći vPIC te CarAPI.dev. Za javnu Hondu bez ključa `GET https://api.auto.dev/vin/{vin}` vratio je **401** (`API_KEY_REQUIRED`, 341 ms), a `GET https://api.carapi.dev/v1/vin-decode/{vin}` **403** (nedostaje ili ne vrijedi token, 434 ms). Ostala vozila tim servisima nisu poslana. Njihova točnost i brzina dekodiranja ostaju nepoznate.

Za svaki redak poslan je jedan HTTPS GET na `https://db.vin/api/v1/vin/{vin}` i jedan na `https://vpic.nhtsa.dot.gov/api/vehicles/DecodeVinValues/{vin}?format=json`, bez zadane godine. Mjereno je ukupno vrijeme do preuzimanja odgovora uz ograničenje od 10 s, provjeru certifikata i bez praćenja preusmjeravanja. Javni primjeri mjereni su s `curl.exe`, a privatni VIN iz memorije s `HttpClient` bez ispisa identifikatora. U tablicama su milisekunde zaokružene na najbliži cijeli broj.

**P** označava proizvodnju, **M** modelnu godinu, **R** prvu registraciju, a crtica prazno polje. DB.VIN je vratio HTTP 200 gdje nije naznačeno 404. vPIC je u svim redcima vratio HTTP 200. Brojevi u zagradama su njegovi kodovi `ErrorCode`. Samo je kod 0 bez upozorenja.

### Hrvatska i europski primjeri

Vlasnik je potvrdio podatke za Astru i dopustio provjeru na ova dva servisa. Ostali redci u ovoj tablici pokazuju ponašanje na javnim oglednim VIN-ovima. Njihove očekivane vrijednosti dolaze iz povezanih vodiča. Ne predstavljaju potvrđene registracije ni procjenu pokrivenosti tržišta.

| Očekivanje i izvor | DB.VIN | NHTSA vPIC |
| --- | --- | --- |
| Opel Astra K 1.6 CDTI, 81 kW, dizel, P 2019., registrirana u Hrvatskoj | 404, 362 ms | OPEL / — / M 2019. / — (8), 504 ms |
| [VW Passat B8](https://www.carlytics.eu/vin-decoder/volkswagen), dizel, P i M 2018., limuzina | Volkswagen / Passat / P 2018. / dizel, 295 ms. Karoserija pogrešna (`Wagon`). | VOLKSWAGEN / — / M 1988. / — (1, 5, 14, 400), 578 ms |
| [BMW serije 3, 320d Touring](https://www.carlytics.eu/vin-decoder/bmw), dizel, P i M 2014. | 404, 287 ms | BMW / — / M 1984. / — (8), 386 ms |
| [Škoda Octavia III](https://www.mrvin.com/vin-decoder/skoda/), M 2015., gorivo nepoznato | 404, 273 ms | — / — / — / — (1, 7, 400), 465 ms |
| [Renault Clio II](https://7zap.com/en/vin-decoder/renault/), M 2002., više mogućih goriva | 404, 344 ms | — / — / M 2002. / — (1, 8, 400), 325 ms |
| [Audi A4](https://7zap.com/en/vin-decoder/audi/), M 2024., gorivo nepoznato | 404, 288 ms | AUDI / — / M 1994. / — (1, 5, 14), 303 ms |

**Dodatna provjera godine.** Uz `&modelyear=` vPIC je za Passat vratio zadanu 2018. (575 ms, kodovi 1, 5, 12, 14, 400), za BMW 2014. (328 ms, 5, 12, 14), a za Audi 2024. (301 ms, 1, 5, 12, 14). Marke su ostale iste, model i gorivo prazni. Vraćanje zadane godine ne potvrđuje proizvodnju. U slučaju Astre poznata godina proizvodnje dolazi od vlasnika.

### Kontrole pogona i primjeri pružatelja

| Očekivanje i izvor | DB.VIN | NHTSA vPIC |
| --- | --- | --- |
| [Honda Accord](ARCHITECTURE.md#vanjski-api), M 2003., benzin, kontrola iz faze 6 | Hyundai / Atos / P 2002. / benzin, 403 ms. Ponovljeno s istom pogrešnom identifikacijom za 171 ms. | HONDA / Accord / M 2003. / benzin (0), 596 ms |
| [Tesla Model 3](https://autopartex.io/guides/tesla-vin-decoding), [Fremont, M 2019., električni](https://service.tesla.com/docs/Model3/ServiceManual/en-us/GUID-0C797294-574D-4EE4-8017-C339A7D58411.html) | 404, 406 ms | TESLA / Model 3 / M 2019. / Electric, BEV (1), 371 ms |
| [Toyota Prius](https://7zap.com/en/vin-decoder/toyota/), M 2012., benzinsko-električni hibrid | 404, 281 ms | TOYOTA / Prius / M 2012. / Gasoline + Electric, Strong HEV (1), 601 ms |
| [Primjer DB.VIN-a](https://db.vin/hr/api), Volkswagen Golf, P 2018., benzin prema dokumentaciji | Audi / A7 / P 2021. / dizel, 211 ms. Nijedno glavno polje ne odgovara primjeru. | VOLKSWAGEN / — / M 1999. / — (1, 5, 14, 400), 269 ms |
| [Primjer CarAPI.dev](https://carapi.dev/landing/vin-decoder-api), BMW X6, R 2016., benzin prema dokumentaciji | BMW / X6 / P 2016. / benzin, 278 ms. Proizvodnja nije neovisno potvrđena. | BMW / — / — / — (1, 11, 14, 400), 347 ms |

Kod 1 upozorava na kontrolnu znamenku, 7 na proizvođača bez odgovarajuće registracije u SAD-u, a 8 na nedostupne detalje. Za Prius tadašnji servis zbog drugog goriva ostavljao je pogon za ručnu potvrdu. Za Astru bi prikazao nepotpun prijedlog. Za Octaviju nema upotrebljivih polja. To su zaključci iz pravila servisa, a izravna mjerenja nisu prošla kroz obrazac.

Odvojeno je provjeren [ogledni BMW E46](https://7zap.com/en/vin-decoder/bmw/) s 18 znakova. DB.VIN ga odbija s 400 (161 ms), a vPIC vraća 200 s kraćim VIN-om (1.143 ms, kodovi 1, 4, 14). Tadašnja provjera odbila bi takav unos prije poziva. [Ručna provjera VIN-a](../backend/app/Http/Requests/VehicleRequest.php) i dalje traži 17 znakova. Taj primjer, ponavljanje Honde i upiti sa zadanom godinom izostavljeni su iz usporedbe.

## Usporedba prema kriterijima

| Kriterij | Nalaz |
| --- | --- |
| Marka i model, 30 % | Među šest hrvatskih i europskih primjera DB.VIN je prepoznao i marku i model samo za Passat. vPIC je prepoznao četiri marke i nijedan model. |
| Godina proizvodnje, 20 % | Od tri poznata očekivanja za Astru, Passat i BMW serije 3 DB.VIN se podudara jednom, za Passat. vPIC nema polje proizvodnje. |
| Pogon, 20 % | Od tri dizela DB.VIN je pogodio jedan, vPIC nijedan. vPIC je razlikovao benzin, električno vozilo i hibrid na kontrolama. |
| Besplatna uporaba, 15 % | vPIC ima najjasniji otvoreni pristup. DB.VIN nema objavljenu brojčanu kvotu ni jasne uvjete trajne pohrane. Auto.dev ograničava produkciju, a CarAPI.dev traži obnavljanje. |
| Brzina, 10 % | Medijan za 11 vozila iznosi 288 ms za DB.VIN i 386 ms za vPIC. Mjerenje uključuje sedam odgovora DB.VIN-a sa statusom 404. |
| Složenost integracije, 5 % | vPIC već radi. DB.VIN traži mapiranje i zaštitu od pogrešnih prijedloga. Auto.dev traži ključ i obradu djelomičnog uspjeha. CarAPI.dev traži zaštitu tokena u URL-u te praćenje rokova obnove i brisanja. |

Ukupna ocjena nije izračunata. Samo je jedno vozilo potvrđeno za Hrvatsku, a dva kandidata nisu vratila podatke bez ključa. Odbijanje pristupa ne nosi nula bodova za točnost.

## Provjera i nastavak

- U mapi `backend/` pokrenut je `php.exe ./vendor/phpunit/phpunit/phpunit --filter testVinLookup`. Na razvojnoj bazi sva četiri testa isprva su dobila 401. `php artisan migrate:status` pokazao je da migracija `add_user_session_version` čeka izvršavanje. Na privremenoj MySQL 8.4 bazi nakon obje migracije prošla su **4 testa s 41 tvrdnjom**. Tadašnji testovi koristili su simulirane odgovore i uklonjeni su zajedno s dohvatom u 6.1.3.
- Na lokalnoj razvojnoj bazi primijenjena je [postojeća migracija](../backend/database/migrations/2026_12_06_000000_add_user_session_version.php). Potvrđeni su stupac `users.session_version` sa zadanom vrijednošću 0 i status obje migracije `Ran`. Prošlo je **9 testova sa 103 tvrdnje**, uključujući sva četiri VIN testa te provjere prijave, odjave, ovlasti i deaktivacije računa.
- Dodatna skupina od četiri VIN-a iz javnih izvora nije poslana zbog moguće identifikacije stvarnih vozila bez potvrđenog dopuštenja. Nedostaju potvrđene europske izvedbe, osobito Peugeot 308, Corolla i Model 3.
- Daljnje ispitivanje VIN servisa nije preduvjet za [proširenje profila vozila](TASKS.md#612-proširenje-podataka-o-vozilu).
