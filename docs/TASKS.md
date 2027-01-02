# Zadaci i faze rada

## Trenutačno stanje

### Pretraga, filtri i redoslijed popisa

Dovršeno 2. siječnja 2027. Cilj je pronaći zapis bez ručnog listanja svih stranica. Opseg uključuje [postojeće popise](REQUIREMENTS.md#zahtjevi-autodnevnika) i [ugovor API-ja](../backend/resources/api-docs/openapi.yaml). Opći dnevnik aktivnosti ostaje izvan ove promjene.

- [x] Filtrirati i sortirati prije straničenja uz očuvanje vlasništva, vidljivosti vijesti i ukupnih iznosa.
- [x] Omogućiti povratak na sve rezultate i obraditi praznu pretragu na uskom i širokom zaslonu.
- [x] Provjeriti API i interakcije u pregledniku.

[Odluka D-041](DECISIONS.md#d-041--pretraga-i-redoslijed-popisa) opisuje podjelu između baze i preglednika. [Testovi popisa](../frontend/tests/lists.spec.ts) na 320 i 1280 px provjeravaju promjenu stranice, pretragu, odabir redoslijeda i povratak na sve zapise. Provjeren je i prijelaz s filtriranog servisa na električna punjenja te povratak s uredničkog obrasca.

Prošli su format, produkcijska izgradnja, PHP sintaksa, provjera svih 58 API operacija, 74 testa backenda s 1256 tvrdnji, 20 provjera baze i 68 HTTP provjera. U pregledniku je prošlo 47 testova sučelja, 15 testova sesije, vozila i planera, sedam testova uredništva i administracije te vizualna usporedba dodatnih troškova. Referentna snimka uključuje gumb za filtre.

U prvom pokretanju tri su testa sesije dobila povremene odgovore 500. Nakon izdvajanja pohrane direktivom `SetEnv LARAVEL_STORAGE_PATH` i postavljanja zasebnog testnog ključa prošle su i pojedinačna i paralelna provjera paketa. Uzrok ranijih odgovora nije potvrđen.

### Sučelje računa, vozila, vijesti i administracije

Prijava i registracija dijele raspored, prikaz lozinke i povratnu informaciju o unosu. Profil odvaja podatke računa od promjene lozinke. Obrazac vozila grupira dodatne podatke, a izravna poveznica na evidencije vozila koristi sažetak i prikaz zapisa kao stranice pojedinačnih evidencija.

Javna početna stranica u podnožju vodi na „O projektu”. Detalj vijesti čuva povratak na filtrirani popis. Uredništvo ima filtre, pretpregled i odabir slike prije prvog spremanja. Administrator vidi broj vijesti po kategoriji, mijenja naziv u retku i uređuje pristup računu u bočnom panelu. Nepoznate adrese nude povratak na početnu.

Za prijavu i registraciju koristi se [fotografija šumske ceste autora Uran Wang](https://unsplash.com/photos/7mwyeUtdmSw), a na stranici „O projektu” [fotografija automobila autora Alberto Frías](https://unsplash.com/photos/J1_WY2QF7vI). Obje su spremljene lokalno pod [licencom Unsplasha](https://unsplash.com/license).

Provjereno 1. siječnja 2027. Prošli su produkcijska izgradnja, provjere formata, provjera API ugovora, 71 test backenda, 20 provjera baze i 68 HTTP provjera. U pregledniku su prošla 54 testa, od čega 31 za registraciju, navigaciju i sučelje, 15 za sesije, vozila i planer, sedam za uredništvo i administraciju te vizualna usporedba troškova. Nakon promjene prikaza evidencija pregledana je i obnovljena referentna snimka na 1280 px.

Na 26 prikaza s oglednim podacima nije bilo vodoravnog prelijevanja na širinama 320, 390, 768, 820, 1024, 1280, 1440 i 1920 px. Na 320, 390 i 1440 px dodatno su provjereni fokus i širina obrasca za promjenu pristupa, uređivanja kategorije, pretpregleda članka i dijaloga za brisanje i odbacivanje promjena.


### Evidencije, podsjetnici i statistika vozila

Servisi, gorivo i punjenja te dodatni troškovi prikazuju sažetak za odabrano vozilo neovisno o stranici popisa. Na širokom zaslonu zapisi su u tablici, a na užem u karticama. Odabirom retka ili kartice otvara se bočni panel s detaljima, prilozima i radnjama za uređivanje i brisanje. Na mobitelu panel zauzima cijeli zaslon.

Podsjetnici prikazuju dospjele obveze prve, a dovršene u zasebnoj skupini. Korisnik može označiti obvezu dovršenom ili je ponovno otvoriti izravno s popisa. Statistika za odabrano razdoblje prikazuje mjesečne troškove i udjele kategorija. Za vozila na gorivo prikazuje i kretanje potrošnje između punih spremnika kad ima dovoljno mjerenja.

### Redizajn početne stranice, vijesti, vozila i planera

Na javnoj početnoj stranici prikazuje se [fotografija planinske ceste autora Kiwihug](https://unsplash.com/photos/car-on-winding-mountain-road-gTRkLLQMvOg) pod [licencom Unsplasha](https://unsplash.com/license). Obje veličine fotografije poslužuju se lokalno. Na prvoj stranici vijesti izdvojen je prvi rezultat pretrage. Cijela kartica otvara članak i zadržava filtre.

Prijavljeni korisnik na početnoj vidi zbirni pregled, a odabirom vozila dobiva fotografiju i brzi unos za to vozilo. Kartice na stranici „Moja vozila” vode na detalje s prečacima za servise, gorivo i punjenja, troškove i statistiku. Planer tijekom unosa prikazuje rutu, udaljenosti i broj dodatnih stavki. Iznosi se prikazuju nakon odabira „Izračunaj”.

Provjereno 31. prosinca 2026. Prošli su provjera formata, produkcijski build i svih 45 pregledničkih testova, uključujući vizualnu usporedbu dodatnih troškova. Za sesije i uredništvo korištena je izolirana MySQL baza. Na devet širina od 320 do 1920 px provjereni su javna početna, vijesti, planer, popis i detalji vozila te oba prikaza prijavljene početne. S probnim podacima nije bilo vodoravnog prelijevanja stranice.

### Dosadašnje faze

- Dovršena je [provjera izmjena pregleda vozila](#pregled-vozila-planer-i-prilozi). Očitavanje dokumenata planirano je nakon obrane.

- Dovršena je faza 3. Javni dio, sesijski računi i vlastita vozila rade kroz Angular i Laravel. Rezultati provjera zapisani su u [pregledu faze 3](#pregled-faze-3).
- Dovršene su [faza 4 i točka 2 razvojnog plana](#završetak-faze-4). Uredništvo upravlja vijestima i slikama, a administrator i [kategorijama](#faza-44--administracija-kategorija) te [korisničkim računima](#faza-45--administracija-korisnika).
- [Faza 5](#faza-5--910-tjedan-cjelovit-vlastiti-api-i-evidencije) donosi evidencije vozila i automatsku provjeru API ugovora. Lokalne provjere su zabilježene u [pregledu faze 5](#pregled-procesa-i-provjera). Faza je dovršena 10. prosinca 2026. Potvrđeni su CI, prijenos traga i snimke dodatnih troškova.
- [Faza 6](#faza-6--1112-tjedan-vanjski-servis-i-povezivanje-autodnevnika) dovršena je 13. prosinca 2026. Povezani su troškovi, potrošnja i podsjetnici. Potvrđen je [stvarni dohvat po VIN-u i spremanje vozila](#provjere-faze-6).
- [Podfaza 6.1](#612-proširenje-podataka-o-vozilu) dovršena je 14. prosinca 2026. Profil je ručni, bez vanjskog VIN dohvata.
- [Podfaza 6.2](#podfaza-62--planer-putovanja-i-cestarine) dovršena je 14. prosinca 2026. [Provjereni su izračuni i stvaran HAC-ov cjenik](#624-provjera-i-demonstracija).
- [Faza 7](#faza-7--1314-tjedan-završna-provjera-i-dokumentacija) je u tijeku. [Funkcionalno testiranje 7.1](#71-funkcionalno-testiranje) dovršeno je 15. prosinca 2026. [Sigurnosna provjera 7.2](#72-sigurnosna-provjera) provedena je uz otvorene nalaze za ovisnosti. [Pregled sučelja 7.3](#73-pregled-sučelja) i [vizualna usporedba 7.4](#74-vizualna-usporedba-dodatnih-troškova) dovršeni su 16. prosinca 2026. Slijedi usklađivanje dokumentacije. [Popis nalaza i zadataka nakon faze 7](#nalazi-i-zadaci-nakon-faze-7) uključuje i povremeni problem s prijavom.
- Autor je 2026-12-06 potvrdio nastavnikovo odobrenje [projekta](PROJECT.md#trenutačno-stanje) i [Laravela](DECISIONS.md#d-020--laravel-backend-i-objašnjenja-uz-implementaciju).

### Vidljivost vijesti nakon spremanja

Dana 30. prosinca 2026. provjereno je da javne stranice izostavljaju nacrte. Uredništvo sada jasno označava nacrte i nudi „Spremi i objavi”. Ako objava ne uspije nakon spremanja, moguće ju je ponoviti na istom zapisu.

Na 320 i 1280 px [preglednički testovi uredništva](../frontend/tests/cms.spec.ts) provjeravaju objavu administratora, prikaz na početnoj i u rubrici „Vijesti i savjeti” za administratora i gosta te povlačenje. Na 320 px provjerena je i ponovna objava nakon odgovora 503. Prošlo je svih pet testova uredništva i 15 testova API-ja za vijesti i slike s 214 tvrdnji. Prošli su i provjera formata, produkcijski build, 19 provjera registracije i navigacije te vizualna usporedba troškova.

### Pregled vozila, planer i prilozi

Dovršeno 30. prosinca 2026. Prošle su funkcionalne i vizualne provjere.

Cilj je olakšati unos i praćenje troškova, obveza i putovanja za jedno ili više vozila. [Zahtjevi](REQUIREMENTS.md#zahtjevi-autodnevnika) i [odluka D-039](DECISIONS.md#d-039--pregled-vozila-grafovi-i-privatni-prilozi) opisuju dogovoreni opseg.

- [x] Nakon prijave prikazati početni pregled s filtrom, brzim unosom i vijestima. U izborniku odvojiti evidencije, podsjetnike i statistiku uz izbor vozila.
- [x] Prikazati iznose po mjesecima i udjele kategorija. Za valjana točenja prikazati kretanje potrošnje. Zadržati odvojene jedinice i izostaviti procjene putovanja iz stvarnih troškova.
- [x] Omogućiti jedan smjer, povratak istim putem i neovisnu povratnu rutu. Zasebno provjeriti obrnutu cijenu i spriječiti izračun ako nedostaje.
- [x] Podržati privatne priloge uz servis, energiju, dodatni trošak i podsjetnik. Provjeriti stvarnu vrstu, veličinu, vlasništvo, pripadnost zapisu i brisanje.
- [x] Pregledati prikaze na 320 i 1280 px i razliku prema prethodnoj snimci. Ažurirana je samo [snimka dodatnih troškova](../frontend/tests/expenses.visual.spec.ts-snapshots/dodatni-troskovi-visual-win32.png) za prošireni izbornik i priloge. Ponovna provjera `npm run test:visual` prošla je bez izmjene snimke.

Prošli su `composer lint`, PHP CS Fixer, `composer test` (70 testova i 1.139 tvrdnji, 20 provjera baze i 65 HTTP provjera) i provjera OpenAPI za 55 operacija i JSON Sheme. Na frontendu prošli su `npm run format:check`, `npm run build`, `npm run test:browser` (19), `npm run test:session` (14) i `npm run test:cms` (4). Za pregledničke provjere korišteni su izdvojena baza, pohrana i testni proxy. U prvoj dodatnoj provjeri sa stvarnim HAC-ovim cjenikom na 320 px istekao je rok čekanja prije izračuna. Pri izdvojenom ponavljanju s `TEST_HAC=1` prošlo je svih šest scenarija planera, uključujući povratak Split – Zagreb, spremanje i ponovno uređivanje na obje širine.

**Nakon obrane**

- [ ] Razraditi učitavanje prometne dozvole i prijedlog podataka vozila uz pregled i ispravak prije spremanja. Dogovoriti formate i način očitavanja prije implementacije.
- [ ] Uvesti dnevnik promjena (audit log) za administraciju i uredništvo. Bilježiti tko je i kada promijenio ulogu, aktivirao ili deaktivirao račun te objavio, povukao ili obrisao vijest. Za svaku radnju navesti na koji se račun ili vijest odnosi. Pregled omogućiti samo administratorima. Izostaviti privatne evidencije vozila. Testovima provjeriti bilježenje uspješnih promjena i ograničenje pristupa.

**Buduće nadogradnje sučelja**

- [ ] Razmotriti tamni način rada za cijelu aplikaciju nakon redizajna svijetlog sučelja.

## Evidencija razvoja — 2026-11-25

Razvojni proxy i registracija tada su bili dovršeni. Slijedila je prijava s Laravelovom sesijom i dohvat trenutačnog korisnika.

### Službena paleta sučelja

- [x] Primijeniti zajedničke CSS varijable na navigaciju, registraciju, prijavu i profil. [Paleta i pravila](ARCHITECTURE.md#vizualni-identitet-sučelja)
- Prošli su formatiranje, produkcijski build i provjera kontrasta korištenih parova boja. U Chromeu pri širinama od 320 i 1440 px provjereni su prikaz, fokus tipkovnicom te stanja učitavanja, slanja, pogreške i uspjeha uz simulirane odgovore API-ja.

### Lokalno isprobavanje API-ja

- [x] Dodati Swagger UI s trenutačnim rutama, primjerom registracije i pripremom CSRF kolačića. [Upute za Swagger UI](../README.md#trying-the-api-in-swagger-ui)
- [x] U pregledniku potvrditi health `200`, pripremu CSRF-a `204` i validaciju praznog zahtjeva za registraciju `422`. PHPUnit provjerava dostupnost dokumentacije lokalno i odgovore `404` u produkcijskom okruženju.

### Provjere razvoja nakon pregleda agentic-howto

- [x] Dodati upute za kratke kontrolere, ugovor API-ja prije implementacije, regresijske testove i pregled diffa u dva prolaza. [Pravila razvoja](workflow.md)
- [x] Dokumentirati ugovor prijave i dohvata sesije. Pokriti valjanu prijavu, nevaljane podatke, neaktivan račun i dohvat bez sesije. Stvarni kolačići i prikaz grešaka kroz proxy opisani su u fazi 3.2.
- [x] Dodati ponovljivu frontend provjeru registracijskog obrasca u CI. Provjera pokriva potvrdu, pogrešku uz polje i povratak gumba iz stanja slanja. Privremena provjera s izostavljenom potvrdom vratila je neuspjeh na očekivanoj tvrdnji.
- [x] Razdvojiti provjere po sloju. Frontend i Backend poslovi prošli su na istom commitu `0876030`. GitHub API za `main` vraća `protected: false` i nema aktivnih pravila grane. [GitHub Actions](https://github.com/dcirko/AutoDnevnik/actions/runs/46196915066)
- [x] Kod prvog privatnog CRUD-a dodati scenarije vlasnika i drugog korisnika za čitanje, izmjenu i brisanje. Potvrditi da odbijeni upis ostavlja zapis jednakim.
- [x] Provjeriti u pregledniku prijavu, pristup vozilima i odjavu kroz Angularov proxy i Laravel na izoliranoj bazi.
- [ ] Prije predaje reproducirati postavljanje na čistoj konfiguraciji i proći ključne tokove po ulogama. Zabilježiti rezultate, poznata ograničenja i referentni commit za demonstraciju.

## Evidencija razvoja — 2026-11-24

Lokalni Apache i PHP počeli su posluživati Laravel na portu 8080. Početna migracija primijenjena je na MySQL84 na portu 3306 i provjeren je uspješan health odgovor. Postojeća Docker baza ostala je zasebna. Slijedila je autentifikacija u fazi 3. [Pokretanje i provjere](../README.md)

## Evidencija razvoja nakon faze 2 — 2026-10-25
Korisnik je odabrao Laravel backend uz Angular te zadržavanje postojećih Docker/Apache/MySQL servisa. Prijelaz i provjere opisani su u zadatku niže.

Do kraja faze 2 dovršeni su početna shema, ER dijagram, demonstracijski podaci, PHP struktura i provjere. U bazi je tada bilo 10 aplikacijskih tablica i tablica verzije sheme. Korisnik je potvrdio električna vozila uz benzin/dizel, troškove bez dupliciranja, podsjetnike te pravila vlasništva i brisanja.

## Faza 1 — provedena priprema
- [x] Postaviti pet početnih dokumenata.
- [x] Pregledati `upute.txt`, `upute 2.txt` i `Uvodno predavanje.pdf`.
- [x] Uskladiti zahtjeve, uključujući JSON Schemu, CMS/kategorije, ovlasti i predaju.
- [x] Potvrditi samostalan rad, odobrenu temu i tematski opseg.
- [x] Napisati prijedlog faza prema profesorovu rasporedu.
- [x] Dogovoriti bazu, lokalno okruženje, PHP pristup i autentifikaciju: Docker Compose, PHP bez frameworka, MySQL, PHP sesije i CSRF.
- [x] Pripremiti prijedlog projekta u `PROJECT.md`, uključujući tehnologije i vanjski servis.
- [x] Pripremiti Docker konfiguraciju, README, .gitignore i .env.example; lokalne lozinke generirane su u ignorirani .env.
- [x] Pokrenuti okruženje i provjeriti verzije, PHP ekstenzije, vezu na bazu i nedostupnost privatnih datoteka kroz Apache.
- [x] Inicijalizirati lokalni Git i stvoriti javni repozitorij `dcirko/AutoDnevnik`.
- [x] Povezati lokalni origin i poslati početni commit na GitHub; objavljene datoteke i javna vidljivost provjereni u pregledniku.
- [ ] Provjeriti točan kalendarski datum predaje projekta u LMS-u; potvrđen okvir je kraj semestra.
- [x] Provjeriti i odabrati početni VIN servis: NHTSA vPIC; ograničena pokrivenost izvan američkog tržišta dokumentirana je i ručni unos ostaje dostupan.

## Faza 2 — provedeno 2026-10-24
- [x] Zajedno potvrditi opseg električnih vozila, model troškova/podsjetnika i privatnost/brisanje.
- [x] Razraditi početna polja, ključeve, ograničenja i pravila brisanja.
- [x] Izraditi ER dijagram i SQL shemu u `backend/database/schema.sql`. Prema naknadnom zahtjevu dijagram je izdvojen u `docs/er-diagram.png` i `.svg`; arhitektura sadrži poveznice.
- [x] Provjeriti shemu prvo u izoliranoj privremenoj bazi, zatim postaviti razvojnu bazu i izmišljene demo podatke.
- [x] Dodati CLI instalaciju i demo unos koji ne brišu ni prepisuju postojeće podatke.
- [x] Postaviti Composer autoload, konfiguraciju, PDO, JSON odgovore, Apache usmjeravanje i početni HTML predložak.
- [x] Izvesti 20 transakcijskih provjera baze i 8 HTTP provjera; posebno provjeriti nedostupnost baze i oporavak.
- [x] Ažurirati projektne dokumente i README s ponovljivim naredbama.

## Angular priprema — 2026-10-25
- [x] Prema korisnikovu odabiru zamijeniti plan običnog JavaScripta Angularom i TypeScriptom.
- [x] Generirati minimalni Angular projekt u `frontend/`, sa strict TypeScript postavkama, standalone komponentom i praznom konfiguracijom ruta.
- [x] Uskladiti dokumentaciju i dodati naredbe za instalaciju, razvoj i build frontenda.
- Početni projekt nema poslovne stranice, autentifikaciju, API pozive ni UI biblioteku. PHP backend i baza ostaju postojeći.
- Provjera: Node.js 24.22.0, npm 11.19.1; instalirane ovisnosti i verzioniran lockfile. `npm run build` uspješan, `npm start -- --host 127.0.0.1` pokreće razvojni poslužitelj i GET `/` vraća HTTP 200.

## Odvajanje backenda i frontenda — 2026-10-25
- [x] Premjestiti PHP/Composer projekt, shemu, CLI, testove, lokalnu pohranu i Dockerfile u `backend/`, ravnopravno s `frontend/`.
- [x] Prilagoditi Compose build kontekst/mount, ignoriranje lokalnih datoteka i putanje u dokumentaciji.
- Provjera: `docker compose config --quiet` i Angular `npm run build` prolaze; lokalne ovisnosti i demo računi ostaju ignorirani. PHP/DB testovi nisu ponovno pokrenuti jer Docker Desktop Linux engine nije dostupan.

## Razvojne provjere i pravila — 2026-10-25

- [x] Dodati `docs/workflow.md` i korijenski `AGENTS.md` koji nalaže njegovo čitanje.
- [x] Pripremiti GitHub Actions poslove za frontend i backend, bez pristupa razvojnoj bazi ili lokalnim tajnama.
- [x] Dodati naredbe Prettiera i PHP CS Fixera, PSR-12 konfiguraciju i zajednički `.editorconfig`.
- [x] Dodati lokalni i GitHub predložak malog zadatka s kriterijima prihvaćanja.
- Provjereno lokalno: frontend format/build, Composer validacija, sintaksa 12 PHP datoteka, PHP format te 20 DB i 8 HTTP provjera. Postojeća shema prepoznata je bez izmjena; testni zapisi vraćeni su rollbackom. PHP 8.4.27 i PHP CS Fixer 3.95.27. Composer upozorava na još neodabranu licencu projekta.
- [ ] Nakon slanja konfiguracije na GitHub provjeriti prvi stvarni Actions run. Workflow je lokalno pripremljen; rezultat s GitHub runnera još ne postoji.

## Prijelaz backenda na Laravel — 2026-10-25

- Status: tehnički prijelaz dovršen. Odobrenje je naknadno zabilježeno u [D-020](DECISIONS.md#d-020--laravel-backend-i-objašnjenja-uz-implementaciju).
- Cilj: standardna Laravel struktura umjesto vlastitog PHP usmjeravanja, uz očuvanje postojeće baze i API ugovora za health.
- Opseg: Laravel 13, Composer lockfile, Artisan, rute/kontroler, početna migracija, konfiguracija i lokalni ključ, Docker priprema direktorija, testovi, CI i dokumentacija. Ukloniti tehnički PHP HTML predložak.
- Izvan opsega: autentifikacija, poslovni CRUD, Angular API proxy i objava produkcijskog builda.
- Kontekst: D-020; PHP 8.4, MySQL 8.4 i Apache ostaju u Dockeru.

Kriteriji prihvaćanja:

- [x] Laravel/Artisan rade kroz postojeći Docker servis; Windows PHP/Composer nisu potrebni.
- [x] Postojeća shema preuzeta je bez izmjene aplikacijskih zapisa; ponovljena migracija ne radi nove promjene.
- [x] Početna migracija radi i na praznoj izoliranoj bazi, a neusklađenu shemu odbija.
- [x] Health zadržava JSON oblik i statuse 200/503; 404/405 i interni 500 ne otkrivaju detalje.
- [x] PHP sintaksa, format, PHPUnit te postojeće DB/HTTP provjere prolaze; README i CI odgovaraju Laravelu.

Provjereno:

- Laravel 13.38.0, PHP 8.4.27 i PHPUnit 12.5.40; ponovljivi `composer install` iz lockfilea i Artisan rade. Laravel je MIT, PHPUnit BSD-3-Clause. Composer audit nema poznatih sigurnosnih upozorenja; validacija prolazi uz ranije upozorenje da licenca samog projekta nije odabrana.
- `docker compose config --quiet`, obnova web slike/servisa i Apache `Syntax OK`; web i postojeći MySQL volumen ostaju pokrenuti. Entry point priprema Laravelove direktorije za pisanje, lokalni ključ generiran je bez ispisa sadržaja.
- `composer lint`: 20 datoteka bez sintaksnih grešaka; `composer format:check`: bez potrebnih promjena.
- `composer test`: 5 PHPUnit testova / 15 tvrdnji, 20 transakcijskih DB provjera i 10 stvarnih HTTP provjera prolaze. PHPUnit pokriva 200/503 i generički 500 čak uz debug, 404 i 405. Laravel standardno dopušta GET/HEAD; nedopuštena metoda vraća `Allow: GET, HEAD`.
- Početna migracija preuzela je razvojnu shemu; SHA-256 sažeci sadržaja svih 11 postojećih tablica jednaki su prije i poslije rada/testova. Dodana je samo Laravelova evidencija `migrations`. Ponovljeni migrate ne radi promjene; demo seeder preskače postojeće korisnike.
- Izolirana baza `autodnevnik_laravel_check_20261025`: instalacija od nule stvara svih 12 tablica i tri uloge; ponovno pokretanje bez promjena. Izravno provjereno odbijanje neusklađenog checksuma i destruktivnog početnog rollbacka.
- Laravel `DatabaseSeeder` na praznoj izoliranoj bazi: 5 računa s provjerenim hashovima bez ispisa lozinki, 3 vozila, 4 članka; ponovljeni unos bez duplikata i zabrana izvan `local`. Koristio je zasebnu privremenu pohranu, ne razvojne demo vjerodajnice. Izolirana baza i njezine dodijeljene ovlasti uklonjene su nakon provjera.
- API `/` sada vraća JSON opis servisa; tehnički PHP predložak uklonjen je. Automatske Laravel storage rute isključene su; provjereni su nedostupnost lokalnih tajni, demo računa i seeder datoteke preko HTTP-a te Git ignoriranje ključa, cachea i ovisnosti.
- Angular nije mijenjan pri Laravel migraciji; prije commita ponovno su uspješno pokrenuti `npm run format:check` i `npm run build`. CI konfiguracija prilagođena je Laravel ključu/migracijama/testovima; rezultat prvog GitHub Actions izvođenja provjeriti nakon pusha. Dodana su Git pravila za LF završetke shell skripti i Artisana kako Windows checkout ne bi pokvario Docker entry point.

## Predložak razvojnog zadatka

Za jednu malu cjelinu kopirati ovaj predložak u aktivne zadatke ili koristiti GitHub Issues obrazac „Razvojni zadatak“. Kriteriji opisuju provjerljiv ishod, ne samo datoteke koje treba napisati. Nepoznate poslovne odluke razjasniti prije ovisne implementacije. Zadatak je dovršen tek kada su kriteriji ispunjeni, relevantne provjere provedene i dokumentacija usklađena.

Kad se rad na cjelini prekida, zabilježi nastavak uz isti zadatak kako bi ga druga sesija mogla preuzeti.

```markdown
### Naziv zadatka

- Status: planirano / u radu / dovršeno
- Cilj: problem i očekivana korist za korisnika.
- Opseg: što ovaj zadatak uključuje.
- Izvan opsega: što ostaje za zaseban zadatak.
- Kontekst: relevantni zahtjevi, odluke, postojeći kod i preduvjeti.
- Otvorena pitanja: odluke koje još nisu potvrđene ili „nema“.

Kriteriji prihvaćanja:

- [ ] Konkretan uspješan scenarij i očekivani rezultat.
- [ ] Nevaljan unos ili drugi relevantan neuspjeh i očekivani rezultat.
- [ ] Pravila pristupa i vlasništva, kada se primjenjuju.

Provjera:

- Naredbe ili ručni koraci i očekivani ishodi.
- Stvarni rezultat provjera i eventualna ograničenja, upisati nakon rada.

Nastavak rada (ako je cjelina nedovršena):

- Grana ili polazišni commit, potvrđeni napredak i poveznice na važne odluke.
- Prvi sljedeći korak i eventualna prepreka. Izvedene provjere zabilježi u odjeljku Provjera.
```

## Pregled faze 3
- [x] Implementirati prijavu, odjavu, profil i promjenu lozinke sa sesijama i CSRF zaštitom.
- [x] Provjeravati prijavu, aktivnost, aktualnu ulogu i pristup vlastitom profilu na zaštićenim rutama računa. Pripremiti provjeru vlasništva za rute vozila.
- [x] Izraditi responzivan javni dio u Angularu: početna/o projektu, vijesti i detalj s kategorijom, pretragom i straničenjem.
- [x] Dodati osnovno upravljanje vlastitim vozilima kroz frontend i API. Primijeniti provjeru vlasništva na pojedinačne zapise i ograničiti popis na vlasnika.
- [x] Ažurirati API dokumentaciju uz implementirane rute i pokriti uspješne i neuspješne API tokove.

### Faza 3.1 — razvojni proxy i registracija

- Zadatak je dovršen.
- Cilj je stvoriti korisnički račun kroz Angularov obrazac i Laravel API.
- Opseg obuhvaća razvojni proxy, CSRF pripremu, validaciju i zapis u postojeću tablicu `users`.
- Prijava, odjava, profil i promjena lozinke slijede u zasebnim zadacima.
- Otvorenih pitanja za ovaj zadatak nema.

- [x] `GET /api/v1/health` preko Angularova porta vraća odgovor API-ja.
- [x] Registracija sprema običnog korisnika s hashiranom lozinkom. Nevaljana polja i postojeći e-mail vraćaju `422`.
- [x] Registracijski obrazac pokazuje potvrdu uspješnog unosa ili grešku uz polje.
- [x] Nevaljani CSRF token vraća `419`, a zahtjev s valjanim tokenom prolazi do validacije.

Prošli su PHP provjera sintakse i formata, 8 PHPUnit testova s 33 tvrdnje, 20 provjera baze i 12 HTTP provjera te Angularova provjera formata i build. Lokalno su kroz razvojni proxy provjereni health i CSRF, a u pregledniku uspješna registracija, prazan obrazac i zauzeti e-mail. Račun stvoren za provjeru u pregledniku uklonjen je nakon testa.

Ugovor registracije i pripreme CSRF-a opisan je u [arhitekturi](ARCHITECTURE.md#registracija).

### Faza 3.2 — prijava, odjava, profil i lozinka

- Status: dovršeno.
- Cilj: korisnik se prijavljuje, uređuje ime i e-mail, mijenja lozinku i odjavljuje se iz svojeg računa.
- Opseg: Angularovi obrasci, Laravelova sesija i CSRF, postojeća tablica `users` i lokalni OpenAPI.
- Otvorenih pitanja za ovaj zadatak nema.

- [x] Ispravna prijava obnavlja sesiju i otvara profil. Pogrešne vjerodajnice vraćaju `401`, nevaljan unos `422`, a prekoračenje broja pokušaja `429`.
- [x] Profil potvrđuje spremljene podatke, prikazuje validacijske pogreške uz polja i odbija zauzeti e-mail.
- [x] Promjena lozinke zahtijeva trenutačnu lozinku i potvrdu nove. Nakon promjene stara lozinka više ne prolazi pri prijavi.
- [x] Odjava poništava staru sesiju i vraća korisnika na prijavu. Nevaljan CSRF token odbija zahtjev bez odjave.

Prošli su PHP lint i provjera formata, 18 PHPUnit testova sa 142 tvrdnje, 20 provjera baze, 17 standardnih HTTP provjera, Angularova provjera formata i build. Kroz Angularov proxy provjereni su prijava, profil, promjena lozinke, odjava i CSRF sa stvarnim kolačićima. Nakon odjave stari sesijski kolačić dobiva `401`. Nevaljani CSRF pri pokušaju odjave vraća `419` i ostavlja postojeću sesiju aktivnom. U pregledniku su provjereni prijava tipkovnicom, pogrešna lozinka, spremanje i ponovno učitavanje profila, prikaz validacije promjene lozinke te odjava. Profil je pregledan na širinama 1280 i 390 px. Swagger UI prikazuje novih pet operacija. Privremeni testni račun uklonjen je nakon provjere. Prvi pokušaj pokretanja testova prije implementacije blokirao je pristup Composerovu autoloaderu u sandboxu.

### Faza 3.3 — aktivnost računa, uloge i vlasništvo

- Status: dovršeno za rute računa i provjeru vlasništva na razini policyja.
- Cilj: zaštićeni zahtjevi koriste trenutačnu aktivnost i ulogu prijavljenog korisnika te provjeravaju pristup privatnim zapisima na backendu.
- Opseg: middleware za provjeru pristupa, vlastiti profil iz sesije i Laravelov policy za vozila.
- Otvorenih pitanja za ovaj zadatak nema.

- [x] Zaštićene rute računa odbijaju anonimni pristup; otkrivanje neaktivnog računa poništava sesiju.
- [x] Test ograničene rute potvrđuje da promjena uloge odmah mijenja dopuštenja otvorene sesije. Izmjena profila ne može promijeniti tuđi račun, ulogu ili aktivnost.
- [x] Policy dopušta pristup vlasniku, a odbija tuđe vozilo za sve tri uloge. Povezivanje policyja s HTTP rutama vozila dio je faze 3.5.

Scenariji su provjereni PHPUnitom. Ugovor je zapisan u [arhitekturi](ARCHITECTURE.md#korisnička-sesija-i-profil) i [OpenAPI specifikaciji](../backend/resources/api-docs/openapi.yaml).

### Faza 3.4 — javne stranice i vijesti

- Status: dovršeno.
- Cilj: posjetitelj može pročitati opis projekta, pregledavati objavljene vijesti i pronaći ih prema naslovu, sadržaju ili kategoriji.
- Početna stranica prikazuje do tri najnovije objave iz API-ja. Popis čuva filtre i stranicu u URL-u. Detalj prikazuje naslov, sažetak, puni sadržaj, autora, kategoriju, datum i sliku ako je dostupna.
- Popis, detalj i rutu slike ograničava zajednički upit o objavljenosti. Arhitektura i OpenAPI opisuju ulaze, odgovore i pogreške. Lokalne demo slike predviđene su uz CMS.
- Četiri nova PHPUnit testa prije implementacije vraćala su očekivani `404`. Prošli su PHP lint i PHP CS Fixer, 22 PHPUnit testa sa 189 tvrdnji, 20 provjera baze, 22 HTTP provjere na Apacheu te Angularova provjera formata i produkcijski build.
- U Chromeu na 1280 i 320 px provjereni su navigacija, fokus tipkovnicom, pretraga i filtar, straničenje, povratak na filtrirani popis, detalj, nedostupan nacrt, prazan rezultat i nevaljani parametri. Podatkovni scenariji koristili su izoliranu MySQL bazu. Kašnjenje i odgovor `503` simulirani su za provjeru učitavanja, pogreške i ponovnog pokušaja.
- Swagger UI prikazao je četiri nove operacije. Kroz redovni Angularov proxy provjeren je prikaz početne stranice uz praznu razvojnu bazu.

### Faza 3.5 — vlastita vozila

- Opseg obuhvaća popis, detalj, ručni unos, uređivanje i potvrđeno brisanje. Modelna godina ide do tekuće godine + 1, prema izboru autora. Opcionalni VIN valjan je i jedinstven unutar vozila vlasnika.
- Popis je ograničen na račun iz sesije. Rute detalja, izmjene i brisanja primjenjuju policy za sve tri uloge. Za tuđe i nepostojeće vozilo API vraća isti `404`.
- Brisanje obuhvaća energetske zapise, servise, troškove i podsjetnike. Promjena pogona se odbija ako vozilo ima energetske zapise.
- Pet PHPUnit testova prije implementacije palo je na nepostojećim rutama. Nakon implementacije i regresijskih ispravaka prošli su 27 PHPUnit testova s 284 tvrdnje, 20 provjera baze i 27 HTTP provjera. Otkriveni su i ispravljeni prihvat parametara iz URL-a u PATCH-u te redoslijed CSRF provjere i pristupa.
- Prošli su provjera PHP sintakse i formata, Angularov Prettier i produkcijski build te dva preglednička testa registracije. Playwright je s pravom sesijom i svježe migriranom MySQL bazom provjerio prijavu, izlaz, unos, izmjenu i brisanje vozila, pogrešku uz polje i ponovni pokušaj nakon simuliranog kvara. Test je provjerio prikaze na 1280 i 320 px, kretanje tipkovnicom i zatvaranje potvrde brisanja tipkom Escape.
- Prvo CI izvođenje pokazalo je razliku u rezultatu scenarija pogrešne lozinke. Scenarij sada čeka prikaz prijave i vrijednosti polja te provjerava poslani JSON i status. Ponovljeni CI prošao je. Završna provjera poruke koristi stanje obrasca i prolazi lokalno.
- [Ugovor vozila](ARCHITECTURE.md#vlastita-vozila) · [OpenAPI](../backend/resources/api-docs/openapi.yaml)

## Faza 4.1 — urednički tok vijesti

- Status: dovršeno 2026-12-06.
- Cilj: urednik može pronaći, izraditi, urediti, objaviti i povući vlastitu vijest. Administrator ima iste radnje nad svim vijestima. Autor je 2026-12-06 potvrdio uredničke ovlasti za objavu i povlačenje.
- Opseg: postojeće kategorije, obogaćeni tekst s backend sanitizacijom, urednički popis i obrazac. Slika koja već pripada vijesti javno je dostupna samo dok je vijest objavljena.
- Granice cjeline: brisanje vijesti, upravljanje slikama, kategorijama i korisnicima ostaju zasebne cjeline faze 4.

| Pristup CMS-u | Prava |
| --- | --- |
| Posjetitelj | `401` za čitanje, upisi podliježu i CSRF provjeri. |
| Korisnik | `403`. |
| Urednik | Izrada, čitanje, uređivanje, objava i povlačenje vlastitih vijesti. Tuđa i nepostojeća vijest vraćaju `404`. |
| Administrator | Izrada vlastite vijesti i upravljanje svim postojećim vijestima. Izvorni autor ostaje evidentiran. |

Ugovor za popis, izradu, detalj, izmjenu i promjenu stanja objave nalazi se u [OpenAPI specifikaciji](../backend/resources/api-docs/openapi.yaml). Pravila upisa i javne vidljivosti opisana su u [arhitekturi](ARCHITECTURE.md#uredništvo-vijesti).

Kriteriji prihvaćanja:

- [x] Urednik može izraditi, pronaći, urediti, objaviti i povući vlastitu vijest kroz Angular i Laravel.
- [x] Tuđi zapis, neaktivan račun, nevaljani podaci i slanje polja za autora ili status ne omogućuju nedopuštenu izmjenu podataka.
- [x] Javni popis, detalj i postojeća slika skrivaju nacrt i povučenu vijest. Spremljeni HTML sadrži samo dopuštene elemente.
- [x] PHPUnit i stvarni preglednički tok provjeravaju scenarije. OpenAPI prikazuje rute i dogovorene statuse.

Provjereno:

- Pet novih PHPUnit testova prije implementacije palo je na nepostojećim CMS rutama. Preglednički test prije izrade sučelja stigao je do profila i pao na nedostupnom ulazu u uredništvo.
- Prošli su 32 PHPUnit testa s 364 tvrdnje, 20 provjera baze i 32 Apache HTTP provjere, uključujući CMS pristup bez sesije i upise bez CSRF-a. Provjere su koristile izdvojenu MySQL 8.4 bazu.
- Prošli su PHP provjera sintakse i formata, Prettier, produkcijski Angular build i sva četiri Playwright testa. CMS scenarij obuhvaća učitavanje popisa, pogrešku uz polje, formatiranje tipkovnicom te prikaz na 320 i 1280 px.
- Lokalno su provjerene reference OpenAPI-ja i redoslijed pripreme podataka u CI konfiguraciji. GitHub Actions uključuje novi test nakon objave promjena.
- `npm audit --omit=dev` prijavio je 0 upozorenja. `composer audit --locked` prijavio je 30 upozorenja u šest postojećih paketa. Novi Symfony HTML Sanitizer nije među njima.

## Faza 4.2 — slike vijesti

- Status: dovršeno 2026-12-06.
- Urednik upravlja slikama vlastitih vijesti, administrator slikama svih vijesti. Vijest može imati jednu sliku. Novi prijenosi traže alternativni tekst do 200 znakova.
- `GET /api/v1/cms/articles/{article}/image` vraća `200` sa slikom iz privatne pohrane ili `404`. Zaštićeni detalj sadrži `image` (`url` i `alt`) ili `null`.
- `POST /api/v1/cms/articles/{article}/image` prihvaća multipart `image` i `alt_text`. JPEG, PNG i WebP do 2 MiB i 4096 × 4096 px provjeravaju se prema sadržaju. Vraća `200` s uredničkim detaljem i novom slikom. Sigurna zamjena uklanja prethodnu datoteku.
- `DELETE /api/v1/cms/articles/{article}/image` vraća `204` nakon uklanjanja slike. Ponovljeno uklanjanje s postojeće vijesti vraća `204`.
- Aktivni račun i ovlasti provjeravaju se na backendu. Bez prijave čitanje vraća `401`, korisnička uloga `403`, a tuđa ili nepostojeća vijest `404`. Upis bez CSRF-a vraća `419`, nevaljani unos `422` s pogreškama uz polja.
- Provjereni su privatni pregled, nedostupnost slike nacrta javnosti, prijenos, zamjena i uklanjanje datoteke. Testovi pokrivaju pogrešnu vrstu, preveliku sliku, nedostajući opis, pokušaj pristupa tuđoj slici te kvar pohrane ili upisa metapodataka.

## Faza 4.3 — brisanje vijesti

- Status: dovršeno 2026-12-06.
- Autor je potvrdio da urednik može trajno obrisati vlastitu vijest. Administrator može obrisati vijest bilo kojeg autora. Sučelje traži izričitu potvrdu.
- `DELETE /api/v1/cms/articles/{article}` vraća `204` nakon brisanja zapisa, metapodataka i datoteke slike. Na zahtjev se primjenjuju iste provjere sesije, uloge, vlasništva i CSRF-a kao pri uklanjanju slike.
- Kriteriji prihvaćanja obuhvaćaju odustajanje od brisanja, odbijanje brisanja tuđe vijesti i nedostupnost obrisane vijesti i slike u uredništvu i javnom dijelu.

Provjere cjeline 4.2 i 4.3:

- Prva četiri nova PHPUnit testa pala su na nepostojećim rutama. Novi Playwright scenarij prije izrade sučelja stigao je do spremljenog nacrta i pao na nedostupnom polju za sliku.
- Prošli su 37 PHPUnit testova s 443 tvrdnje, 20 provjera baze i 36 Apache HTTP provjera. Testovi su koristili izdvojenu MySQL bazu.
- Prošlo je svih pet Playwright testova. Novi scenarij koristi pravu sesiju, provjerava polja i privatni pregled, čuvanje nespremljenog naslova pri zamjeni, uklanjanje slike te otkazivanje i potvrdu brisanja. Prikaz je provjeren na 320 i 1280 px.
- Prošli su PHP provjera sintakse i formata, Prettier, produkcijski Angular build i provjera OpenAPI ruta i referenci. Novi preglednički scenarij koristi postojeći CI projekt za CMS.

## Faza 4.4 — administracija kategorija

- Status: dovršeno 2026-12-06.
- Administrator pregledava, dodaje, preimenuje i uz potvrdu briše kategorije. Naziv je obvezan, jedinstven i može imati do 100 znakova.
- `GET /api/v1/admin/categories` vraća `200` s popisom kategorija. `POST /api/v1/admin/categories` prima `name` i vraća `201`. `PATCH /api/v1/admin/categories/{category}` prima `name` i vraća `200`. Uspješno brisanje preko `DELETE` na istoj putanji vraća `204`.
- `401` označava zahtjev bez prijave, `403` nedopuštenu ulogu ili neaktivan račun, `404` nepostojeću kategoriju, `419` nevaljan CSRF, a `422` nevaljan naziv. Brisanje kategorije s bilo kojom povezanom viješću vraća `409` i ostavlja zapise neoštećene.

## Faza 4.5 — administracija korisnika

- Status: dovršeno 2026-12-06.
- `GET /api/v1/admin/users` vraća `200` s korisnicima po stranicama i prihvaća `page` te opcionalni `q` za pretragu imena i e-maila. Zapis sadrži `id`, `name`, `email`, `role` i `is_active`.
- `PATCH /api/v1/admin/users/{user}` prihvaća `role` (`user`, `editor`, `admin`), `is_active` (boolean) ili oba polja. Vraća `200` s ažuriranim zapisom. Vrijede iste provjere sesije, uloge i CSRF-a kao za kategorije. `404` označava nepostojeći račun, a `422` nevaljani unos, pokušaj promjene vlastite uloge ili deaktivacije vlastitog računa. Odbijeni upis ne mijenja ni ulogu ni aktivnost ni verziju sesije.
- Aktualna uloga vrijedi od idućeg zaštićenog zahtjeva. Deaktivacija poništava zatečene prijave, a ponovna aktivacija omogućuje novu prijavu. Ovlasti nad privatnim vozilima i dalje ovise o vlasništvu.

Provjere cjelina 4.4 i 4.5:

- Četiri nova PHPUnit testa prije implementacije pala su na nepostojećim administratorskim rutama. Završne provjere prošle su na izoliranoj bazi MySQL 8.4. Prošao je 41 PHPUnit test s 524 tvrdnje, 20 provjera baze i 42 HTTP provjere kroz Apache, uključujući odbijanje upisa bez CSRF-a.
- Prošlo je svih sedam Playwright testova. Administratorski scenariji provjeravaju rad s kategorijama i potvrdu brisanja, sukob pri brisanju korištene kategorije, promjenu uloge, deaktivaciju i ponovnu prijavu. Dvije neovisne sesije provjeravaju da deaktivacija prekida pristup i da se stara sesija ne vraća ni ako račun nije korišten dok je bio neaktivan. Zasloni su provjereni na 320 i 1280 px.
- Prošli su PHP provjera sintakse, PHP CS Fixer, Prettier i produkcijski Angular build. Novi preglednički scenariji uključeni su u postojeći CI projekt za CMS.

## Završetak faze 4

- Status: dovršeno 2026-12-06.
- [x] **Točka 2 razvojnog plana.** U [cjelini 4.1](#faza-41--urednički-tok-vijesti) definirani su matrica CMS ovlasti i API ugovor. PHPUnit testovi pokrenuti su prije implementacije, a prvi urednički tok provjeren je kroz Angular i Laravel s pravom sesijom. Cjeline 4.2–4.5 proširile su provjere na slike, brisanje, kategorije i račune.
- [x] Urednički tok uključuje uređivač obogaćenog teksta, povezivanje s kategorijom, sigurnu pohranu slike, nacrt, objavu, povlačenje i potvrđeno brisanje. Provjere pokrivaju sanitizaciju HTML-a, ograničenja prijenosa i nedostupnost nacrta i njihovih slika javnosti.
- [x] Aktivni urednik upravlja vlastitim vijestima, a administrator svim vijestima, kategorijama i korisničkim računima. Promjena uloge vrijedi pri sljedećem zahtjevu. Deaktivirane prijave ostaju poništene nakon ponovne aktivacije. Privatna vozila ostaju dostupna samo vlasniku.
- [x] Na novoj izdvojenoj bazi primijenjene su obje migracije i učitani demo podaci. Kroz Apache su potvrđene dvije javne JPEG slike i privatna slika nacrta uz javni odgovor `404`. Ponovljeni demo unos uredno je preskočio postojeće podatke.
- [x] Izmijenjeni OpenAPI uspješno se učitao u Swaggeru. Uspoređeno je svih šest administratorskih operacija s Laravelovim rutama i provjerene su lokalne reference. ER dijagram uključuje stupac `session_version`.

## Faze prema profesorovu rasporedu
Plan slijedi odjeljak 12 u `upute.txt`. Ovo su relativni tjedni semestra, ne potvrđeni datumi; rokovi dolaze iz LMS-a. AutoDnevnik module uklapamo u iste faze. API uvodimo uz prve funkcionalnosti, a u 9.–10. tjednu dovršavamo njegov ugovor, dokumentaciju i provjere. Sigurnost i testiranje provodimo tijekom cijelog razvoja.

### Faza 1 — 1.–2. tjedan: tema, zahtjevi i okruženje
- Potvrditi korisnike, opseg i rokove projekta; pripremiti prijedlog projekta.
- Odabrati PHP pristup, relacijsku bazu i lokalno okruženje te provjeriti vanjski servis.
- Instalirati potrebne alate, inicijalizirati Git i povezati javni GitHub repozitorij.
- Dodati .gitignore, osnovni README i primjer konfiguracije bez tajni.
- **Rezultat:** prijedlog projekta, dogovoreni alati i repozitorij s početnom poviješću. Vanjski servis naveden je u prijedlogu.

### Faza 2 — 3.–4. tjedan: baza i organizacija aplikacije
- Definirati polja, veze, ograničenja i pravila brisanja za račune/uloge, sadržaj i AutoDnevnik.
- Dogovoriti obračun troškova/potrošnje i uvjete podsjetnika prije relevantne sheme.
- Napraviti ER dijagram, SQL skriptu/migracije i izmišljene demonstracijske podatke.
- Postaviti PHP strukturu, javni direktorij, pristup bazi, usmjeravanje i osnovni JSON odgovor/grešku.
- **Rezultat:** ponovljivo kreiranje baze i osnovna aplikacija koja pristupa bazi.

### Faza 3 — 5.–6. tjedan: javni dio i korisnički računi
- Početna stranica, informacije o projektu, objavljene vijesti i detalj.
- Pretraga, kategorije i straničenje vijesti; početni sadržaj dolazi iz demo baze.
- Registracija, prijava, odjava, profil i promjena lozinke, uz sesije i provjere pristupa.
- Početni privatni dio: popis/detalj i ručni unos/uređivanje/brisanje vlastitog vozila.
- **Rezultat:** funkcionalan responzivan javni dio i računi; vlasnik upravlja svojim vozilima kroz početni API.
- [x] **Točka 1 razvojnog plana, prijelaz u fazu 4.** Usklađen je status projekta te dodane [upute za odabir konteksta](../AGENTS.md#odabir-konteksta) i zapis za nastavak rada u [predlošku zadatka](#predložak-razvojnog-zadatka).

### Faza 4 — 7.–8. tjedan: CMS i ovlasti

- [x] [4.1 Urednički tok vijesti](#faza-41--urednički-tok-vijesti) — pretraga, nacrt, uređivanje, sanitizacija HTML-a, objava i povlačenje. Ovdje je provedena točka 2.
- [x] [4.2 Slike vijesti](#faza-42--slike-vijesti) — prijenos, zamjena, uklanjanje i ovlasti pregleda.
- [x] [4.3 Brisanje vijesti](#faza-43--brisanje-vijesti) — potvrda brisanja i uklanjanje pripadajuće slike.
- [x] [4.4 Administracija kategorija](#faza-44--administracija-kategorija) — uređivanje kategorija uz zaštitu onih koje se koriste.
- [x] [4.5 Administracija korisnika](#faza-45--administracija-korisnika) — promjena uloge i aktivnosti s učinkom na otvorene sesije.
- [x] [4.6 Završna provjera faze 4](#završetak-faze-4) — CMS i administracija provjereni po ulogama, uz usklađen OpenAPI u dokumentiranom opsegu.

### Faza 5 — 9.–10. tjedan: cjelovit vlastiti API i evidencije

- [x] **Točka 3 razvojnog plana, API.** Usklađen je OpenAPI s postojećim i novim rutama. CI valjanost specifikacije i popis operacija provjerava automatski. PHPUnit i HTTP provjere pokrivaju odgovore, filtre, straničenje i ovlasti.
- [x] **Točka 3, JSON Schema.** Za stvaranje nacrta provjeren je valjani i nevaljani primjer. Rezultati su zabilježeni uz [zahtjev kolegija](REQUIREMENTS.md#api-ugovor-odjeljak-8).
- [x] **Točka 3, CI dijagnostika.** Prijenos Playwright zapisa konfiguriran je u oba postojeća posla nakon neuspjeha pregledničkog koraka. Lokalno je potvrđeno stvaranje datoteke `trace.zip`. Prijenos na GitHubu potvrđen je zasebnim testom registracije.
- [x] Dodani su servisi, točenja goriva, punjenja, kilometraža i dodatni troškovi po vozilu. Provjereni su vlasništvo, iznosi i jedinice te jednokratno zbrajanje svakog troška. Postojeće migracije primijenjene su na praznoj MySQL bazi.
- [x] **Točka 4 razvojnog plana.** Pregledane su provjere slika i brisanja (4.2–4.3), administracije (4.4–4.5) te API-ja i evidencija (5). Rezultati usporedbe zapisani su u [pregledu provjera](#pregled-procesa-i-provjera).
- [x] Na grani `phase-5` prošla su oba posla, uključujući provjeru API ugovora. [GitHub Actions](https://github.com/dcirko/AutoDnevnik/actions/runs/48112363354)
- [x] Na zasebnoj grani `phase-5-trace-check` kontrolirani pad testa registracije pokrenuo je prijenos. Korak spremanja prošao je i arhiva `playwright-registration` (30 808 bajtova) uspješno je preuzeta. [Dijagnostička provjera](https://github.com/dcirko/AutoDnevnik/actions/runs/48655600557/job/149542487889)
- [x] Snimljen je zaslon dodatnih troškova demo vozila Gradski benzinac na [320 px](faza-5-dodatni-troskovi-320.png) i [1280 px](faza-5-dodatni-troskovi-1280.png). Oba prikaza koriste istu sesiju i podatke iz izdvojene MySQL baze. Provjereni su zapis godišnjeg osiguranja, ukupan iznos od 496,50 € i izostanak vodoravnog pomicanja pri obje širine.
- **Rezultat** Dokumentiran i lokalno provjeren API koji aplikacija koristi, uz osnovne evidencije.

#### Evidencije vozila — API ugovor prije implementacije

- Status: provedeno 2026-12-08. Koriste se postojeće tablice `service_entries`, `energy_entries` i `expenses`. Kilometraža se unosi uz događaj, a dodatni trošak može ostati bez nje.
- `GET /api/v1/vehicles/{vehicle}/records/{kind}` vraća `200` s `data` i `meta` (`page`, `last_page`, `per_page`, `total`). Stranica ima 20 zapisa, poredanih silazno po datumu i ID-u. Opcionalni `page` mora biti pozitivan cijeli broj.
- `POST` na istoj putanji vraća `201` s `data`; `GET` i `PATCH` na putanji s nastavkom `/{record}` vraćaju `200` s `data`, a `DELETE` vraća `204` bez tijela. `PATCH` mijenja samo prisutna polja. Zapisi izlažu samo svoj `id` i polja evidencije, uz vrstu energije i jedinicu kad je riječ o točenju ili punjenju.
- `kind` je `services`, `energy` ili `expenses`. Zajednički su `occurred_on` (datum događaja) i `amount_eur` (nenegativan decimalni niz, do dvije decimale). Servis traži `odometer_km` i `description`, uz opcionalni `workshop`. Energija traži `odometer_km` i `quantity` (pozitivan decimalni niz, do tri decimale), uz opcionalni `note`. Tekuće gorivo traži `is_full_tank`, a električno punjenje može imati `null`. Pogon i jedinica izvode se iz vozila. Dodatni trošak traži `category` i `description`, uz opcionalni `odometer_km`. Ispravci starijih očitanja su dopušteni.
- `GET /api/v1/vehicles/{vehicle}/records-summary` vraća `200` s `data.current_odometer_km` i `data.total_cost_eur`. Kilometraža je najveće početno ili uneseno očitanje, a zbroj koristi svaki zapis iz sva tri izvora jednom. Iznosi u odgovorima imaju dvije decimale, količina tri.
- Sesija, aktivan račun i vlasništvo obvezni su za svaku operaciju. `401` označava zahtjev bez prijave, `403` neaktivan račun, `404` tuđe ili nepostojeće vozilo odnosno zapis izvan vozila i vrste evidencije. Upisi bez CSRF-a vraćaju `419`, a nevaljani unos ili `page` vraća `422` s pogreškama uz polja.
- Prihvaćanje uključuje postojeće demo zapise, upis, ispravak, potvrđeno brisanje, odbijeni pristup tuđem zapisu i točan zbroj nakon izmjene. Provjere uključuju Laravel, HTTP i preglednik s pravom sesijom.

#### Pregled procesa i provjera

- Četiri nova PHPUnit testa prije implementacije pala su na nepostojećim rutama. Novi Playwright scenarij stigao je do spremljenog vozila i pao na nedostupnoj poveznici za evidencije.
- Na svježe migriranoj, izdvojenoj bazi MySQL 8.4 prošlo je 45 PHPUnit testova s 642 tvrdnje, 20 provjera baze i 48 HTTP provjera kroz Apache. Provjereni su i ranije stvoreni zapisi iz postojeće sheme. U fazi 5 nema novih migracija.
- Prošlo je svih osam Playwright scenarija. Scenarij evidencija na 1280 i 320 px pokriva učitavanje, grešku i ponovni dohvat, validaciju, rad tipkovnicom te stvarni upis, izmjenu, odustajanje i potvrdu brisanja. Zbroj i kilometraža provjereni su nakon upisa i izmjena.
- Prošli su PHP provjera sintakse, PHP CS Fixer, Prettier, produkcijski Angular build i provjera API ugovora. Na GitHubu je prošla provjera API ugovora. U zasebnoj provjeri potvrđen je i prijenos traga nakon kontroliranog pada testa.

- U cjelinama 4.2–4.3 i 4.4–4.5 reference i rute provjeravane su zasebnim lokalnim provjerama. U fazi 5 dodana je jedna ponovljiva CI provjera za cijelu specifikaciju. Prvi prolaz otkrio je nedostajuću referencu `PageMeta`, a kontrolni prolaz s uklonjenom rutom za sažetak prijavio je točan višak u OpenAPI-ju. Nakon ispravaka svih 39 operacija je pokriveno.
- U fazi 4 zabilježene su provjere širina 320 i 1280 px. U fazi 5 te su širine i tipkovnički fokus uključeni u ponovljivi scenarij. Playwright zapisi pomogli su pronaći lokalni problem s Laravel ključem i zasebno ispraviti test tipkovničkog fokusa u Chromiumovu polju datuma.
- Za potrošnju konteksta po cjelinama nema usporedivih mjerenja.

### Faza 6 — 11.–12. tjedan: vanjski servis i povezivanje AutoDnevnika

Planirani dodatni trošak za dizajn, provjere i demonstraciju iznosi 0 €. Koristiti postojeći Angular, CSS i lokalni Playwright te javno dostupne reference. Za svaki zadatak sučelja navesti korisničku radnju, priložiti trenutačnu snimku kad ekran postoji i odrediti koja stanja treba provjeriti nakon izmjene.

#### 11. tjedan — dodatni troškovi i VIN

- [x] Na prikazu **Dodatni troškovi** urediti raspored podataka i akcija, poravnati iznose i istaknuti dodavanje troška. Usporediti snimke na 320 i 1280 px te pregledati dug opis, više stranica rezultata, prazan popis, pogrešku učitavanja i otvoren obrazac. [Carbon smjernice za tablice](https://www.carbondesignsystem.com/building-blocks/core/components/data-table/guidelines)
- [x] **Nastavak točke 3 razvojnog plana.** Integrirati odabrani VIN servis kroz backend. U obrascu korisniku omogućiti da pregleda, ispravi i potvrdi predložene podatke. Provjeriti uspješan dohvat, istek vremena, pogrešku, nepotpun odgovor i nastavak ručnog unosa. [GOV.UK obrazac za pregled podataka](https://design-system.service.gov.uk/patterns/check-answers/)

#### 12. tjedan — dashboard i podsjetnici

- [x] Dovršiti evidencije, podsjetnike unutar aplikacije i jednostavan dashboard. Prenijeti provjereni prikaz iznosa, statusa, akcija i pogrešaka te dopuniti [pravila vizualnog identiteta](ARCHITECTURE.md#vizualni-identitet-sučelja) primjerima koji se ponavljaju na tim zaslonima.
- [x] Na dashboardu prikazati ukupan trošak i iznose po izvorima za odabrano vozilo i razdoblje. Provjeriti da se svaki trošak zbraja jednom i da prikaz razlikuje izračunatu potrošnju goriva od stanja s nedovoljno podataka. Za električno vozilo provjeriti prikaz ukupno napunjenih kWh i troškova.
- [x] Za podsjetnik prikazati koji je prag dosegnut. Provjeriti dospijeće prema datumu, kilometraži i slučaju s oba praga. Provjeriti privatnost zapisa i cjelovit tok od unosa troška do ažuriranog dashboarda.

**Rezultat** Stvarna vanjska razmjena podataka i povezana funkcionalna verzija AutoDnevnika s dosljednim prikazom evidencija, dashboarda i podsjetnika.

#### Provjere faze 6

- **Faza je dovršena 13. prosinca 2026.** Izmjene obuhvaćaju postojeće evidencije, `VehicleDashboard`, podsjetnike i prijedlog podataka u obrascu vozila. Nema novih migracija ni ovisnosti. [Ugovor](../backend/resources/api-docs/openapi.yaml) i [izračuni](ARCHITECTURE.md#pregled-troškova-i-podsjetnici).
- **Prije implementacije** pet novih testova prijavilo je nepostojeće rute. Test ograničenja poziva potvrdio je da jedanaesti upit prolazi do servisa. Nakon izmjene isti račun prima `429`, a drugi može poslati upit.
- **Lokalne provjere** obuhvatile su 52 uspješna PHPUnit testa sa 768 tvrdnji, 20 uspješnih provjera baze i 53 uspješne HTTP provjere na izdvojenoj bazi MySQL 8.4. PHP je putanje u radnoj mapi prijavljivao kao nečitljive. Puni `composer test` prošao je na privremenoj kopiji istog backenda i ovisnosti uz izvornu konfiguraciju testova. Prošle su provjere sintakse PHP-a i formatiranja te produkcijska izgradnja. OpenAPI obuhvaća sve 44 operacije. JSON Schema prihvaća valjani i odbija nevaljani primjer.
- **Prikaz** snimke prije izmjena iz faze 5 uspoređene su s prikazima na 320 i 1280 px. Provedena je provjera praznog popisa, pogreške i ponovnog dohvata, dugog opisa, paginacije, fokusa i obrasca. Test je reproducirao prikaz 5. umjesto 6. travnja zbog pretvorbe u UTC. Nakon ispravka datum ostaje 6. travnja.
- **Preglednik** prošlo je svih 10 scenarija. U prvom prolazu filtar je sakrio poruku o pogrešnom redoslijedu datuma. Nakon ispravka prikazuje razlog i označava polje. Ponovljena provjera obuhvatila je i unos, izmjenu, dovršavanje, ponovno otvaranje i brisanje podsjetnika, neuspješan dohvat i oporavak pregleda.
- **Snimke na testnim podacima** prikazuju dodatne troškove na [320 px](faza-6-troskovi-320.png) i [1280 px](faza-6-troskovi-1280.png) te pregled vozila s podsjetnikom na [320 px](faza-6-pregled-320.png) i [1280 px](faza-6-pregled-1280.png). Snimke prikazuju različite korake istog testa, prije i poslije brisanja parkiranja od 6,00 €.
- **VIN** testovi sa simuliranim odgovorima provjeravaju potpune i nepotpune podatke, nevaljani odgovor, prekid veze i nastavak ručnog unosa. Pokriveni su oblik zahtjeva, ograničenja trajanja poziva i uključena provjera certifikata.
- **Stvarni dohvat** u okruženju bez pristupa DNS-u Laravel je vratio `503`. U lokalnoj provjeri s mrežnim pristupom i paketom CA certifikata zadanim za testni PHP proces isti je zahtjev vratio `200`. U obrascu su se prikazali HONDA, Accord, 2003. i benzin. Ručno unesena marka ostala je neizmijenjena. Prva provjera zaustavila se na ponovnom čitanju tijela odgovora u pregledniku. Tadašnji test provjerio je sva četiri polja izravno u prikazanom prijedlogu.
- **Potvrda i spremanje** u ponovljenom testu obrazac je zadržao izvorni unos do odabira **Primijeni prijedlog**. Nakon ispravka marke iz `HONDA` u `Honda` i spremanja, ponovno učitani detalji sadržavali su ispravljenu marku, model, godinu, pogon i testni VIN. Test je prošao. Snimke prikazuju [prijedlog](faza-6-vin-prijedlog.png) i [spremljeno vozilo](faza-6-vin-spremljeno.png). Scenarij je uklonjen u podfazi 6.1.3.

### Podfaza 6.1 — VIN i profil vozila za Hrvatsku i Europu

**Status** Dovršeno 14. prosinca 2026. nakon [usporedbe VIN servisa](VIN-6.1.1.md). Ručni profil slijedi [D-033](DECISIONS.md#d-033--odabir-vin-servisa-i-podaci-o-vozilu) uz uklanjanje vanjskog dohvata prema [D-034](DECISIONS.md#d-034--ručni-profil-i-planer-putovanja).

#### 6.1.1 Usporedba VIN servisa

- [x] Provjeriti pristup i uvjete servisa Auto.dev, DB.VIN i CarAPI.dev te usporediti dostupne odgovore s vPIC-om. [Mjerenja i ograničenja](VIN-6.1.1.md)
- [x] Dogovoriti nastavak. Za hrvatsku Astru nijedan dostupan servis nije prepoznao model i gorivo. Izbor novog VIN dekodera obustavljen je bez konačnog bodovanja. Auto.dev i CarAPI.dev nisu testirani s ključem.

#### 6.1.2 Proširenje podataka o vozilu

Sva navedena polja ulaze u ovu podfazu. [D-035](DECISIONS.md#d-035--obavezna-polja-godine-i-snaga-vozila) definira šest obaveznih polja, pravila za godine i dvosmjerno preračunavanje snage. [D-036](DECISIONS.md#d-036--izbornici-i-prikaz-ručnog-profila) utvrđuje izbornike, proširive cjeline i pohranu snage.

| Skupina | Podaci |
| --- | --- |
| Osnovni podaci | Marka, model, godina proizvodnje, vrsta pogona odnosno goriva i VIN |
| Datumi | Zaseban datum prve registracije i opcionalna modelna godina |
| Izvedba vozila | Generacija, karoserija i država proizvodnje |
| Motor | Oznaka motora, snaga u kW i KS, obujam u cm³ i emisijski standard |
| Prijenos | Vrsta mjenjača, broj brzina i pogonski kotači |

- [x] U svim glavnim prikazima i obrascima koristiti godinu proizvodnje. Očuvati postojeće modelne godine u zasebnom polju. Testirati migraciju postojećeg vozila kojem godina proizvodnje još nije poznata i unos vozila kojem se sve tri godine razlikuju.
- [x] Zadržati naziv vozila, početnu kilometražu i registracijsku oznaku. Razlikovati vrstu goriva od pogonskih kotača. Omogućiti unos vozila za koja pojedini tehnički podaci nisu primjenjivi. Spriječiti neslaganje prikaza kW i KS.
- [x] VIN ostaje neobavezno ručno polje. Sačuvati postojeće VIN-ove i jedinstvenost po vlasniku. Provjeriti spremanje bez VIN-a, valjan i nevaljan unos te odbijanje duplikata za istog vlasnika.
- [x] Prije implementacije opisati promjene [API ugovora](../backend/resources/api-docs/openapi.yaml) i napisati testove. Uskladiti migracije, model, validaciju, odgovore API-ja, Angularove tipove, popis, detalje, dodavanje i uređivanje vozila, primjere i testne podatke.

#### 6.1.3 Uklanjanje VIN dohvata i provjera profila

- [x] Prije uklanjanja opisati promjenu ugovora. Testom potvrditi da obrazac radi bez poziva vanjskom servisu te da prestanak dohvata ne briše podatke spremljenih vozila.
- [x] Ukloniti `POST /api/v1/vehicles/vin-lookup`, pripadajući kontroler, zahtjev, servis, ograničenje i poruku za VIN upite. Ukloniti dohvat i primjenu prijedloga u Angularu. Uskladiti OpenAPI, HTTP i pregledničke testove, uključujući zasebni scenarij `vin-live`. Očuvati provjere sesije, CSRF-a i vlasništva.
- [x] Na izdvojenoj bazi provjeriti migraciju, dodavanje, prikaz, uređivanje, ponovno učitavanje i zaštitu tuđeg vozila. Provjeriti prikaz na 320 i 1280 px i unos tipkovnicom. Ažurirati README, arhitekturu, zahtjeve i ER dijagram te provesti [provjere iz workflowa](workflow.md#provjera-prije-završetka).
- [x] Nakon uklanjanja vPIC-a označiti zahtjev za vanjski API otvorenim do uspješne provjere HAC-a kroz aplikaciju u [6.2](#podfaza-62--planer-putovanja-i-cestarine).

#### Provjere ručnog profila

- Prije implementacije promijenjen je [API ugovor](../backend/resources/api-docs/openapi.yaml). Tri testa potvrdila su da dotadašnja verzija ne traži godinu proizvodnje, prihvaća pogrešne specifikacije i odgovara na VIN upit. U pregledniku su dva scenarija pala na izostanku nove godine i prisutnosti gumba za dohvat.
- [Migracija](../backend/database/migrations/2026_12_14_000000_expand_vehicle_profiles.php) na izdvojenoj bazi MySQL 8.4 sačuvala je VIN, datum starog dohvata i modelnu godinu 2021. Godina proizvodnje i prva registracija ostale su prazne. Zasebno su na praznoj bazi prošle sve tri migracije i demo unos za sve tri vrste energije. Provjereno je svih 28 stupaca vozila u [ER dijagramu](er-diagram.svg).
- Prošli su `composer lint`, provjera PHP formata i `composer test` s 50 testova i 782 tvrdnje, 20 provjera baze i 53 HTTP provjere kroz Apache. Uklonjena ruta vraća 404. Vlasništvo, CSRF, jedinstvenost VIN-a i ograničenja djelomične izmjene provjereni su na izdvojenoj bazi. OpenAPI obuhvaća sve 43 operacije i prošla su oba primjera JSON Scheme.
- Prošli su `npm run format:check`, `npm run build`, oba registracijska scenarija i svih pet scenarija sesije i vozila. Provjereni su prikazi na 320 i 1280 px, tipkovnica, učitavanje, greška, otvaranje cjeline s greškom, ručni VIN bez dohvata i ponovno učitavanje. Nakon ispravka preračunavanja, otvaranje i izmjena naziva vozila snage 81 kW zadržavaju 81 kW i prikaz 110 KS.
- Prvi pokušaj u ograničenom okruženju nije učitao početnu PHP datoteku za testove, a u pregledniku su se pojavili povremeni odgovori 500. Završne provjere prošle su na istom kodu s lokalnim Apacheom i izdvojenom bazom izvan tog ograničenja. Razvojna baza nije mijenjana. Za nadogradnju postojeće instalacije pokreće se `php artisan migrate` u direktoriju `backend/`.

### Podfaza 6.2 — Planer putovanja i cestarine

**Status** Dovršeno 14. prosinca 2026. [Planer](ARCHITECTURE.md#privatni-planer-putovanja) povezuje HAC-ov cjenik s privatnim procjenama uz vozilo. [D-037](DECISIONS.md#d-037--spremanje-i-osvježavanje-plana-putovanja) bilježi potvrđeni način pohrane i osvježavanja.

**Cilj** Prijavljeni vlasnik može za svoje vozilo procijeniti trošak puta, usporediti odlazak s povratkom i spremiti privatni plan. Promjena plana ne utječe na stvarne izdatke.

**Odluke** [D-034](DECISIONS.md#d-034--ručni-profil-i-planer-putovanja) i [zahtjevi za vanjski servis](REQUIREMENTS.md#vanjski-servis-odjeljak-9). U prvoj verziji nema automatskog određivanja rute, podjele iznosa po osobi, kupnje vinjeta u aplikaciji ni pretvaranja procjene u stvarni trošak. Mogućnost dohvata aktualnih cijena goriva i punjenja razmotriti zasebno nakon 6.2.

#### 6.2.1 Cjenik i odabir dionica

- [x] Prije implementacije opisati u OpenAPI-ju metode i putanje, pristup, ulaze, odgovore i pogreške za cjenik, izračun i planove. Za svaku cjelinu prvo pokrenuti testove očekivanog ponašanja.
- [x] Laravel dohvaća HAC-ov JSON putem HTTPS-a uz provjeru certifikata i vremensko ograničenje. Token ostaje na poslužitelju izvan Gita. Ograničiti broj zahtjeva i izbjeći ponovni dohvat cijelog cjenika pri svakoj promjeni polja. Prikazati izvor i vrijeme uspješnog dohvata.
- [x] Korisnik bira skupinu vozila i ulaznu postaju, zatim jedan od dostupnih izlaza. Prikazati cijenu za odabranu skupinu i smjer. Provjeriti prazne identifikatore postaja, rubne razmake u nazivu, obrnutu dionicu s drugom oznakom autoceste i nedostajući ili nejasan par.
- [x] Pri isteku vremena, pogrešci servisa, neispravnom JSON-u ili nedostajućoj cijeni sačuvati unos. Ponuditi ponovni dohvat ili jasno označenu ručnu cestarinu. Korisnik može izričito odabrati vožnju bez cestarine. Nedostupna cijena ne smije automatski postati 0 €.

#### 6.2.2 Izračun putovanja

- [x] Za odabrano vozilo zadati naziv plana, polazište i odredište. Za odlazak i opcionalni povratak ručno upisati ukupne kilometre svakog smjera i zasebno odabrati nula, jednu ili više naplatnih dionica. Kod isključenog povratka njegovi kilometri i iznosi ne ulaze u izračun.
- [x] Za benzin i dizel ponuditi postojeći [prosjek od punog do punog spremnika](ARCHITECTURE.md#pregled-troškova-i-podsjetnici) za vozilo, uz mogućnost ispravka. Kad prosjeka nema, tražiti ručni unos. Za električni auto ručno unijeti kWh/100 km. Cijenu energije korisnik unosi u €/l ili €/kWh. Ne upisivati predložene vrijednosti u evidencije.
- [x] Laravel za svaki smjer računa količinu energije kao `km × potrošnja / 100`, zatim trošak energije iz nezaokružene količine i jedinične cijene. Dodati cestarine tog smjera. Za novčane iznose koristiti decimalnu aritmetiku, trošak energije zaokružiti na cent po smjeru. Prikazati količinu i troškove po smjeru te ukupno u eurima.
- [x] Ručne dodatne stavke imaju opis i iznos za cijelo putovanje. Svaku pribrojiti jednom. Primjerice, jedna vinjeta vrijedi za oba smjera. Provjeriti promjenu i uklanjanje stavke, nevaljane udaljenosti, neusklađene jedinice i negativne iznose. Backend provjerava cijene iz cjenika i računa iznose neovisno o zbroju prikazanom u pregledniku.

#### 6.2.3 Privatni planovi i sučelje

- [x] Prijavljenom korisniku prikazati **Planer putovanja** u navigaciji s odabirom vlastitog vozila te na detalju vozila s već odabranim vozilom. Bez vozila ponuditi dodavanje. U planeru prikazati poveznice na [DARS](https://evinjeta.dars.si/hr), [ASFINAG](https://shop.asfinag.at/hr/) i [HAK-ov kalkulator tehničkog pregleda i registracije](https://www.hak.hr/kalkulator-tpr).
- [x] Omogućiti izračun prije spremanja, popis po vozilu, detalj, uređivanje i potvrđeno brisanje. Migracijom povezati planove s vozilom. Sačuvati korištene ulaze, jedinice, dionice, pojedinačne cijene, izvor i vrijeme dohvata HAC-ovih podataka. Ponovno otvaranje zadržava izvorni izračun i kad je HAC nedostupan. Osvježavanje cijena prikazati korisniku prije spremanja izmjena.
- [x] Zaštititi pristup kroz sesiju i provjeru vlasništva na backendu, uključujući vezu plana s vozilom. Za upise provjeriti CSRF. Isprobati anonimnog korisnika, vlasnika, drugi račun i tuđi plan pod vlastitim vozilom. Odbijeni upis ne mijenja podatke. Potvrđeno brisanje vozila obuhvaća njegove planove.
- [x] Provjeriti da izračun, spremanje, izmjena i brisanje plana ne mijenjaju stvarne troškove, zapise o energiji, kilometražu, potrošnju ni podsjetnike.

#### 6.2.4 Provjera i demonstracija

Primjeri za automatizirane testove koriste zadane udaljenosti, potrošnju i cijene. Cijena cestarine od 26,40 € u testu je fiksna. Pri stvarnom pozivu usporediti iznos s tada važećim cjenikom.

| Scenarij | Očekivani rezultat |
| --- | --- |
| Dizel, odlazak 410 km, 5,2 l/100 km, 1,50 €/l, jedna dionica 26,40 € | 21,32 l, gorivo 31,98 €, odlazak 58,38 € |
| Dodan povratak od 390 km bez cestarine, ista potrošnja i cijena | Povratak 30,42 €, oba smjera 88,80 € |
| Dodana vinjeta 16 € i parking 5 € za cijeli put | Ukupno 109,80 €. Nakon isključenja povratka 79,38 € |
| Električni auto, 120 km, 17,5 kWh/100 km, 0,40 €/kWh, bez drugih stavki | 21 kWh i 8,40 €, bez prikaza litara |

- [x] Kroz Angular i Laravel na izdvojenoj bazi provjeriti stvaran dohvat, ručnu izmjenu, spremanje, ponovno učitavanje i brisanje. Za simulirane kvarove provjeriti poruke, očuvan unos i oporavak. Snimiti rezultat bez tajnih i privatnih podataka.
- [x] Primijeniti [vizualna pravila](ARCHITECTURE.md#vizualni-identitet-sučelja) i [razvojne provjere](workflow.md#provjera-prije-završetka). U pregledniku provjeriti tipkovnicu, učitavanje, prazan popis i pogreške na 320 i 1280 px. Uskladiti OpenAPI, ER dijagram, README, arhitekturu i zahtjeve te zabilježiti rezultate prije faze 7.

**Rezultati provjera 14. prosinca 2026.**

- Prije implementacije opisano je sedam novih operacija u [OpenAPI-ju](../backend/resources/api-docs/openapi.yaml). Testovi cjenika, izračuna i privatnih planova najprije su vratili očekivani 404. Preglednički testovi zaustavili su se na nedostajućoj navigaciji. Autor je potvrdio kombiniranje dionica i spremanje nakon pregleda osvježenih cijena.
- [Osam testova planera](../backend/tests/Feature/TripPlannerTest.php) i 147 tvrdnji pokrivaju primjere iz tablice, zaokruživanje, izmjene dodataka, vlasništvo, kaskadno brisanje i očuvanje postojećih točenja, izračunate potrošnje i podsjetnika. Simulirani su prekid veze, neispravan JSON, neuporabljiv cjenik, izostanak tokena i promjena cijene. Pri sukobu izračuna vraća se 409, a spremljeni iznos ostaje isti.
- Stvarni dohvat vratio je 2.484 dionice. Zagreb – Split za skupinu I iznosio je 26,40 €. Na [320 px](faza-62-plan-320.png) i [1280 px](faza-62-plan-1280.png) primjer s ručno unesenom mostarinom od 10 €, povratkom bez cestarine i vinjetom od 16 € iznosio je 114,80 €. Nakon izmjene mostarine na 7 €, uklanjanja vinjete i isključivanja povratka iznosio je 65,38 €. Na obje širine potvrđeni su prazan popis, učitavanje, očuvan unos nakon 503, ponovni dohvat, spremanje, ponovno otvaranje, izmjena i potvrđeno brisanje. Ispravljeni su prerani izračun tijekom učitavanja i odustajanje tipkom Escape.
- Na izdvojenoj bazi MySQL 8.4 prošle su migracije, `composer lint`, PHP CS Fixer i `composer test` s 58 testova i 929 tvrdnji, 20 provjera baze i 60 HTTP provjera. OpenAPI obuhvaća svih 50 operacija. Prošla su oba primjera JSON Scheme. `composer validate --no-check-publish` upozorava na neodređenu licencu projekta.
- Prošli su `npm run format:check`, `npm run build`, oba registracijska scenarija, osam scenarija sesije i vozila, četiri scenarija uredništva i administracije te dvije zasebne provjere sa stvarnim HAC-om. Test spremanja vozila razlikuje potvrdu spremanja od istodobnog učitavanja pregleda. Izmijenjena konfiguracija prošla je `docker compose config --quiet`. CI nije pokrenut. Za provjeru stvarnog cjenika koristi [upute za razvojne provjere](../README.md#development-checks).
- Lokalni PHP bez podešenih korijenskih certifikata odbijao je TLS vezu. Provjera je prošla uz pouzdani CA paket. Nakon povremenog izostanka ključa sesije testnom su Apacheu postavke predane izravno kroz okruženje. Razvojna baza nije mijenjana. Za nadogradnju postojeće instalacije pokreće se `php artisan migrate` u `backend/`. Slijedi faza 7.

### Faza 7 — 13.–14. tjedan: završna provjera i dokumentacija

- [x] Izvesti i evidentirati [obavezne pozitivne i negativne scenarije](REQUIREMENTS.md#minimalni-scenariji-provjere-odjeljak-13).
- [ ] Zaključiti [sigurnosnu provjeru](#72-sigurnosna-provjera) nakon obrade nalaza o ovisnostima i ponovljenih provjera.
- [x] Na 320 i 1280 px [pregledati ključne tokove](#73-pregled-sučelja) s tipkovnicom, vidljivi fokus, čitljivost iznosa, duge opise, prazne popise i oporavak nakon pogreške. Zabilježiti pregledane scenarije i rezultate.
- [x] Nakon pregleda izgleda pohraniti jednu [referentnu snimku dodatnih troškova](#74-vizualna-usporedba-dodatnih-troškova). Za ponovljivu usporedbu koristiti isti preglednik, širinu, fontove i demo podatke u istom okruženju. [Vizualne usporedbe u Playwrightu](https://playwright.dev/docs/test-snapshots)
- Uskladiti README, ER, API, opis integracije, ovisnosti i rezultate testiranja.
- Na čistoj konfiguraciji potvrditi pokretanje prema uputama i ponoviti ključne tokove po ulogama. Zabilježiti rezultate i referentni commit za demonstraciju.
- Pripremiti prezentaciju projekta.
- **Rezultat:** stabilna aplikacija koja se može ponovljivo pokrenuti i dokumentacija usklađena s kodom.

#### 7.1 Funkcionalno testiranje

Provjera od 15. prosinca 2026. obuhvaća aplikaciju iz commita `ff3f182` i lokalno proširene testove. Na zasebnoj instanci MySQL-a 8.4 primijenjene su sve četiri migracije. Korišteni su sintetički računi. Izolacija datoteka sesija i predmemorije Apachea dodatno je provjerena u [7.2](#72-sigurnosna-provjera). Postupak ponavljanja opisan je u [razvojnim provjerama](../README.md#development-checks).

- `composer test` prošao je s 59 testova i 933 tvrdnje, 20 provjera baze i 60 HTTP provjera. Novi [test administracije](../backend/tests/Feature/AdminTest.php) provjerava i stanje računa nakon odbijene promjene vlastite uloge.
- U Chromiumu su prošla 2 scenarija registracijskog obrasca sa simuliranim odgovorima, 9 scenarija sesije, vozila i planera te 4 scenarija CMS-a i administracije. [Test sesije](../frontend/tests/session.spec.ts) sada provjerava i profil i lozinku, a [test uredništva](../frontend/tests/cms.spec.ts) prati istu vijest u zasebnoj sesiji posjetitelja. U dodatnom pokretanju s `TEST_HAC=1` prošla su oba prikaza planera sa stvarnim cjenikom i ponovljeni test odabira vozila.
- Prošli su `composer lint`, PHP CS Fixer, `npm run format:check` i `npm run build`. Composer je pri provjeri konfiguracije upozorio na neodređenu licencu. Nakon isteka veze s izdvojenom bazom testni su servisi pokrenuti izvan ograničenog okruženja. Sve lokalne provjere završile su uspješno.
- [GitHub Actions](https://github.com/dcirko/AutoDnevnik/actions/runs/49397806707) potvrdio je oba posla za `ff3f182`. Proširenja testova iz 7.1 provjerena su lokalno. Nakon naknadnih ispravaka treba ponoviti pogođene scenarije na verziji za predaju.

| Scenarij | Očekivano | Dobiveno |
| --- | --- | --- |
| Registracija | Valjani unos stvara običan račun. Pogrešan unos i zauzeti e-mail ne stvaraju račun. | `201` i uloga `user` čak i uz poslanu povlaštenu ulogu. Oba odbijanja vratila su `422`, bez dodatnog zapisa. |
| Prijava, profil i lozinka | Promjena imena ostaje nakon ponovnog učitavanja. Promjenu lozinke treba potvrditi ispravnom starom lozinkom. | Ime je sačuvano. Pogrešna trenutačna lozinka dala je `422`, ispravna `204`. Nakon odjave stara je odbijena s `401`, nova prihvaćena. |
| Administracija i ovlasti | Posjetitelj nema pristup administraciji. Korisnik si ne može dodijeliti ulogu administratora, a urednik ne može mijenjati tuđu vijest. | Popisi korisnika i kategorija bez prijave vratili su `401`. Promjena vlastite uloge vratila je `403`, u bazi je ostalo `user`. Tuđi nacrt vratio je `404` pri čitanju, izmjeni i objavi. Naslov i status ostali su isti. |
| Administrator, uloge i sesije | Promjena uloge vrijedi odmah. Ponovna aktivacija računa ne smije obnoviti stare prijave. | Novi urednik dobio je `200` za uredništvo i `403` za administraciju. Deaktiviranom računu odbijen je pristup vozilima. Druga sesija nakon aktivacije vratila je `401`, nova prijava uspjela je. |
| Urednik i posjetitelj | Javna je samo objavljena vijest. Pretraga bez pogodaka i nepostojeći zapis moraju se razlikovati. | Nacrt je vratio `404`. Posjetitelj je nakon objave vidio vijest na početnoj stranici i pronašao je po naslovu i kategoriji. Upit bez pogodaka dao je `200` i prazan popis. Nakon povlačenja na istoj adresi pisalo je „Vijest nije pronađena”, a API je vratio `404` kao i za nepostojeći zapis. |
| Kategorije | Administrator može urediti i obrisati slobodnu kategoriju. Kategorija s nacrtom mora ostati. | Stvaranje, izmjena i brisanje vratili su `201`, `200` i `204`. Za zauzetu kategoriju vraćen je `409`, a kategorija i nacrt ostali su u bazi. |
| Slike i brisanje vijesti | Urednik može prenijeti, zamijeniti i ukloniti sliku. Nevaljana zamjena čuva izvornu sliku. Brisanje vijesti uklanja i sliku. | Običan tekst s nastavkom PNG i prevelika slika vratili su `422`, a izvornik je ostao. Na 320 px provjereni su rad sa slikom i potvrda brisanja. Nakon brisanja vijest i slika vratile su `404`. |
| API i JSON Schema | Prazan nacrt treba odbiti bez upisa. Shema treba razlikovati valjani primjer od primjera s dvije greške. | Laravel je vratio `422` s četiri polja i nije spremio nacrt. [Provjera ugovora](../backend/tests/api-contract.py) potvrdila je svih 50 operacija, prihvatila valjani primjer i odbila drugi na poljima `title` i `category_id`. |
| Vozila i vlasništvo | Vlasnik može dodati, učitati, urediti i obrisati vozilo. Tuđi zapisi i ponovljeni VIN istog vlasnika moraju biti odbijeni. | Ručni VIN i različite godine ostali su spremljeni. Duplikat je vratio `422`. Tuđe vozilo i evidencija vratili su `404` i administratoru. Odbijene izmjene nisu promijenile zapise. Brisanjem vozila uklonjeni su povezani zapisi i planovi. |
| Evidencije i pregled troškova | Zbroj uključuje svaki servis, unos energije i dodatni trošak jednom. Potrošnja traži cijeli interval između punih spremnika. | Primjer s gorivom dao je 187,60 € ukupno, 85,85 € za odabrano razdoblje i 6 l/100 km. Bez cijelog intervala prosjek je bio prazan. U pregledniku je zbroj električnog vozila nakon izmjene i brisanja parkinga išao s 40,20 € na 41,00 € pa na 35,00 €. |
| Podsjetnici | Dovoljan je datum ili kilometraža. Dovršeni podsjetnik može se ponovno otvoriti. | Bez praga vraćen je `422`. Svaki je prag zasebno aktivirao dospijeće. Provjereni su dovršavanje, ponovno otvaranje i prazan popis nakon brisanja. |
| Cjenik i prekid veze | Nedostupnost ili neispravan odgovor moraju omogućiti ručni nastavak ili ponovni dohvat uz očuvan unos. | Simulirani prekid, HTTP greška, nevaljani JSON i nepotpuni podaci dali su `503`. U pregledniku je ostalo 410 km. Prošli su ručni unos te ponovni dohvat stvarnog HAC-ova cjenika za Zagreb – Split na 320 i 1280 px. |
| Planer i stvarni troškovi | Povratak i dodaci računaju se jednom. Promjena cijene traži novi izračun, a privatni plan ne mijenja stvarne izdatke. | Uz testnu cestarinu od 26,40 € dobiveno je 58,38 € za odlazak, 88,80 € s povratkom i 109,80 € s dodacima. Električni primjer dao je 21 kWh i 8,40 €. Promjena cijene vratila je `409` i sačuvala plan. Pregled vozila ostao je jednak nakon izmjene i brisanja plana. |

#### 7.2 Sigurnosna provjera

Provjera od 15. prosinca 2026. obuhvatila je [sigurnosne zahtjeve](REQUIREMENTS.md#sigurnost), lokalni Apache, Laravel, izdvojenu bazu MySQL 8.4 i Chromium s testnim računima. Poslovni kod i verzije paketa ostali su nepromijenjeni.

**Otvoreni nalazi o ovisnostima**

| Provjera zaključanih verzija | Rezultat | Prioritet za naknadnu obradu |
| --- | --- | --- |
| `composer audit --locked` i ponavljanje s `--no-dev` | Obje provjere vratile su izlazni kod 1. Ukupno 51 obavijest za 9 produkcijskih paketa, od čega 2 visoke, 40 srednje i 9 niske ozbiljnosti. | Prvo pregledati [Laravel 13.38.0](https://github.com/laravel/framework/security/advisories/GHSA-c25c-x5r7-2v5m) i [Symfony HttpKernel 8.1.9](https://symfony.com/cve-2026-133743). |
| `npm audit --package-lock-only` | Izlazni kod 1. Pogođena su tri razvojna paketa. [Vite 8.3.0](https://github.com/advisories/GHSA-587h-7wmj-h5pm) ima visoku, `css-what` srednju i `@angular/build` nisku ocjenu. | Pregledati razvojni poslužitelj i povezane ovisnosti. Ponovljena provjera s `--omit=dev` prošla je bez nalaza. |

Instalirane verzije prijavljenih paketa odgovaraju zaključanim verzijama. Obavijesti se odnose na pakete. Nije utvrđeno da je svaki prijavljeni problem primjenjiv na aplikaciju. Nakon faze 7, prije javne objave, pregledati primjenjivost, ažurirati pogođene ovisnosti i ponoviti obje provjere te testove aplikacije.

**Provjere zaštita**

| Područje | Provjereni rezultat |
| --- | --- |
| Lozinke i sesije | [Testovi računa](../backend/tests/Feature/AccountTest.php) potvrđuju provjeru hasha i promjenu identifikatora sesije nakon prijave, promjene lozinke i odjave. Prekoračenje ograničenja prijave vraća `429` i `Retry-After`. Dvije zasebne prijave istog testnog korisnika zadržale su pristup profilu nakon promjene lozinke na prvom uređaju. To odgovara [pravilu trenutačne sesije](ARCHITECTURE.md#korisnička-sesija-i-profil). Deaktivacija računa poništava i ostale prijave. |
| Kolačići | Na lokalnom HTTP-u sesijski kolačić ima `HttpOnly` i `SameSite=Lax`. U simuliranom HTTPS zahtjevu uz `SESSION_SECURE_COOKIE=true` oba su kolačića dobila `Secure`. Stvarnu HTTPS instalaciju treba provjeriti ako se aplikacija javno postavi. [OWASP smjernice za sesije](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html) |
| CSRF | Svih 28 ruta za POST, PUT, PATCH i DELETE koristi grupu `web`. [HTTP provjere](../backend/tests/http.php) bez tokena i potvrde istog izvora vratile su `419`. [Prijavljena sesija](../frontend/tests/session.spec.ts) s oznakom drugog izvora bez tokena dobila je `csrf_token_mismatch`. Ponovno učitavanje potvrdilo je nepromijenjeno ime, a redovito spremanje kroz Angular uspjelo je. |
| Prikaz sadržaja | [Provjera uređene vijesti](../backend/tests/Feature/CmsArticleTest.php) potvrdila je da su nakon spremanja i objave zadržani dopušteni odlomak i kurziv, a uklonjeni atributi i okvir `iframe`. [Preglednik](../frontend/tests/cms.spec.ts) je oznake u naslovu prikazao kao tekst. U Angularu samo tijelo vijesti koristi `innerHTML`, bez isključivanja sanitizacije. |
| Slike | [Provjere prijenosa](../backend/tests/Feature/CmsArticleImageTest.php) odbile su tekst s nastavkom PNG, 2049 KiB i sliku širine 4097 px uz `422`. Postojeća slika ostala je sačuvana. Datoteke imaju generirana imena na privatnom disku. Slika nacrta javno vraća `404`, a dopušteni dohvat slike koristi odgovarajući MIME tip, `nosniff` i `no-store`. |
| Ovlasti i vlasništvo | Bez sesije zaštićeni dohvat vraća `401`, a nedopuštena uloga za administraciju `403`. Uredniku je tuđa vijest nedostupna. Tuđe vozilo vraća `404` i uredniku i administratoru. Provjerena je veza vozila s evidencijama, planovima i podsjetnicima te očuvanje zapisa nakon odbijene radnje. |
| SQL i pogreške | Pregledom aplikacijskih upita potvrđeno je vezanje vrijednosti u pretragama i izračunima. Dinamički nazivi u sažetku dolaze iz [popisa vrsta evidencija](../backend/app/Models/VehicleRecordKind.php). [Testovi neočekivanih grešaka](../backend/tests/Feature/HealthTest.php) potvrdili su generičke odgovore `500` i `503` bez internih detalja i uz uključeno otklanjanje pogrešaka. |
| Tajne i vanjski servis | U lokalno dostupnih 27 commitova, datotekama koje Git prati i produkcijskom Angular paketu nisu pronađene poznate lokalne tajne. Pregled uobičajenih uzoraka izdvojio je primjere i sintetičke CI vrijednosti. Provjera ne može isključiti nepoznate formate tajni. [Testovi planera](../backend/tests/Feature/TripPlannerTest.php) koriste simulirani HAC, provjeravaju da se token ne vraća korisniku i da ponovljeni dohvat koristi predmemoriju. |

**Izvođenje i ograničenja**

- Prošli su `composer lint`, PHP CS Fixer i `composer test` sa 60 testova i 942 tvrdnje, 20 provjera baze i 60 HTTP provjera. OpenAPI obuhvaća svih 50 operacija i prošla su oba primjera JSON Scheme.
- Prošli su `npm run format:check`, `npm run build` i završno pokretanje u Chromiumu s 2 testa registracije, 9 testova sesije, vozila i planera te 4 testa CMS-a i administracije. Provjere su lokalne.
- Pri prvom paralelnom pokretanju planer je na 320 px poslao prijavu bez e-maila i dobio `422`. Tri zasebna ponavljanja su prošla. Pri ponavljanju paketa zabilježeni su ponovno prazan e-mail i ograničenje prijava `429`. [Test planera](../frontend/tests/trip-planner.spec.ts) sada čeka prikaz prijave i provjerava unesenu adresu prije slanja. Uzrok povremenog praznog polja ostaje za provjeru nakon faze 7.
- U testnoj bazi potvrđeno je svih 25 registracija i tri pripremljena računa. Dio sesija i predmemorije testnog Apachea završio je u zadanoj lokalnoj pohrani. Nakon izričitog postavljanja putanje u [testnoj konfiguraciji](../README.md#development-checks) svih šest probnih sesija nastalo je u izdvojenom direktoriju. Završne provjere nisu pisale u zadane direktorije sesija i predmemorije. Svih devet scenarija sesije prošlo je dva puta zaredom.

#### 7.3 Pregled sučelja

Pregled je proveden 16. prosinca 2026. u Chromiumu na 320 i 1280 px. Za stvarne upise korišteni su lokalni Apache, zasebna pohrana sesija i predmemorije te izdvojena baza MySQL 8.4 sa sve četiri migracije.

| Područje | Provjereni rezultat |
| --- | --- |
| Javne stranice i račun | Tab vodi kroz zaglavlje i polja obrasca. Fokus od 2 px ima kontrast 10,15 : 1 na tamnom zaglavlju i 12,50 : 1 na bijeloj podlozi. Provjereni su filtri vijesti, prazna pretraga, registracija, prijava i ispravak lozinke. |
| Vozila i evidencije | Provjereni su učitavanje, ponovni dohvat nakon 503, prazan popis, dodavanje, uređivanje i brisanje. Escape zatvara potvrdu i vraća fokus na gumb za brisanje. Nakon 422 ostaje uneseni opis. |
| Dodatni troškovi | Opis od 500 znakova bez razmaka nije proširio stranicu. Na 320 px iznos je ispod opisa i iznad radnji, a na 1280 px desno od opisa. Iznosi imaju dvije decimale i tablične brojke. Provjerena je navigacija između dvije stranice zapisa. |
| Pregled vozila i planer | Provjereni su zbrojevi nakon izmjena, nevaljano razdoblje, statusi podsjetnika, prazan popis planova i nastavak ručnog unosa nakon simulirane nedostupnosti cjenika na obje širine. |
| Uredništvo i administracija | Prošli su unos i oblikovanje vijesti tipkovnicom, objava i povlačenje, rad sa slikama, potvrde brisanja te promjene kategorija i ovlasti. |

Četiri scenarija prije ispravka potvrdila su gubitak fokusa. Nakon odbijenog slanja [zajednička direktiva](../frontend/src/app/focus-form-error.ts) u obrascima računa i evidencija usmjerava fokus na prvo označeno polje ili na opću poruku. Nakon ponovnog dohvata popisa i promjene stranice u [evidencijama](../frontend/tests/vehicle-records.spec.ts) fokus je na gumbu za dodavanje iznad zapisa. Sva četiri scenarija prošla su nakon ispravka.

Prošli su `npm run format:check`, `npm run build`, `npm run test:browser` (4 testa), `npm run test:session` (9) i `npm run test:cms` (4). Provjere su lokalne.

#### 7.4 Vizualna usporedba dodatnih troškova

Nakon pregleda obje širine 16. prosinca 2026. pohranjena je [jedna referentna snimka](../frontend/tests/expenses.visual.spec.ts-snapshots/dodatni-troskovi-visual-win32.png). [Test](../frontend/tests/expenses.visual.spec.ts) koristi stalne simulirane odgovore za vozilo Gradski benzinac, osiguranje od 1.240,50 € i parkiranje od 6,00 €. Na širokom prikazu vidi se desno poravnanje obaju iznosa uz ukupno 1.246,50 €.

Na Windowsu s fontom Segoe UI, Playwrightom 1.64.1 i Chromiumom 156.0.8078.4 pri 1280 × 900 px i faktoru prikaza 1 prošle su tri uzastopne usporedbe. U zasebnoj negativnoj provjeri test je nakon privremenog pomaka iznosa za 16 px prijavio razliku od 611 piksela. Referentna datoteka ostala je nepromijenjena. Završna usporedba prošla je i uz ugašene Apache i MySQL. [Upute za ponavljanje i obnovu snimke](../README.md#development-checks).

#### Bočna navigacija i zaštita administratorskog računa

Dana 28. prosinca 2026. pregledani su otvoreni i suženi izbornik te mobilni prikaz. [Provjere navigacije](../frontend/tests/navigation.spec.ts) obuhvaćaju sve uloge, registraciju preko prijave, gubitak ovlasti, istek sesije i ponovnu odjavu nakon pogreške. Nakon pregleda novog rasporeda ažurirana je referentna snimka iz 7.4 i ponovljena vizualna usporedba.

Prije izmjene oba pokušaja promjene vlastitog pristupa s dva aktivna administratora vraćala su `200`. Nakon izmjene [testovi administracije](../backend/tests/Feature/AdminTest.php) potvrđuju `422` i očuvanje podataka. Prošlo je svih sedam testova administracije. U lokalnom okruženju PHP-ova provjera čitljivosti datoteka blokira uobičajeno pokretanje PHPUnit-a i lokalni prikaz Swaggera. Zasebno su prošle provjere baze, HTTP-a i OpenAPI ugovora. Provjeru Swaggera treba ponoviti u okruženju u kojem PHP može potvrditi čitljivost datoteka.

#### Nalazi i zadaci nakon faze 7

Stanje 15. prosinca 2026. [Rezultati provjere 7.2](#72-sigurnosna-provjera) ostaju polazište za usporedbu. Pri zatvaranju svake stavke zabilježiti odluku, provjerenu verziju i rezultat ponovljene provjere.

**Ovisnosti prije javne objave**

Ponovljena provjera 28. prosinca 2026.

- [x] **PHP paketi.** Nakon nadogradnje na `laravel/framework` 13.49.0 i `symfony/http-kernel` 8.1.15 obje provjere `composer audit --locked` sa i bez razvojnih ovisnosti prošle su bez nalaza.
- [ ] **Razvojni paketi frontenda.** Produkcijska provjera `npm audit --omit=dev` prošla je bez nalaza. Potpuna provjera prijavljuje tri nalaza, jedan kritičan i dva srednja. Obuhvaćeni su `vite` 8.3.0, `semver` 7.8.5 i `@angular/build` 22.2.4. Probni `npm audit fix --dry-run` nije ponudio izmjenu. Provjeriti kompatibilne nadogradnje razvojnog poslužitelja i njegovih ovisnosti te ponoviti provjere iz 7.2.

**Evidencija goriva i provjere obrazaca**

- [x] Uvesti odabir goriva, cijene hrvatskih postaja i ručni izračun. Provjeriti stvaran dohvat, nedostupan cjenik, izračun u oba smjera te spremanje i uređivanje zapisa. [Odluka D-038](DECISIONS.md#d-038--vrsta-goriva-cijena-po-postaji-i-podaci-proizvođača)
- [x] Provjeriti kontrast prijave na početnoj i aktivnoj stranici, državu proizvođača i upozorenje o marki prema VIN-u, primjere skupina vozila u planeru i pravila novih lozinki. Provjereno na 320 i 1280 px.

**Prijava, sesije i okruženje**

- [ ] **Povremeno prazan e-mail pri prijavi.** U [testu planera](../frontend/tests/trip-planner.spec.ts) na 320 px prijava je vratila `422`. Ponoviti prijelaz s registracije na prijavu ručno i u paralelnim testovima na 320 i 1280 px. Usporediti stanje polja prije slanja s poslanim zahtjevom i utvrditi uzrok. Zasebno zabilježeni `429` označava dosegnuto ograničenje prijava.
- [x] **Druge sesije nakon promjene lozinke.** Provjereno na dvije neovisne sesije 28. prosinca 2026. Pogrešna trenutačna lozinka ostavlja obje aktivnima. Nakon uspješne promjene trenutačna sesija dobiva `200`, druga `401`. [Pravila sesije](ARCHITECTURE.md#korisnička-sesija-i-profil)
- [ ] **HTTPS ako se aplikacija javno postavi.** Na stvarnoj instalaciji provjeriti HTTPS i oznaku `Secure` na oba kolačića te `HttpOnly` i `SameSite=Lax` na sesijskom kolačiću. Dosad je HTTPS provjeren simuliranim zahtjevom.
- [x] **Pohrana testnog Apachea.** Dio sesija i predmemorije zapisivao se u zadani lokalni direktorij. Nakon izričitog postavljanja `LARAVEL_STORAGE_PATH` svih šest probnih sesija završilo je u izdvojenoj pohrani. Upute za ponavljanje dodane su u [README](../README.md#development-checks).

### Faza 8 — 15. tjedan: demonstracija i predaja

- Za obranu koristiti provjerene tokove iz faze 7. Obuhvatiti javni dio, različite uloge, CMS, kategorije, korisnike, vozila, evidencije, vlastiti i vanjski API te barem jedan scenarij greške.
- Na lokalno pokrenutoj aplikaciji s demo podacima snimiti stvaran dohvat HAC-ove cestarine, nastavak ručnog unosa nakon prikazane pogreške i spremanje privatnog plana. Pokazati da se zbroj na dashboardu mijenja tek nakon dodavanja stvarnog troška. Iz iste verzije pripremiti snimke zaslona za predaju. Video objaviti na YouTubeu kao Unlisted ili Public.
- Pripremiti .txt s podacima/poveznicama i prezentaciju projekta.
- Predati projektne materijale na Moodle/LMS i Teams prema aktualnim uputama. Seminar i njegov Turnitin postupak zasebna su obaveza.
- **Rezultat:** potpuna predaja i pripremljena obrana; dovršena aplikacija sama nije cijela predaja.

## Kroz cijeli semestar
- Smisleni Git commitovi, ažuran popis zadataka i dokumentacija uz promjene. Dogovoren ritam objave napretka: svaki tjedan ili svaka dva tjedna; dovršene cjeline mogu se commitati ranije.
- Bilježiti izvore, razloge izbora i rezultate za projektnu dokumentaciju.
- Provjeravati validaciju, ovlasti, tuđe resurse i greške uz svaku funkcionalnost.
- Proučiti korišteni i generirani kod kako bi korisnik mogao objasniti rješenje.

## Obuhvat završetka faze 3

Faza obuhvaća javni dio, račune, vlastita vozila i provjere tih tokova. Točan LMS datum i provjere čiste instalacije za predaju ostaju u planu završne pripreme.

## Zasebno od projekta — seminar
- [x] Tema: „Usporedba REST i SOAP web servisa u modernim web aplikacijama“.
- [ ] Formalni status prijave, predložak i rok seminara provjeriti zasebno.
- Seminar nije dio osam razvojnih faza AutoDnevnika. Zahtjeve kolegija za zajednički paket predaje provjeriti bez spajanja tih dviju cjelina.

## Evidencija rada — faza 1, 2026-10-20
- Pročitane projektne datoteke, izvorne tekstualne upute i korisnikova uputa `RTK.md`.
- Potvrđen Docker izbor; pripremljena dva servisa bez zasebne Windows instalacije PHP-a/baze. Docker Desktop već je bio instaliran, pokrenut je njegov Linux engine.
- Stvarno provjerene verzije: Docker CLI 29.8.2, Compose v5.6.0, PHP 8.4.26, Apache 2.4.68, Composer 2.10.3 i MySQL 8.4.11.
- `docker compose config --quiet` i `docker compose up -d --build`: uspješno. Baza je healthy, web radi na loopback portu 8080.
- `apache2ctl -t`: Syntax OK. PHP ekstenzije PDO, pdo_mysql, curl, json, mbstring, fileinfo, openssl i session dostupne.
- PDO prijava aplikacijskim DB računom i `SELECT 1`: uspješno; `SHOW TABLES`: 0, očekivano prije faze 2. Provjera nije unosila aplikacijske podatke.
- HTTP `/`: 403, očekivano za prazan `backend/public/` bez indexa; `/.env`: 403, `/docs/PROJECT.md`: 404 i `/.git/config`: 403. Konfiguracija/dokumentacija/Git nisu javno dostupni.
- vPIC javni primjer s djelomičnim VIN-om: HTTP 200 / JSON, BMW X3, 2011, Gasoline, ErrorCode 6. Provjerena dostupnost i polja; aplikacijska integracija ostaje u fazi 6.
- Git ignorira lokalni .env i izvorne nastavne materijale; vlastita dokumentacija i razvojna konfiguracija ulaze u repozitorij.
- Početni commit `8b64c91` poslan je na `origin/main`; u pregledniku potvrđena javna vidljivost i popis vlastitih projektnih datoteka. .env i izvorni nastavni materijali nisu objavljeni.
- AI pomoć: Codex za analizu, dokumentaciju, Docker konfiguraciju i provjere; opis dodan u README.
- Preostaje od korisnika: potvrda teme individualnog seminara, status njegove prijave i točan LMS rok. Prijedlog teme nalazi se u `PROJECT.md`; nijedna prijava ili predaja nije poslana.

## Dopuna dogovora — 2026-10-24
- Korisnik potvrdio temu seminara „Usporedba REST i SOAP web servisa u modernim web aplikacijama“ i rok do kraja semestra.
- Dogovoreno kontinuirano spremanje napretka na GitHub svaki tjedan ili svaka dva tjedna, kroz smislene cjeline.
- Ova dopuna razrješava raniju nepoznanicu teme seminara; ne potvrđuje formalnu prijavu niti točan kalendarski datum.

## Evidencija rada — faza 2, 2026-10-24
- Korisnik je kroz pitanja potvrdio električna vozila, kWh/troškove bez SOC-a i kWh/100 km, zasebne izvore troška, dospijeće podsjetnika po bilo kojem pragu te jednog vlasnika i brisanje povezanih zapisa.
- Primijenjena je `001_initial` shema. Tablice/veze prikazane su u ER dijagramu u arhitekturi; status napretka zahtjeva označen samo za stvarno provedeni dio.
- Instalacija i testovi prvo su izvedeni u izoliranoj bazi `autodnevnik_phase2_check`; ta baza i pripadajuća testna ovlast potom su uklonjeni. Razvojna baza nije resetirana niti brisana.
- Demo stanje: 3 uloge, 5 korisnika, 3 kategorije, 4 vijesti, 3 vozila, 2 servisa, 6 energetskih unosa, 2 dodatna troška, 4 podsjetnika. Slike se zasad provjeravaju testnim metapodacima; stvarne demo datoteke dodati uz CMS.
- Svih 5 demo lozinki provjereno je protiv spremljenih hashova, bez ispisa lozinki. Pristupni podaci su lokalni u ignoriranom `backend/storage/demo-accounts.json`.
- `composer install`/validacija i PHP sintaksa provjereni. Composer prijavljuje informativno upozorenje da licenca projekta nije odabrana; licenca nije dodana bez dogovora. Vanjske PHP biblioteke još nisu uvedene.
- `composer test`: 20 provjera baze i 8 HTTP provjera uspješno. Testovi baze završavaju rollbackom i ne mijenjaju demo zapise. Provjereni su jedinstven e-mail, iznosi, FK, neusklađena energija, podsjetnik bez roka, status objave, kategorije i brisanje povezanih zapisa.
- `/` vraća HTML 200; `/api/v1/health` vraća JSON 200, nepoznata ruta JSON 404, POST na health JSON 405 s Allow. .env (403), projektni dokumenti (404), demo pristupni podaci (404) i CLI skripte (404) nisu dostupni kroz web.
- Zaustavljena je samo projektna baza radi negativne provjere: health je vratio generički 503, nakon ponovnog pokretanja 200. Servisi su ostavljeni pokrenuti.
- README opisuje instalaciju/autoload/shema/demo/testove. Aplikacija sada ima tehničku početnu stranicu; korisničko sučelje iz faze 3 nije izrađeno.

## Dopuna faze 2 — lokalni pregled baze i izdvojen dijagram
- Omogućen loopback MySQL port `127.0.0.1:3307`, podesiv kroz `DB_FORWARD_PORT`, za DBeaver. Ne mijenja se interna adresa aplikacije `db:3306`.
- Izrađene zasebne PNG/SVG slike sa svim stupcima SQL sheme i Mermaid datoteka sa sažetim ključevima/vezama. Slike su vizualno pregledane.
- Lokalni TCP pristup provjeren MySQL greetingom (protokol 10); DB kontejner je healthy i podaci su sačuvani.
- README sadrži postavke DBeaver veze. Lozinka ostaje u lokalnom .env i nije navedena u dokumentaciji.

## Otvorene ideje nakon prezentacije profesoru

Prioritet je dovršiti, provjeriti i predstaviti dogovorenu web-aplikaciju. O sljedećim proširenjima odlučiti tek nakon prezentacije, izvan obveza faza 7 i 8.

- [ ] **Očitavanje kilometraže.** Na Opel Astri K povezanoj USB kabelom s Android Autom provjeriti vraća li `CarInfo.addMileageListener` ukupno stanje brojača uz dozvolu `CAR_MILEAGE`. Usporediti očitanja s instrumentnom pločom prije i nakon vožnje. Provjeriti treba li pri svakom spajanju ručno pokrenuti aplikaciju. OBD-II adapter je isključen iz plana.
- [ ] **Mobilni AutoDnevnik.** Ako su očitanja pouzdana, razmotriti automatsko ažuriranje kilometraže odabranog vozila putem REST API-ja. Sačuvati vrijeme i izvor očitanja, spriječiti duplikate pri naknadnoj sinkronizaciji i zadržati ručni unos. GPS procjenu udaljenosti voditi odvojeno od stanja brojača.
- [ ] **Prikaz na tvorničkom zaslonu.** Neovisno o dostupnosti kilometraže, ispitati prikaz parkirališta, benzinskih postaja, servisa i spremljenih mjesta u Android Autu. Za vozilo bez ugrađene navigacije ispitati pokretanje navigacije do odabranog mjesta putem povezanog telefona.
- [ ] **Dodatne ideje za mobitel.** Razmotriti evidenciju vožnji, automatsko spremanje mjesta parkiranja i procjenu datuma servisa prema prijeđenim kilometrima. Ako vozilo šalje razinu goriva, istražiti prepoznavanje točenja uz korisnikovu potvrdu.
