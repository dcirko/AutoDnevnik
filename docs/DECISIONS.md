# Važne odluke

Ovdje bilježimo potvrđene odluke, njihov razlog i eventualne kasnije zamjene. Otvoreni prijedlozi ostaju u `ARCHITECTURE.md` i `TASKS.md` dok ih ne potvrdimo.

## D-001 — Postupni razvoj s prioritetom zahtjeva kolegija
- **Datum:** 2026-10-18
- **Status:** potvrđeno korisnikovim početnim smjernicama
- **Odluka:** prvo ispuniti obavezne zahtjeve kolegija, a dodatne mogućnosti uvoditi naknadno. Izbjegavati nepotreban overengineering.
- **Razlog:** projekt mora ostati izvediv, razumljiv i usklađen s kriterijima kolegija.

## D-002 — Početna dokumentacija u pet datoteka
- **Datum:** 2026-10-18
- **Status:** potvrđeno korisnikovim početnim smjernicama
- **Odluka:** koristiti `PROJECT.md`, `REQUIREMENTS.md`, `ARCHITECTURE.md`, `TASKS.md` i `DECISIONS.md` u `docs/`. API, bazu i testiranje zasad opisivati u postojećim dokumentima.
- **Razlog:** održati mali broj korisnih dokumenata. `PROJECT.md` i `REQUIREMENTS.md` glavni su izvor istine; `TASKS.md` prati rad, a ovaj dokument pamti odluke i razloge.
- **Pravilo održavanja:** kod većih promjena ažurirati pogođene dokumente u istoj promjeni.

## D-003 — Tehnološki okvir i API
- **Datum:** 2026-10-18
- **Status:** potvrđeno korisnikovim početnim smjernicama
- **Odluka:** PHP backend, relacijska baza, HTML/CSS/JavaScript frontend, vlastiti REST API koji aplikacija koristi, JSON kao primarni format i barem jedan vanjski API. Razvoj pratiti kroz Git/GitHub.
- **Razlog:** usklađenost s projektnim smjerom i navedenim zahtjevima kolegija.
- **Otvoreno:** MySQL ili PostgreSQL, pružatelj vanjskog API-ja i detalji implementacije. VIN dekoder ima prioritet pri izboru integracije.

## D-004 — Uvjet za PHP framework
- **Datum:** 2026-10-18
- **Status:** potvrđeno korisnikovim početnim smjernicama
- **Odluka:** framework koristiti samo ako postoji opravdana potreba i ako je dopušten ili dogovoren s profesorom.
- **Razlog:** jednostavnost razvoja i poštovanje pravila kolegija.
- **Napomena:** nijedan framework još nije odabran; ni pristup bez frameworka još nije konačno potvrđen.

## D-005 — Samostalan rad i odobrena tema
- **Datum:** 2026-10-19
- **Status:** potvrđeno korisnikovim odgovorom
- **Odluka:** AutoDnevnik se izrađuje samostalno; korisnik potvrđuje da je tema odobrena.
- **Otvoreno:** točan LMS rok, status formalne prijave i zasebna tema/predložak seminara. Okvirni kraj godine nije potvrđeni datum predaje.

## D-006 — Opseg prve cjelovite verzije
- **Datum:** 2026-10-19
- **Status:** potvrđeno korisnikovim odgovorom na prijedlog opsega
- **Odluka:** vlastita vozila, servisi, gorivo/kilometraža, troškovi, jednostavan dashboard i podsjetnici unutar aplikacije, uz obavezni javni dio, CMS, administraciju i API-je.
- **Razlog:** zaokružen tematski proizvod uz kontroliran opseg. E-mail podsjetnici nisu uključeni u prvu verziju.
- **Otvoreno:** polja, obračuni i tehnički izbori ostaju prijedlozi u `ARCHITECTURE.md`.

## D-007 — Plan prema profesorovim tjednim fazama
- **Datum:** 2026-10-19
- **Status:** prema korisnikovoj uputi i dostavljenom rasporedu
- **Odluka:** pratiti osam faza iz detaljnih uputa (1.–2., 3.–4., 5.–6., 7.–8., 9.–10., 11.–12., 13.–14. i 15. tjedan), s tematskim modulima uklopljenima u isti plan.
- **Razlog:** uskladiti razvoj s kolegijem. API nastaje uz prve podatkovne funkcionalnosti; cjelovita provjera i dokumentiranje pripadaju 9.–10. tjednu.
- **Napomena:** rokove potvrđuje LMS. Sigurnost, provjere i seminar prate rad tijekom cijelog semestra.

## Provjera izvora — 2026-10-19
Ovo su zahtjevi dostavljenih izvora, a ne novi korisnikovi tehnički odabiri:
- `upute.txt`: JSON ili XML uz pripadajuću shemu za barem jedan unos. Zbog D-003 planiramo obaveznu JSON Schemu.
- `upute.txt`: vlastita PHP struktura je dopuštena; framework zahtijeva dogovor s nastavnikom. Framework nije odabran.
- `upute 2.txt`: javni GitHub, YouTube Unlisted/Public, .txt s poveznicama, seminar i Teams materijali dio su predaje. Plan ih evidentira; objava i slanje nisu izvršeni.
- `Uvodno predavanje.pdf`: samostalni seminar i prezentacija; posebne upute za seminar povezane su u PDF-u, ali još nisu pregledane.

