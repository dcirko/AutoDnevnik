# Arhitektura

## Status
U fazi 2 izrađeni su početna shema baze, demonstracijski podaci i provjera pristupa bazi. Faza 3 povezuje Angular i Laravel za registraciju, prijavu, profil, javne vijesti i upravljanje vlastitim vozilima. Odabir Laravela i nastavnikovo odobrenje opisuje [D-020](DECISIONS.md#d-020--laravel-backend-i-objašnjenja-uz-implementaciju).

## Potvrđeni okvir
- PHP 8.4 i Laravel 13, MySQL 8.4; lokalni Apache i servis MySQL84 na Windowsu, Docker Compose za CI. Laravelov DB sloj koristi PDO.
- Angular/TypeScript frontend u `frontend/`, uz HTML predloške i CSS, preko vlastitog REST API-ja pristupa korisničkom računu, javnim vijestima i vlastitim vozilima.
- JSON kao primarni format razmjene.
- Uloge posjetitelja, korisnika, urednika i administratora.
- CMS za automobilske vijesti i savjete.
- Planer putovanja koristi [HAC-ov cjenik cestarine](#provjera-hac-ova-cjenika).

## Predloženi tok podataka
Preglednik šalje HTTP zahtjeve vlastitom PHP API-ju. Backend provjerava ulaze, prijavu, ulogu i vlasništvo, izvršava poslovna pravila i pristupa bazi kroz pripremljene SQL upite. Frontend obrađuje JSON odgovore i prikazuje rezultat.

Odabrano je isto porijeklo za frontend i API te autentifikacija Laravelovom sesijom s CSRF zaštitom promjena. Angular lokalno koristi relativne `/api/v1/` putanje koje razvojni poslužitelj prosljeđuje Apacheu. Lokalno koristimo HTTP isključivo na loopback adresi, a javna instalacija zahtijeva HTTPS i Secure sesijski kolačić.

## Struktura projekta
```text
docs/           projektna dokumentacija
backend/        zaseban PHP/Composer projekt
  public/       Laravelova javna PHP ulazna točka
  app/          kontroleri i buduća poslovna logika/modeli
  bootstrap/    priprema Laravela i lokalni cache
  routes/       Laravelove API rute
  config/       konfiguracija bez verzioniranih tajni
  database/     shema/migracije i razvojni početni podaci
  tests/        backend testovi
  bin/          pomoćna provjera PHP sintakse
  artisan       Laravel CLI za migracije, demo unos i razvojne naredbe
  docker/       PHP/Apache konfiguracija i Dockerfile
frontend/       Angular/TypeScript SPA, zaseban npm projekt
compose.yaml    zajedničko pokretanje backenda i baze
```
`backend/public/index.php` učitava Composer i Laravel te predaje zahtjev frameworku. `backend/bootstrap/app.php` registrira API prefiks `/api/v1`, JSON opis servisa na `/` i dogovoreni oblik grešaka bez internih detalja. `backend/routes/api.php` povezuje health rutu s `app/Http/Controllers/HealthController.php`. Kontroler prima Laravelovu DB vezu kroz dependency injection i provjerava čitanje tablice uloga. `config/database.php` definira MySQL vezu i UTC. `artisan` je CLI ulazna točka. `src/` i tehnički PHP predložak više se ne koriste; korisničko sučelje ostaje Angular u `frontend/`.

Laravel 13 instalira se Composerom (MIT licenca, točna verzija u lockfileu). PHPUnit provjerava odgovore i greške, uz transakcijske DB i stvarne HTTP testove. Registracija koristi Laravelovu validaciju i Query Builder. Prijava i provjere pristupa slijede u fazi 3.

## Vizualni identitet sučelja

Glavne stranice koriste najviše 68 rem za sadržaj. Kartice za prijavu, registraciju i profil te stupac teksta vijesti uži su radi čitljivosti. Obrasci vozila i vijesti traže potvrdu pri odlasku s nespremljenim izmjenama unutar aplikacije. Potvrde uspjeha mogu se zatvoriti i nestaju nakon pet sekundi. Pogreške ostaju uz obrazac ili polje na koje se odnose.

Službena paleta vrijedi za sve stranice, module i komponente AutoDnevnika. Globalne CSS varijable definirane su u [`frontend/src/styles.css`](../frontend/src/styles.css) i dostupne su Angularovim komponentama.

| Boja | CSS varijabla | Uporaba |
| --- | --- | --- |
| Warm Sand `#EFC07B` | `--color-accent` | Glavna akcija u prikazu, istaknuta navigacija i fokus na tamnoj podlozi. |
| Classic Navy `#0F3460` | `--color-primary` | Primarna boja identiteta, poveznice, naglašeni rubovi i fokus na svijetloj podlozi. |
| Deep Oxford Blue `#16213E` | `--color-secondary` | Podnaslovi, obrubi i tekst sekundarnih akcija te sekundarne tamne površine. |
| Dark Midnight Blue `#1A1A2E` | `--color-midnight` | Zaglavlje, druge tamne površine i kontrastni tekst na svijetlim ili pješčanim podlogama. |

- Za čist, profesionalan automobilski izgled koristi neutralne pozadine i površine za većinu sadržaja. Tamnim bojama uspostavi strukturu, a Warm Sand koristi štedljivo kako bi glavna akcija u svakoj cjelini bila prepoznatljiva.
- U stilovima komponenti koristi `var(--color-…)` prema ulozi elementa. Dodatne nijanse i stanja poput prelaska pokazivačem ili onemogućenih kontrola definiraj u globalnim stilovima, gdje ostaju dostupne svim modulima.
- Crvena označava pogrešku, jantarna upozorenje, a zelena uspjeh. Koristi varijable `--color-error`, `--color-warning` i `--color-success` s pripadajućim površinama. Stanje prenesi i tekstom ili drugom vidljivom oznakom kako bi bilo razumljivo bez raspoznavanja boja.
- Na Warm Sand koristi tamni tekst, a na tamnoj podlozi svijetli. Provjeri omjer kontrasta od najmanje 4,5 : 1 za običan tekst i 3 : 1 za veliki tekst, vidljive rubove kontrola i indikatore fokusa. Provjeri fokus tipkovnicom na svijetlim i tamnim podlogama.

- U evidencijama i pregledu troškova prikazujemo eure s dvije decimale i tabličnim brojkama. Na širem zaslonu iznose poravnavamo desno, a na užem ih stavljamo ispod opisa, iznad radnji. Odabrana vrsta evidencije zadržava tamnu podlogu pri prelasku pokazivačem.
- Podsjetnik uz tekst prikazuje razlog dospijeća. Oznaka „Uskoro” koristi upozorenje, „Dospjelo” crvenu, a „Dovršeno” zelenu površinu. Pri pogrešci zadržavamo unos i nudimo ispravak ili ponovni dohvat.

## Lokalni razvoj na Windowsu

Apache sluša na 127.0.0.1:8080 i preko PHP modula izvršava Laravel iz `backend/public/`. PHP i DBeaver koriste istu instancu MySQL-a na 127.0.0.1:3306. Laravel čita pristupne podatke i ključ iz `backend/.env`. Angularov razvojni poslužitelj sluša na portu 4200. [Instalacija i pokretanje](../README.md)

## Docker Compose (CI i ranije razvojno okruženje)
- `compose.yaml`: servis `web` gradi se iz `backend/docker/php/Dockerfile`, servis `db` koristi službenu sliku `mysql:8.4`.
- Build kontekst je `./backend`, a samo `./backend` montira se u `/var/www/html`; frontend i dokumentacija nisu dio backend kontejnera. Putanje unutar kontejnera ostaju relativne backend korijenu.
- Web koristi `php:8.4-apache`, Composer 2, dodanu ekstenziju `pdo_mysql` i `unzip` za instalaciju Composer paketa. Razvojni formatter `php-cs-fixer/shim` koristi PSR-12; nije runtime ovisnost aplikacije. Slike su vezane uz verzijsku granu; točne dobivene zakrpe evidentirati nakon pokretanja.
- Samo `backend/public/` poslužuje se pregledniku, na `127.0.0.1:8080`. Pristup popisu datoteka je isključen. Apache `FallbackResource /index.php` šalje nepostojeće putanje PHP usmjeravanju; stvarne javne resurse poslužuje normalno.
- Za lokalni pregled u DBeaveru baza je dostupna na `127.0.0.1:3307` (podesivo kroz `DB_FORWARD_PORT`). Port nije vezan na javna mrežna sučelja. Unutar Dockera aplikacija i dalje koristi `db:3306`. Podaci su u trajnom volumenu `db-data`; koristi se zaseban DB račun, ne root.
- Korijenski `.env` ostaje lokalna Compose konfiguracija; Compose prosljeđuje DB varijable procesu. Laravel ih čita kroz `env()` u konfiguraciji. Lokalni `backend/.env` sadrži `APP_KEY`, generiran jednom kroz Artisan; oba primjera `.env.example` nemaju tajne. Laravel učitava svoju dotenv podršku; ključ se ne ispisuje ni verzionira.
- CI pokreće Composer i provjere unutar kontejnera.

## Baza i vlasništvo
Shema nastaje iz `backend/database/schema.sql` i naknadnih Laravelovih migracija. Ima trinaest aplikacijskih tablica, `schema_versions` i `migrations`. Koristimo MySQL 8.4/InnoDB, UTF-8 (`utf8mb4`), primarne i strane ključeve, jedinstvene indekse i CHECK ograničenja. Svaki korisnik ima jednu ulogu, vozilo jednog vlasnika, a svaka privatna evidencija jedno vozilo. Posjetitelj je neprijavljeno stanje.

### Tablice i važna polja
| Tablica | Namjena i obavezni podaci |
| --- | --- |
| `roles` | Kod user/editor/admin i prikazni naziv |
| `users` | Uloga, ime, jedinstven e-mail, hash lozinke, aktivnost, verzija sesije i vremena izrade/izmjene |
| `categories` | Jedinstven naziv kategorije vijesti |
| `articles` | Autor, kategorija, naslov, sažetak, HTML sadržaj, nacrt/objavljeno i vremena izrade/izmjene/objave |
| `article_images` | Najviše jedna slika po vijesti: putanja, izvorni naziv, MIME, veličina, alternativni tekst; datoteka se sprema zasebno |
| `vehicles` | Vlasnik, naziv, marka, model, godina proizvodnje za nova vozila, vrsta energije i početna kilometraža. Opcionalni su identifikacija, datumi i tehnički podaci iz [profila](#vlastita-vozila). |
| `service_entries` | Vozilo, datum, kilometraža, opis i iznos EUR; radionica opcionalna |
| `energy_entries` | Vozilo i njegova vrsta energije, datum, kilometraža, količina i iznos EUR; benzin/dizel imaju oznaku punog spremnika, električno punjenje nema |
| `expenses` | Vozilo, datum, kategorija dodatnog troška, opis i iznos EUR; kilometraža opcionalna |
| `reminders` | Vozilo, naslov i datum i/ili kilometarski prag; vrijeme dovršetka i napomena opcionalni |
| `trip_plans` | Vozilo, spremljeni ulazi i izračun u JSON stupcu `snapshot`, vrijeme stvaranja i izmjene |
| `record_attachments` | Privatni prilozi pojedinog zapisa ili podsjetnika |
| `vehicle_photos` | Jedinstveni ključ vozila, binarni sadržaj, MIME tip, veličina i vremena stvaranja i izmjene |
| `schema_versions` | Verzija početne sheme, SHA-256 kontrolni zbroj i vrijeme primjene; nije poslovni entitet |
| `migrations` | Laravelova evidencija izvršenih migracija, dodana pri prijelazu na framework; nije dio izvorne poslovne sheme |

U evidencijama stvarnih troškova novac je `DECIMAL(12,2)`, količina `DECIMAL(12,3)`, kilometraža nenegativan cijeli broj. Za stvarne evidencije ne pohranjujemo izračunate ukupne troškove, prosječnu potrošnju ni dupliciranu trenutačnu kilometražu. VIN nije obavezan; kada postoji, mora imati 17 znakova i jedinstven je unutar vlasnikovih vozila. API provjerava znakove VIN-a i dinamičke granice godina.

Datumi događaja (`occurred_on`, `due_on`) lokalni su kalendarski datumi. Tehnička vremena (`created_at`, `published_at`, `completed_at` itd.) spremaju se u UTC; PDO postavlja vremensku zonu veze na UTC. Sučelje ih prikazuje u Europe/Zagreb.

### ER dijagram
Prikazane su aplikacijske tablice, polja i kardinalnosti do podfaze 6.2. Potpuna ograničenja nalaze se u SQL datoteci i migracijama. Veza vozilo–energija u SQL-u koristi složeni strani ključ `(vehicle_id, energy_type)`.

Dijagram je izdvojen iz Markdowna u zasebne datoteke:

- [PNG slika s potpunim poljima](er-diagram.png)
- [SVG vektorska slika](er-diagram.svg)
- [Mermaid pregled ključeva i veza](er-diagram.mmd)

Slike prikazuju sva polja aplikacijskih tablica i tehničku tablicu `schema_versions`. Mermaid datoteka zadržava sažeti pregled glavnih ključeva i kardinalnosti.

### Pravila brisanja i promjena
- Administracija deaktivira korisnički račun preko `is_active`. Postojeći članci i vozila ostaju vezani uz isti račun.
- Kategoriju koju koristi vijest i ulogu koju koristi korisnik nije dopušteno obrisati (`RESTRICT`).
- Brisanje članka kaskadno uklanja metapodatke slike. Urednički servis odvaja pripadajuću datoteku od posluživanih slika i nakon upisa uklanja je iz privatne pohrane.
- Brisanje vozila treba provesti u transakciji: nakon provjere vlasnika ukloniti njegove `energy_entries`, zatim vozilo. FK kaskadno uklanja servise, dodatne troškove i podsjetnike. Složeni FK energije namjerno je restriktivan zbog [MySQL pravila za CHECK i referencijalne akcije](https://dev.mysql.com/doc/refman/8.4/en/create-table-check-constraints.html); izravan pokušaj brisanja vozila s energijom zato se odbija.
- Složeni FK energije sprječava benzin za električno vozilo i promjenu vrste energije vozila koje već ima te evidencije.
- Za privatne radnje backend provjerava vlasništvo prije primjene pravila brisanja.

### Instalacija i demo podaci
`composer db:install` pokreće Laravelov `artisan migrate`. Početna migracija `2026_10_25_000000_adopt_initial_schema` na praznoj bazi primjenjuje postojeći `database/schema.sql`; već instaliranu shemu prepoznaje po `schema_versions` checksumu i očekivanim tablicama. Laravel dodaje tehničku tablicu `migrations`, bez izmjene aplikacijskih zapisa. Ako shema ne odgovara ili je instalacija djelomična, migracija odbija nastaviti; nema automatskog DROP-a/resetiranja. Početni `down()` odbija brisanje preuzete sheme. MySQL DDL nema rollback cijele instalacije. Daljnje promjene uvoditi novim migracijama, ne prepisivati SQL s već primijenjenim checksumom.

`composer db:seed` pokreće Laravelov `artisan db:seed` i `database/seeders/DatabaseSeeder.php`. Dopušten je samo uz `APP_ENV=local` i unosi izmišljene podatke u praznu bazu u transakciji. Sadrži 5 računa (dva vlasnika, urednik, admin, neaktivan korisnik), 3 kategorije, 4 vijesti (3 objavljene, 1 nacrt), 3 vozila (benzin, električno, dizel), 2 servisa, 6 točenja/punjenja, 2 dodatna troška i 4 podsjetnika. Dvije objavljene vijesti i nacrt dobivaju JPEG datoteke s alternativnim tekstom u privatnoj pohrani. Izvorne demonstracijske slike nalaze se uz seeder. Postojeće skupove demo podataka seeder preskače.

Svaki demo račun dobiva nasumičnu lozinku, a u bazu se sprema hash. Lokalni pristupni podaci čuvaju se u `backend/storage/demo-accounts.json`, izvan javnog direktorija i Gita. Aktivni demo računi mogu se prijaviti kroz isti obrazac kao i ostali korisnici.

Laravelov cache i sesije zasad koriste datoteke, bez dodatnih tablica ili Redisa. Automatsko posluživanje lokalnog storage diska isključeno je; `storage/` nije javni direktorij. SQL datoteka ostaje bajtno nepromijenjena zbog primijenjenog checksuma, pa njezina početna napomena o staroj instalacijskoj skripti ostaje povijesna; aktualna instalacija ide kroz migraciju.

## Uloge i pristup
| Uloga | Predviđeni pristup |
| --- | --- |
| Posjetitelj | Objavljene vijesti/savjeti, registracija i prijava |
| Korisnik | Vlastita vozila, evidencije, podsjetnici, privatni planovi putovanja i statistika |
| Urednik | Izrada, uređivanje, objava, povlačenje i brisanje vlastitih vijesti/savjeta te upravljanje njihovim slikama |
| Administrator | Sve vijesti, kategorije, korisnici, uloge i aktivacija/deaktivacija računa |

Na računalu se bočni izbornik sužava na ikone. Na uskom zaslonu otvara se iznad sadržaja. Ime i uloga na dnu vode na profil, a odjava vraća korisnika na prijavu. Posjetitelj u izborniku ima samo početnu stranicu, vijesti i prijavu. Do registracije dolazi s početne stranice ili preko poveznice ispod obrasca za prijavu.

Posjetitelj je neprijavljeno stanje i ne sprema se u bazu. Urednik i administrator imaju iste ovlasti nad vlastitim vozilima kao i obični korisnik. Rute vozila provjeravaju vlasnika za sve tri uloge.

## Predloženi REST API
Predlaže se prefiks `/api/v1/` i resursi za autentifikaciju, vozila, servise, gorivo, troškove, podsjetnike, članke i administraciju korisnika. Točne rute i ugovore definirati uz svaku funkcionalnost.

- `GET` čita podatke bez promjene stanja.
- `POST` stvara resurse ili pokreće odgovarajuću radnju, primjerice prijavu.
- `PATCH` djelomično mijenja resurs; `PUT` koristiti ako se uvede potpuna zamjena.
- `DELETE` briše resurs.
- Predviđeni statusi: `200`, `201`, `204`, `400`, `401`, `403`, `404`, `409`, `422`, `429` i `500`, prema ishodu zahtjeva.
- Ujednačiti JSON format grešaka; odgovor `204` nema tijelo.

API razvijamo od prve funkcionalnosti koja treba podatke. Dokumentirati ulaze, odgovore, prava pristupa, validaciju i primjere zahtjeva uz implementaciju. Prema izvornim uputama obavezna je JSON Schema za barem jedan unos i provjera valjanog/nevaljanog primjera; kandidat je stvaranje vijesti. Sam ručni pregled JSON-a nije demonstracija provjere prema shemi.

Vlastiti API prihvaća JSON za strukturirane podatke; prijenos slike može imati zasebnu zaštićenu rutu s multipart/form-data. Točan ugovor određuje se uz CMS. Javni dohvat članaka uvijek primjenjuje uvjet objavljenosti, uključujući dohvat pojedinačnog ID-a.

## Obavezna ponašanja potvrđena uputama
- Backend provjerava aktivnost računa i aktualne ovlasti pri svakom zaštićenom zahtjevu kako deaktivacija i promjena uloge ne bi ostavile stara prava u otvorenoj sesiji.
- Urednik može izraditi, urediti, objaviti, povući i obrisati vlastite vijesti te upravljati njihovim slikama. Administrator ima iste radnje nad svim vijestima.
- Slike zahtijevaju provjeru sadržaja/vrste i veličine, kontrolirana imena i pohranu bez mogućnosti izvršavanja.
- Uređivač obogaćenog teksta zahtijeva backend sanitizaciju dopuštenog HTML-a, uz biblioteku čije uvjete i ovisnosti treba provjeriti prije izbora.

## Poslovna pravila i odabiri prve verzije
Korisnik je 2026-10-24 potvrdio električna vozila, model troškova/podsjetnika, privatnost i brisanje. Detalji polja i ograničenja razrađeni su u fazi 2. Biblioteke za CMS i JSON Schemu odabrat ćemo uz te funkcionalnosti.

| Tema | Prijedlog za prvu verziju |
| --- | --- |
| PHP | Odabrano: Laravel 13 na PHP-u 8.4; biblioteke za sanitizaciju i JSON Schema validaciju odabrati uz implementaciju |
| Frontend | Angular 22 i TypeScript, standalone komponente, Router, HTML/CSS; komunikacija s PHP REST API-jem slijedi uz funkcionalnosti |
| Autentifikacija | Odabrano: Laravelova sesija i CSRF zaštita; SPA povezivanje i pravila implementirati u fazi 3 |
| Baza/okruženje | Odabrano: MySQL 8.4, PHP 8.4/Apache i Composer 2 kroz Docker Compose |
| Uloge | Korisnik, urednik, administrator; urednik/admin imaju i mogućnosti običnog korisnika nad vlastitim vozilima, bez pristupa tuđima |
| Vijesti | Jedna kategorija i jedna opcionalna slika; nacrt/objavljeno, uz vrijeme objave; povlačenje vraća u nacrt |
| Kategorije | Zabraniti brisanje kategorije koja sadrži vijesti; prvo promijeniti kategoriju tih vijesti |
| Vozilo | Novo vozilo traži naziv, marku, model, godinu proizvodnje, vrstu energije i početnu kilometražu. VIN i registracijska oznaka su opcionalni. |
| Servis | Datum, kilometraža, opis i iznos; radionica/napomena opcionalne |
| Energija | Benzin/dizel u litrama s oznakom punog spremnika; električna punjenja u kWh, bez te oznake; sve uz datum, kilometražu i iznos |
| Troškovi | Servis i gorivo nose vlastiti iznos; dodatni troškovi za registraciju, osiguranje, parking itd.; dashboard zbraja tri izvora jednom, bez kopiranja iznosa |
| Novac/jedinice | EUR, kilometri i litre; novac spremati decimalno, ne kao binarni floating point |
| Potrošnja | Benzin/dizel: od punog do punog, zbroj litara nakon početnog punog do završnog punog / razlika km × 100, uz međutočenja; prvi puni unos nije potrošnja tog intervala. Bez dovoljno podataka nema izračuna. Električno: ukupni napunjeni kWh i troškovi, bez procjene kWh/100 km i bez evidencije stanja baterije |
| Podsjetnici | Datum i/ili kilometraža, status otvoreno/dovršeno; dospjelo kad je dosegnut bilo koji prag; kilometarski status prema posljednjoj evidentiranoj kilometraži |
| Dashboard | Vozilo/razdoblje, servis/gorivo/ostali troškovi i ukupno, potrošnja kada je moguća te dospjeli/nadolazeći podsjetnici; „Uskoro” do 30 dana ili 1.000 km prije dospijeća |
| Brisanje | Vozilo s pripadajućim evidencijama nakon jasne potvrde, uz transakciju gdje treba; korisnike primarno deaktivirati |
| VIN | Ručni unos bez vanjskog dohvata, jedinstven unutar računa |

Električna vozila uključena su, LPG i hibridna vozila nisu dio početnog modela. Jedinica količine izvodi se iz vrste energije (`electricity` znači kWh, ostalo litre); količine različitih jedinica ne zbrajaju se. Trenutačna kilometraža je maksimum početne i zabilježene kilometraže iz evidencija; podsjetnik nije očitanje kilometraže. Međutablična i vremenska pravila ne može zamijeniti CHECK pojedinog retka.

### Početne rute — nakon prijelaza na Laravel

Za ručno isprobavanje trenutačnih ruta lokalni Laravel poslužuje [Swagger UI](../README.md#trying-the-api-in-swagger-ui) iz [OpenAPI specifikacije](../backend/resources/api-docs/openapi.yaml).
| Metoda / putanja | Odgovor |
| --- | --- |
| `GET /` | 200, JSON `{"data":{"name":"AutoDnevnik API"}}`; Angular je zasebno na portu 4200 |
| `GET /api/v1/health` | 200 i `{"data":{"status":"ok"}}` ako PDO može pročitati tablicu uloga |
| Nedostupna baza na health ruti | 503 i `{"error":{"code":"service_unavailable","message":"Usluga trenutačno nije dostupna."}}` |
| `HEAD` poznate rute | 200 bez tijela; standardno Laravelovo mapiranje uz `GET` |
| Druga metoda poznate rute | 405, JSON greška `method_not_allowed`, `Allow: GET, HEAD` |
| Nepoznata putanja | 404, JSON greška `not_found` |

JSON tijela ne izlažu konfiguraciju, verzije, tablice ni PDO detalje.

### Straničenje u pregledniku

[LocalList i ListPages](../frontend/src/app/list-pages.ts) služe za popise koje API već vraća u cijelosti. Pretraga, filtri i sortiranje obuhvaćaju sve primljene stavke. Promjena kriterija vraća prvu stranicu. Ako nakon brisanja nestane zadnja stranica, prikazuje se prethodna.

| Popis | Pretraga i filtri | Redoslijed | Stavki po stranici |
| --- | --- | --- | --- |
| Moja vozila | Naziv, marka, model, registracija i pogon | Dodavanje, naziv ili kilometraža | 12 |
| Spremljeni planovi | Naziv | Dodavanje, naziv ili procijenjeni trošak | 10 |
| Podsjetnici | Naziv, napomena i status | Prioritet, datum ili kilometraža, dovršeni na kraju | 10 |
| Administracija kategorija | Naziv i uporaba u vijestima | Naziv ili broj vijesti | 15 |

Kontrole se prikazuju od druge stavke, a za kategorije kad ih ima više od deset. Izbornici vozila i kategorija zadržavaju sve mogućnosti. Straničenje evidencija vozila, vijesti i korisničkih računa provodi se na poslužitelju.

### Vlastita vozila

Rute koriste postojeću sesiju i aktivni račun s ulogom `user`, `editor` ili `admin`. Za upise Laravel provjerava CSRF i čita polja iz JSON tijela. Provjera računa prethodi dohvatu vozila po ID-u, a `VehiclePolicy` provjerava vlasništvo. Tuđe i nepostojeće vozilo vraćaju isti `404`.

| Metoda i putanja | Unos i odgovor |
| --- | --- |
| `GET /api/v1/vehicles` | Bez parametara. `200` s `data` i popisom vlastitih vozila, od najnovijeg zapisa. Prazan popis je `[]`. |
| `POST /api/v1/vehicles` | Ručni unos. `201` s `data` i zapisom novog vozila. |
| `GET /api/v1/vehicles/{vehicle}` | `200` s `data` i zapisom vozila. |
| `PATCH /api/v1/vehicles/{vehicle}` | Prihvaća samo dostavljena polja ručnog unosa. `200` s `data` i ažuriranim vozilom. |
| `DELETE /api/v1/vehicles/{vehicle}` | Bez tijela. Nakon potvrde u sučelju briše vozilo i njegove evidencije u transakciji. Vraća `204` bez tijela. |
| `GET /api/v1/vehicles/{vehicle}/photo` | Vlasniku vraća sliku uz `200` ili `404` ako je nema. |
| `POST /api/v1/vehicles/{vehicle}/photo` | Polje `file` u `multipart/form-data`. Dodavanje ili zamjena vraća `204`. |
| `DELETE /api/v1/vehicles/{vehicle}/photo` | Uklanja fotografiju i vraća `204`. |

Odgovori vozila sadrže `has_photo`. Popis dodatno vraća `current_odometer_km`. Kartice, profil i prikaz odabranog vozila na početnoj učitavaju fotografiju zasebno ili prikazuju siluetu prema karoseriji. Klik na fotografiju u profilu otvara uvećani prikaz.

[Obrazac](../frontend/src/app/vehicles/vehicle-form.ts) priprema sliku prije slanja. Preglednik ponovno kodira piksele bez izvornih EXIF podataka. Laravel provjerava MIME tip, veličinu do 2 MiB i dimenzije do 1600 px po stranici. Izravan poziv API-ja sprema sadržaj koji pošalje klijent. Jedinstveni strani ključ u [migraciji](../backend/database/migrations/2026_12_31_000000_create_vehicle_photos.php) ograničava vozilo na jednu fotografiju i osigurava kaskadno brisanje. Nakon spremanja vozila obrazac šalje promjenu fotografije. Ako drugi zahtjev ne uspije, ponovni pokušaj u istom obrascu koristi ID spremljenog vozila.

Za novo vozilo obavezni su `name`, `make`, `model`, `production_year`, `energy_type` (`petrol`, `diesel` ili `electricity`) i `initial_odometer_km` (nenegativan cijeli broj). `vin` i `license_plate` mogu biti prazni. VIN se pretvara u velika slova i mora sadržavati 17 znamenki ili latiničnih slova bez I, O i Q. Jedinstven je po vlasniku. Privatni odgovori imaju `Cache-Control: no-store`.

[Proširenje tablice](../backend/database/migrations/2026_12_14_000000_expand_vehicle_profiles.php) čuva VIN, modelnu godinu i povijesni interni stupac `vin_fetched_at`. Postojeći zapisi dobivaju praznu godinu proizvodnje i datum prve registracije. Vlasnik može uređivati ostala polja bez dopune godine. Jednom unesenu godinu proizvodnje može ispraviti. Migracija odbija povratak koji bi uklonio podatke ili zahtijevao izmišljanje modelne godine.

`VehicleRequest` provjerava [polja i dopuštene vrijednosti](../backend/resources/api-docs/openapi.yaml). Od 1886. do tekuće godine dopuštena je godina proizvodnje, a opcionalna modelna godina može biti i iduća, do najviše 2100. Datum prve registracije mora biti valjan kalendarski dan do danas u zoni Europe/Zagreb. Pri izmjeni `VehicleService` zaključava vozilo, spaja promjene sa spremljenim podacima i provjerava da registracija nije prethodila godini proizvodnje. Provjera radi i kad se mijenja samo jedan podatak.

`VehicleForm` preko servisa `VehicleService` u Angularu šalje samo izmijenjena polja pri uređivanju. Izbornici i pretvorba jedinica su u [vehicle-options.ts](../frontend/src/app/vehicles/vehicle-options.ts). Obrazac i detalji prikazuju državu proizvođača prema poznatim oznakama WMI. Nepodudaranje s markom prikazuje upozorenje. Nepoznata oznaka dopušta ručni unos vozila. Postojeći podatak `production_country` ostaje sačuvan u API-ju i bazi. Obrazac prikazuje cijele KS i pretvara unos iz KS u kW na dvije decimale (1 KS = 0,73549875 kW). Učitavanje profila ne mijenja izvorni `power_kw`. Za „Ostalo” uz karoseriju, mjenjač ili emisijski standard obavezan je opis. Odabir druge opcije uklanja stari opis. Pri prelasku na električni pogon obrazac upozorava na uklanjanje spremljenog obujma i emisijske norme. Backend odbija unos tih podataka za električno vozilo. [D-035](DECISIONS.md#d-035--obavezna-polja-godine-i-snaga-vozila) i [D-036](DECISIONS.md#d-036--izbornici-i-prikaz-ručnog-profila)

Nevaljan unos, zauzeti VIN i pokušaj promjene pogona vozila s energetskim zapisima vraćaju `422` s pogreškom uz polje. Bez sesije GET vraća `401`, a nedopušten ili neaktivan račun vraća `403`. Neuspjela CSRF provjera vraća `419`. Neočekivani kvar vraća generički `500`.

### Evidencije vozila

Izbornik **Vozila** otvara zasebne prikaze servisa, točenja ili punjenja i dodatnih troškova. `VehicleRecordsService` poziva Laravel i priprema CSRF za upise. Postojeći `VehiclePolicy` provjerava vlasnika, a `VehicleRecords` ograničava pristup zapisu na odabrano vozilo i vrstu evidencije. `VehicleRecordRequest` provjerava JSON tijelo. Popisi vraćaju do 20 zapisa po stranici. Zadano se prikazuju najnoviji datumi, a za isti datum prvo veći ID.

Na ruti `GET /api/v1/vehicles/{vehicle}/records/{kind}` zahtjev `VehicleRecordIndexRequest` provjerava stranicu, redoslijed, raspon datuma i filtre za vrstu evidencije. Parametar `q` traži doslovni dio opisa ili naziva radionice, napomene uz točenje ili punjenje odnosno opisa troška. Razdoblje uključuje oba granična datuma. Dodatni troškovi imaju filtar `category`, a točenja `fuel_grade` prema pogonu. Servis primjenjuje filtre i redoslijed po datumu ili iznosu prije straničenja. Broj rezultata odnosi se na odabrane filtre, a iznosi u sažetku i grafovi na sve zapise vozila. [OpenAPI ugovor](../backend/resources/api-docs/openapi.yaml)

Servis i unos energije zahtijevaju očitanje kilometraže. Dodatni trošak može imati očitanje. Radionica je neobavezna, a napomena o servisu može se upisati u opis. Sažetak uzima najveće početno ili uneseno očitanje, pa ispravak ili brisanje prethodnog maksimuma može sniziti trenutačni prikaz. Vozilo određuje je li količina energije u litrama ili kWh. Za benzin i dizel šalje se oznaka punog spremnika, a za električno punjenje sprema se `null`.

API prima iznos i količinu kao decimalne nizove. MySQL zbraja iznose iz svake od triju evidencija u decimalnoj aritmetici, uz `UNION ALL` nad tri zasebna zbroja. Sažetak se računa na zahtjev. Upisi zaključavaju pripadajuće vozilo u transakciji, zajedno s postojećim operacijama promjene pogona i brisanja vozila. [Migracija](../backend/database/migrations/2026_12_28_000000_add_fuel_grades_and_adblue.php) dodaje neobaveznu oznaku `fuel_grade` u `energy_entries` i dopušta kategoriju `adblue` u dodatnim troškovima. `VehicleRecords` provjerava vrstu goriva uz zaključano vozilo. Benzinsko vozilo može bilježiti i LPG, a dizelsko HVO100. Za razdoblje s LPG-om i benzinom izostavljamo prosječnu potrošnju jer se pune odvojeni spremnici.

Za današnje točenje vlasnik može odabrati vrstu i pretražiti postaje. `VehicleRecordsService` zove `GET /api/v1/vehicles/{vehicle}/fuel-prices`. Laravelov `FuelPrices` dohvaća [javni cjenik Ministarstva gospodarstva](https://webservis.mzoe-gor.hr/data.gz), čuva ga 10 minuta i vraća ponude za pogon vozila. Vrijeme izmjene dolazi iz zaglavlja `Last-Modified`. Vezu čekamo do tri sekunde, cijeli odgovor do osam. Nedostupan ili nevaljan cjenik vraća `503`. Ručni unos ostaje dostupan.

Obrazac koristi datum u zoni Europe/Zagreb. [Izračun](../frontend/src/app/vehicles/fuel-price.ts) koristi cjelobrojne iznose u centima, tisućinkama eura i tisućinkama litre ili kWh. Zaokružuje tek rezultat. Zadana jedinična cijena i količina daju ukupan iznos, a cijena i iznos količinu. Iz iznosa i količine računa se efektivna jedinična cijena. Spremaju se iznos, količina i odabrana vrsta. Postaja služi samo za odabir cijene.

### Javne vijesti

Sve rute su javne i čitaju samo objavljene vijesti s datumom objave do trenutka zahtjeva.

| Metoda i putanja | Unos i odgovor |
| --- | --- |
| `GET /api/v1/articles` | Opcionalni parametri `q` (do 200 znakova, doslovan podniz naslova ili HTML sadržaja), `category_id` (pozitivan cijeli broj), `sort` (datum objave ili naslov u oba smjera) i `page` (1–2147483647, zadano 1). `200` s `data` i `meta` (`page`, `last_page`, `per_page`, `total`). Šest vijesti po stranici. Zadano najnovije prve, s ID-em silazno kod istog vremena. Nema rezultata ili stranica izvan raspona vraća prazan popis. Nevaljani parametri vraćaju `422`. |
| `GET /api/v1/articles/{articleId}` | Pozitivan cjelobrojni ID. `200` s `data`, uključujući `content_html`. Nepostojeći i neobjavljeni zapisi vraćaju `404`. |
| `GET /api/v1/articles/{articleId}/image` | `200` sa slikom JPEG, PNG ili WebP iz privatne pohrane. Nedostupna slika ili neobjavljena vijest vraća `404`. |
| `GET /api/v1/categories` | Bez parametara. `200` s `data`, popisom kategorija (`id`, `name`) poredanih po nazivu. |

Stavka vijesti sadrži `id`, `title`, `summary`, `author` (ime), `category` (`id`, `name`), `published_at` (ISO 8601, UTC) i `image` (`null` ili `url` i `alt`). Neočekivani kvar vraća generički `500`. Angular prikazuje HTML kroz ugrađenu sanitizaciju. Slike se dohvaćaju prema ID-u objavljene vijesti iz direktorija `article-images/` na lokalnom disku. U tom direktoriju API prihvaća datoteke s alfanumeričkim nazivom, crticom ili podvlakom te nastavkom JPEG, PNG ili WebP.

Početna stranica izdvaja do tri najnovije vijesti iz prvog odgovora popisa. Popis drži pretragu, kategoriju, redoslijed i stranicu u URL-u te ih zadržava pri povratku s detalja. Angularov `NewsService` vodi HTTP pozive. Laravelov `PublicArticleController` oblikuje odgovor, a `PublicArticles` dijeli upit o objavljenosti za popis, detalj i sliku.

### Uredništvo vijesti

Urednici i administratori otvaraju uredništvo iz bočne navigacije. Angular učitava popis na `/urednistvo` i zasebno učitava uređivač pri otvaranju obrasca. `CmsService` koristi isti sesijski i CSRF tok kao računi i vozila. Popis kombinira pretragu naslova s filtrima `category_id` i `status` (`draft` ili `published`). Parametar `sort` određuje redoslijed prema dodavanju ili naslovu. Povratak s obrasca čuva pretragu, filtre, redoslijed i stranicu u URL-u. Obrazac radi s postojećim kategorijama, šalje sadržaj na API i prikazuje potvrđeno stanje objave.

Na obrascu nove vijesti „Spremi nacrt” ostavlja tekst u uredništvu. Urednik može otvoriti pretpregled bez slanja obrasca. Ako je odabrao naslovnu sliku, nakon stvaranja nacrta slijedi prijenos slike s alternativnim tekstom. „Spremi i objavi” šalje zaseban zahtjev za objavu tek nakon uspješnog spremanja teksta i eventualne slike. Ako prijenos ne uspije, obrazac otvara spremljeni nacrt i zadržava datoteku i opis za ponovni pokušaj. Obrazac nakon toga provjerava stanje dohvatom uredničkog detalja. Ako objava nije uspjela, autor može odabrati „Objavi vijest” na istom nacrtu. Rubrika „Vijesti i savjeti” prikazuje objavljene vijesti, a početna stranica tri najnovije.

Laravel provjerava aktivnost i ulogu prije čitanja zapisa i provodi `ArticlePolicy` pri radu s konkretnom viješću. `CmsArticles` ograničava urednički popis na autora iz sesije i sanitizira HTML pri upisu i prvoj objavi nacrta. Dopušteni su odlomci, prijelomi reda, podebljanje, kurziv, podnaslovi, popisi i citati, bez HTML atributa. Sadržaj bez teksta nakon sanitizacije vraća pogrešku uz polje. Izvorni autor ostaje evidentiran i kada vijest uredi administrator.

Povlačenje vraća vijest u nacrt i čisti datum objave. Postojeće javne rute istim pravilom objavljenosti ograničavaju popis, detalj i sliku. Urednički odgovori koriste `Cache-Control: no-store`. [API ugovor](../backend/resources/api-docs/openapi.yaml) · [Kriteriji uredničkog toka](TASKS.md#faza-41--urednički-tok-vijesti)

Urednički detalj prikazuje privatni pregled slike i kad je vijest u nacrtu. Prijenos prihvaća JPEG, PNG ili WebP do 2 MiB i 4096 × 4096 piksela, s alternativnim tekstom do 200 znakova. Backend određuje vrstu prema sadržaju i generira naziv datoteke. Javna i privatna ruta poslužuju samo dopuštene formate uz `nosniff` i `Cache-Control: no-store`.

Promjene slike i brisanje vijesti zaključavaju pripadajuću vijest u MySQL transakciji. Zamjenska datoteka sprema se zasebno. Prethodna slika odvaja se u privatni `article-image-trash/` prije potvrde transakcije i uklanja nakon upisa. Ako upis ili izdvajanje ne uspije, postojeće se stanje zadržava, a zamjenska datoteka uklanja. Kvar završnog brisanja prijavljuje se u zapisnik. Izdvojena datoteka ostaje izvan putanja koje poslužuju javne i uredničke rute. [Odluka D-028](DECISIONS.md#d-028--slike-i-brisanje-vijesti)

### Administracija kategorija i korisnika

Administrator iz izbornika „Admin” otvara `/administracija/kategorije` i `/administracija/korisnici`. Angularovi obrasci šalju upite kroz `AdminService`, koji za promjene koristi isti CSRF tok kao profil i uredništvo. Laravel primjenjuje `account:admin` na sve rute te provjerava CSRF na zahtjevima koji mijenjaju stanje.

`AdminCategoryController` koristi `Categories` za popis, spremanje i brisanje. Administratorski popis uz svaku kategoriju vraća `articles_count`, uključujući nacrte. Javna ruta izostavlja taj podatak. Naziv ima najviše 100 znakova i jedinstven je prema postojećoj MySQL kolaciji. Strani ključ odbija brisanje kategorije s povezanom viješću, uključujući nacrt, a API vraća `409`. Sučelje traži potvrdu prije brisanja.

`AdminUserController` prikazuje račune po stranicama uz pretragu po imenu i e-mailu te filtre `role` i `is_active` (`0` ili `1`). Parametar `sort` određuje redoslijed po imenu ili redoslijedu otvaranja računa. `AdminUsers` mijenja samo ulogu i aktivnost. Istodobne promjene korisničkih ovlasti serijalizira zaključavanjem zapisa administratorske uloge u transakciji. Administrator ne može promijeniti vlastitu ulogu ni deaktivirati vlastiti račun, čak ni kad postoje drugi aktivni administratori. Vlastiti je račun označen s „Tvoj račun” i nema radnju za uređivanje pristupa.

Prijava sprema `session_version` u sesiju. `EnsureAccountAccess` na svakom zaštićenom zahtjevu provjerava aktivnost, verziju sesije i trenutačnu ulogu. Deaktivacija povećava verziju u bazi, pa ranije sesije ostaju poništene nakon ponovne aktivacije. Sesije stvorene prije migracije vrijede kao verzija `0`. Korisnik s promijenjenom ulogom dobiva aktualne ovlasti pri sljedećem zahtjevu. [API ugovor](../backend/resources/api-docs/openapi.yaml) · [Odluka D-029](DECISIONS.md#d-029--administracija-kategorija-i-računa)

### Registracija

| Metoda i putanja | Zahtjev i odgovor |
| --- | --- |
| `GET /api/v1/auth/csrf` | Javno. Vraća `204` bez tijela te postavlja sesijski kolačić `autodnevnik_session` i `XSRF-TOKEN`. |
| `POST /api/v1/auth/register` | Javno, uz Laravelovu CSRF provjeru. Prima JSON s `name`, `email`, `password` i `password_confirmation`. Vraća `201` s `data.id`, `data.name` i `data.email`. Pogreška validacije je `422` s `error.code`, `error.message` i `error.fields`. Neuspjela CSRF provjera je `419` s kodom `csrf_token_mismatch`. Neočekivani kvar vraća generički `500`. |

`Registration` vodi obrazac i prikazuje ishod. Poziva `AuthService`, koji prvo traži CSRF kolačiće pa šalje registraciju. `HttpClient` šalje vrijednost kolačića `XSRF-TOKEN` u zaglavlju `X-XSRF-TOKEN`. Laravelova grupa `web` na rutama računa pokreće sesiju i provjerava zahtjev. Sesijski kolačić ima oznaku `HttpOnly`.

`RegistrationRequest` provjerava ime do 100 znakova, valjan i jedinstven e-mail do 254 znaka te lozinku od najmanje 12 znakova i najviše 72 bajta koja se podudara s potvrdom. Nova lozinka mora sadržavati veliko i malo slovo, znamenku i poseban znak. Razmak se ne računa kao poseban znak. Pravila vrijede za registraciju i promjenu lozinke. Postojeće lozinke i dalje vrijede za prijavu. `RegistrationService` dohvaća ulogu `user`, sprema hash u `users.password_hash` i koristi Laravelov Query Builder za upis. Baza osigurava jedinstvenost e-maila i pri istodobnim upisima. `RegistrationController` oblikuje JSON odgovor i pretvara sukob e-maila pri upisu u istu pogrešku validacije. Nakon potvrde stvaranja računa obrazac nudi poveznicu na prijavu.

### Korisnička sesija i profil

| Metoda i putanja | Pristup, unos i odgovor |
| --- | --- |
| `POST /api/v1/auth/login` | Javno uz CSRF. Prima `email` i `password`. Vraća `200` s profilom i obnovljenom sesijom. Pogrešni podaci, nepostojeći i neaktivni računi vraćaju `401` s kodom `invalid_credentials`. Ograničenje je 10 zahtjeva po IP adresi u minuti (`429` uz `Retry-After`). |
| `GET /api/v1/auth/me` | Aktivni prijavljeni račun. Vraća `200` s vlastitim profilom. |
| `PATCH /api/v1/auth/me` | Aktivni prijavljeni račun uz CSRF. Prima `name` i `email` kao u registraciji uz dopušten trenutačni e-mail. Vraća `200` s ažuriranim profilom. |
| `PATCH /api/v1/auth/password` | Aktivni prijavljeni račun uz CSRF. Prima `current_password`, `password` i `password_confirmation`. Nova lozinka koristi pravila registracije. Vraća `204` i obnavlja trenutačnu sesiju. Pogrešna trenutačna lozinka vraća `422` uz polje `current_password`. |
| `POST /api/v1/auth/logout` | Aktivni prijavljeni račun uz CSRF. Poništava sesiju, obnavlja CSRF token i vraća `204`. |

Profil je `data` s poljima `id`, `name`, `email` i `role` (`user`, `editor`, `admin`). Račun za profil i lozinku određuje se isključivo iz sesije. Bez prijave zaštićena ruta vraća `401` (`unauthenticated`). Neaktivan račun dobiva `403` (`account_inactive`) i otvorena sesija se poništava. Nedopuštena uloga vraća `403` (`forbidden`). Neuspjela CSRF provjera vraća `419`, nevaljani ulazi `422`, a neočekivani kvar `500` u postojećem JSON formatu.

`Login` i `Profile` vode obrasce i prikaz. Svaki upis kroz `AuthService` počinje pozivom na `/auth/csrf`. Angular šalje kolačiće na isto porijeklo i dodaje zaglavlje `X-XSRF-TOKEN`. Laravelova CSRF zaštita prihvaća zahtjev s oznakom preglednika `Sec-Fetch-Site: same-origin` ili provjerava token.

Laravelov sesijski guard pri prijavi provjerava hash iz postojećeg stupca `users.password_hash` i mijenja identifikator sesije. Na zaštićenim rutama `EnsureAccountAccess` provjerava zapis korisnika iz sesije i dopuštene uloge rute. `AccountController` prima validirani unos iz klasa `FormRequest` i poziva `AccountService`. Promjena lozinke zaključava redak računa tijekom provjere trenutačne i upisa nove lozinke. Promjena lozinke povećava verziju sesije i obnavlja trenutačnu prijavu. Ostale sesije gube pristup pri sljedećem zaštićenom zahtjevu. Odjava vrijedi za trenutačni uređaj.

`VehiclePolicy::access` uspoređuje ID aktivnog korisnika s `vehicles.owner_id` i vrijedi za sve tri uloge. U fazi 3.5 pojedinačne rute vozila primjenjuju taj policy, a upit za popis vozila filtrira po ID-u vlasnika.

### Provjere faze 2
- Instalacija sheme prvo provjerena u novoj izoliranoj bazi, zatim primijenjena na razvojnu bazu. Privremena baza i njezine dodijeljene ovlasti uklonjene su nakon provjera.
- `backend/tests/database.php`: 20 provjera ograničenja, decimalnog zbrajanja i brisanja. Testni podaci uvijek se vraćaju rollbackom; InnoDB AUTO_INCREMENT brojači mogu preskočiti iskorištene testne brojeve.
- `backend/tests/http.php`: 8 provjera stvarnih HTTP odgovora, JSON oblika, Allow zaglavlja i nedostupnosti privatnih putanja. Pokretanje unutar web kontejnera; `TEST_BASE_URL` može promijeniti osnovnu adresu.
- Posebno provjereno privremeno zaustavljanje projektne baze: health vraća 503 bez internih detalja, nakon pokretanja ponovno 200.
- PHP sintaksa i Apache konfiguracija provjereni. Instalacija i demo unos ponovno pokrenuti bez dupliciranja/prepisivanja podataka.

## Pregled troškova i podsjetnici

Nakon prijave otvara se početna stranica. Gost vidi javni uvod i vijesti. Prijavljenom vlasniku `FleetOverview` prikazuje pregled iznad vijesti. `VehicleRecordsService.fleet` dohvaća popis vlasnikovih vozila i pregled svakog vozila za tekući i prethodnih pet mjeseci do danas po zagrebačkom vremenu. Odabir vozila filtrira već dohvaćene podatke. Iznosi se zbrajaju u centima. Brzi unos traži jedno vozilo i otvara obrazac bez spremanja. Prikazuje se do pet otvorenih obveza prema statusu i roku te do pet zadnjih zapisa po datumu događaja.

U bočnom izborniku **Vozila** otvara se Pregled, Servisi, Gorivo i punjenja, Troškovi, Podsjetnici ili Statistika. Pregled vodi na popis i detalje. Na ostalim stranicama `VehicleSection` nudi izbor vozila. Parametar `vozilo` prenosi odabir, a bez njega prikazuje se prvo vozilo s popisa. Zadržane su i postojeće poveznice na detalje i evidencije.

Komponenta `VehicleDashboard` preko servisa `VehicleRecordsService` poziva `GET /api/v1/vehicles/{vehicle}/dashboard`. Vlasnik može zadati početni i završni datum ili samo jedan. Obje su granice uključene. Prazan filtar obuhvaća sve zapise. `VehicleRecordsController` provjerava razdoblje, a `VehicleRecords` računa iznose iz istih izvora kao sažetak evidencija. Datum zapisa je kalendarski dan bez pretvorbe u UTC.

Za benzin i dizel računamo potrošnju od prvog do posljednjeg punog spremnika u razdoblju. Redoslijed određuju datum, kilometraža i ID. Litre prvog punjenja i djelomičnih točenja nakon posljednjeg punog spremnika ne ulaze u potrošnju. Nedovoljan razmak ili pad kilometraže nakon početnog punog spremnika daje `null`. Troškovi ostaju uključeni. Električna vozila prikazuju zbroj napunjenih kWh.

`ReminderController` prima `POST /api/v1/vehicles/{vehicle}/reminders`, a za pojedini zapis `PUT` i `DELETE` s nastavkom `/{reminder}`. `ReminderRequest` traži naziv, stanje dovršenosti i najmanje jedan prag. `Reminders` ograničava upite na odabrano vozilo. Dovršenost ima prednost. Otvoren podsjetnik dospijeva kad je dosegnut barem jedan prag. Prikaz razlikuje datum, kilometražu i oba razloga. Dan se računa u zoni Europe/Zagreb. Trenutačna kilometraža i podsjetnici vrijede za cijelo vozilo bez obzira na razdoblje troškova.

Parametar `history=1` uključuje mjesečne zbrojeve servisa, energije i dodatnih troškova u odabranom razdoblju, potrošnju između susjednih punih spremnika i pet zadnjih zapisa bez vremenskog ograničenja. `CostCharts` prikazuje mjesečne stupce s iznosima koji se otvaraju tipkovnicom te udjele po kategorijama. Statistika dodaje linijski graf od dva valjana intervala nadalje. Miješanje LPG-a i benzina ili pad kilometraže isključuju graf potrošnje. Za struju se vode kWh bez procjene potrošnje.

## Prilozi zapisa

U spremljenom servisu, točenju, punjenju, trošku ili podsjetniku vlasnik otvara **Prilozi**. `RecordAttachments` u sučelju poziva `VehicleRecordsService` za popis, slanje i brisanje. [API](../backend/resources/api-docs/openapi.yaml) pod `/api/v1/vehicles/{vehicle}/attachments/{kind}/{record}` provjerava sesiju, pravilo pristupa vozilu i pripadnost zapisa. `RecordAttachmentRequest` provjerava veličinu do 2 MB, nastavak i vrstu sadržaja. `RecordAttachmentController` za preuzimanje šalje datoteku kao privitak uz zabranu spremanja u predmemoriju. Popis sadrži samo naziv i ID.

[Tablica priloga](../backend/database/migrations/2026_12_30_000000_create_record_attachments.php) sadrži naziv, binarni sadržaj i strane ključeve na četiri vrste zapisa. Servis pri upisu postavlja jedan ključ i zaključava roditeljski zapis. Brisanje roditelja kaskadno briše pripadajuće priloge. Učitavanje popisa ne čita binarni sadržaj.

## Vanjski API

U podfazi 6.1 uklonjen je dohvat preko NHTSA vPIC-a. Obrazac više ne šalje VIN vanjskom servisu. Uklonjena ruta `POST /api/v1/vehicles/vin-lookup` vraća `404`. [Rezultati iz faze 6](TASKS.md#provjere-faze-6) i [usporedba pružatelja](VIN-6.1.1.md) opisuju prethodnu verziju. Vanjski servis u podfazi 6.2 je HAC.

### Provjera HAC-ova cjenika

[HAC objavljuje cjenik pod otvorenom dozvolom](https://data.gov.hr/ckan/hr/dataset/cjenik-cestarine-hac). [Upute za dohvat](https://data.gov.hr/ckan/dataset/66907a6f-29e5-4923-a3d0-d0f94ab8eaca/resource/e5bcb7bf-c12e-41f8-b0c4-d3fbc6799490/download/api-cjenik-cestarine.pdf) opisuju `GET https://www.hac.hr/api-tp/v1/toll-prices` uz Bearer token. Token se pri integraciji čuva samo na poslužitelju izvan Gita.

Dana 14. prosinca 2026. izravni zahtjev vratio je HTTP 200 i 2.484 zapisa u polju `results`. Za Zagreb – Split i Split – Zagreb polje `prices.EUR.category_I` iznosilo je 26,40 € po smjeru, u skladu s [cjenikom A1 za ulaz Zagreb](https://www.hac.hr/hr/cestarina/cjenik/a1). Odgovor daje naplatne postaje, oznaku autoceste i cijene po skupinama. Ne sadrži udaljenost putovanja.

U 380 zapisa nedostajao je `entry_id` ili `exit_id`. Primjerice, Danilo – Vodice i Danilo – Zadar istok imaju oba identifikatora prazna i različite cijene. Kod 140 zapisa obrnuti par naziva imao je drugu oznaku autoceste, a kod 12 nije pronađen obrnut par nakon uklanjanja rubnih razmaka. Planer treba prepoznati dionicu po nazivima i smjeru, ponuditi samo dostupne kombinacije i tražiti pojašnjenje kod višestrukih podudaranja. Nepoznata cijena ne znači besplatnu vožnju.

Broj zapisa i cijene mogu se mijenjati. `TollCatalog` šalje isključivo zahtjev za cijeli cjenik. TLS provjera ostaje uključena, preusmjeravanja su isključena. Rok spajanja je tri sekunde, ukupno osam. Uspješan odgovor Laravel čuva sat vremena. Pri praznoj predmemoriji dopušta se jedan pokušaj prema HAC-u u deset sekundi. Zahtjev bez ručno postavljenog tokena ili uz nedostupan servis vraća `503`. Neispravan JSON i cjenik bez ijedne uporabive cijene imaju isti ishod.

### Privatni planer putovanja

`/planer` nudi vlasnikova vozila, a `/planer?vozilo=ID` otvara odabrano vozilo. `TripEditor` preuzima prosjek benzina ili dizela iz pregleda vozila. Korisnik može promijeniti prosjek. Električna potrošnja, udaljenosti i jedinična cijena uvijek se unose ručno. `TripService` preko sesije poziva [operacije vozila](../backend/resources/api-docs/openapi.yaml) pod `/api/v1/vehicles/{vehicle}`. Za upise i izračun koristi CSRF zaštitu. `VehiclePolicy` provjerava vlasnika, a `TripPlans` ograničava upite i na vozilo i na ID plana.

U načinu **Jedan smjer** povratak se izostavlja. **Povratak istim putem** preuzima kilometre, obrće redoslijed dionica i zamjenjuje ulaz i izlaz na istoj autocesti. Ručne cestarine prenose se po smjeru. Ako odgovarajuća povratna cijena nije dostupna, **Druga ruta** omogućuje zaseban unos. Uređivanje spremljenog plana prepoznaje isti put usporedbom kilometara i obrnutih dionica. Iznosi ostaju odvojeni po smjeru.

- `GET /tolls` vraća izvor, vrijeme i dostupne cijene po skupinama. Odabir ulaza sužava izlaze. Smjer određuju uređeni par naziva bez rubnih razmaka i autocesta. Ako se cijene iste kombinacije za jednu skupinu razlikuju, ta se cijena izostavlja. Različite autoceste prikazuju se posebno uz izlaz. Unos ostaje dostupan nakon pogreške.
- `POST /trips/estimate` provjerava unos kroz `TripRequest`. Povratak se izostavlja kada je isključen. Prazan niz dionica znači izričit izbor vožnje bez cestarine. Ručna dionica nosi opis i iznos, dok cijenu HAC-ove dionice određuje poslužitelj. `TripCalculator` množi kilometre s potrošnjom i dijeli sa 100. Nezaokruženu količinu množi s jediničnom cijenom, a iznos zaokružuje na cent po smjeru. Dodatke pribraja jednom. Količine za prikaz zaokružuje na dvije decimale.
- `GET /trips` vraća sažetke, a `GET /trips/{trip}` spremljeni izračun bez poziva HAC-u. `POST /trips` i `PUT /trips/{trip}` ponavljaju izračun i uspoređuju oznaku `quote` s pregledanim rezultatom. Neslaganje vraća `409` i ostavlja plan nepromijenjen. `DELETE /trips/{trip}` briše samo odabrani plan. Brisanje vozila kaskadno briše planove.
- Planovi imaju zasebnu [migraciju](../backend/database/migrations/2026_12_14_010000_create_trip_plans.php). Nijedna evidencija stvarnih izdataka, energije, kilometraže ili podsjetnika ne koristi njihove iznose. [Odluka D-037](DECISIONS.md#d-037--spremanje-i-osvježavanje-plana-putovanja)

## Otvorene odluke
- Okruženje završne predaje.
