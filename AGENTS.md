# Upute za rad u projektu

Prije izmjene koda pročitaj i primijeni [docs/workflow.md](docs/workflow.md).
Pravila vrijede za backend, frontend, testove, dokumentaciju i commit poruke.

- Laravelov kontroler vodi HTTP zahtjev i odgovor. Složeniju validaciju drži u `FormRequest`u, poslovna pravila u servisu, a provjere pristupa na backendu. Angularova komponenta vodi prikaz i obrazac, a API pozive obavlja servis funkcionalnosti.
- Za svako novo ili izmijenjeno sučelje primijeni [službenu paletu i pravila za stilove](docs/ARCHITECTURE.md#vizualni-identitet-sučelja).
- Git grane i commitove imenuj prema zadatku ili promjeni, bez naziva i prefiksa pomoćnih alata. U odgovorima i projektnoj dokumentaciji spominji te alate samo na izričit zahtjev ili kada to zahtijevaju upute kolegija.
- Za promjenu poslovnog ponašanja ili ispravak greške prvo provjeri očekivano ponašanje testom gdje postoji odgovarajuća infrastruktura. Prije završetka pregledaj diff i primijeni [provjere iz workflowa](docs/workflow.md#provjera-prije-završetka). Navedi stvarne rezultate i svaku blokiranu provjeru.

## Odabir konteksta

- Kreni od [aktualnog zadatka](docs/TASKS.md#trenutačno-stanje) ili povezanog GitHub zadatka. Učitaj samo relevantne odjeljke [zahtjeva](docs/REQUIREMENTS.md). Za promjenu cilja ili opsega provjeri [opis projekta](docs/PROJECT.md).
- Za API kreni od pogođene rute, postojećeg testa i odgovarajuće operacije u [OpenAPI specifikaciji](backend/resources/api-docs/openapi.yaml). Za sučelje pregledaj sličan zaslon uz pravila vizualnog identiteta.
- Za promjenu sheme, ovisnosti ili arhitekture provjeri odgovarajuće odjeljke [arhitekture](docs/ARCHITECTURE.md) i [odluka](docs/DECISIONS.md).
