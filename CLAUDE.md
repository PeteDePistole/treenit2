# Treenit – Peterin salitreenisovellus

Yhden tiedoston HTML-sovellus (`treenit.html`) salitreenien kirjaamiseen puhelimella. Sovellus on julkaistu Clauden artifactina, ja tämä kansio on sen lähdekoodi ja projektiohje.

- **Artifact:** https://claude.ai/code/artifact/2a58f9f6-454a-41ed-842c-33f9333e69cd (lyhyt linkki https://claude.ai/artifact/6EJDwTpxPGd7qpeaVA11zL)
- **Julkaisuasetukset:** ikoni `dumbbell`, capabilities `db`, `sample`, `user`, `downloads`, contract 0.2.99. Näitä ei muuteta, ellei Peter pyydä. Jos capabilities annetaan julkaisussa, ne luetellaan aina kaikki, muuten puuttuvat poistuvat.
- **GitHub-repo:** https://github.com/PeteDePistole/treenit2 (julkinen, haara `main`). Commitit tekijänä `PeteDePistole <PeteDePistole@users.noreply.github.com>`. Vanha repo `PeteDePistole/treenit` jäi ennalleen, ja sen historia on paikallisesti haarassa `vanha-treenit`. treenit2 alkaa yhdellä uudella commitilla, joten vanhan historian tarkka syntymäaika ei siirtynyt.
- **GitHub Pages:** https://petedepistole.github.io/treenit2/ ohjaa `index.html`:n kautta tiedostoon `treenit.html`. Pagesissa ei ole `window.claude`a, joten historia tallentuu Supabaseen tai selaimen localStorageen, vienti ei ole käytössä ja valmentaja käyttää selaimessa ajettavaa avointa mallia (katso Valmentaja GitHub Pagesissa). Varsinainen käyttöosoite on artifact.
- **Kieli:** käyttöliittymä ja vastaukset suomeksi.

## Muutosten työtapa

1. Lue artifactin nykyinen versio (Artifact `read`, url yllä) ja vertaa sitä `treenit.html`:ään. Jos ne eroavat, aloita live-versiosta ja päivitä tiedosto. **Huom:** luetun version ensimmäinen rivi on artifact-ympäristön kääre (`<!doctype html><html><head>…</head><body>`). Sitä ei kopioida tiedostoon, koska silloin otsikko ja ikonilinkit päätyvät `<body>`-osaan, eikä iPhone löydä kotinäytön ikonia. `treenit.html` alkaa omalla `<head>`-osallaan, jossa on myös kääreen tyylit (muun muassa `[hidden]{display:none!important}`, jota sovellus tarvitsee). `</head><body>` tulee `</style>`-rivin jälkeen ennen `<div class="wrap">`:ia.
2. Tee muutos `treenit.html`:ään.
3. Aja testit (alla) ja tarvittaessa uusi testi muutokselle `tests/`-kansioon.
4. Julkaise **samaan** artifactiin (Artifact `publish` + `url`). Älä luo uutta artifactia, ettei linkki ja tallennettu treenihistoria katoa.
5. Kirjaa uusi toimintasääntö tähän tiedostoon.
6. Commitoi muutokset ja pushaa GitHub-repoon (`git push origin main`).

## Tallennus

