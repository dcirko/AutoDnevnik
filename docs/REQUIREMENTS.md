# Zahtjevi

Popis je 2026-10-19 uspoređen s `docs/upute.txt` (detaljni zahtjevi, odjeljci 1–18), `docs/upute 2.txt` (predaja) i `docs/Uvodno predavanje.pdf` (29 stranica; lokalna kopija). Izvorni nastavni materijali ostaju lokalno i nisu dio javnog repozitorija. Neoznačena stavka znači da još nije implementirana ili provjerena. Profesorovi primjeri ruta i dodatnih funkcionalnosti nisu automatski naši odabiri tehnologije.

## Obavezni zahtjevi kolegija
- [ ] Frontend aplikacije.
- [ ] PHP backend.
- [x] Početna relacijska baza podataka izrađena i provjerena u fazi 2; uporaba kroz poslovne funkcionalnosti slijedi.
- [x] CMS/admin sučelje.
- [x] Uloge: posjetitelj, korisnik, urednik i administrator.
- [x] Modul vijesti/obavijesti (automobilske vijesti i savjeti).
- [x] Vlastiti REST API koji aplikacija koristi za javne vijesti, račune, CMS, administraciju, vozila i evidencije.
- [x] Integriran najmanje jedan vanjski API.
- [ ] Pravilne HTTP metode i statusni kodovi.
- [ ] Validacija ulaznih podataka na backendu.
- [ ] Autentifikacija i autorizacija.
- [ ] Kontinuirani razvoj na GitHubu.
- [ ] Završna dokumentacija.
- [x] Početni ER dijagram usklađen s primijenjenom shemom; održavati ga uz daljnje promjene.
- [x] API dokumentacija usklađena s implementiranim endpointima.
- [x] Testovi i [evidentirani rezultati funkcionalne provjere](TASKS.md#71-funkcionalno-testiranje).

## Zahtjevi AutoDnevnika
- [x] Odabran Angular/TypeScript i izrađen projekt u `frontend/` s registracijom povezanom s Laravel API-jem.
- [x] Registracija korisnika.
- [x] Prijava i odjava korisnika.
- [x] Dodavanje, pregled, uređivanje i brisanje vlastitih vozila.
- [x] Evidencija servisa po vozilu.
- [x] Evidencija točenja goriva i kilometraže.
- [x] Evidencija električnih punjenja (kWh, datum, kilometraža i iznos). Procjena potrošnje električnih vozila i praćenje stanja baterije ostaju izvan opsega prve verzije.
- [x] Evidencija troškova po vozilu s točnim zbrojem servisa, točenja ili punjenja i dodatnih troškova.
- [x] Podsjetnici za servis, registraciju, tehnički pregled i slične obaveze.
- [x] Dashboard sa statistikom troškova i potrošnje.
- [x] Početna nakon prijave prikazuje vozila, filtar, mjesečni trošak, obveze, zadnje zapise, brzi unos i vijesti. Izbornik Vozila ima zasebne stranice za evidencije, podsjetnike i statistiku.
- [x] Profil vozila prikazuje trenutačnu kilometražu, prijeđenu udaljenost od dodavanja, datum posljednjeg servisa i do tri dospjele ili skore obveze. Dospjele imaju prednost. Troškovi i upravljanje podsjetnicima dostupni su na zasebnim stranicama.
- [x] Planer putovanja preuzima odabrano vozilo iz profila ili izbornika vozila. Vlasnik može odabrati drugo vozilo u planeru.
- [x] Vlasnik može dodati, zamijeniti, povećati i ukloniti jednu privatnu fotografiju vozila. Bez fotografije prikazuje se silueta prema karoseriji. [Pravila fotografija](ARCHITECTURE.md#vlastita-vozila)
- [x] Grafovi prikazuju mjesečne troškove i udjele po kategorijama te trend potrošnje pri dovoljnom broju punih spremnika.
- [x] Vlasnik može priložiti, preuzeti i obrisati privatne PDF, JPG i PNG datoteke uz zapis. Očitavanje podataka iz dokumenata odgođeno je do nakon obrane.
- [x] CMS za uređivanje i objavu vijesti/savjeta.
- [x] Javni pregled objavljenih vijesti/savjeta.
- [x] Administracija korisnika i uloga.
- [x] Pretraživanje, filtriranje, sortiranje i straničenje popisa prema vrsti podataka. [Raspodjela između sučelja i API-ja](ARCHITECTURE.md#straničenje-u-pregledniku)
- [x] JSON kao primarni format razmjene API podataka.
- [x] Proširiti ručni profil vozila i ukloniti vanjski VIN dohvat prema [dogovoru za 6.1](TASKS.md#612-proširenje-podataka-o-vozilu). VIN ostaje neobavezan, a postojeće vrijednosti sačuvane. Godina proizvodnje, datum prve registracije i modelna godina vode se odvojeno.
- [x] Omogućiti prijavljenom vlasniku izračun troška putovanja za svoje vozilo uz HAC-ov cjenik. [Planer putovanja](TASKS.md#podfaza-62--planer-putovanja-i-cestarine)
- [x] Omogućiti jedan smjer, automatski povratak istim putem uz provjeru obrnute HAC dionice i drugu rutu sa zasebnim unosom. Predložiti dostupnu potrošnju benzina ili dizela, omogućiti ručni unos potrošnje i tražiti ručnu cijenu energije. Za električni auto potrošnju u kWh/100 km unosi vlasnik.
- [x] Uz svaki smjer objasniti razliku između duljine puta i stanja brojila. Za udaljenost od 10 000 km ili više u jednom smjeru obrazac prije izračuna traži potvrdu. Promjena udaljenosti poništava potvrdu za taj smjer.
- [x] Ručno dodane stavke poput vinjete i parkinga pribrojiti jednom za cijeli put. Planer otvoriti iz navigacije i s detalja vozila. Uključiti poveznice za kupnju vinjeta i HAK-ov kalkulator.
- [x] Omogućiti spremanje, pregled, izmjenu i brisanje privatnih planova. Procjene ne ulaze u evidencije, zbroj stvarnih troškova, kilometražu ni podsjetnike.

## Sigurnost
Oznake se odnose na [lokalne provjere 7.2](TASKS.md#72-sigurnosna-provjera). Nalazi o verzijama ovisnosti ostaju otvoreni. Za javnu instalaciju vrijede i [dopune sigurnosti](#dopune-sigurnosti-odjeljak-10).

- [x] Lozinke se pohranjuju kroz PHP password hashing i provjeravaju odgovarajućim funkcijama.
- [x] SQL koristi pripremljene upite i vezane parametre.
- [x] Korisnički sadržaj sigurno se prikazuje radi zaštite od XSS-a.
- [x] Zahtjevi koji mijenjaju stanje zaštićeni su od CSRF-a pri autentifikaciji kolačićem.
- [x] Sesije imaju sigurne postavke kolačića i regeneraciju identifikatora nakon prijave.
- [x] API na backendu provjerava prijavu, ulogu i vlasništvo nad resursom.
- [x] Korisnik ne može čitati ni mijenjati vozila i evidencije drugog korisnika.
- [x] Javna registracija ne omogućuje dodjelu povlaštene uloge.
- [x] Tajne i pristupni podaci nisu u Git repozitoriju ni frontend kodu.
- [x] API ne izlaže interne greške, SQL ni osjetljive podatke.
- [x] Prijava ima zaštitu od previše pokušaja.
- [x] Zaštititi pozive HAC-u od zlouporabe.

## Potrebno razjasniti
- [x] Usporediti zahtjeve s dostavljenim izvornim uputama.
- [x] Potvrditi obaveznost sheme: JSON Schema ili XSD za barem jedan unos; zbog odabranog JSON-a koristimo JSON Schemu.
- [x] Provjeriti uvjete PHP pristupa: vlastita struktura dopuštena; framework samo uz dogovor s nastavnikom. Korisnik je 2026-10-25 odabrao Laravel umjesto ranijeg pristupa bez frameworka.
- [x] Potvrditi nastavnikovo odobrenje korištenja Laravela. Autor je potvrdio odobrenje 2026-12-06. [Odluka D-020](DECISIONS.md#d-020--laravel-backend-i-objašnjenja-uz-implementaciju)
- [ ] Potvrditi okruženje izvođenja i zahtjeve završne predaje.
- [x] Potvrditi okvirni rok: kraj semestra prema korisniku 2026-10-24.
- [ ] Provjeriti točan LMS datum i status formalne prijave. Nastavnikovo odobrenje projekta zabilježeno je u [opisu projekta](PROJECT.md#trenutačno-stanje).
- [x] Dogovoriti temu seminara: „Usporedba REST i SOAP web servisa u modernim web aplikacijama“.
- [ ] Pročitati posebne upute/predložak seminara povezane u PDF-u i provjeriti formalnu prijavu.
- [x] Odabrati tehnički minimum faze 1: Docker Compose, PHP 8.4/Apache, MySQL 8.4, Composer 2 i PHP sesije; za vanjski servis odabran NHTSA vPIC nakon provjere dokumentacije i javnog upita.
- [x] Potvrditi početna pravila i razraditi polja za shemu u fazi 2; daljnje vremenske provjere razraditi uz CRUD.

## Dopune obaveznih zahtjeva nakon pregleda izvora
Sljedeće stavke razrađuju gornji sažeti popis; nisu dodatne opcionalne funkcionalnosti.

### Javni dio (upute, odjeljak 3)
- [x] Responzivna početna stranica s opisom aplikacije i izdvojenim sadržajem te stranica o projektu.
- [x] Popis i detalj objavljenih vijesti; kategorije, pretraga naslova/sadržaja i straničenje.
- [x] Prikaz naslova, sažetka, sadržaja, kategorije, autora, datuma objave i slike ako postoji.
- [x] Podaci javnih vijesti dolaze iz baze preko API-ja.
- [x] Profil prijavljenog korisnika. Bočni izbornik prikazuje ime, ulogu i odjavu. Uredništvo vide urednik i administrator, a izbornik Admin samo administrator.
- [ ] Razumljive oznake obrazaca, greške uz polja, poruke uspjeha, prazni rezultati i nedostupan servis.

### CMS i kategorije (odjeljak 5)
- [x] Dodavanje, pregled, pretraživanje i uređivanje vijesti te brisanje uz potvrdu.
- [x] Naslov, sažetak, sadržaj kroz uređivač obogaćenog teksta i dodjela postojeće kategorije.
- [x] Prijenos, zamjena i uklanjanje slike.
- [x] Nacrt, objava i povlačenje vijesti iz javnog prikaza.
- [x] Autor, vrijeme izrade i posljednje izmjene; datum objave za javni prikaz.
- [x] Nacrti i povučene vijesti nedostupni su kroz javni popis, detalj i rutu postojeće slike.
- [x] Zasebna administracija kategorija i zabrana brisanja kategorije koja sadrži objavljenu vijest ili nacrt.

### Korisnici i ovlasti (odjeljak 6)
- [x] Promjena vlastite lozinke i upravljanje vlastitim profilom.
- [x] Urednik može izraditi, urediti, objaviti, povući i obrisati vlastite vijesti te upravljati njihovim slikama. Tuđe su mu nedostupne u uredništvu.
- [x] Administrator upravlja svim vijestima, kategorijama, korisnicima i ulogama.
- [x] Administratorski pregled korisnika, promjena uloge i aktivacija/deaktivacija drugih računa. Administrator ne smije sebi promijeniti ulogu ni deaktivirati vlastiti račun.
- [x] Deaktivacija poništava i već otvorene sesije. Backend provjerava aktivnost i aktualne ovlasti.
- [x] Backend provjerava pravo pristupa konkretnom zapisu pri zaštićenim radnjama nad vijestima i vozilima.
- [x] Urednička i administratorska uloga ne daju pristup privatnim vozilima drugih korisnika. Isto pravilo vrijedi za buduće evidencije.

### Organizacija i baza (odjeljci 4 i 7)
- [x] Početna PHP struktura odvaja konfiguraciju, bazu i prikaz; poslovne obrade dodavati uz buduće funkcionalnosti.
- [x] Početni model korisnika, uloga, vijesti, kategorija i slika uz entitete AutoDnevnika.
- [x] Početni primarni/strani ključevi, tipovi, pravila brisanja i jedinstven e-mail provjereni testovima.
- [x] Instalacijska SQL skripta i izmišljeni demo podaci za sve uloge, više kategorija, objavljene vijesti i nacrt. Objavljene vijesti i nacrt imaju primjere slika s alternativnim tekstom.
- [ ] Transakcije za promjene povezanih zapisa koje moraju ostati usklađene.
- [ ] Dokumentirane biblioteke i ovisnosti.

### API ugovor (odjeljak 8)
- [x] Javni dohvat popisa i detalja vijesti, zaštićeno stvaranje, izmjena i brisanje te dohvat kategorija.
- [x] Content-Type, dosljedan JSON uspjeh/greška, ispravne metode i statusi. Odgovor `204` ima prazno tijelo.
- [x] Validacija obaveznih polja, tipova i dopuštenih vrijednosti te autorizacija izmjena na implementiranim rutama.
- [x] Straničenje i barem jedan filtar. Javne vijesti nude pretragu i filtriranje po kategoriji.
- [x] JSON Schema za stvaranje nacrta vijesti. Automatska provjera prihvaća valjani primjer i odbija nevaljani na poljima `title` i `category_id`. Laravel dodatno provjerava postojanje kategorije i sadržaj nakon sanitizacije. [JSON Schema](../backend/resources/api-docs/create-article.schema.json) · [Provjera](../backend/tests/api-contract.py)
- [x] Stvarna uporaba API-ja u aplikaciji, uključujući popis i detalj vijesti te evidencije vozila.

### Vanjski servis (odjeljak 9)

Nakon uklanjanja [vPIC-a iz faze 6](TASKS.md#provjere-faze-6) planer koristi [HAC-ov cjenik](ARCHITECTURE.md#provjera-hac-ova-cjenika). [Provjere podfaze 6.2](TASKS.md#624-provjera-i-demonstracija) obuhvaćaju stvarni dohvat i simulirane kvarove.

- [x] Prije izbora provjeriti dokumentaciju, dostupnost, pokrivenost i ograničenja.
- [x] Demonstrirati stvaran zahtjev, čitanje odgovora, izdvajanje podataka i uporabu u aplikaciji.
- [x] Obraditi uspjeh, nedostupnost/pogrešku i neočekivanu strukturu/nedostajuća polja.
- [x] Timeout i sprječavanje nepotrebnog ponavljanja poziva.
- [x] Za spremljenu cijenu HAC-a prikazati izvor i vrijeme posljednjeg uspješnog dohvata. Razlikovati ručno unesen iznos od iznosa iz cjenika.
- [x] Jasno označeni testni odgovori smiju demonstrirati kvar; ne zamjenjuju stvarnu integraciju.

### Dopune sigurnosti (odjeljak 10)
- [x] Backend sanitizacija HTML-a iz uređivača vijesti prema popisu dopuštenih elemenata.
- [x] Provjera vrste, veličine i dimenzija slika, uz privatnu pohranu i posluživanje kao neizvršive slike.
- [x] Siguran završetak sesije pri odjavi.
- [ ] HTTPS na javno dostupnoj instalaciji, ako se postavlja.
- [ ] Ako se uvede XML obrada, spriječiti vanjske entitete i nedopuštene resurse.

## Minimalni scenariji provjere (odjeljak 13)
[Očekivani i dobiveni rezultati za svih devet skupina scenarija](TASKS.md#71-funkcionalno-testiranje) zabilježeni su 15. prosinca 2026. Provjere prava pristupa i poslovnih izračuna uključene su u [testove API-ja](../backend/tests/Feature/).

- [x] Valjana/nevaljana registracija i već registriran e-mail.
- [x] Ispravna/pogrešna lozinka, odjava, promjena lozinke i deaktivacija otvorene sesije.
- [x] Administracija bez prijave, urednik mijenja tuđu vijest, korisnik pokušava promijeniti vlastitu ulogu.
- [x] Stvaranje, uređivanje, objava, povlačenje i brisanje vijesti.
- [x] Javni dohvat nacrta, prazna pretraga i nepostojeći zapis.
- [x] Nevaljan API unos, zahtjev bez ovlasti i valjan/nevaljan JSON Schema primjer.
- [x] Vanjski API: uspjeh, nedostupnost i neočekivan odgovor.
- [x] Nedopušten prijenos slike i mobilni prikaz uredništva.
- [x] Pristup vozilu/evidencijama drugog korisnika, brisanje povezanih zapisa i izračuni troškova/potrošnje.

## Potpuna predaja (odjeljci 14–16, kratke upute i PDF)
- [ ] Javni GitHub repozitorij s kontinuiranom poviješću, kodom, dokumentacijom, .gitignore, primjerom konfiguracije bez tajni, shemom/migracijama i demo podacima.
- [ ] README: verzija PHP-a, ekstenzije, baza, ovisnosti, konfiguracija i ponovljiv postupak instalacije/pokretanja.
- [ ] ER dijagram, opis uloga i API dokumentacija: metoda, putanja, ovlasti, parametri, zahtjev/odgovor i moguće greške svake rute.
- [x] [Opis integracije HAC-a](ARCHITECTURE.md#vanjski-api) i rezultati testiranja kroz aplikaciju.
- [ ] Samostalni seminar prema zasebnim uputama, citirani izvori i Turnitin postupak prema uputama kolegija.
- [ ] Prezentacija i pripremljena obrana svih ključnih tokova, uloga i barem jedne pogreške.
- [ ] Kratko navesti korištene AI alate i svrhu uporabe; razumjeti i provjeriti predani kod.
- [ ] Video snimka ključnih stranica/funkcionalnosti na YouTubeu kao Unlisted ili Public, ne Private.
- [ ] .txt s imenom/prezimenom, predmetom, nazivom projekta i GitHub/YouTube poveznicama.
- [ ] Moodle/LMS: .txt i seminar te ostalo prema konkretnom zadatku.
- [ ] Teams / kanal grupe / Datoteke: video ili poveznica, 5–6 screenshotova (najmanje jedna slika po stranici prema kratkim uputama), GitHub i YouTube poveznice, seminar PDF/DOCX. Ako stranica ima više, pripremiti više snimki za pokrivanje ključnih prikaza.
- [ ] Testne pristupne podatke dostaviti kroz LMS; ne objavljivati stvarne/produkcijske lozinke.
- [ ] Poveznica na demonstracijsku instalaciju ako se aplikacija javno postavlja; javni hosting nije izričito obavezan u detaljnim uputama.

## Granica prve verzije
Korisnik je 2026-10-19 prihvatio sve gore navedene tematske evidencije, jednostavan dashboard i podsjetnike unutar aplikacije. E-mail podsjetnici, XML, SOAP, AI modul i napredna analitika nisu dio prve verzije. Docker je moguć izbor okruženja, a ne obavezna funkcionalnost kolegija. Polja i pravila obračuna iz `ARCHITECTURE.md` još su prijedlozi.

## Kriterij dovršenosti funkcionalnosti
Funkcionalnost je dovršena kada radi kroz frontend i odgovarajući vlastiti API, trajno sprema podatke gdje je potrebno, provjerava ulaze i prava pristupa, smisleno prikazuje greške te ima odgovarajuću provjeru i ažuriranu dokumentaciju.
