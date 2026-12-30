# AutoDnevnik

## Svrha
AutoDnevnik je web aplikacija za vlasnike vozila, razvijena za kolegij **Napredne tehnike projektiranja web servisa**. Omogućuje pregled podataka o vozilima, održavanju, gorivu, kilometraži i troškovima na jednom mjestu.

Prioritet su obavezni zahtjevi kolegija, jednostavna arhitektura i postupni razvoj. Dodatne mogućnosti uvodimo nakon što osnovna aplikacija radi i ispunjava obaveze.

## Korisnici i funkcionalnosti
- **Posjetitelj:** čita javne vijesti i savjete te može otvoriti registraciju i prijavu.
- **Korisnik:** upravlja vlastitim vozilima i njihovim servisima, gorivom, kilometražom, troškovima i podsjetnicima. Pregledava vlastitu statistiku. Na početnoj prati troškove i obveze svih vozila. Uz pojedine evidencije i podsjetnike prilaže privatne dokumente. U planeru sprema privatne procjene troška puta.
- **Urednik:** upravlja automobilskim vijestima i savjetima kroz CMS.
- **Administrator:** upravlja korisnicima i ulogama te ima pristup administraciji sadržaja.

## Opseg
Planirane funkcionalnosti su registracija i prijava, vozila, servisne evidencije, gorivo i kilometraža, troškovi, podsjetnici, dashboard, planer putovanja, CMS i administracija. Aplikacija koristi vlastiti REST API. Za vanjsku integraciju u planeru odabran je HAC-ov cjenik cestarina.

Za prvu cjelovitu verziju razvijamo jednostavne obrasce, popise i preglede te podsjetnike unutar aplikacije. Slanje e-mailom, napredna analitika i druge nadogradnje nisu uključeni. Ne uvodimo dodatne servise ni složenu infrastrukturu bez potrebe.

## Tehnološki okvir
- Laravel 13 backend na PHP-u 8.4, MySQL 8.4; Laravelov pristup bazi koristi PDO.
- Angular i TypeScript frontend u `frontend/`, uz HTML predloške i CSS.
- Vlastiti REST API koji frontend stvarno koristi; JSON kao primarni format razmjene.
- Git i kontinuirani razvoj na GitHubu.
- Lokalni razvoj na Windowsu koristi Apache, PHP, Composer i servis MySQL84. Docker Compose koristi se za CI.
- Angularov razvojni poslužitelj prosljeđuje API zahtjeve lokalnom Apacheu. Registracija i prijava koriste Laravelovu sesiju i CSRF zaštitu. Prijavljeni korisnik može uređivati vlastiti profil, promijeniti lozinku i odjaviti se.
- Za prijedlog projekta odabran je NHTSA vPIC VIN API, uz ručni unos i jasno ograničenu pokrivenost.