- **Ohjelmapohja** (päivät, liikkeet, sarjat, arviot, kommentit, jakso, avoin näkymä): selaimen localStorage, avain `sali-syksy26-v1`. Liikkeillä on pysyvät id:t (`d0e0` …).
- **Treenihistoria:** Clauden tietokanta (`db`), dokumentti `data/users/{uid}/profile`, kokoelma `workouts`, järjestys `ts`. Jos tietokantaa ei saada, varana on localStorage `sali-syksy26-hist`, ja sen treenit siirretään tilille, kun tietokanta toimii.
- **GitHub Pages ja Supabase:** kun sivulla ei ole `window.claude`a ja `SB`-vakiossa on projektin osoite ja julkinen (anon/publishable) avain, historia ja ohjelmapohja tallentuvat Supabaseen. Taulut ja oikeudet ovat tiedostossa `supabase/schema.sql`: `workouts(id, user_id, ts, data)` ja `program(user_id, data, mtime)`, ja jokainen näkee vain omat rivinsä. Kirjautuminen tapahtuu Kehitys-näkymässä sähköpostilla ja salasanalla (`signInWithPassword`; **Luo tunnus** = `signUp`). Sähköpostilinkkiä ei käytetä, koska iPhonen kotinäytön sovellus ei jaa Safarin tallennustilaa. Sähköpostikoodi taas vaatisi oman SMTP:n, koska Supabase lukitsee viestipohjat ilman sitä. Uusi tunnus vahvistetaan sähköpostiin tulevalla linkillä (`emailRedirectTo` = Pages-osoite), ja sen jälkeen kirjaudutaan salasanalla. Kirjasto ladataan jsDelivristä (`@supabase/supabase-js@2`). Säännöt:
  - Ennen kirjautumista selaimeen tallennetut treenit siirretään tilille kirjauduttaessa, paitsi ne, joiden päivämäärä ja päivä ovat jo tilillä.
  - Ohjelmapohjan muokkaus päivittää `mtime`:n ja tallentuu tilille 1,5 s viiveellä. Uudempi `mtime` voittaa. Laitekohtaisia avoinna olevaa päivää ja näkymää ei synkronoida.
  - Historiasta automaattisesti täytetyt pohjat (`save(true)`) eivät ole muokkauksia, joten ne eivät koskaan voita tilin versiota.
  - Laitteen ensimmäisellä kirjautumisella tilin ohjelma voittaa aina (merkki `sali-syksy26-v1-sb-{uid}`).
  - Historia ja ohjelma haetaan uudelleen, kun sovellus palaa näkyviin.
  - Kirjautumaton käyttäjä näkee päivänäkymän yläosassa kehotteen "Kirjaudu, niin treenit ja ohjelma säilyvät kaikilla laitteillasi" (`#accBar`). Sen Kirjaudu-painike avaa Kehitys-näkymän kirjautumislomakkeen. Kehote piiloutuu, kun käyttäjä on kirjautunut.
  - Artifactissa (Claude-tili) Supabasea ei käytetä.
  - Projekti: `https://rcqubbftoajrqzgndwap.supabase.co`, julkinen avain `sb_publishable_…` (`SB`-vakiossa). Salaista service_role- tai secret-avainta ei koskaan laiteta koodiin. Supabasen Authentication → URL Configuration → Site URL kannattaa asettaa Pages-osoitteeseen, jotta vahvistuslinkki ohjaa sovellukseen.
  - Taulujen olemassaolon voi tarkistaa ilman kirjautumista: `GET {url}/rest/v1/workouts?select=id&limit=1` ja otsake `apikey`. Vastaus `PGRST205` tarkoittaa, että taulu puuttuu (SQL ajamatta). Oikeusvirhe tai `[]` tarkoittaa, että taulu on olemassa.
  - Testaus: `tests/supabase-mock.js` on selaimessa toimiva korvike. Korvike tukee `signUp`- ja `signInWithPassword`-kutsuja, ja `localStorage.MOCKCONFIRM=1` jäljittelee sähköpostivahvistusta. Tee testikopio, jossa `SB` osoittaa korvikkeeseen ja jsDelivr-osoite vaihdettu tiedostoon `./supabase-mock.js`, ja palvele se paikallisesti (JS:lle MIME `text/javascript`).
- **Tallennetun treenin kentät:** `ts`, `date` (ISO), `day` (0–2), `dayName`, `phase`, `bw`, `bwCopied`, `savedAt`, `ex[{ id, n, ru, belt, st, c, sets[{ r, w, d }] }]`.

## Toimintasäännöt (Peterin päättämät)

