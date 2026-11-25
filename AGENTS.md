# Upute za rad u projektu

Prije izmjene koda pročitaj i primijeni [docs/workflow.md](docs/workflow.md).
Pravila vrijede za backend, frontend, testove, dokumentaciju i commit poruke.
Za cilj i zahtjeve koristi `docs/PROJECT.md` i `docs/REQUIREMENTS.md`, a za trenutačni zadatak `docs/TASKS.md`.

- Laravelov kontroler vodi HTTP zahtjev i odgovor. Složeniju validaciju drži u `FormRequest`u, poslovna pravila u servisu, a provjere pristupa na backendu. Angularova komponenta vodi prikaz i obrazac, a API pozive obavlja servis funkcionalnosti.
- Za promjenu poslovnog ponašanja ili ispravak greške prvo provjeri očekivano ponašanje testom gdje postoji odgovarajuća infrastruktura. Prije završetka pregledaj diff i primijeni [provjere iz workflowa](docs/workflow.md#provjera-prije-završetka). Navedi stvarne rezultate i svaku blokiranu provjeru.