## Kako koristimo dokumentaciju
Za odabir dokumenata prema zadatku primijeni [upute za kontekst](../AGENTS.md#odabir-konteksta).

- `PROJECT.md` i `REQUIREMENTS.md` glavni su izvor istine za cilj i zahtjeve.
- `ARCHITECTURE.md` opisuje tehnički pristup i jasno razlikuje prijedloge od potvrđenih odluka.
- `TASKS.md` bilježi trenutačni rad i sljedeće korake.
- `DECISIONS.md` bilježi važne odluke i razloge.

Kod promjene opsega, arhitekture ili plana ažurirati odgovarajuće dokumente u istoj promjeni. Zadatak označiti dovršenim tek kad rezultat postoji i provjeren je. Nove dokumente `API.md`, `DATABASE.md` i `TESTING.md` izdvojiti tek kada sadržaj preraste postojeće dokumente.

## Trenutačno stanje

Autor radi samostalno. Dana 2026-12-06 potvrdio je da je nastavnik odobrio projekt AutoDnevnik i [korištenje Laravela](DECISIONS.md#d-020--laravel-backend-i-objašnjenja-uz-implementaciju).

Angular i Laravel podržavaju javne vijesti, vlastita vozila, CMS i administratorske alate. Faza 5 povezala je evidencije servisa, točenja i punjenja, kilometraže i troškova te uvela automatsku provjeru API ugovora. U fazi 6 detalji vozila dobili su pregled troškova po razdoblju, potrošnju i podsjetnike. Na obrascu vozila potvrđen je stvarni dohvat po VIN-u preko servisa NHTSA vPIC. [Rezultati provjera](TASKS.md#provjere-faze-6)

Nakon [usporedbe VIN servisa](VIN-6.1.1.md) proširen je ručni profil i uklonjen vanjski VIN dohvat u [podfazi 6.1](TASKS.md#podfaza-61--vin-i-profil-vozila-za-hrvatsku-i-europu). U [podfazi 6.2](TASKS.md#podfaza-62--planer-putovanja-i-cestarine) prijavljeni vlasnik može procijeniti trošak puta za svoje vozilo i spremiti privatni plan odvojeno od stvarnih izdataka. [Odluka D-034](DECISIONS.md#d-034--ručni-profil-i-planer-putovanja) opisuje promjenu u odnosu na izvorni prijedlog.

Plan prati 15 tjedana kolegija i potvrđeni okvir do kraja semestra. Točan datum predaje treba provjeriti u LMS-u. Dogovoreni ritam objave napretka na GitHubu je svaki tjedan ili svaka dva tjedna.

## Prijedlog projekta za fazu 1
- **Naziv:** AutoDnevnik.
- **Problem:** vlasnik podatke o servisima, gorivu, troškovima i rokovima vozila često vodi na više mjesta, pa teško prati ukupne izdatke i sljedeće obaveze.
- **Cilj:** objediniti te podatke u jednostavnoj web aplikaciji s privatnim evidencijama vlasnika.
- **Ciljani korisnici:** vlasnici jednog ili više vozila; urednici automobilskih sadržaja i administrator aplikacije.
- **Planirane funkcionalnosti:** vozila, servisi, gorivo/kilometraža, dodatni troškovi, podsjetnici u aplikaciji, dashboard, javne vijesti/savjeti, CMS i administracija korisnika/uloga.
- **Tehnologije:** PHP 8.4 i Laravel 13, MySQL 8.4, Apache, Angular/TypeScript, HTML/CSS, JSON REST API, Laravelove sesije, Composer i Docker Compose. Node.js i npm potrebni su za razvoj i izgradnju frontenda.
- **Vanjski servis:** NHTSA vPIC za prijedlog marke, modela, modelne godine i dostupnih tehničkih podataka pri unosu VIN-a. Nepotpuna pokrivenost, posebno vozila koja nisu namijenjena američkom tržištu, ne smije blokirati ručni unos.
- **Organizacija:** samostalan rad; kontinuirano verzioniranje na GitHub računu `dcirko`.
- **Status:** nastavnik je odobrio projekt prema potvrdi autora.

## Seminar — zasebna obaveza
Seminar i projekt AutoDnevnik su odvojene cjeline, prema korisnikovoj uputi 2026-10-24. Tema seminara je „Usporedba REST i SOAP web servisa u modernim web aplikacijama“. Seminar nije dokumentacija AutoDnevnika niti njegova razvojna faza. Formalni status prijave i poseban predložak još nisu provjereni; te stavke ne blokiraju razvoj aplikacije.

## Pregled aplikacije
AutoDnevnik je osobni dnevnik za jedno ili više vlastitih vozila. Korisnik otvara račun, unosi vozilo, vodi evidencije i pregledava troškove te obaveze. Javni dio donosi automobilske vijesti i savjete s kategorijama, pretragom i straničenjem. Urednik izrađuje i uređuje vlastite vijesti, a administrator upravlja svim vijestima, kategorijama, korisnicima i ulogama.

Predviđene cjeline su početna stranica, vijesti i detalj vijesti, informacije o projektu, registracija/prijava, profil i promjena lozinke, dashboard, popis i detalj vozila s evidencijama i podsjetnicima, planer putovanja, CMS te administracija. API se razvija uz funkcionalnosti koje ga koriste, a u 9.–10. tjednu sustavno se dovršava, dokumentira i provjerava.