- **Rakenne:** kolme treenipäivää ja Kehitys-näkymä. Päivien nimet ja liikkeet ovat muokattavissa sovelluksessa.
- **Avautuminen:** sovellus avautuu aina viimeksi tallennettua treeniä seuraavaan päivään (1 → 2, 2 → 3, 3 → 1) päivänäkymään. Viimeisin treeni ratkaistaan treenin päivämäärästä (`ts`). Päivää vaihdetaan vain käynnistyksessä: ei enää sen jälkeen, kun historia on latautunut tai Peter on koskenut sivuun.
- **Pohjat seuraavaan kertaan:** kunkin päivän viimeisimmän tallennuksen toistot, painot, sarjamäärä, arvio ja kommentti siirtyvät päivän pohjaksi, myös toisella laitteella. Siirto tehdään kerran per uusi tallennus (merkit `src`, `srcSt`, `srcC`), joten käsin seuraavaa kertaa varten tehdyt muutokset säilyvät. Kesken olevaan treeniin (ruksattuja sarjoja) ei kosketa. Tyhjennetty kommentti pysyy tyhjänä.
- **Arviot:** Lisää painoa / OK / Älä nosta painoja / Ei arviota.
- **Jakso:** CUT (älä nosta painoja) / MAINTENANCE / BULK. Ohjaa valmentajan neuvoja.
- **Lepoajastin:**
  - Käynnistyy sarjan ruksauksesta, paitsi päivän viimeisestä ruksista. Silloin ajastin pysähtyy, eikä uutta käynnistetä.
  - Numerot 33 px.
  - Piippaukset 1:30 (yksi), 2:00 (kaksi) ja 2:30 (kolme). Ne ajastetaan Web Audion kelloon heti käynnistyksessä ja ajastetaan uudelleen seinäkellon mukaan, kun sivu palaa näkyviin tai ääni herää. Yli 5 s myöhässä olevat jätetään soittamatta, eikä mikään piippaus soi kahdesti.
  - Näyttö pidetään hereillä (Wake Lock) 2:35 asti. Ajastin välähtää jokaisen piippauksen kohdalla.
  - Rajoitus: lukitussa iPhonessa ja joissakin sovellusten sisäisissä selaimissa ääni pysähtyy.