## D-008 — Docker i početni tehnički paket
- **Datum:** 2026-10-20
- **Status:** korisnik odabrao Docker nakon ponuđenog PHP/MySQL/Apache/Composer paketa; verzijske grane i konfiguracija pripremljene tijekom faze 1
- **Odluka:** PHP 8.4 bez frameworka, PDO i MySQL 8.4, HTML/CSS/obični JavaScript, PHP sesije i CSRF zaštita. Docker Compose s dva servisa: PHP/Apache s Composerom 2 i MySQL s trajnim volumenom.
- **Razlog:** prati tehnologije kolegija i izbjegava zasebne instalacije PHP-a, Apachea i baze na Windowsu. Vlastita PHP struktura izričito je dopuštena u uputama.
- **Granica:** razvojno okruženje, ne gotova javna instalacija. Shema i aplikacijska logika dolaze u sljedećim fazama. Rezultat pokretanja vodi se u `TASKS.md`.
- **Kasnija izmjena:** D-017 zamjenjuje odabir običnog JavaScripta Angularom i TypeScriptom; ostali odabiri ostaju.

## D-009 — NHTSA vPIC za početnu VIN integraciju
- **Datum:** 2026-10-20
- **Status:** odabrano tijekom faze 1 nakon provjere službene dokumentacije/FAQ-a i stvarnog javnog primjer-upita
- **Odluka:** NHTSA vPIC za dopunu podataka pri unosu vozila; backend zahtjev, timeout, korisnička potvrda podataka i ručni unos kao alternativa.
- **Razlog:** javno dostupan servis bez registracije i API ključa, podržava JSON i ima smislenu vezu s temom projekta.
- **Ograničenje:** nije potpuni europski VIN dekoder. Američko tržište određuje pokrivenost; nepotpun rezultat i ErrorCode moraju se obraditi. Prije integracije provjeriti reprezentativne primjere.
- **Izvori:** https://vpic.nhtsa.dot.gov/api/ i https://vpic.nhtsa.dot.gov/api/home/index/faq ; rezultat provjere u `ARCHITECTURE.md`.

## D-010 — Javni repozitorij i lokalni nastavni materijali
- **Datum:** 2026-10-20
- **Status:** korisnik potvrdio GitHub račun `dcirko`; priprema repozitorija dio je tražene faze 1
- **Odluka:** repozitorij `dcirko/AutoDnevnik`, grana `main`. Verzionaraju se vlastiti projektni dokumenti i kod; izvorne upute/PDF, lokalni .env, podaci i ovisnosti isključeni su kroz .gitignore.
- **Razlog:** javni repozitorij treba sadržavati projekt i dokumentaciju bez nastavnih pristupnih podataka i lokalnih tajni.

## D-011 — Tema seminara i ritam rada
- **Datum:** 2026-10-24
- **Status:** potvrđeno korisnikovom porukom
- **Odluka:** tema seminara je „Usporedba REST i SOAP web servisa u modernim web aplikacijama“. Rok projekta je do kraja semestra; napredak objavljujemo kroz smislene commitove svaki tjedan ili svaka dva tjedna.
- **Granica:** seminar uspoređuje REST i SOAP; aplikacija i dalje koristi dogovoreni REST API. Točan kalendarski datum, predložak i formalni status prijave još treba provjeriti.

## D-012 — Odvojeno planiranje seminara i projekta
- **Datum:** 2026-10-24
- **Status:** izričito pojašnjeno korisnikovom porukom
- **Odluka:** seminar i projekt AutoDnevnik su zasebne cjeline. Osam razvojnih faza odnosi se na aplikaciju i njezinu dokumentaciju; pisanje seminara nije projektna faza niti preduvjet za fazu 2.
- **Napomena:** zahtjevi profesora za paket predaje ostaju evidentirani, ali ne znače da seminar postaje dio implementacije AutoDnevnika.

## D-013 — Električna vozila i evidencija energije
- **Datum:** 2026-10-24
- **Status:** potvrđeno korisnikovim odgovorima u fazi 2
- **Odluka:** prva verzija uključuje benzin, dizel i električna vozila. Zajednička evidencija energije sprema točenja u litrama i punjenja u kWh. Električna vozila prate kupljenu energiju i troškove, bez stanja baterije i procjene kWh/100 km.
- **Razlog:** pokriti električna vozila bez lažnog izračuna potrošnje iz nepotpunih podataka. Jedinice se ne miješaju. LPG i hibridne pogone zasad ne uvodimo.

## D-014 — Troškovi, podsjetnici, vlasništvo i brisanje
- **Datum:** 2026-10-24
- **Status:** potvrđeno korisnikovim odgovorima u fazi 2
- **Odluka:** servis, energija i dodatni troškovi zasebni su izvori koji se u ukupnom trošku zbrajaju jednom. Podsjetnik ima datum, kilometražu ili oba praga, a dospijeva kad je dosegnut bilo koji postavljeni prag.
- **Privatnost:** jedno vozilo pripada jednom korisniku. Urednik/admin mogu voditi svoja vozila, ali nemaju pristup tuđim privatnim evidencijama.
- **Brisanje:** vozilo se nakon potvrde briše s pripadajućim evidencijama; korisnici se deaktiviraju. Detaljne FK akcije i buduća transakcija brisanja opisani su u arhitekturi.

