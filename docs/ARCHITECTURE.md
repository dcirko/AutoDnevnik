# Arhitektura

## Status
U fazi 2 izrađeni su početna shema baze, demonstracijski podaci i provjera pristupa bazi. Faza 3 povezuje Angular i Laravel za registraciju, prijavu, profil, javne vijesti i upravljanje vlastitim vozilima. Odabir Laravela i nastavnikovo odobrenje opisuje [D-020](DECISIONS.md#d-020--laravel-backend-i-objašnjenja-uz-implementaciju).

## Potvrđeni okvir
- PHP 8.4 i Laravel 13, MySQL 8.4; lokalni Apache i servis MySQL84 na Windowsu, Docker Compose za CI. Laravelov DB sloj koristi PDO.
- Angular/TypeScript frontend u `frontend/`, uz HTML predloške i CSS, preko vlastitog REST API-ja pristupa korisničkom računu, javnim vijestima i vlastitim vozilima.
- JSON kao primarni format razmjene.
- Uloge posjetitelja, korisnika, urednika i administratora.
- CMS za automobilske vijesti i savjete.
- Barem jedna vanjska API integracija, prvenstveno VIN dekoder.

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
Shema nastaje iz `backend/database/schema.sql` i naknadnih Laravelovih migracija. Ima deset aplikacijskih tablica, `schema_versions` i `migrations`. Koristimo MySQL 8.4/InnoDB, UTF-8 (`utf8mb4`), primarne i strane ključeve, jedinstvene indekse i CHECK ograničenja. Svaki korisnik ima jednu ulogu, vozilo jednog vlasnika, a svaka privatna evidencija jedno vozilo. Posjetitelj je neprijavljeno stanje.

### Tablice i važna polja
| Tablica | Namjena i obavezni podaci |
| --- | --- |
| `roles` | Kod user/editor/admin i prikazni naziv |
| `users` | Uloga, ime, jedinstven e-mail, hash lozinke, aktivnost, verzija sesije i vremena izrade/izmjene |
| `categories` | Jedinstven naziv kategorije vijesti |
| `articles` | Autor, kategorija, naslov, sažetak, HTML sadržaj, nacrt/objavljeno i vremena izrade/izmjene/objave |
| `article_images` | Najviše jedna slika po vijesti: putanja, izvorni naziv, MIME, veličina, alternativni tekst; datoteka se sprema zasebno |
| `vehicles` | Vlasnik, naziv, marka, model, godina, vrsta energije i početna kilometraža; VIN/registracija/vrijeme VIN dohvata opcionalni |
| `service_entries` | Vozilo, datum, kilometraža, opis i iznos EUR; radionica opcionalna |
| `energy_entries` | Vozilo i njegova vrsta energije, datum, kilometraža, količina i iznos EUR; benzin/dizel imaju oznaku punog spremnika, električno punjenje nema |
| `expenses` | Vozilo, datum, kategorija dodatnog troška, opis i iznos EUR; kilometraža opcionalna |
| `reminders` | Vozilo, naslov i datum i/ili kilometarski prag; vrijeme dovršetka i napomena opcionalni |
| `schema_versions` | Verzija početne sheme, SHA-256 kontrolni zbroj i vrijeme primjene; nije poslovni entitet |
| `migrations` | Laravelova evidencija izvršenih migracija, dodana pri prijelazu na framework; nije dio izvorne poslovne sheme |

Novac je `DECIMAL(12,2)`, količina `DECIMAL(12,3)`, kilometraža nenegativan cijeli broj. Ne pohranjujemo izračunate ukupne troškove, prosječnu potrošnju ni dupliciranu trenutačnu kilometražu. VIN nije obavezan; kada postoji, mora imati 17 znakova i jedinstven je unutar vlasnikovih vozila. Stroža provjera VIN znakova i dinamička granica godine slijede uz API validaciju.

Datumi događaja (`occurred_on`, `due_on`) lokalni su kalendarski datumi. Tehnička vremena (`created_at`, `published_at`, `completed_at` itd.) spremaju se u UTC; PDO postavlja vremensku zonu veze na UTC. Sučelje ih prikazuje u Europe/Zagreb.

### ER dijagram
Prikazane su aplikacijske tablice, polja i kardinalnosti do faze 4. Potpuna ograničenja nalaze se u SQL datoteci i migracijama. Veza vozilo–energija u SQL-u koristi složeni strani ključ `(vehicle_id, energy_type)`.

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
| Korisnik | Vlastita vozila, evidencije, podsjetnici i statistika |
| Urednik | Izrada, uređivanje, objava, povlačenje i brisanje vlastitih vijesti/savjeta te upravljanje njihovim slikama |
| Administrator | Sve vijesti, kategorije, korisnici, uloge i aktivacija/deaktivacija računa |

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
| Vozilo | Obavezni su naziv, marka, model, modelna godina, pogon i početna kilometraža. VIN i registracijska oznaka su opcionalni. |
| Servis | Datum, kilometraža, opis i iznos; radionica/napomena opcionalne |
| Energija | Benzin/dizel u litrama s oznakom punog spremnika; električna punjenja u kWh, bez te oznake; sve uz datum, kilometražu i iznos |
| Troškovi | Servis i gorivo nose vlastiti iznos; dodatni troškovi za registraciju, osiguranje, parking itd.; dashboard zbraja tri izvora jednom, bez kopiranja iznosa |
| Novac/jedinice | EUR, kilometri i litre; novac spremati decimalno, ne kao binarni floating point |
| Potrošnja | Benzin/dizel: od punog do punog, zbroj litara nakon početnog punog do završnog punog / razlika km × 100, uz međutočenja; prvi puni unos nije potrošnja tog intervala. Bez dovoljno podataka nema izračuna. Električno: ukupni napunjeni kWh i troškovi, bez procjene kWh/100 km i bez evidencije stanja baterije |
| Podsjetnici | Datum i/ili kilometraža, status otvoreno/dovršeno; dospjelo kad je dosegnut bilo koji prag; kilometarski status prema posljednjoj evidentiranoj kilometraži |
| Dashboard | Vozilo/razdoblje, servis/gorivo/ostali troškovi i ukupno, potrošnja kada je moguća te dospjeli/nadolazeći podsjetnici; prag za nadolazeće dogovoriti |
| Brisanje | Vozilo s pripadajućim evidencijama nakon jasne potvrde, uz transakciju gdje treba; korisnike primarno deaktivirati |
| VIN | Poziv na izričitu radnju, rezultat predlaže polja koja korisnik potvrđuje; nepotpun rezultat ne blokira ručni unos |

Električna vozila uključena su, LPG i hibridna vozila nisu dio početnog modela. Jedinica količine izvodi se iz vrste energije (`electricity` znači kWh, ostalo litre); količine različitih jedinica ne zbrajaju se. Trenutačna kilometraža bit će maksimum početne i zabilježene kilometraže iz evidencija; podsjetnik nije očitanje kilometraže. Provjeru vremenskog redoslijeda/ispravaka povijesnih očitanja i prag "uskoro" razraditi uz CRUD i dashboard. Međutablična i vremenska pravila ne može zamijeniti CHECK pojedinog retka.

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

### Vlastita vozila

Rute koriste postojeću sesiju i aktivni račun s ulogom `user`, `editor` ili `admin`. Za upise Laravel provjerava CSRF i čita polja iz JSON tijela. Provjera računa prethodi dohvatu vozila po ID-u, a `VehiclePolicy` provjerava vlasništvo. Tuđe i nepostojeće vozilo vraćaju isti `404`.

| Metoda i putanja | Unos i odgovor |
| --- | --- |
| `GET /api/v1/vehicles` | Bez parametara. `200` s `data` i popisom vlastitih vozila, od najnovijeg zapisa. Prazan popis je `[]`. |
| `POST /api/v1/vehicles` | Ručni unos. `201` s `data` i zapisom novog vozila. |
| `GET /api/v1/vehicles/{vehicle}` | `200` s `data` i zapisom vozila. |
| `PATCH /api/v1/vehicles/{vehicle}` | Prihvaća samo dostavljena polja ručnog unosa. `200` s `data` i ažuriranim vozilom. |
| `DELETE /api/v1/vehicles/{vehicle}` | Bez tijela. Nakon potvrde u sučelju briše vozilo i njegove evidencije u transakciji. Vraća `204` bez tijela. |

Ručni unos traži `name`, `make`, `model`, `model_year`, `energy_type` (`petrol`, `diesel` ili `electricity`) i `initial_odometer_km` (nenegativan cijeli broj). `vin` i `license_plate` mogu biti prazni. VIN ima 17 znakova, normalizira se na velika slova i jedinstven je unutar vozila vlasnika. Javni ugovor zapisa vozila vraća `id` i polja ručnog unosa. Odgovori s privatnim podacima imaju `Cache-Control: no-store`.

Modelna godina je od 1886. do tekuće godine u zoni Europe/Zagreb uvećane za jedan, do najviše 2100 prema ograničenju baze. VIN koristi znamenke i latinična slova bez I, O i Q.

Nevaljan unos, zauzeti VIN i pokušaj promjene pogona vozila s energetskim zapisima vraćaju `422` s pogreškom uz polje. Bez sesije GET vraća `401`, a nedopušten ili neaktivan račun vraća `403`. Neuspjela CSRF provjera vraća `419`. Neočekivani kvar vraća generički `500`.

### Evidencije vozila

Poveznica **Evidencije vozila** na detalju vozila otvara Angularov prikaz servisa, točenja ili punjenja i dodatnih troškova. `VehicleRecordsService` poziva Laravel i priprema CSRF za upise. Postojeći `VehiclePolicy` provjerava vlasnika, a `VehicleRecords` ograničava pristup zapisu na odabrano vozilo i vrstu evidencije. `VehicleRecordRequest` provjerava JSON tijelo. Popisi vraćaju 20 zapisa po stranici, od novijeg datuma i ID-a. [OpenAPI ugovor](../backend/resources/api-docs/openapi.yaml)

Servis i unos energije zahtijevaju očitanje kilometraže. Dodatni trošak može imati očitanje. Radionica je neobavezna, a napomena o servisu može se upisati u opis. Sažetak uzima najveće početno ili uneseno očitanje, pa ispravak ili brisanje prethodnog maksimuma može sniziti trenutačni prikaz. Vozilo određuje je li količina energije u litrama ili kWh. Za benzin i dizel šalje se oznaka punog spremnika, a za električno punjenje sprema se `null`.

API prima iznos i količinu kao decimalne nizove. MySQL zbraja iznose iz svake od triju evidencija u decimalnoj aritmetici, uz `UNION ALL` nad tri zasebna zbroja. Sažetak se računa na zahtjev. Upisi zaključavaju pripadajuće vozilo u transakciji, zajedno s postojećim operacijama promjene pogona i brisanja vozila. Koriste se postojeći stupci i ograničenja baze.

### Javne vijesti

Sve rute su javne i čitaju samo objavljene vijesti s datumom objave do trenutka zahtjeva.

| Metoda i putanja | Unos i odgovor |
| --- | --- |
| `GET /api/v1/articles` | Opcionalni parametri `q` (do 200 znakova, doslovan podniz naslova ili HTML sadržaja), `category_id` (pozitivan cijeli broj) i `page` (1–2147483647, zadano 1). `200` s `data` i `meta` (`page`, `last_page`, `per_page`, `total`). Šest vijesti po stranici, najnovije prve, s ID-em silazno kod istog vremena. Nema rezultata ili stranica izvan raspona vraća prazan popis. Nevaljani parametri vraćaju `422`. |
| `GET /api/v1/articles/{articleId}` | Pozitivan cjelobrojni ID. `200` s `data`, uključujući `content_html`. Nepostojeći i neobjavljeni zapisi vraćaju `404`. |
| `GET /api/v1/articles/{articleId}/image` | `200` sa slikom JPEG, PNG ili WebP iz privatne pohrane. Nedostupna slika ili neobjavljena vijest vraća `404`. |
| `GET /api/v1/categories` | Bez parametara. `200` s `data`, popisom kategorija (`id`, `name`) poredanih po nazivu. |

Stavka vijesti sadrži `id`, `title`, `summary`, `author` (ime), `category` (`id`, `name`), `published_at` (ISO 8601, UTC) i `image` (`null` ili `url` i `alt`). Neočekivani kvar vraća generički `500`. Angular prikazuje HTML kroz ugrađenu sanitizaciju. Slike se dohvaćaju prema ID-u objavljene vijesti iz direktorija `article-images/` na lokalnom disku. U tom direktoriju API prihvaća datoteke s alfanumeričkim nazivom, crticom ili podvlakom te nastavkom JPEG, PNG ili WebP.

Početna stranica izdvaja do tri najnovije vijesti iz prvog odgovora popisa. Popis drži pretragu, kategoriju i stranicu u URL-u te ih zadržava pri povratku s detalja. Angularov `NewsService` vodi HTTP pozive. Laravelov `PublicArticleController` oblikuje odgovor, a `PublicArticles` dijeli upit o objavljenosti za popis, detalj i sliku.

### Uredništvo vijesti

Urednici i administratori otvaraju uredništvo iz profila. Angular učitava popis na `/urednistvo` i zasebno učitava uređivač pri otvaranju obrasca. `CmsService` koristi isti sesijski i CSRF tok kao računi i vozila. Obrazac radi s postojećim kategorijama, šalje sadržaj na API i prikazuje potvrđeno stanje objave.

Laravel provjerava aktivnost i ulogu prije čitanja zapisa i provodi `ArticlePolicy` pri radu s konkretnom viješću. `CmsArticles` ograničava urednički popis na autora iz sesije i sanitizira HTML pri upisu i prvoj objavi nacrta. Dopušteni su odlomci, prijelomi reda, podebljanje, kurziv, podnaslovi, popisi i citati, bez HTML atributa. Sadržaj bez teksta nakon sanitizacije vraća pogrešku uz polje. Izvorni autor ostaje evidentiran i kada vijest uredi administrator.

Povlačenje vraća vijest u nacrt i čisti datum objave. Postojeće javne rute istim pravilom objavljenosti ograničavaju popis, detalj i sliku. Urednički odgovori koriste `Cache-Control: no-store`. [API ugovor](../backend/resources/api-docs/openapi.yaml) · [Kriteriji uredničkog toka](TASKS.md#faza-41--urednički-tok-vijesti)

Urednički detalj prikazuje privatni pregled slike i kad je vijest u nacrtu. Prijenos prihvaća JPEG, PNG ili WebP do 2 MiB i 4096 × 4096 piksela, s alternativnim tekstom do 200 znakova. Backend određuje vrstu prema sadržaju i generira naziv datoteke. Javna i privatna ruta poslužuju samo dopuštene formate uz `nosniff` i `Cache-Control: no-store`.

Promjene slike i brisanje vijesti zaključavaju pripadajuću vijest u MySQL transakciji. Zamjenska datoteka sprema se zasebno. Prethodna slika odvaja se u privatni `article-image-trash/` prije potvrde transakcije i uklanja nakon upisa. Ako upis ili izdvajanje ne uspije, postojeće se stanje zadržava, a zamjenska datoteka uklanja. Kvar završnog brisanja prijavljuje se u zapisnik. Izdvojena datoteka ostaje izvan putanja koje poslužuju javne i uredničke rute. [Odluka D-028](DECISIONS.md#d-028--slike-i-brisanje-vijesti)

### Administracija kategorija i korisnika

Administrator iz profila otvara `/administracija/kategorije` i `/administracija/korisnici`. Angularovi obrasci šalju upite kroz `AdminService`, koji za promjene koristi isti CSRF tok kao profil i uredništvo. Laravel primjenjuje `account:admin` na sve rute te provjerava CSRF na zahtjevima koji mijenjaju stanje.

`AdminCategoryController` koristi `Categories` za popis, spremanje i brisanje. Isti se popis čita i javnom rutom kategorija. Naziv ima najviše 100 znakova i jedinstven je prema postojećoj MySQL kolaciji. Strani ključ odbija brisanje kategorije s povezanom viješću, uključujući nacrt, a API vraća `409`. Sučelje traži potvrdu prije brisanja.

`AdminUserController` prikazuje račune po stranicama uz pretragu po imenu i e-mailu. `AdminUsers` mijenja samo ulogu i aktivnost. Istodobne promjene korisničkih ovlasti serijalizira zaključavanjem zapisa administratorske uloge u transakciji. Posljednji aktivni administrator zadržava ulogu i aktivni status.

Prijava sprema `session_version` u sesiju. `EnsureAccountAccess` na svakom zaštićenom zahtjevu provjerava aktivnost, verziju sesije i trenutačnu ulogu. Deaktivacija povećava verziju u bazi, pa ranije sesije ostaju poništene nakon ponovne aktivacije. Sesije stvorene prije migracije vrijede kao verzija `0`. Korisnik s promijenjenom ulogom dobiva aktualne ovlasti pri sljedećem zahtjevu. [API ugovor](../backend/resources/api-docs/openapi.yaml) · [Odluka D-029](DECISIONS.md#d-029--administracija-kategorija-i-računa)

### Registracija

| Metoda i putanja | Zahtjev i odgovor |
| --- | --- |
| `GET /api/v1/auth/csrf` | Javno. Vraća `204` bez tijela te postavlja sesijski kolačić `autodnevnik_session` i `XSRF-TOKEN`. |
| `POST /api/v1/auth/register` | Javno, uz Laravelovu CSRF provjeru. Prima JSON s `name`, `email`, `password` i `password_confirmation`. Vraća `201` s `data.id`, `data.name` i `data.email`. Pogreška validacije je `422` s `error.code`, `error.message` i `error.fields`. Neuspjela CSRF provjera je `419` s kodom `csrf_token_mismatch`. Neočekivani kvar vraća generički `500`. |

`Registration` vodi obrazac i prikazuje ishod. Poziva `AuthService`, koji prvo traži CSRF kolačiće pa šalje registraciju. `HttpClient` šalje vrijednost kolačića `XSRF-TOKEN` u zaglavlju `X-XSRF-TOKEN`. Laravelova grupa `web` na rutama računa pokreće sesiju i provjerava zahtjev. Sesijski kolačić ima oznaku `HttpOnly`.

`RegistrationRequest` provjerava ime do 100 znakova, valjan i jedinstven e-mail do 254 znaka te lozinku od najmanje 12 znakova i najviše 72 bajta koja se podudara s potvrdom. `RegistrationService` dohvaća ulogu `user`, sprema hash u `users.password_hash` i koristi Laravelov Query Builder za upis. Baza osigurava jedinstvenost e-maila i pri istodobnim upisima. `RegistrationController` oblikuje JSON odgovor i pretvara sukob e-maila pri upisu u istu pogrešku validacije. Nakon potvrde stvaranja računa obrazac nudi poveznicu na prijavu.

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

Laravelov sesijski guard pri prijavi provjerava hash iz postojećeg stupca `users.password_hash` i mijenja identifikator sesije. Na zaštićenim rutama `EnsureAccountAccess` provjerava zapis korisnika iz sesije i dopuštene uloge rute. `AccountController` prima validirani unos iz klasa `FormRequest` i poziva `AccountService`. Promjena lozinke zaključava redak računa tijekom provjere trenutačne i upisa nove lozinke. Promjena lozinke i odjava upravljaju trenutačnom sesijom na uređaju s kojeg je radnja pokrenuta.

`VehiclePolicy::access` uspoređuje ID aktivnog korisnika s `vehicles.owner_id` i vrijedi za sve tri uloge. U fazi 3.5 pojedinačne rute vozila primjenjuju taj policy, a upit za popis vozila filtrira po ID-u vlasnika.

### Provjere faze 2
- Instalacija sheme prvo provjerena u novoj izoliranoj bazi, zatim primijenjena na razvojnu bazu. Privremena baza i njezine dodijeljene ovlasti uklonjene su nakon provjera.
- `backend/tests/database.php`: 20 provjera ograničenja, decimalnog zbrajanja i brisanja. Testni podaci uvijek se vraćaju rollbackom; InnoDB AUTO_INCREMENT brojači mogu preskočiti iskorištene testne brojeve.
- `backend/tests/http.php`: 8 provjera stvarnih HTTP odgovora, JSON oblika, Allow zaglavlja i nedostupnosti privatnih putanja. Pokretanje unutar web kontejnera; `TEST_BASE_URL` može promijeniti osnovnu adresu.
- Posebno provjereno privremeno zaustavljanje projektne baze: health vraća 503 bez internih detalja, nakon pokretanja ponovno 200.
- PHP sintaksa i Apache konfiguracija provjereni. Instalacija i demo unos ponovno pokrenuti bez dupliciranja/prepisivanja podataka.

## Vanjski API
Za prijedlog projekta odabran je NHTSA vPIC. [Dokumentacija](https://vpic.nhtsa.dot.gov/api/) i [FAQ](https://vpic.nhtsa.dot.gov/api/home/index/faq) provjereni su 2026-10-20. Javan je i ne zahtijeva registraciju/ključ; servis ima automatsku kontrolu prometa, pa ga ne tretirati kao neograničen resurs. Pokrivenost stranih vozila ovisi o registraciji proizvođača za američko tržište.

Predviđeni zahtjev je `GET /vehicles/DecodeVinValues/{vin}?format=json&modelyear={godina}`. Poziv dolazi iz backenda na izričitu korisničku radnju, s timeoutom 10 sekundi. Godinu poslati kada je poznata. Dohvaćena polja `Make`, `Model`, `ModelYear` i `FuelTypePrimary` samo su prijedlog za potvrdu korisnika; prazna/nepouzdana polja ne prepisuju njegov unos.

Stvarni javni primjer iz dokumentacije, `/vehicles/DecodeVinValues/5UXWX7C5*BA?format=json&modelyear=2011`, provjeren je iz PowerShella 2026-10-20: HTTP 200, JSON, jedan rezultat, BMW / X3 / 2011 / Gasoline, `ErrorCode=6`. Primjer koristi djelomičan VIN, stoga HTTP 200 sam po sebi nije dokaz potpunog dekodiranja. Pri implementaciji obraditi i API-jeve `ErrorCode`/`ErrorText`, ne samo HTTP status. To je provjera prikladnosti servisa, ne dovršena integracija u aplikaciji.

Ne obećavamo potpunu pokrivenost hrvatskih/europskih vozila. Ručni unos ostaje dostupan. Prije faze 6 ponoviti provjeru dostupnosti i reprezentativnih VIN-ova; drugog pružatelja uvoditi tek ako se pokaže potrebnim, uz dokumentiranu zamjenu.

## Otvorene odluke
- Ugovori za preostale module, uključujući CMS.
- Provjera pokrivenosti odabranog VIN servisa prije integracije.
- Validacija povijesnih očitanja i detalji prikaza podsjetnika/obračuna statistike kroz budući API.
- Okruženje završne predaje.