- **Ei zoomausta:** viewport `maximum-scale=1,user-scalable=no` (estää myös iPhonen automaattisen zoomauksen kenttään kirjoitettaessa), `touch-action:manipulation` (ei kaksoisnapautuszoomausta) ja `gesturestart/gesturechange/gestureend` sekä kahden sormen `touchmove` estetään, koska iOS Safari ei noudata `user-scalable=no`:ta. Artifactissa claude.ai:n kääre voi ohittaa viewport-asetuksen.
- **Peukku:** kun päivän viimeinen sarja ruksataan, karhun tassu nousee logon vasemmasta reunasta peukku pystyssä (SVG `#paw`, `cheer()`). Käsi kääntyy karhun kyljestä kuin kellon viisari kohdasta 9 kohtaan 12, heilahtaa ja pumppaa kahdesti ja laskeutuu samaa reittiä takaisin noin 3 s:ssa. Samalla karhu kallistuu hieman kättä kohti ja nyökkää. Tassu on pieni (40 % logon leveydestä) ja saman tummanoranssinruskea kuin karhun turkin pääväri (liukuväri `#86340f`–`#bd581d`), ja siinä on karvatupsuinen käsivarsi, turkin raidat ja kynnet. Jos käyttäjä on pyytänyt vähemmän liikettä (`prefers-reduced-motion`), tassu vain näkyy ja häviää. Kun peukku on ylhäällä, karhun pään oikealle puolelle ponnahtaa sarjakuvamainen puhekupla (`.bubble`). Kuplan teksti vaihtuu vuorotellen joka kerta tässä järjestyksessä: "Let’s go buddy!", "Touchdown!", "Way to go, dude!" ja "Pumpin’ that iron!" (`CHEERS`). Vuoro säilyy laitteella localStorage-avaimessa `sali-syksy26-cheer`. Kuplan tyyli: valkoinen pohja, tumma ääriviiva, turkoosi varjo ja häntä karhua kohti. Kupla on logon yläreunan tasalla, jotta se ei leikkaudu puhelimen näytön yläreunassa.
- **Tallennus:** kun päivän kaikki sarjat on ruksattu, sovellus kysyy automaattisesti "Kaikki sarjat tehty! Tallennetaanko treeni?" (päivämäärävalitsin ei aukea itsestään). Tallennus tyhjentää vain ruksit.
- **Kehonpaino:** kysytään vain päivän 1 tallennuksessa. Päivät 2 ja 3 käyttävät viimeisintä päivän 1 painoa (`bwCopied: true`). Valmentajalle näytetään vain punnitut painot.
- **Perustiedot valmentajalle:** mies, syntynyt 1985 (`PROFILE.bornYear`). Ikä lasketaan vuodesta, ja valmentajalle se kerrotaan likimääräisenä ("ikä noin …"). Tarkkaa syntymäaikaa ei tallenneta koodiin eikä repoon, koska repo on julkinen. Voimatasot verrataan miesten standardeihin ja ikä huomioiden.
- **Vienti:** Kehitys-näkymässä CUT-painikkeen vasemmalla puolella on pelkkä ikonipainike (alas osoittava nuoli). Se tallentaa koko treenihistorian tiedostoon `treenit-VVVV-KK-PP.csv` `downloads`-capabilityn kautta. Tiedostossa on yksi rivi per sarja, vanhin treeni ensin. Sarakkeet: Päivämäärä, Päivä, Päivän nimi, Jakso, Kehonpaino kg, Liike, Sarja, Toistot / metrit, Yksikkö, Paino kg, Tehty, Arvio ja Kommentti. Muoto on Suomen Excelille: puolipiste, desimaalipilkku ja BOM. Painike piilotetaan päivänäkymässä ja silloin, kun näkymä ei voi tallentaa tiedostoja. Se on harmaana, kun historiaa ei ole.
- **Tuonti:** vientipainikkeen vasemmalla puolella on ikonipainike, jossa on ylös osoittava nuoli. Se lukee vientimuotoisen CSV:n takaisin treenihistoriaan. Treeni tunnistetaan päivämäärästä ja päivästä, liike nimestä ja sarjanumerosta (1 aloittaa uuden). Liikkeen id haetaan ohjelmapohjasta nimen perusteella. Treenejä, joilla on sama päivämäärä ja päivä kuin historiassa jo olevalla, ei tuoda. Erotin voi olla puolipiste tai pilkku. Vyötietoa ei viedä, joten se tuodaan tyhjänä (`belt: null`), ja päivien 2 ja 3 paino merkitään kopioiduksi. Painike näkyy vain Kehitys-näkymässä eikä tarvitse omaa capabilitya. Tavallinen tiedostovalitsin riittää.
- **Valmentaja:** Kehitys-näkymässä `window.claude.use('sample')`. Toiminnot: Kommentoi viimeisin treeni, Arvioi kehitys, Voimatasot ja vapaa kysymys. Järjestelmäohje on `COACH_SYS`.
- **Valmentaja GitHub Pagesissa (selainmalli):** kun `window.claude`a ei ole, valmentaja ajaa ilmaista avointa mallia puhelimen selaimessa WebLLM:llä (`LOCAL_LLM`, kirjasto `https://esm.run/@mlc-ai/web-llm@0.2.79`, WebGPU). Treenitiedot eivät lähde laitteelta. Säännöt:
  - Kirjasto on lukittu versioon **0.2.79**. Versiosta 0.2.80 alkaen käytössä on uusi TVM-FFI-ajoympäristö, ja sillä malli latautui iPhonessa, mutta jokainen vastaus kaatui virheeseen "Object has already been disposed". Älä nosta versiota testaamatta oikealla iPhonella.
  - `resetChat()`-kutsua ei tehdä itse, koska `chat.completions.create` aloittaa uuden keskustelun itse. Kun vastaaminen epäonnistuu, malli vapautetaan (`unload()`) ennen kuin seuraava yritys lataa uuden. Virheilmoituksen perässä näkyy sulkeissa tekninen syy ja mallin nimi, jotta puhelimen virhe voidaan selvittää kuvakaappauksesta.
  - Gemma 2 2B (noin 1,9 Gt näytönohjaimen muistia) kaatoi iPhonessa koko sivun heti kysymyksen kohdalla, koska muisti loppui. Siksi mallit ovat tasoina (`LOCAL_LLM.levels`): ensin `Qwen2.5-1.5B-Instruct` (noin 1,6 Gt muistia, lataus noin 1 Gt), sitten `Llama-3.2-1B-Instruct` (noin 0,9 Gt, lataus noin 0,7 Gt). Kummastakin käytetään `q4f16_1`-versiota, jos selain tukee `shader-f16`:ta, muuten `q4f32_1`-versiota.
  - **Kaatumisen tunnistus:** vastaamisen ajaksi tallennetaan merkki `sali-syksy26-llm-run`. Se poistetaan, kun vastaus valmistuu tai epäonnistuu, ja myös kun sovellus siirtyy taustalle. Jos merkki on yhä olemassa seuraavalla avauksella, sivu kaatui kesken vastauksen. Silloin taso nousee yhdellä (`sali-syksy26-llm-level`), ja kortti kertoo vaihdosta kevyempään malliin. Jos kevyinkin malli kaatuu, kortti kertoo, ettei puhelimen muisti riitä, ja tarjoaa painikkeen **Kokeile silti uudelleen**. Latauksen ajaksi merkkiä ei aseteta, koska käyttäjä voi sulkea sovelluksen kesken pitkän latauksen.
  - Kun malli on ladattu, muiden mallien (myös vanhan Gemman) tiedostot poistetaan selaimen välimuistista (`deleteModelAllInfoInCache`).
  - Mallia ei ladata itsestään. Kortissa on painike **Lataa valmentaja** ja maininta tason latauskoosta ja wifistä. Latauksen aikana näkyy edistymispalkki. Onnistuneen latauksen jälkeen merkki `sali-syksy26-llm` = mallin id, ja seuraavilla kerroilla toimintopainikkeet näkyvät heti: malli käynnistetään selaimen välimuistista ensimmäisellä kysymyksellä.
  - Mallin konteksti on 4k tokenia, ja suomi vie paljon tokeneita, joten sille lähetetään vain 3 viimeisintä treeniä (`coachData(n)`, Claude saa 12). Kysymys lähetetään yhtenä user-viestinä, ja vastauksesta poistetaan tähtimerkit.
  - Ilman WebGPU:ta kortti kertoo, ettei selain tue mallia. Artifactissa käytetään aina Clauden `sample`-capabilitya, ei selainmallia.
  - Testaus: `tests/webllm-mock.js` korvaa kirjaston (edistyminen, suoratoisto, `interruptGenerate`, välimuisti `MOCKCACHE`; `localStorage.MOCKLLMFAIL=1` = lataus epäonnistuu, `MOCKGENFAIL=1` = vastaus epäonnistuu, `MOCKCRASH=1` = sivu latautuu uudelleen kesken vastauksen kuin muistin loppuessa). Testikopiossa kirjaston osoite vaihdetaan tiedostoon `./webllm-mock.js`, ja WebGPU:n voi jäljitellä `<head>`-skriptillä, joka määrittää `navigator.gpu`:n.