## D-015 — Početna shema i mali PHP temelj
- **Datum:** 2026-10-24
- **Status:** provedeno tijekom faze 2 u okviru dogovorenih zahtjeva
- **Odluka:** početna SQL shema s deset aplikacijskih tablica i evidencijom verzije; vlastita PHP struktura s Composer PSR-4 autoloadom, PDO, odvojenim JSON odgovorima i HTML predloškom. Bez vanjskih PHP biblioteka u ovoj fazi.
- **Razlog:** ponovljiva instalacija, stvarni ključevi/ograničenja i čitljiva organizacija bez gradnje vlastitog frameworka. Instalacija ne briše postojeće tablice; demo unos ne prepisuje postojeće korisnike.
- **Provjera:** izolirana instalacija, 20 transakcijskih provjera baze, HTTP odgovori i nedostupnost privatnih putanja. Autentifikacija, poslovne rute i CMS ostaju u sljedećim fazama.

## D-016 — Lokalni GUI pristup bazi i zaseban ER prikaz
- **Datum:** 2026-10-24
- **Status:** prema korisnikovu zahtjevu za pregled baze i izdvojenu sliku dijagrama
- **Odluka:** MySQL je lokalnom klijentu dostupan na `127.0.0.1:3307`, uz postojeći aplikacijski račun. PHP u Dockeru i dalje koristi `db:3306`. DBeaver je već instaliran na računalu; SQL Server/SSMS ne uvodimo u tehnološki paket.
- **Dijagram:** PNG i SVG datoteke odvojene su od Markdowna, uz zaseban Mermaid pregled glavnih ključeva. Dokumenti sadrže poveznice na te datoteke.
- **Provjera:** lokalni port prihvaća MySQL protokol; trajni volumen i postojeći podaci sačuvani su pri ponovnom stvaranju DB kontejnera.

## D-017 — Angular i TypeScript frontend
- **Datum:** 2026-10-25
- **Status:** izričito odabrano korisnikovom porukom
- **Odluka:** frontend razvijati kao Angular 22/TypeScript SPA u `frontend/`, uz HTML predloške i CSS. Ovaj odabir zamjenjuje obični JavaScript iz D-003/D-008. PHP 8.4 bez frameworka, MySQL, sesije, CSRF i JSON REST API ostaju.
- **Razlog:** komponentna organizacija obrazaca, popisa, dashboarda i CMS-a te korisnikova želja za Angularom.
- **Okruženje:** Node.js 24 LTS i npm za razvoj/build; Angular CLI je lokalna ovisnost. PHP i baza i dalje rade u Dockeru. Cilj je isto porijeklo; razvojni proxy i posluživanje produkcijskog builda povezati uz funkcionalnosti.
- **Granica ove promjene:** samo početni minimalni projekt, prazne rute i dokumentacija. Bez poslovnih stranica, API integracije, UI biblioteke i autentifikacije.

## D-018 — Odvojeni backend i frontend
- **Datum:** 2026-10-25
- **Status:** prema izričitom korisnikovu zahtjevu
- **Odluka:** PHP/Composer projekt, baza, backend testovi i Dockerfile nalaze se u `backend/`; Angular/npm projekt u ravnopravnom `frontend/`. Dokumentacija, Compose i lokalni `.env` ostaju u korijenu repozitorija.
- **Okruženje:** Docker build kontekst i web bind mount ograničeni su na `backend/`. Interna putanja `/var/www/html`, nazivi servisa, portovi i trajni volumen baze ostaju isti.

## D-019 — Automatske provjere, formatteri i mali zadaci
- **Datum:** 2026-10-25
- **Status:** korisnik prihvatio sva tri prijedloga iz razgovora o pravilima razvoja
- **Odluka:** GitHub Actions provjerava frontend format/build te backend konfiguraciju, sintaksu, format i postojeće DB/HTTP testove. Prettier ostaje frontend formatter; backend koristi razvojni `php-cs-fixer/shim` i PSR-12 bez rizičnih pravila, uz zaključanu verziju u Composer lockfileu.
- **Organizacija:** mali razvojni zadaci imaju cilj, opseg, kriterije prihvaćanja i način provjere. Predložak postoji u `TASKS.md` i GitHub Issues obrascu.
- **Granice:** CI koristi zasebnu bazu na privremenom runneru. Frontend još nema funkcionalne testove. Obavezni statusi za merge nisu postavljeni, a konfiguracija se na GitHubu izvršava tek nakon slanja promjena.