## Ulkoasu

- Tumma teema: hiili `#17191d`, turkoosi `#3fd9c6`, violetti `#a487ff`. Fontit Unbounded, Manrope ja JetBrains Mono.
- Kapealla näytöllä yksi sarake, vähintään 680 px leveällä kaksi saraketta.
- **Logo:** ruskea karhu ilman taustaa (`assets/logo.png`, 512 px). Otsikon vieressä on 96 px:n PNG upotettuna data-URI:na, leveys `clamp(36px,5.4vw,46px)`, ja sillä on varjo.
- **Sovellusikoni:** karhu turkoosi–violetilla raidallisella taustalla, pyöristetty neliö, jossa kulmat ovat läpinäkyvät (`assets/ikoni.png`, 512 px). Favicon on 64 px:n PNG data-URI:na. Puhelimen kotinäytön ikonit: `apple-touch-icon` ja `apple-touch-icon-precomposed` ovat Pagesin juuressa (`apple-touch-icon.png`, `apple-touch-icon-precomposed.png`), ja niihin linkitetään suhteellisilla osoitteilla. Manifestia ei tällä hetkellä linkitetä. Tiedosto `manifest.webmanifest` on yhä repossa. (iPhonen T-kirjaimen todellinen syy oli, että linkit olivat `<body>`-osassa, katso työtavan kohta 1.) Kopio iPhone-ikonista on myös tiedostossa `assets/apple-touch-icon.png` (iPhone). Se on 180 px:n täysi, läpinäkymätön neliö, joka on rajattu pyöristettyjen kulmien sisäpuolelta, koska iOS pyöristää kulmat itse ja täyttäisi läpinäkyvät kohdat mustalla. Kun ikoni vaihtuu, tiedostolle annetaan uusi nimi, jotta iPhone ei käytä vanhaa välimuistissa olevaa kuvaa. Vanhaa ikonitiedostoa ei poisteta vaan se korvataan uuden kopiolla, koska Pages ja Safari pitävät HTML:n välimuistissa noin 10 min. Muuten vanha sivu viittaa puuttuvaan tiedostoon, ja iPhone käyttää korvaavaa kuvaa (`assets/ikoni-180.png` on siksi kopio)., ja `manifest.webmanifest` käyttää tiedostoja `assets/ikoni-192.png` ja `assets/ikoni.png` (Android). Samat linkit ovat myös `index.html`:ssä. Nämä toimivat vain GitHub Pagesissa. Artifactin kotinäyttöikonin määrää claude.ai, eikä sitä voi vaihtaa. Puhelin tallentaa ikonin lisäyshetkellä, joten uusi ikoni tulee näkyviin vasta, kun pikakuvake poistetaan ja lisätään uudelleen.
- Kuvat upotetaan pieninä PNG:inä, jotta tiedosto ei paisu. Isot lähdekuvat ovat `assets/`-kansiossa.

## Testit

Playwright-skriptit (Node + Chromium), jotka tulostavat sovelluksen tilan eri tilanteissa. Vertaa tulosta tiedostoon `tests/viimeisin-ajo.txt`.

```
node tests/<nimi>.test.js            # käyttää ../treenit.html
node tests/<nimi>.test.js polku.html # tai muu tiedosto
```

| Testi | Mitä tarkistaa |
|---|---|
| `ajastin-piippaus` | piippausten ajastus, uudelleenajastus, ohitus, Lopeta, näytön hereilläpito |
| `viimeinen-ruksi` | viimeinen ruksi ei käynnistä ajastinta |
| `tallennuskysely` | automaattinen tallennuskysymys |
| `kehonpaino-ja-perustiedot` | kehonpaino vain päivälle 1, perustiedot valmentajalle |
| `pohjat-toistot-painot` | toistot ja painot pohjiin (myös tililtä ladattuna) |
| `pohjat-arviot` | arviot pohjiin |
| `pohjat-kommentit` | uusimmat kommentit pohjiin |
| `avauspaiva` | avautuminen seuraavaan treenipäivään |
| `vienti` | vientipainikkeen paikka ja näkyvyys sekä CSV-tiedoston sisältö |
| `tuonti` | tuontipainikkeen näkyvyys, CSV:n luku historiaan, tuplien ohitus, virheellinen tiedosto |

Tällä Windows-koneella ei ole Nodea eikä Pythonia. Selainpaneelissa `file://` avautuu `data:`-osoitteena, jossa localStorage ei toimi. Testaa siksi paikallisen palvelimen kautta (PowerShellin HttpListener, `http://localhost:8765/treenit.html`).