## D-020 — Laravel backend i objašnjenja uz implementaciju
- **Datum:** 2026-10-25
- **Status:** prijelaz je dovršen. Autor je 2026-12-06 potvrdio nastavnikovo odobrenje korištenja Laravela prema uvjetu iz [D-004](#d-004--uvjet-za-php-framework).
- **Odluka:** Laravel 13 (MIT) na postojećem PHP-u 8.4 uz Apache, MySQL 8.4, Docker Compose i odvojeni Angular frontend. Zamjenjuje odabir backenda bez frameworka iz D-008/D-015/D-017.
- **Razlog:** Codex piše većinu implementacije; standardna struktura, dokumentirane mogućnosti i gotovi infrastrukturni mehanizmi olakšavaju održavanje i usporedbu sa Spring Bootom.
- **Rad s korisnikom:** uz funkcionalnosti objasniti tijek zahtjeva, ključne datoteke, poslovna pravila i stvarne provjere. Autor treba razumjeti i provjeriti predani kod.
- **Baza:** zadržati izvornu SQL shemu i njezin checksum. Početna Laravel migracija prepoznaje postojeću shemu bez ponovnog kreiranja tablica; praznu bazu instalira iz istog SQL-a. Dodaje se Laravelova evidencija `migrations`. Početni `down()` odbija brisanje preuzetih tablica; daljnje izmjene provode se novim migracijama.
- **Sučelje:** ukloniti tehnički PHP predložak; Laravel na `/` vraća JSON opis servisa, a Angular se razvija na portu 4200. Posluživanje Angular builda i razvojni proxy još nisu povezani.
- **Konfiguracija:** korijenski `.env` ostaje Compose konfiguracija s DB vjerodajnicama. `backend/.env` sadrži lokalni Laravel `APP_KEY` i ne verzionira se. Ključ se generira jednom i ne mijenja pri svakom pokretanju. Laravel i DB veza koriste UTC, a prikaz lokalnog vremena ostaje Europe/Zagreb.
- **Ovisnosti:** Composer lockfile bilježi Laravel i tranzitivne biblioteke; PHPUnit (BSD-3-Clause) dodan je za provjere odgovora i skrivanja internih grešaka. Postojeći DB i HTTP testovi ostaju.
- **Izvori:** [Laravel 13 podrška i PHP kompatibilnost](https://laravel.com/framework/docs/releases), [deployment i preduvjeti](https://laravel.com/framework/docs/deployment), [migracije](https://laravel.com/framework/docs/migrations).

## D-021 — Lokalni razvoj na Windowsu

Od 2026-11-24 PHP, Composer, Apache i MySQL pokreću se izravno na Windowsu prema izboru autora. DBeaver koristi lokalni port 3306. Ranije Docker okruženje ima zasebnu bazu na portu 3307, a GitHub Actions nastavlja koristiti Compose. [Upute za pokretanje](../README.md)

## D-022 — Lokalni Swagger UI

- **Datum** 2026-11-25.
- **Odluka** Laravel poslužuje Swagger UI na `/api-docs` samo u okruženju `local`. Službeni paket `swagger-api/swagger-ui` (Apache-2.0) zaključan je kao razvojna Composer ovisnost. Datoteke se poslužuju s istog poslužitelja kao API.
- **Ugovor** OpenAPI zapis održava se uz izmjene ruta. Zasebna specifikacija omogućuje opis projektnog JSON ugovora i kolačića bez dodavanja anotacija u kontrolere.
- [Swagger UI paket](https://packagist.org/packages/swagger-api/swagger-ui)

## D-023 — Sesija i pristup korisničkom računu

- **Datum** 2026-11-25.
- **Odluka** Laravelov sesijski guard koristi postojeći `users.password_hash`. Zaštićeni zahtjev učitava trenutačnu aktivnost i ulogu iz baze. Odjava poništava trenutačnu sesiju, a promjena lozinke obnavlja njezin identifikator i CSRF token.
- **Ugovor** Profil izlaže ime, e-mail, ID i oznaku uloge. Ime i e-mail mogu se urediti samo za račun iz sesije. Promjena lozinke traži trenutačnu lozinku, a prijava je ograničena na 10 zahtjeva po IP adresi u minuti.
- **Vlasništvo** Policy za vozila provjerava aktivnost i vlasnika. Sve tri uloge podliježu istom pravilu. Primjena na HTTP rute i popis vozila slijedi uz vozila u fazi 3.5.

## D-024 — Javni dohvat vijesti

- **Datum** 2026-11-28.
- **Ugovor** Javni popis vraća sažetke i podatke o straničenju. Puni HTML pripada detalju vijesti, a slika ima zasebnu rutu prema ID-u članka. Početna stranica koristi isti popis za najnovije objave.
- **Pristup** Sve tri rute dijele uvjet objavljenosti. Zasebna ruta slike vezuje pristup datoteci uz status vijesti i čuva internu putanju u privatnoj pohrani.
- [Ugovor javnih vijesti](ARCHITECTURE.md#javne-vijesti)

## D-025 — Ručni unos i pristup vozilima

- **Datum** 2026-11-28.
- **Odluka** Autor je potvrdio modelnu godinu do tekuće godine + 1, uz ograničenja postojeće baze. VIN je opcionalan i jedinstven po vlasniku. Popis koristi ID iz sesije, a detalj, izmjena i brisanje koriste policy te isti odgovor `404` za tuđe i nepostojeće vozilo.
- **Brisanje** Servis zaključava zapis vozila u transakciji, briše energetske zapise, zatim vozilo. Servisi, troškovi i podsjetnici slijede FK pravila.
- [Ugovor vozila](ARCHITECTURE.md#vlastita-vozila)

## D-026 — Ponovljive pregledničke provjere

- **Datum** 2026-11-28.
- **Odluka** Playwright Test 1.64.1 (Apache-2.0) je zaključana razvojna ovisnost. Pokreće Chromium, upravlja Angularovim razvojnim poslužiteljem i provjerava stanja obrasca u stvarnom pregledniku.
- **CI** Frontend provjerava registraciju uz simulirane API odgovore. Backend nakon PHP testova provjerava prijavu, vozila i odjavu s pravim Laravelom i izoliranom MySQL bazom.

## D-027 — Urednički tok i obogaćeni tekst

- **Datum** 2026-12-06.
- **Ovlasti** Autor je potvrdio da urednik može objaviti i povući vlastitu vijest. Administrator može napraviti isto nad vijestima svih autora.
- **Ovisnosti** Symfony HTML Sanitizer 8.2.0 (MIT) na backendu primjenjuje popis dopuštenih elemenata. Tiptap 3.35.1 (MIT) omogućuje uređivanje teksta i tipkovničke prečace u Angularu. Obrazac s uređivačem učitava se na zahtjev. Verzije su zabilježene u pripadajućim lockfileovima.
- **Provjera** PHPUnit pokriva ugovor, ovlasti, sanitizaciju i vidljivost. Playwright koristi sintetičkog urednika u izoliranoj bazi te provjerava stvarnu prijavu, nacrt, uređivanje, objavu i povlačenje.
- [Symfony HTML Sanitizer](https://symfony.com/doc/8.2/html_sanitizer.html) · [Tiptap](https://tiptap.dev/docs/editor/getting-started/install/vanilla-javascript)

## D-028 — Slike i brisanje vijesti

- **Datum** 2026-12-06.
- **Ovlasti** Autor je potvrdio da urednik može trajno obrisati vlastitu vijest. Administrator može brisati sve vijesti. Sučelje traži potvrdu prije slanja zahtjeva.
- **Slike** Jedna slika po vijesti, s alternativnim tekstom. Prijenos koristi multipart, validaciju stvarne vrste i dimenzija te generirani naziv u privatnoj pohrani. Privatni pregled koristi postojeću uredničku provjeru vlasništva. Javni pristup ovisi o objavljenosti vijesti.
- **Dosljednost** Sve izmjene medija i brisanje članka koriste zaključavanje pripadajućeg zapisa. Uspješna zamjena ili brisanje uklanjaju prethodnu datoteku, a neuspjelo spremanje zadržava prethodnu sliku. Zadržava se postojeća shema `article_images`.
- [Laravel validacija datoteka](https://laravel.com/docs/13.x/validation#validating-files) · [Laravel pohrana datoteka](https://laravel.com/docs/13.x/filesystem)

## D-029 — Administracija kategorija i računa

- **Datum** 2026-12-06.
- **Kategorije** Aktivni administrator dodaje, preimenuje i briše kategorije. Jedinstveni indeks štiti naziv, a postojeći strani ključ sprječava brisanje kategorije koju koristi bilo koja vijest, uključujući nacrt. API takvo brisanje prijavljuje statusom `409`.
- **Računi** Od 28. prosinca 2026. administrator može mijenjati ulogu i aktivnost samo drugim računima. Transakcija zaključava zapis uloge `admin` i ponovno provjerava ovlasti prijavljenog administratora. Budući da ne može ukloniti vlastiti pristup, nakon uspješnog upisa uvijek ostaje barem jedan aktivni administrator.
- **Sesije** Nova migracija dodaje `users.session_version` s početnom vrijednošću `0`. Prijava sprema trenutačnu verziju u sesiju. Deaktivacija povećava vrijednost u istoj transakciji kao promjena aktivnosti, pa prethodna prijava ostaje poništena i nakon ponovne aktivacije. Promjena uloge vrijedi pri sljedećem zaštićenom zahtjevu uz postojeću sesiju.
- [Administracija kategorija i korisnika](ARCHITECTURE.md#administracija-kategorija-i-korisnika)

## D-030 — Zajednički API za evidencije vozila

- **Datum** 2026-12-08.
- **Pristup** Vrsta evidencije u ruti bira postojeću tablicu. Čitanje ili upis traže vlasništvo vozila, a svaki ID zapisa provjerava se i unutar tog vozila i vrste evidencije. Promjene zapisa i vozila dijele redoslijed zaključavanja nad vozilom.
- **Iznosi i kilometraža** Iznosi i količine putuju kao decimalni nizovi. Sažetak zbraja tri izvora u MySQL-u i uzima najveće važeće očitanje iz vozila i evidencija. Za ispravke povijesnih unosa dopušten je unos nižeg očitanja uz očuvanje ostalih zapisa.
- [Evidencije vozila](ARCHITECTURE.md#evidencije-vozila)

## D-031 — Automatska provjera API dokumentacije

- **Datum** 2026-12-08.
- **Ovisnosti** OpenAPI Spec Validator 0.9.0 (Apache-2.0) provjerava OpenAPI 3.0. `jsonschema` 4.26.0 (MIT) provjerava JSON Schemu i ogledne podatke. Obje ovisnosti pripadaju provjeri razvoja na Pythonu 3.13, s verzijama zaključanima u `backend/tests/api-contract-requirements.txt`.
- **Provjera** Skripta uspoređuje metode i putanje s Laravelovim popisom ruta te provjerava da JSON Schema za stvaranje nacrta prati OpenAPI polja. Testovi Laravel API-ja i Playwrighta pokrivaju ponašanje zahtjeva, obrade i sučelja.
- [OpenAPI Spec Validator](https://pypi.org/project/openapi-spec-validator/0.9.0/) · [jsonschema](https://pypi.org/project/jsonschema/4.26.0/)

## D-032 — Pregled troškova, podsjetnici i VIN

- **Datum** 2026-12-13.
- **Razdoblje** Filtar obuhvaća troškove i energiju odabranog vozila. Zasebna ruta za pregled zadržava postojeći ugovor sažetka. Povijesno razdoblje ne smije sakriti današnje dospijeće.
- **Podsjetnici** Autor je odabrao prag od 30 dana ili 1.000 km za „Uskoro”. Oba praga uključuju graničnu vrijednost. Dovršeni podsjetnik može se ponovno otvoriti. Potpuna zamjena zapisa omogućuje provjeru obaju pragova uz jedan zahtjev.
- **VIN** VIN se šalje u tijelu zahtjeva da ne ulazi u putanju lokalnog pristupnog zapisa. Dohvat na zahtjev ograničen je na deset poziva u minuti po računu. Odgovor ne stvara vozilo. Nema automatskih ponavljanja ni novih ovisnosti.
- [Detalji API-ja i izračuna](ARCHITECTURE.md#pregled-troškova-i-podsjetnici)

## D-033 — Odabir VIN servisa i podaci o vozilu

Od 14. prosinca 2026. [D-034](#d-034--ručni-profil-i-planer-putovanja) mijenja odluku o traženju zamjenskog VIN servisa. Dogovor o godinama i tehničkim podacima ostaje na snazi.

- **Datum** 2026-12-13. Dogovoreni smjer za [podfazu 6.1](TASKS.md#podfaza-61--vin-i-profil-vozila-za-hrvatsku-i-europu). Implementacija slijedi nakon provjere servisa.
- **Tržište i trošak** Prednost imaju vozila iz Hrvatske i ostalih europskih tržišta. Proračun za vanjski servis iznosi 0 €. Usporediti besplatne mogućnosti na poznatim vozilima, počevši s Auto.dev. Trenutačni NHTSA vPIC nakon odabira zamijeniti jednim servisom.
- **Godine vozila** Godina proizvodnje preuzima ulogu glavne godine vozila iz [D-025](#d-025--ručni-unos-i-pristup-vozilima). Datum prve registracije vodi se zasebno, a modelna godina ostaje opcionalna. Izvor koji vraća samo modelnu godinu ili prvu registraciju ostavlja godinu proizvodnje nepoznatom do korisničke dopune. Isto pravilo vrijedi za postojeće zapise.
- **Profil vozila** U podfazu ulaze osnovni podaci i sve dogovorene tehničke specifikacije iz [popisa polja](TASKS.md#612-proširenje-podataka-o-vozilu). Dostupnost pojedinog podatka kod pružatelja ne ograničava mogućnost ručnog unosa.

## D-034 — Ručni profil i planer putovanja

- **Datum** 2026-12-14. Dogovor s autorom za nastavak 6.1 i [podfazu 6.2](TASKS.md#podfaza-62--planer-putovanja-i-cestarine). Provedba je opisana u D-036 i D-037.
- **Vozilo** Nakon [usporedbe servisa](VIN-6.1.1.md) odustajemo od vanjskog VIN dohvata. Za hrvatsku Astru nedostajali su model i gorivo, a na kontrolnoj Hondi drugi je servis predložio pogrešno vozilo. Zadržavamo prošireni ručni profil iz D-033. VIN ostaje neobavezan, ručno se unosi i jedinstven je po vlasniku. Postojeće vrijednosti se čuvaju.
- **Vanjski servis** Odabran je [HAC-ov cjenik](ARCHITECTURE.md#provjera-hac-ova-cjenika) uz proračun od 0 €. Korisnik će vidjeti procjenu cestarine za svoj put. Dohvat cijelog cjenika ne zahtijeva slanje rute, podataka o računu ili vozilu HAC-u.
- **Pristup** Planer je dostupan prijavljenom vlasniku za vlastita vozila. Ista pravila vrijede za urednika i administratora. Plan se čuva uz vozilo i ostaje privatan.
- **Navigacija** Planer se otvara iz navigacije ili s detalja vozila. Uključuje poveznice na službene trgovine vinjeta za Sloveniju i Austriju te HAK-ov kalkulator.
- **Smjerovi** Korisnik ručno unosi kilometre i bira naplatne dionice posebno za odlazak i za opcionalni povratak. Svaki smjer može biti bez cestarine. Povratak može biti drugom cestom i imati drukčiju kilometražu.
- **Dodatne stavke** Vinjete, parking i druge stavke korisnik unosi ručno za cijelo putovanje. Svaki unos zbraja se samo jednom. Prva verzija prikazuje ukupni iznos bez podjele po osobama.
- **Energija** Za benzin i dizel predlažemo prosjek iz postojećih evidencija, uz ručni ispravak. Bez pouzdanog prosjeka potrošnju unosi korisnik. Za električni auto korisnik upisuje kWh/100 km prema vlastitoj procjeni, u skladu s D-013. Cijena litre ili kWh uvijek se upisuje ručno. Dohvat aktualnih cijena ostaje moguća kasnija nadogradnja.
- **Procjena i stvarna potrošnja** Spremanje plana ne stvara zapise o energiji ni dodatne troškove i ne mijenja kilometražu ili podsjetnike. Plan čuva korištene ulaze, izvor i vrijeme dohvata cijene. Naknadna promjena cjenika ili evidencija ne mijenja spremljenu procjenu bez korisnikove potvrde.

## D-035 — Obavezna polja, godine i snaga vozila

- **Datum** 2026-12-14. Potvrđena pravila za [podfazu 6.1.2](TASKS.md#612-proširenje-podataka-o-vozilu). Izbornici i prikaz profila utvrđeni su u D-036.
- **Novo vozilo** Obavezni su naziv, marka, model, godina proizvodnje, vrsta energije i početna kilometraža. Ostala su polja opcionalna. Prema [D-013](#d-013--električna-vozila-i-evidencija-energije) ostaju benzin, dizel i električni pogon.
- **Godina proizvodnje** Dopuštene su godine od 1886. do tekuće godine u zoni Europe/Zagreb. Postojeće vozilo može se uređivati bez dopune nepoznate godine proizvodnje. Migracija čuva modelnu godinu u njezinu polju. Godina proizvodnje ostaje nepoznata dok je vlasnik ne unese.
- **Ostali datumi** Modelna godina ostaje u rasponu od 1886. do iduće godine, najviše 2100. Datum prve registracije ne smije biti u budućnosti ni prethoditi godini proizvodnje ako je ona poznata. Primjer valjanog profila ima godinu proizvodnje 2015., modelnu godinu 2016. i prvu registraciju 12. ožujka 2017.
- **Snaga motora** Vlasnik može unijeti snagu u kW ili KS. Promjena u bilo kojem od ta dva polja automatski preračunava vrijednost u drugoj jedinici.

## D-036 — Izbornici i prikaz ručnog profila

- **Datum** 2026-12-14. Dogovor za [6.1.2 i 6.1.3](TASKS.md#612-proširenje-podataka-o-vozilu) uz D-034 i D-035. Fotografija vozila ostaje za kasniju nadogradnju.
- **Izvedba** Marka, model, generacija i oznaka motora unose se kao tekst. Država proizvodnje bira se pretragom hrvatskih naziva iz lokalnog popisa. Karoserija može biti limuzina, hatchback, liftback, karavan, SUV / crossover, coupé, kabriolet, monovolumen, pick-up, kombi ili ostalo.
- **Prijenos** Mjenjač može biti ručni, automatski, automatizirani ručni, s dvostrukom spojkom (DCT), bezstupanjski (CVT), jednostupanjski ili ostalo. Broj brzina unosi se zasebno. Razlikujemo prednji (FWD), stražnji (RWD), AWD i 4WD.
- **Emisije** Izbor uključuje vozilo bez Euro norme, Euro 1 do 7, podnorme 6b, 6c, 6d-TEMP, 6d i 6e te ostalo. Prazno polje znači nepoznat podatak. Električno vozilo nema obujam ni emisijsku normu. Odabir „Ostalo” u svakom izborniku s tom mogućnošću traži vlastiti opis.
- **Sučelje** Osnovni podaci su vidljivi. Dodatne cjeline se otvaraju na zahtjev, pri uređivanju ako su popunjene i nakon greške u pripadajućim poljima. Na uskom prikazu obrazac ima jedan stupac. Detalji prikazuju samo popunjene opcionalne podatke, uz postojeće evidencije, pregled i podsjetnike.
- **Pohrana i ugovor** Novom migracijom proširujemo tablicu vozila. Zadržavamo stare vrijednosti, uključujući interni datum nekadašnjeg dohvata. Za dosljedan prikaz snage API prima i vraća jednu decimalnu vrijednost u kW, a obrazac pretvara unos iz KS u kW na dvije decimale i prikazuje zaokružene KS. Uklanjamo operaciju `POST /api/v1/vehicles/vin-lookup`. VIN ostaje dio ručnog profila.

## D-037 — Spremanje i osvježavanje plana putovanja

- **Datum** 2026-12-14. Autor je potvrdio kombiniranje HAC-ovih i ručnih dionica u istom smjeru te sadržaj i način osvježavanja [privatnog plana](ARCHITECTURE.md#privatni-planer-putovanja).
- **Pohrana** Plan čitamo i zamjenjujemo kao cjelinu. `trip_plans.vehicle_id` povezuje ga s vozilom. JSON u `snapshot` čuva naziv, relaciju, vrstu energije, jedinicu, potrošnju, jediničnu cijenu, skupinu, kilometre, redoslijed i cijene dionica, dodatke te izračun po smjerovima i ukupno. Za HAC se spremaju URL izvora i vrijeme dohvata. Otvaranje ne ovisi o dostupnosti HAC-a. Brisanje vozila obuhvaća i njegove planove.
- **Izračun** Postojeći paket `brick/math` 1.0.0 (MIT) sada je izravna Composer ovisnost radi decimalnog izračuna bez gubitka preciznosti. Verzije paketa ostale su iste. Zaokružujemo trošak energije svakog smjera na cent, polovicu prema gore. Ručne stavke za cijelo putovanje zbrajaju se samo jednom.
- **Potvrda** Nakon uređivanja korisnik uspoređuje novi izračun s prethodnim iznosom. Prije upisa Laravel ponovno provjerava cijene prema važećoj predmemoriji i računa iznose. Oznaka `quote` je SHA-256 sažetak pregleda. Različit izračun ili drugo vrijeme dohvata zahtijeva novi pregled. Vlasništvo provjeravaju sesija, pravilo pristupa vozilu i upit za plan.
- **Provjere** Dva nova preglednička scenarija prijavljuju zasebne korisnike. U CI-ju provjere sesije i uredništva imaju odvojene skupove pokušaja prijave. Između njih prazni se predmemorija izdvojenog testnog okruženja. Ograničenje prijave u aplikaciji ostaje deset pokušaja u minuti po IP adresi.

## D-038 — Vrsta goriva, cijena po postaji i podaci proizvođača

- **Datum** 2026-12-28. Vrsta goriva pripada pojedinom točenju. Starim zapisima ostaje prazna. AdBlue je dodatni trošak. Električna vozila zadržavaju kWh.
- **Cijena** [Min2Go](https://www.mzoe-gor.hr/) prikazuje aktualne maloprodajne cijene. Za današnji datum nudimo podatke po postaji i proizvodu. Oznaka Premium ovisi o trgovačkom nazivu jer dobavljač može prijaviti više goriva s aditivima. Prikazujemo izvorni naziv proizvoda kako bi korisnik provjerio izbor. Bez ponude ili za drugi datum korisnik upisuje podatke s računa. Popust se može uračunati unosom stvarnog iznosa i količine.
- **VIN** Prema [Uredbi EU 2021/535, Prilog II](https://eur-lex.europa.eu/legal-content/HR/TXT/?uri=CELEX:32021R0535) oznaku WMI dodjeljuje država sjedišta proizvođača. Mjesto sastavljanja može biti drugdje. [Lokalni popis](../frontend/src/app/vehicles/vehicle-options.ts) pokriva dio [poznatih oznaka](https://carvinvin.com/wmi). Korisnik može spremiti vozilo unatoč upozorenju o marki. VIN ostaje u aplikaciji.
- **Račun** Nova pravila lozinki vrijede pri registraciji i promjeni. Nakon promjene lozinke zadržavamo samo sesiju koja je izvršila promjenu.

## D-039 — Pregled vozila, grafovi i privatni prilozi

- **Datum** 2026-12-30. Vlasnik je odabrao početni pregled svih vozila, izbornik po vrstama zapisa i priloge uz zapis bez zasebne kartice.
- **Pregled** Opcionalni parametar `history` proširuje [postojeći pregled](ARCHITECTURE.md#pregled-troškova-i-podsjetnici). Grupiranje se radi u bazi, neovisno o straničenju evidencija. Postojeći pozivi planera ostaju bez povijesti. Prikaz koristi HTML, CSS i SVG bez nove ovisnosti.
- **Prilozi** Za male PDF i slikovne datoteke odabrana je [zasebna tablica](ARCHITECTURE.md#prilozi-zapisa) s kaskadnim brisanjem. Sadržaj ostaje izvan javne putanje. Prilog i zapis brišu se u istoj transakciji. Veličina baze i njezinih sigurnosnih kopija raste s prilozima. Granica od 2 MB po datoteci odgovara lokalnoj postavci PHP-a.
- **Planer** Izbor povratka određuje kako se popunjavaju postojeća dva smjera. Cjenik se provjerava za svaki smjer zasebno. Format spremljenih planova ostaje isti.
- **Nakon obrane** Očitavanje dokumenata i prijedlog podataka vozila uz prethodnu potvrdu vlasnika ostaju zaseban budući zadatak.

## D-040 — Privatna fotografija vozila

Dana 31. prosinca 2026. odabrana je jedna neobavezna fotografija po vozilu uz siluete prema karoseriji. [Zasebna tablica i API](ARCHITECTURE.md#vlastita-vozila) omogućuju dohvat profila bez prijenosa binarnog sadržaja. Kao i kod priloga, sigurnosna kopija baze uključuje slike i raste s njihovim brojem. Priprema u pregledniku omogućuje unos većih fotografija uz postojeću granicu PHP-a od 2 MB. Zamjena slike čuva prethodnu fotografiju dok novi upis ne uspije.

## D-041 — Pretraga i redoslijed popisa

Dana 2. siječnja 2027. prošireni su postojeći [upiti za popise](../backend/resources/api-docs/openapi.yaml) neobaveznim parametrima. Evidencije, javne i uredničke vijesti te korisničke račune baza filtrira i sortira prije odabira stranice. ID razrješava izjednačene vrijednosti. Zadani redoslijed, veličina stranice i oblik odgovora ostaju isti.

[Manji popisi](ARCHITECTURE.md#straničenje-u-pregledniku) koriste već dohvaćene podatke za odabir vozila, planove, sažetke podsjetnika i upravljanje kategorijama. Time se ograničava broj prikazanih stavki. Veličina odgovora API-ja ostaje ista. Ako ti popisi znatno narastu, vrijedi odvojiti straničeni dohvat od podataka za izbornike i sažetke.
