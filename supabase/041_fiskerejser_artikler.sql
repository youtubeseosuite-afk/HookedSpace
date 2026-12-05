-- supabase/041_fiskerejser_artikler.sql
-- NY FIL (opdateret med fuld SEO). 8 artikler i kategorien Fiskerejser (kræver SQL 040 og 022).
--   Udgives med det samme: pillar (fiskerejser-guide), Norge-regler, Geddefiskeri i Sverige, Gedder på Rügen.
--   Planlagt kl. 7 dansk tid: Ebro 12/1, Island 15/1, Pakkeliste 19/1, Havfiskeri i Norge 22/1 2027.
-- Har du allerede kørt den første udgave, opdateres artiklerne (tekst, fokusord, SEO-felter, alt-tekst),
-- og Rügen-artiklen flyttes til den nye adresse gedder-paa-rugen. Udgivelsestid og status røres ikke.
-- Coverbilleder tilføjes bagefter i admin. Kør hele filen i Supabase → SQL Editor.

-- Rügen-artiklen har fået ny adresse (fokusordet skal stå i adressen)
update public.articles set slug = 'gedder-paa-rugen'
where slug = 'ruegen-boddengedder'
  and not exists (select 1 from public.articles where slug = 'gedder-paa-rugen');

insert into public.articles
  (slug, category, title, teaser, body, tags, level, is_pillar, status, published_at, seo_title, seo_description, focus_keyword, cover_alt, author_id)
values
  ('fiskerejser-guide', 'fiskerejser', 'Fiskerejser i Europa – guide til din første fiskerejse', 'Norge, Sverige, Rügen, Ebro eller Island? Her er overblikket over de bedste rejsemål for danske lystfiskere, og hvad du skal vide om fiskekort, regler og planlægning.',
   $md$Fiskerejser er noget af det bedste, du kan give dig selv som lystfisker. Nye arter, nye landskaber og fisk, du ikke finder hjemme. Men der er også mere at holde styr på: fiskekort, regler, hvad du må tage med hjem, og hvordan grejet kommer sikkert frem.

Denne guide giver dig overblikket. Vi gennemgår de mest populære rejsemål for danske lystfiskere, hvad du skal vide før du tager af sted, og hvordan du planlægger turen, så tiden går med at fiske.

> [!fakta]
> **Kort fortalt**
> - Norge og Sverige er de oplagte rejsemål, fordi du kan køre derop.
> - Reglerne for at tage fisk med hjem er strammet mange steder. Planlæg efter at nyde fisken på turen.
> - Fiskekort og regler er forskellige fra land til land og ofte fra sø til sø. Tjek altid før du fisker.

## Hvorfor tage på fiskerejser i udlandet?

Danmark har godt fiskeri, men nogle oplevelser kræver, at man rejser. Torsk og sej i store mængder fra båd i Norge. Gedder over en meter i de svenske skærgårde. Maller på over to meter i Spanien. Laks i de klare elve på Island.

Fisketurisme vokser i hele Europa. Flere vil have en ferie, hvor naturen og fiskeriet er i centrum, og mange steder er der kommet flere guider, fiskecamps og bådudlejning. Det giver flere muligheder, men også mere pres på bestandene. Derfor bliver reglerne strammere, og derfor er det vigtigt at kende dem.

## De mest populære rejsemål

### Norge: havfiskeri og fjorde

Norge er danskernes klassiker. Du kan fiske gratis i havet uden fiskekort, og der er fiskecamps langs hele kysten med både, frysere og rensepladser. Torsk, sej, lange, brosme og makrel er de typiske fangster, og i nord er der hellefisk.

Reglerne er blevet strammere de seneste år. Fra 2026 må du højst tage 15 kg fisk med ud af landet pr. person, og fra 2027 kun 10 kg. Som udenlandsk turist må du kun fiske med håndredskaber som stang og pilk.

Læs hele gennemgangen i [Fiskeri i Norge – nye regler og eksportkvote](/fiskeskole/fiskerejser/fiskeri-i-norge-regler).

### Sverige: gedde, aborre og sandart

Sverige er det nemmeste rejsemål for de fleste. Broen eller færgen, og så er du der. Med tusindvis af søer og en lang kyst er der fiskeri til alle, og geddefiskeriet er i verdensklasse.

Den gode nyhed er, at du må fiske gratis med håndredskaber langs hele kysten og i de fem store søer. I alle andre søer og vandløb skal du købe fiskekort.

Læs mere i [Geddefiskeri i Sverige – de bedste områder og fiskekort](/fiskeskole/fiskerejser/geddefiskeri-i-sverige).

### Rügen: boddengedder i Tyskland

Boddenerne omkring Rügen er lave, brakke kystvande, hvor gedderne vokser hurtigt og bliver store. Det har gjort øen til et af Europas mest kendte steder for store gedder, og turen er kort fra Danmark.

Reglerne er strammet for at beskytte gedderne. Du må kun tage én gedde med pr. dag, og den skal være mindst 60 cm. Du skal også have et tysk fiskebevis og et kystfiskekort.

Læs alt om det i [Gedder på Rügen – guide til boddenfiskeri og de nye regler](/fiskeskole/fiskerejser/gedder-paa-rugen).

### Ebro i Spanien: maller og karper

Floden Ebro i det nordøstlige Spanien er kendt for maller på over to meter og store karper. Mequinenza og Riba-Roja er de mest kendte steder, og her er der mange guider og fiskecamps med erfaring i at tage imod udenlandske lystfiskere. Foråret og efteråret er de bedste tider, når sommervarmen ikke er for hård.

### Island: laks og ørred

Island er drømmerejsen for mange fluefiskere. Klart vand, vild natur og store laks. Det er også det dyreste rejsemål på listen, fordi fiskeriet på de bedste elve sælges i dyre pakker med lodge og guide. Husk, at brugt fiskegrej skal desinficeres, før du må fiske med det på Island.

## Før du tager af sted

### Fiskekort og fiskebevis

Det danske fisketegn gælder kun i Danmark. I udlandet skal du følge landets egne regler:

- **Norge:** Gratis havfiskeri med håndredskaber. I ferskvand skal du have fiskekort fra rettighedshaveren, og til laks også statens fiskeafgift.
- **Sverige:** Gratis med håndredskaber langs kysten og i Vänern, Vättern, Mälaren, Hjälmaren og Storsjön. Andre steder skal du købe fiskekort.
- **Tyskland:** Du skal have et fiskebevis. Som turist kan du købe et tidsbegrænset turistfiskebevis i flere delstater, blandt andet Mecklenburg-Vorpommern, uden at tage en prøve. Dertil kommer et fiskekort til det vand, du fisker i.
- **Spanien:** Du skal have regionens fiskelicens, som du kan købe online. Fisker du fra båd, skal du ofte have en ekstra tilladelse.

> [!tip]
> Køb fiskekort hjemmefra, når det kan lade sig gøre. Mange lande og regioner sælger dem online, og du slipper for at lede efter en kiosk, der har åbent.

### Mindstemål, fangstbegrænsninger og fredningstider

Hvert land har sine egne mindstemål og fredningstider, og de er ikke de samme som i Danmark. Flere steder er der også maksimalmål, så de største fisk skal genudsættes, og en grænse for hvor mange fisk du må tage pr. dag. Tag et målebånd med, og find reglerne for netop det område, du skal fiske i.

### At tage fisk med hjem

Tiden med fulde frysere på vej hjem er forbi mange steder. Norge har en eksportkvote, og andre steder er fangstbegrænsningerne så stramme, at det giver sig selv. Planlæg turen efter, at fisken spises på stedet, og genudsæt resten skånsomt.

### Grej og bagage

Skal du flyve, så tjek flyselskabets regler for stangrør og ekstra bagage, inden du bestiller. Til Island skal brugt grej og waders desinficeres med attest, før du må fiske. Ellers bliver det desinficeret i lufthavnen for egen regning.

Vi har samlet alt det, du skal huske, i en pakkeliste, som kommer i Fiskeskolen i januar.

## Sådan planlægger du turen

1. **Vælg arten først.** Hvad drømmer du om at fange? Valget af art afgør land, sted og årstid.
2. **Find den rigtige årstid.** Gedder bider bedst forår og efterår, torsken i Nordnorge står tættest om vinteren og foråret, og laks i Island fiskes om sommeren.
3. **Overvej en guide.** Især første gang. En god guide kender vandet, reglerne og fiskens opførsel, og du lærer mere på én dag end på en uge alene.
4. **Book bolig med fiskeri i tankerne.** En hytte med båd, rensebord og fryser er guld værd på en havfisketur.
5. **Læs reglerne før afrejse.** Fiskekort, mindstemål, fredningstider og regler for at tage fisk med hjem.
6. **Pak efter forholdene.** Vejret skifter hurtigt ved fjorde og på åbent vand. Flydevest er et must i båd.

## Hvad koster en fisketur?

Prisen svinger meget. En forlænget weekend i et svensk sommerhus med fiskekort koster ikke meget mere end en almindelig ferie. En uge i en norsk fiskecamp med båd ligger typisk i den høje ende for en grupperejse, men deles mellem flere. Laksefiskeri på Island er i en klasse for sig, hvor en enkelt dag på de bedste elve kan koste mere end en hel uge i Sverige.

> [!tip]
> Rejs flere sammen. Hytte, båd og guide bliver langt billigere pr. person, når I er fire eller seks.

### Sådan sparer du penge

- **Rejs uden for højsæsonen.** Tidligt forår og sent efterår er ofte billigere, og fiskeriet kan være lige så godt.
- **Kør i stedet for at flyve.** Til Sverige, Norge og Tyskland er bilen ofte billigst, og du kan have alt grejet med.
- **Book i god tid.** De bedste hytter og guider bliver booket et år frem. Er du tidligt ude, får du også de bedste priser.
- **Tag madpakken med.** I Norge og på Island er det dyrt at spise ude. Et godt køleskab i hytten sparer mange penge.

## Fiskerejser med børn

En fiskerejse kan være en fantastisk familieferie, hvis du planlægger efter børnene. Vælg et sted, hvor der er fisk tæt på land, og hvor det ikke kræver lange dage i båden. Makrelfiskeri fra en mole i Norge om sommeren eller aborrefiskeri fra en bro ved en svensk sø er perfekt for børn.

Gode råd til turen med børn:

- Hold dagene korte, og hav snacks og varmt tøj med.
- Giv børnene deres egen stang og opgaver i båden.
- Husk flydevest i børnestørrelse.
- Vælg et sted med andre aktiviteter, så der er noget at lave, når fisken ikke bider.

Skal barnet have sin egen stang, så læs vores guide til [fiskestang til børn](/fiskeskole/fiskegrej/fiskestang-til-boern).

## Bæredygtige fiskerejser

Flere af de populære rejsemål har fået strammere regler, fordi bestandene er under pres. Laksen er i tilbagegang i store dele af Nordatlanten, gedderne ved Rügen er blevet færre og mindre, og hellefisken i Nordnorge er så hårdt fisket, at myndighederne har grebet ind.

Som lystfisker kan du gøre en forskel:

- **Genudsæt de store fisk.** De store hunfisk lægger flest æg og er grundlaget for fiskeriet i fremtiden.
- **Tag kun det med, du spiser.** Der er ingen grund til at fylde fryseren.
- **Brug skånsomme kroge.** Enkeltkroge uden modhager gør genudsætning lettere.
- **Følg reglerne.** De er der for at sikre, at der også er fisk næste gang, du kommer.

## Del din fangst på FiskoMan

Når du kommer hjem, så del dine fangster og oplevelser med andre lystfiskere på FiskoMan. Det hjælper andre med at finde de gode steder, og du kan se, hvad andre har fanget samme sted.

## Artikler om fiskerejser

- [Fiskeri i Norge – nye regler og eksportkvote](/fiskeskole/fiskerejser/fiskeri-i-norge-regler)
- [Geddefiskeri i Sverige – de bedste områder og fiskekort](/fiskeskole/fiskerejser/geddefiskeri-i-sverige)
- [Gedder på Rügen – guide til boddenfiskeri og de nye regler](/fiskeskole/fiskerejser/gedder-paa-rugen)

Flere artikler om Ebro, Island, havfiskeri i Norge og en pakkeliste til fiskerejsen kommer i januar.

## Ofte stillede spørgsmål

### Gælder det danske fisketegn i udlandet?

Nej. Det danske fisketegn gælder kun i Danmark. I udlandet skal du følge landets egne regler. I Norge og Sverige kan du fiske gratis med stang i havet, mens du i Tyskland skal have et fiskebevis og i Spanien en fiskelicens.

### Hvad er det bedste rejsemål til en første fiskerejse?

Sverige er det nemmeste første rejsemål for de fleste danskere. Det er tæt på, du kan fiske gratis langs kysten og i de store søer, og geddefiskeriet er i verdensklasse. Vil du havfiske, er Sydnorge et godt sted at starte.

### Må jeg tage fisk med hjem fra en fiskerejse?

Det afhænger af landet. I Norge må du i 2026 tage højst 15 kg fisk med ud pr. person, og fra 2027 kun 10 kg, og fisken skal være fanget via en registreret turistfiskevirksomhed. Andre steder sætter fangstbegrænsningerne grænsen.

### Hvornår er den bedste tid til en fiskerejse?

Det afhænger af arten. Gedder bider bedst forår og efterår, den store torsk i Nordnorge fanges om vinteren og foråret, og laks på Island fiskes fra juni til september.$md$,
   array['fiskerejse','norge','sverige','rügen','ebro','island']::text[], 'begynder', true, 'published', null,
   'Fiskerejser i Europa: Guide til din første fiskerejse', 'De bedste fiskerejser i Europa for danske lystfiskere: Norge, Sverige, Rügen, Ebro og Island. Fiskekort, regler, priser og planlægning.', 'fiskerejser', 'Lystfisker i en lille båd på en norsk fjord ved solopgang med stejle fjelde i baggrunden',
   (select id from public.profiles where username = 'mickogilvie'))
on conflict (slug) do update set
  category = excluded.category, title = excluded.title, teaser = excluded.teaser, body = excluded.body,
  tags = excluded.tags, level = excluded.level, is_pillar = excluded.is_pillar,
  seo_title = excluded.seo_title, seo_description = excluded.seo_description,
  focus_keyword = excluded.focus_keyword, cover_alt = coalesce(public.articles.cover_alt, excluded.cover_alt);

insert into public.articles
  (slug, category, title, teaser, body, tags, level, is_pillar, status, published_at, seo_title, seo_description, focus_keyword, cover_alt, author_id)
values
  ('fiskeri-i-norge-regler', 'fiskerejser', 'Fiskeri i Norge – nye regler og eksportkvote', 'Fra 2026 må du højst tage 15 kg fisk med ud af Norge, og fra 2027 kun 10 kg. Her er de nye regler, og hvad du skal vide før turen.',
   $md$Fiskeri i Norge er stadig det mest populære rejsemål for danske havfiskere. Men reglerne er ændret, og mange tager af sted med forventninger fra dengang, man kom hjem med en fuld fryser. Fra 2026 er der nye regler for, hvor meget fisk du må tage med ud af landet, og fra 2027 bliver kvoten mindre.

Her er det, du skal vide, før du kører nordpå.

> [!fakta]
> **Eksportkvoten kort**
> - 2026: Højst 15 kg fisk pr. person, højst to gange om året.
> - Fra 2027: Højst 10 kg fisk pr. person, højst to gange om året.
> - Kun fisk fanget via en registreret turistfiskevirksomhed tæller med.
> - Kvoten gælder kun personer over 12 år.

## Fiskeri i Norge: du må fiske gratis i havet

Havet i Norge er åbent for alle. Du skal ikke have fiskekort eller betale afgift for at fiske i saltvand. Men som turist uden fast bopæl i Norge må du kun bruge håndredskaber. Det betyder fiskestang, pilk og håndline. Net, line med mange kroge og teiner er ikke tilladt for turister.

I ferskvand er det anderledes. Her ejer grundejerne fiskeretten, og du skal købe fiskekort til den sø eller elv, du vil fiske i. Til laks, havørred og havrøye i elvene skal du også betale den statslige fiskeafgift.

## Den nye eksportkvote

Den største ændring er, hvor meget fisk du må tage med hjem.

- **I 2026** må du tage højst 15 kg fisk eller fiskeprodukter med ud af Norge pr. person.
- **Fra 1. januar 2027** bliver kvoten sat ned til 10 kg pr. person.
- Kvoten må højst bruges **to gange om året**.
- Kvoten gælder kun for personer **over 12 år**. Børnene tæller altså ikke med, når I regner ud, hvor meget familien må tage med.

Kvoten omfatter fisk og produkter som fileter. Den gælder også skaldyr. Det er vægten af det, du har med, der tæller, så fileter giver mest fisk inden for kvoten.

### Fisken skal være fanget via en registreret virksomhed

Du må kun tage fisk med ud af landet under kvoten, hvis den er fanget i regi af en turistfiskevirksomhed, der er registreret hos Fiskeridirektoratet. Det er typisk den fiskecamp eller det udlejningssted, du bor hos.

Virksomheden udsteder en eksportdokumentation til hver enkelt person. Den skal indeholde dit navn, din fødselsdato og adresse, virksomhedens navn og organisationsnummer, perioden for dit ophold og en underskrift fra virksomheden. Der kan ikke udstedes fælles dokumenter til grupper, og du skal selv være med, når fisken føres ud af landet.

> [!advarsel]
> Bor du i en privat hytte, et telt eller et sommerhus, der ikke er registreret som turistfiskevirksomhed, kan du ikke regne med at tage saltvandsfisk med hjem. Spørg udlejeren, om stedet er registreret, inden du bestiller.

### Undtagelser

Nogle fisk er ikke omfattet af kvoten:

- Laks, ørred, røye og anden ferskvandsfisk, som du selv har fanget, må du tage med.
- Fisk, du har købt i en butik eller fiskeforretning i Norge, må du tage med, hvis du kan dokumentere købet.
- Kongekrabbe er heller ikke en del af kvoten, men har sine egne regler.

### Hvis du tager for meget med

Opdager tolden, at du har mere fisk med end kvoten tillader, bliver al fisken beslaglagt, og sagen bliver meldt til politiet. Har du varer for mere end 5.000 kroner pr. person, skal de desuden deklareres ved grænsen.

## Fiskecampen skal indberette din fangst

Fra 2026 skal registrerede turistfiskevirksomheder indberette fangsten hver dag. Indberetningen skal være på plads, før de kan udstede eksportdokumentationen. Det betyder, at du skal regne med at oplyse, hvad du har fanget, mens du er der. Gør det løbende, så du ikke står uden papirer på hjemrejsedagen.

## Mindstemål og fredede arter

Norge har sine egne mindstemål, og de er ikke de samme som i Danmark. De er også forskellige nord og syd for 62. breddegrad, som ligger ved Ålesund. Tag et målebånd med i båden, og tjek de gældende mindstemål hos Fiskeridirektoratet, før du fisker.

Nogle arter er fredet hele året, blandt andet ål, brugde, sildehaj, blålange og tun. Hellefisk (kveite) er fredet om vinteren og foråret nord for 62. breddegrad, og bestanden er under så meget pres, at myndighederne strammer reglerne. Planlægger du en tur efter hellefisk, så tjek reglerne for netop den periode.

> [!tip]
> Genudsæt de store hunfisk. De største torsk og hellefisk er dem, der lægger flest æg, og de er grundlaget for fiskeriet i fremtiden.

## Laks i Norge

Laksefiskeriet i de norske elve er under pres, og flere elve har lukket eller strammet fiskeriet. Tana-elven ved grænsen til Finland er for eksempel lukket for laksefiskeri i hele 2026. Har du planer om laksefiskeri, så tjek altid, om elven er åben, og hvilke regler der gælder, før du bestiller.

## Tjekliste før turen til Norge

1. Bestil hos en registreret turistfiskevirksomhed, hvis du vil tage fisk med hjem.
2. Regn ud, hvor meget fisk I må tage med: 15 kg pr. person over 12 år i 2026, 10 kg fra 2027.
3. Husk målebånd og tjek mindstemål og fredede arter.
4. Køb fiskekort, hvis du vil fiske i søer og elve.
5. Indberet fangsten løbende til campen.
6. Få din egen eksportdokumentation, før du kører hjem.

## Mere om fiskerejser

Læs vores [guide til fiskerejser i Europa](/fiskeskole/fiskerejser/fiskerejser-guide), og bliv klogere på havfiskeri i vores [guide til havfiskeri](/fiskeskole/havfiskeri/havfiskeri-guide).

Reglerne i denne artikel er gældende pr. december 2026. Tjek altid de nyeste regler hos Tolletaten og Fiskeridirektoratet, før du rejser.

## Ofte stillede spørgsmål

### Hvor meget fisk må jeg tage med hjem fra Norge?

I 2026 må du tage højst 15 kg fisk eller fiskeprodukter med ud af Norge pr. person over 12 år, højst to gange om året. Fra 1. januar 2027 bliver kvoten sat ned til 10 kg.

### Skal jeg have fiskekort til at fiske i Norge?

Nej, ikke i havet. Fiskeri i saltvand er gratis, men som turist må du kun bruge håndredskaber som stang, pilk og håndline. I søer og elve skal du købe fiskekort, og til laks skal du også betale den statslige fiskeafgift.

### Må jeg tage fisk med hjem, hvis jeg bor i en privat hytte?

Kun fisk fanget i regi af en registreret turistfiskevirksomhed kan tages med under kvoten. Bor du i en hytte, der ikke er registreret, kan du ikke regne med at tage saltvandsfisk med hjem. Spørg udlejeren, før du bestiller.

### Tæller børn med i eksportkvoten?

Nej. Kvoten gælder kun personer over 12 år. Yngre børn har ikke deres egen kvote.$md$,
   array['norge','eksportkvote','regler','havfiskeri']::text[], 'begynder', false, 'published', null,
   'Fiskeri i Norge 2026: Nye regler og eksportkvote', 'Nye regler for turistfiskeri i Norge: 15 kg fisk i 2026, 10 kg fra 2027, 12-årsgrænse og krav om registreret fiskecamp. Det skal du vide.', 'fiskeri i norge', 'Torsk og sej på et rensebord ved en norsk fiskecamp med både i baggrunden',
   (select id from public.profiles where username = 'mickogilvie'))
on conflict (slug) do update set
  category = excluded.category, title = excluded.title, teaser = excluded.teaser, body = excluded.body,
  tags = excluded.tags, level = excluded.level, is_pillar = excluded.is_pillar,
  seo_title = excluded.seo_title, seo_description = excluded.seo_description,
  focus_keyword = excluded.focus_keyword, cover_alt = coalesce(public.articles.cover_alt, excluded.cover_alt);

insert into public.articles
  (slug, category, title, teaser, body, tags, level, is_pillar, status, published_at, seo_title, seo_description, focus_keyword, cover_alt, author_id)
values
  ('geddefiskeri-i-sverige', 'fiskerejser', 'Geddefiskeri i Sverige – de bedste områder og fiskekort', 'Sverige har noget af Europas bedste geddefiskeri lige over Øresund. Her er de bedste områder, hvornår du skal tage af sted, og reglerne for fiskekort og fangst.',
   $md$Geddefiskeri i Sverige er noget af det bedste i verden, og det ligger lige over Øresund. Tusindvis af søer, en lang kyst med skærgårde og masser af vand, hvor gedderne har plads til at blive store. For danske geddefiskere er Sverige det oplagte første rejsemål.

Her får du overblikket over de bedste områder, hvornår du skal tage af sted, og hvordan reglerne for fiskekort og fangst hænger sammen.

> [!fakta]
> **Kort fortalt**
> - Du må fiske gratis med stang langs hele kysten og i de fem store søer.
> - I alle andre søer og vandløb skal du købe fiskekort.
> - På østkysten må du kun beholde gedder mellem 40 og 75 cm.
> - Forår og efterår er de bedste sæsoner.

## Gratis fiskeri langs kysten og i de store søer

I Sverige har alle ret til at fiske gratis med håndredskaber langs kysten og i de fem store søer: **Vänern, Vättern, Mälaren, Hjälmaren og Storsjön** i Jämtland. Håndredskaber betyder blandt andet spinnestang, metestang og pilk.

Det giver dig adgang til nogle af de bedste geddevande i Europa uden at købe et fiskekort. Vær dog opmærksom på, at det frie fiskeri ikke gælder alle steder. I nogle naturreservater og fredningsområder er fiskeri forbudt eller begrænset, og det står på skilte og i lokale regler.

## Fiskekort til søer og åer

Alle andre søer, åer og vandløb er privat vand, hvor ejeren har fiskeretten. Her skal du købe et fiskekort. De fleste vande styres af et fiskevårdsområde (FVO), som sælger kort for en dag, en uge eller et år.

Mange svenske fiskekort kan købes online eller i en app, så du kan have kortet på telefonen. Ellers sælges de på campingpladser, tankstationer og i de lokale butikker. Kortet fortæller også, hvilke regler der gælder i netop det vand.

> [!tip]
> Bor du i et sommerhus ved en sø, så spørg udlejeren om fiskeret. Nogle gange følger fiskeret med huset, og nogle gange er der en båd til rådighed.

## Regler for gedder på østkysten

På den svenske østkyst er reglerne for gedder strammere end i Danmark. Langs hele Østersøkysten syd for Västerbotten gælder:

- Du må kun beholde gedder, der er **mellem 40 og 75 cm**. Mindre og større gedder skal genudsættes.
- Du må beholde **højst tre gedder og sandarter tilsammen** pr. dag ved fiskeri med håndredskaber.

Reglerne skal beskytte de store hunner, som lægger flest æg. I efteråret 2026 har de svenske myndigheder foreslået at stramme reglerne yderligere, så man kun må tage én gedde og én sandart pr. dag. Forslaget er ikke vedtaget endnu, så tjek de gældende regler før turen.

Om foråret er mange kystområder fredet, mens gedderne gyder. Fredningerne er forskellige fra område til område, så find reglerne for det sted, du skal fiske.

## De bedste områder til geddefiskeri i Sverige

### Skærgården ved Västervik

Kysten ved Västervik i Småland er kendt som et af de bedste steder i Sverige til kystfiskeri. Her er gedder i verdensklasse, og der er også havørred og aborre. Skærgården har tusindvis af øer, vige og lavvandede bugter, hvor gedderne jager.

### Blekinge og Karlskrona

Blekinges skærgård er lettere at nå fra Danmark og har mange fiskecamps og guider. De lave, lune bugter om foråret og de dybere kanter om efteråret giver godt geddefiskeri det meste af året.

### Stockholms skærgård

Stockholms skærgård er enorm og byder på alt fra lavt vand med siv til dybe sunde. Her fisker de lokale også midt inde i byen.

### Vänern

Vänern er Sveriges største sø og en af Europas største. Her er der store gedder, og søen er også kendt for trolling efter laks og store ørreder. Søen er så stor, at du skal tage vejret alvorligt og have en ordentlig båd.

### Søerne i Småland

Småland har et utal af søer, hvor du kan fiske gedder fra båd eller bred. Mange af dem er mindre befiskede end kysten, og en enkelt sø kan give en hel ferie med godt fiskeri.

## Hvornår skal du tage af sted?

- **Forår:** Når isen går, søger gedderne ind på lavt vand for at gyde. Fiskeriet kan være fantastisk, men mange steder er der fredning i gydetiden. Tjek reglerne.
- **Sommer:** Gedderne trækker ud på dybere vand. Fiskeriet er sværere, men tidlig morgen og sen aften kan give gode fisk.
- **Efterår:** For mange den bedste tid. Vandet køler af, gedderne æder for at bygge reserver op til vinteren, og de store fisk er aktive.
- **Vinter:** Isfiskeri i de nordlige og midterste dele af Sverige, når isen er sikker.

## Grej og teknik

Det grej, du bruger hjemme, fungerer også i Sverige. På åbent vand og langs kanterne er [gummifisk til gedde](/fiskeskole/geddefiskeri/gummifisk-til-gedde) et sikkert valg, og en [jerkbait](/fiskeskole/geddefiskeri/jerkbait-til-gedde) er perfekt over lavt vand og ved sivkanter. Brug altid et forfang, der kan holde til geddens tænder.

> [!tip]
> Tag et langt målebånd og et stort fangstnet med. Med 75 cm som maksimum på østkysten skal du kunne måle og genudsætte en stor gedde hurtigt og skånsomt.

## Mere om fiskerejser og gedder

Læs vores [guide til fiskerejser i Europa](/fiskeskole/fiskerejser/fiskerejser-guide), og bliv bedre til gedderne med vores [guide til geddefiskeri](/fiskeskole/geddefiskeri/geddefiskeri-guide).

Reglerne i denne artikel er gældende pr. december 2026. Tjek altid de nyeste regler hos Havs- och vattenmyndigheten og den lokale länsstyrelse, før du rejser.

## Ofte stillede spørgsmål

### Skal jeg have fiskekort til geddefiskeri i Sverige?

Ikke langs kysten og i de fem store søer Vänern, Vättern, Mälaren, Hjälmaren og Storsjön. Her må du fiske gratis med håndredskaber som spinnestang. I alle andre søer og vandløb skal du købe et fiskekort.

### Hvor mange gedder må jeg tage med?

På Østersøkysten syd for Västerbotten må du højst beholde tre gedder og sandarter tilsammen pr. dag, og kun gedder mellem 40 og 75 cm. I søerne står reglerne på fiskekortet.

### Hvornår er den bedste tid til geddefiskeri i Sverige?

Efteråret er for mange den bedste tid, fordi gedderne æder kraftigt og de store fisk er aktive. Foråret kan også være fantastisk, men mange kystområder er fredet i gydetiden.

### Hvor er det bedste geddefiskeri i Sverige?

Skærgården ved Västervik, Blekinge, Stockholms skærgård og Vänern er blandt de mest kendte områder. Søerne i Småland giver også godt fiskeri med færre lystfiskere.$md$,
   array['sverige','gedde','fiskekort','fiskerejse']::text[], 'begynder', false, 'published', null,
   'Geddefiskeri i Sverige: Bedste områder og fiskekort', 'Guide til geddefiskeri i Sverige: gratis fiskeri langs kysten, fiskekort, regler for gedder på østkysten og de bedste områder.', 'geddefiskeri i sverige', 'Lystfisker holder en stor gedde over vandet i en svensk skærgård',
   (select id from public.profiles where username = 'mickogilvie'))
on conflict (slug) do update set
  category = excluded.category, title = excluded.title, teaser = excluded.teaser, body = excluded.body,
  tags = excluded.tags, level = excluded.level, is_pillar = excluded.is_pillar,
  seo_title = excluded.seo_title, seo_description = excluded.seo_description,
  focus_keyword = excluded.focus_keyword, cover_alt = coalesce(public.articles.cover_alt, excluded.cover_alt);

insert into public.articles
  (slug, category, title, teaser, body, tags, level, is_pillar, status, published_at, seo_title, seo_description, focus_keyword, cover_alt, author_id)
values
  ('gedder-paa-rugen', 'fiskerejser', 'Gedder på Rügen – guide til boddenfiskeri og de nye regler', 'Gedder på Rügen er kendt i hele Europa. Her er de nye regler, fiskebevis og kystfiskekort, og hvornår du skal tage af sted.',
   $md$Gedder på Rügen er kendt af geddefiskere i hele Europa. Det er lave, brakke kystvande mellem øen og fastlandet, hvor gedderne vokser hurtigt og bliver store. Og turen fra Danmark er kort: Færgen fra Gedser til Rostock, og så er du der på et par timer.

Men reglerne er blevet strammere, og du skal have styr på papirerne, før du sætter båden i vandet. Her er det, du skal vide.

> [!fakta]
> **Regler for gedder i kystvandene**
> - Mindstemål: 60 cm.
> - Højst én gedde pr. dag.
> - Fredet fra 1. marts til 30. april.
> - Du skal have både et fiskebevis og et kystfiskekort.

## Hvad er en bodden?

En bodden er en lavvandet bugt eller lagune, der er næsten lukket af fra Østersøen. Vandet er brakt, altså en blanding af salt og fersk vand, og det er fyldt med føde. I boddenerne omkring Rügen kan gedderne blive over 1,20 meter lange, og det er grunden til, at området er blevet et af de mest populære rejsemål for geddefiskere.

Nogle af de mest kendte områder er:

- **Großer og Kleiner Jasmunder Bodden** inde på selve øen
- **Kubitzer Bodden** og **Strelasund** mellem Rügen og fastlandet
- **Greifswalder Bodden** syd for øen
- **Wieker Bodden** på den nordvestlige del af øen

## Fiskebevis og kystfiskekort

I Tyskland skal du have et fiskebevis (Fischereischein) for at fiske. Det danske fisketegn gælder ikke. Som turist i Mecklenburg-Vorpommern kan du købe et **turistfiskebevis** (Touristenfischereischein), som er tidsbegrænset og ikke kræver en prøve.

Fiskebeviset alene er ikke nok. For at fiske i kystvandene, som omfatter boddenerne, haffene og Østersøen, skal du også have en **Angelerlaubnis für Küstengewässer**. Den fås som dags-, uge- eller årskort.

Begge dele kan købes online hos delstaten, før du tager af sted, så du kan have dem med på telefonen.

> [!tip]
> Køb turistfiskebeviset og kystfiskekortet hjemmefra. Så slipper du for at lede efter et salgssted den første morgen.

## De nye regler for gedder på Rügen

Fangsterne af gedder i boddenerne er faldet de seneste år, og fiskene er blevet mindre. Forskere fra det tyske institut IGB har undersøgt bestanden, og på baggrund af det har delstaten strammet reglerne. Over 50.000 lystfiskere fisker efter boddengedder hvert år, så presset på bestanden er stort.

Reglerne for gedder i kystvandene er nu:

- **Mindstemål 60 cm.** Gedder under 60 cm skal genudsættes.
- **Højst én gedde pr. dag** pr. lystfisker.
- **Fredningstid fra 1. marts til 30. april**, mens gedderne gyder.

Nogle områder er desuden vinterkvarter for gedderne og har særlige regler med stærkt begrænset fiskeri om vinteren. Det gælder blandt andet Udarser Wiek, Koselower See og Neuendorfer Wiek. Spørg din guide eller udlejeren af båden, hvor du må fiske.

### Andre arter

Der er også nye regler for andre arter i kystvandene:

- **Aborre:** Mindstemål 20 cm og højst 15 aborrer pr. dag.
- **Havørred:** Mindstemål 48 cm.
- **Sandart:** Mindstemål 45 cm, i nogle områder 40 cm.
- **Torsk:** I 2026 må lystfiskere ikke fange torsk i EU's havområder.

## Hvornår skal du tage af sted?

Efteråret er højsæson. Fra oktober og frem til jul samler gedderne sig, æder kraftigt og er i topform. Det er også tiden, hvor de store fisk er mest aktive. Mange guider er booket op i god tid til efterårssæsonen.

Januar og februar kan også give godt fiskeri, men vejret er koldt og ustabilt. Fra marts til og med april er gedderne fredet, så planlæg ikke en geddetur i den periode.

Om sommeren bliver vandet varmt, og gedderne er sværere at finde. Til gengæld er aborrefiskeriet godt.

## Grej og teknik

Boddenerne er lave, ofte kun to til fire meter dybe, så det handler om at fiske de rigtige kanter, siv og grødefelter. Store [gummifisk til gedde](/fiskeskole/geddefiskeri/gummifisk-til-gedde) er det mest brugte agn, og en [jerkbait](/fiskeskole/geddefiskeri/jerkbait-til-gedde) fungerer godt over lavt vand. Fluefiskeri efter gedder er også populært i boddenerne.

Brug altid et kraftigt forfang, og hav et stort fangstnet og en lang krogløser med. Med mindstemål på 60 cm og kun én gedde pr. dag bliver de fleste fisk genudsat, så de skal behandles skånsomt.

> [!tip]
> Første gang er en guide pengene værd. Boddenerne er store, og en guide ved, hvor fisken står på den årstid, hvor du kommer. Guiden kender også reglerne for de fredede områder.

## Mere om fiskerejser og gedder

Læs vores [guide til fiskerejser i Europa](/fiskeskole/fiskerejser/fiskerejser-guide), og bliv bedre til gedderne med vores [guide til geddefiskeri](/fiskeskole/geddefiskeri/geddefiskeri-guide).

Reglerne i denne artikel er gældende pr. december 2026. Tjek altid de nyeste regler hos LALLF Mecklenburg-Vorpommern, før du rejser.

## Ofte stillede spørgsmål

### Hvad skal jeg bruge for at fiske gedder på Rügen?

Du skal have et tysk fiskebevis. Som turist kan du købe et tidsbegrænset turistfiskebevis uden prøve. Derudover skal du have et kystfiskekort (Angelerlaubnis für Küstengewässer) for at fiske i boddenerne.

### Hvor mange gedder må jeg tage med?

Du må højst tage én gedde med pr. dag, og den skal være mindst 60 cm. Gedderne er fredet fra 1. marts til 30. april.

### Hvornår er det bedste tidspunkt at fiske gedder på Rügen?

Efteråret fra oktober til jul er højsæson. Gedderne æder kraftigt og er i topform, og de store fisk er aktive.

### Hvor lang tid tager det at køre til Rügen?

Med færgen fra Gedser til Rostock og derefter bil er du på Rügen på få timer. Det gør Rügen til et af de nemmeste udenlandske geddemål for danskere.$md$,
   array['rügen','tyskland','gedde','bodden']::text[], 'oevet', false, 'published', null,
   'Gedder på Rügen: Guide til boddenfiskeri og nye regler', 'Gedder på Rügen: guide til boddenfiskeri med mindstemål 60 cm, én gedde pr. dag, fredning marts-april, turistfiskebevis og kystfiskekort.', 'gedder på rügen', 'Geddefiskere i båd på en lavvandet bodden ved Rügen med siv langs kysten',
   (select id from public.profiles where username = 'mickogilvie'))
on conflict (slug) do update set
  category = excluded.category, title = excluded.title, teaser = excluded.teaser, body = excluded.body,
  tags = excluded.tags, level = excluded.level, is_pillar = excluded.is_pillar,
  seo_title = excluded.seo_title, seo_description = excluded.seo_description,
  focus_keyword = excluded.focus_keyword, cover_alt = coalesce(public.articles.cover_alt, excluded.cover_alt);

insert into public.articles
  (slug, category, title, teaser, body, tags, level, is_pillar, status, published_at, seo_title, seo_description, focus_keyword, cover_alt, author_id)
values
  ('mallefiskeri-i-ebro', 'fiskerejser', 'Mallefiskeri i Ebro for begyndere', 'Ebro i Spanien er stedet for maller på over to meter. Her er guiden til din første tur med licens, regler, sæson og grej.',
   $md$Har du drømt om at kroge en fisk på over to meter, er mallefiskeri i Ebro i Spanien stedet. Ebro er en af Europas mest kendte floder for maller, og hvert år rejser tusindvis af lystfiskere fra hele kontinentet til det lille område omkring byerne Mequinenza og Caspe for at prøve kræfter med dem.

Her får du en guide til din første tur, med det vigtigste om licens, regler, sæson og grej.

> [!fakta]
> **Kort fortalt**
> - De bedste steder er reservoirerne ved Mequinenza, Riba-Roja og Caspe.
> - Du skal have en spansk fiskelicens, som kan købes online.
> - Det er forbudt at bruge levende eller døde fisk som agn i Aragonien.
> - Reglerne for genudsætning af maller er under forandring. Tjek dem før turen.

## Hvorfor Ebro?

Ebro er den næstlængste flod på Den Iberiske Halvø. I de store reservoirer bag dæmningerne ved Mequinenza og Riba-Roja er vandet varmt og fyldt med føde, og mallerne vokser sig enorme. Fangster over to meter er ikke sjældne, og der er landet maller på langt over 2,30 meter.

Det er ikke kun maller. Ebro har også store karper, sandart, aborre og black bass, så der er fiskeri til hele holdet.

## Hvor skal du fiske?

- **Mequinenza:** Byen ligger, hvor floderne Segre og Cinca møder Ebro. Her er mange fiskecamps, guider og bådudlejning, og det er udgangspunktet for de fleste udenlandske lystfiskere.
- **Riba-Roja:** Reservoiret nedstrøms Mequinenza, med dybt vand og mange store maller.
- **Caspe og Mar de Aragón:** Det store reservoir opstrøms, kendt for både maller og karper.

Du kan fiske fra bredden mange steder, men en båd giver dig adgang til langt mere vand. De fleste første gangs gæster tager en guide, der stiller med båd og grej.

## Licens og tilladelser

For at fiske i Aragonien skal du have regionens fiskelicens. Den kan købes online hos INAGA, og som udlænding skal du bruge dit pas. På strækningen mellem dæmningerne ved Mequinenza og Flix gælder både den aragonske og den catalanske licens, fordi floden her løber mellem de to regioner.

Fisker du fra båd, kan der være krav om ekstra tilladelser og om at båden er rengjort. Ebro har problemer med zebramuslingen, og derfor er der strenge regler for at flytte både og grej mellem vande. Spørg din guide eller campen, hvad der gælder.

> [!tip]
> Bor du hos en fiskecamp, kan de ofte hjælpe med licens og bådtilladelse. Spørg, når du booker.

## Regler for agn og fangst

- Det er **forbudt at bruge levende eller døde fisk som agn** i Aragonien. Det mest brugte agn til maller er derfor pellets, blæksprutte, igler og kunstagn.
- Det er forbudt at sælge fisk, du har fanget.
- Fisk, du slår ihjel, skal opbevares hele og må ikke fileteres, før du forlader fiskepladsen.

### Genudsætning af maller

Mallen er ikke hjemmehørende i Spanien. Den blev sat ud i Ebro i 1970'erne og regnes i dag som en invasiv art. Det har givet en lang strid om, hvorvidt lystfiskere må genudsætte mallerne.

Aragoniens regler for 2026 tillader frivillig genudsætning af maller i hovedløbet af Ebro og i reservoirerne ved Mequinenza og Riba-Roja. Men en dom fra Spaniens højesteret pålægger lystfiskere at aflive invasive arter, og regionen har i 2026 arbejdet på at ændre reglerne efter dommen. Det kan betyde, at reglerne er anderledes, når du kommer.

> [!advarsel]
> Tjek altid de gældende regler for genudsætning af maller hos Aragoniens regering eller hos din guide, før du tager af sted. Reglerne kan ændre sig fra sæson til sæson.

## Hvornår skal du tage af sted?

Mallerne kan fanges hele året, men nogle perioder er bedre end andre:

- **Forår (marts til maj):** Vandet bliver varmere, og mallerne bliver aktive. God tid til store fisk.
- **Sommer:** Meget varmt, ofte over 35 grader. Fisk tidligt og sent, og hold dig i skyggen midt på dagen.
- **Efterår (september til november):** For mange den bedste tid. Solen er ikke så hård, og der er stadig meget liv i floden.
- **Vinter:** Roligere fiskeri, men mallerne kan stadig fanges, og der er færre mennesker.

## Grej til mallefiskeri i Ebro

En malle på over to meter er en af de stærkeste fisk, du kan kroge i ferskvand. Grejet skal kunne holde til det.

- **Stang:** En kraftig mallestang med kastevægt på 200 gram eller mere.
- **Hjul:** Et stort fastspolehjul eller multihjul med en stærk bremse.
- **Line:** Kraftig fletline, gerne 0,50 mm eller mere, og et forfang i stærk monofil eller fletline.
- **Kroge:** Store, stærke enkeltkroge eller trekroge, tilpasset agnet.
- **Til fisken:** Handsker til at lande mallen med, en stor måtte at lægge den på, og en tang til at fjerne krogen.

Mange guider stiller med alt grej, så du kun skal have tøj og solcreme med.

## Sådan kommer du derned

Den nemmeste vej er at flyve til Barcelona eller Reus og leje en bil. Derfra er der et par timers kørsel til Mequinenza. Nogle kører hele vejen fra Danmark med egen båd og grej, men det er en lang tur.

## Mere om fiskerejser

Læs vores [guide til fiskerejser i Europa](/fiskeskole/fiskerejser/fiskerejser-guide) for flere rejsemål og gode råd til planlægningen.

Reglerne i denne artikel er gældende pr. december 2026. Tjek altid de nyeste regler hos Aragoniens regering og din guide, før du rejser.

## Ofte stillede spørgsmål

### Hvad koster en fiskelicens til Ebro?

Du køber Aragoniens fiskelicens online hos INAGA. Prisen er lav sammenlignet med resten af turen. Fisker du fra båd, kan der være ekstra tilladelser, som din guide eller campen kan hjælpe med.

### Må jeg genudsætte maller i Ebro?

Reglerne for 2026 tillader frivillig genudsætning i hovedløbet og i reservoirerne ved Mequinenza og Riba-Roja, men regionen arbejder på at ændre reglerne efter en dom fra Spaniens højesteret. Tjek de gældende regler før turen.

### Hvornår er den bedste tid til mallefiskeri i Ebro?

Foråret fra marts til maj og efteråret fra september til november er de bedste perioder. Om sommeren er det meget varmt, og fiskeriet er bedst tidligt og sent på dagen.

### Hvor stor bliver en malle i Ebro?

Fangster over to meter er ikke sjældne, og der er landet maller på langt over 2,30 meter.$md$,
   array['ebro','spanien','malle','fiskerejse']::text[], 'begynder', false, 'published', '2027-01-12T06:00:00Z'::timestamptz,
   'Mallefiskeri i Ebro: Guide til begyndere', 'Mallefiskeri i Ebro for begyndere: Mequinenza og Riba-Roja, fiskelicens, regler for agn og genudsætning, sæson og grej til turen.', 'mallefiskeri i ebro', 'Lystfisker med en stor malle ved bredden af floden Ebro i Spanien',
   (select id from public.profiles where username = 'mickogilvie'))
on conflict (slug) do update set
  category = excluded.category, title = excluded.title, teaser = excluded.teaser, body = excluded.body,
  tags = excluded.tags, level = excluded.level, is_pillar = excluded.is_pillar,
  seo_title = excluded.seo_title, seo_description = excluded.seo_description,
  focus_keyword = excluded.focus_keyword, cover_alt = coalesce(public.articles.cover_alt, excluded.cover_alt);

insert into public.articles
  (slug, category, title, teaser, body, tags, level, is_pillar, status, published_at, seo_title, seo_description, focus_keyword, cover_alt, author_id)
values
  ('laksefiskeri-i-island', 'fiskerejser', 'Laksefiskeri i Island – hvad koster det?', 'Laksefiskeri på Island er en drøm for mange, men hvad koster det? Her er priser, sæson, regler for desinficering af grej og gode råd til booking.',
   $md$Laksefiskeri i Island står højt på ønskelisten hos mange fluefiskere. Klare elve, vild natur, lyse nætter og laks, der kommer frisk ind fra havet. Men det er også et af de dyreste fiskerejsemål i verden, og der er en del at vide, før du bestiller.

Her får du overblikket over priser, sæson, regler og det, du skal huske med grejet.

> [!fakta]
> **Kort fortalt**
> - En dag på en lakseelv koster fra ca. 350 til 2.000 euro pr. person.
> - Laksesæsonen går fra juni til september, på enkelte elve ind i oktober.
> - Brugt fiskegrej og waders skal desinficeres, før du må fiske med dem.
> - Book i god tid. De bedste uger bliver udsolgt tidligt.

## Hvad koster laksefiskeri i Island?

Prisen er det første, de fleste spørger om, og svaret er: Det kommer an på elven. En dag på en islandsk lakseelv koster fra omkring 350 euro og op til 2.000 euro pr. person. De mest kendte elve i højsæsonen sælges ofte i pakker på flere dage med lodge, mad og guide, og her kan en uge løbe op i et beløb, der svarer til en brugt bil.

Grunden til de høje priser er, at fiskeretten på Island ejes af lodsejerne langs elven. Fiskeriet sælges i stænger (rods) på bestemte strækninger, og der er kun plads til få lystfiskere ad gangen. Det giver ro ved vandet og godt fiskeri, men det koster.

Der er også billigere muligheder:

- **Mindre elve uden fuld service,** hvor du selv står for mad og guide.
- **Tidlig og sen sæson,** som er billigere end højsæsonen i juli.
- **Ørred og fjeldørred i søerne,** hvor et fiskekort kan dække mange søer for en lav pris. Det giver godt fiskeri til en brøkdel af prisen for laks.

> [!tip]
> Rejs sammen med en ven, og del en stang. Mange elve sælger fiskeriet pr. stang, og to kan ofte dele en stang og skiftes til at fiske.

## Hvornår er sæsonen?

Laksesæsonen åbner i starten af juni, hvor de første store laks går op i elvene. De fleste elve lukker i september, og enkelte holder åbent ind i oktober.

- **Juni:** De første og ofte største laks. Færre fisk, men chancen for en stor laks, der har været to vintre i havet.
- **Juli:** Højsæson med flest fisk og de højeste priser.
- **August:** Stadig godt fiskeri og ofte lidt billigere.
- **September:** Sæsonen slutter. Fiskene er farvede, men der kan stadig være godt fiskeri.

Havørredfiskeriet starter allerede i april, og ørred og fjeldørred kan fiskes det meste af sommeren.

## Et stærkt år for laksen

Mens laksebestandene i Skotland, Irland og Norge er under hårdt pres, havde Island en stærk sæson i 2026. Mange elve fangede omkring 40 procent mere end året før. Nogle af de mest kendte elve, som Rangá-elvene i det sydlige Island, får også hjælp af udsætning af smolt, og det giver stabile fangster år efter år.

## Desinficer dit grej

Island har næsten ingen fiskesygdomme i sine elve, og det vil de beholde. Derfor er der strenge regler for fiskegrej, der har været brugt i udlandet.

- **Brugt grej skal desinficeres,** før du må fiske med det. Det gælder stænger, hjul, kroge, fluer, waders, støvler og net.
- **Du kan få det gjort hjemmefra** hos en dyrlæge, der udsteder en desinfektionsattest. Attesten skal vises, før du må fiske.
- **Eller i Island:** Der er en desinfektionsservice i lufthavnen i Keflavík, og nogle elve og foreninger kan også gøre det. Det er for egen regning.
- **Nyt, ubrugt grej** er undtaget.

> [!advarsel]
> Har du ikke en attest, bliver dit brugte grej desinficeret ved ankomsten for egen regning. Planlæg det, så du ikke mister fisketid.

## Grej og teknik

Mange islandske lakseelve er forbeholdt fluefiskeri, så tjek reglerne for den elv, du skal fiske. Typisk fiskes der med:

- **Enhånds- eller tohåndsstang** i klasse 7 til 9, afhængigt af elvens størrelse.
- **Flydeline og intermediate,** da vandet ofte er lavt og klart om sommeren.
- **Små fluer og tubefluer,** og ofte en hitch-flue, der skøjter i overfladen. Den teknik er meget brugt på Island.

Vinden er en stor faktor på Island. Øv dig i at kaste i blæst, før du tager af sted. Det gør en stor forskel for, hvor meget du får ud af dagene ved elven.

Er du ny til fluefiskeri, så læs vores guide til [valg af fluestang](/fiskeskole/fluefiskeri/valg-af-fluestang).

## Sådan booker du

Fiskeriet på de bedste elve bookes ofte et år eller mere frem i tiden, og de bedste uger går til faste gæster. Brug en rejsearrangør eller en islandsk formidler, der kender elvene, især første gang. De kan også hjælpe med at finde ledige dage og afbud.

## Mere om fiskerejser

Læs vores [guide til fiskerejser i Europa](/fiskeskole/fiskerejser/fiskerejser-guide) for flere rejsemål og gode råd til planlægningen.

Reglerne i denne artikel er gældende pr. december 2026. Tjek altid de nyeste regler hos de islandske myndigheder (MAST), før du rejser.

## Ofte stillede spørgsmål

### Hvad koster en dag med laksefiskeri i Island?

En dag på en islandsk lakseelv koster fra omkring 350 euro og op til 2.000 euro pr. person, afhængigt af elven og tidspunktet i sæsonen. De bedste elve sælges ofte i pakker med lodge og guide.

### Hvornår er sæsonen for laksefiskeri i Island?

Sæsonen åbner i starten af juni og slutter for de fleste elve i september. Enkelte elve holder åbent ind i oktober. Juli er højsæson.

### Skal mit fiskegrej desinficeres?

Ja. Brugt fiskegrej og waders skal desinficeres, før du må fiske med det på Island. Det kan gøres hos en dyrlæge hjemmefra, som udsteder en attest, eller ved ankomsten i Keflavík for egen regning. Nyt, ubrugt grej er undtaget.

### Må jeg fiske med spinner i Island?

Mange lakseelve er forbeholdt fluefiskeri. Reglerne er forskellige fra elv til elv, så tjek reglerne for den elv, du skal fiske.$md$,
   array['island','laks','fluefiskeri','fiskerejse']::text[], 'oevet', false, 'published', '2027-01-15T06:00:00Z'::timestamptz,
   'Laksefiskeri i Island: Priser, sæson og regler', 'Hvad koster laksefiskeri på Island? Priser pr. dag, sæsonen fra juni til september, krav om desinficeret grej og råd om booking.', 'laksefiskeri i island', 'Fluefisker kaster med tohåndsstang i en klar islandsk lakseelv',
   (select id from public.profiles where username = 'mickogilvie'))
on conflict (slug) do update set
  category = excluded.category, title = excluded.title, teaser = excluded.teaser, body = excluded.body,
  tags = excluded.tags, level = excluded.level, is_pillar = excluded.is_pillar,
  seo_title = excluded.seo_title, seo_description = excluded.seo_description,
  focus_keyword = excluded.focus_keyword, cover_alt = coalesce(public.articles.cover_alt, excluded.cover_alt);

insert into public.articles
  (slug, category, title, teaser, body, tags, level, is_pillar, status, published_at, seo_title, seo_description, focus_keyword, cover_alt, author_id)
values
  ('pakkeliste-til-fiskerejsen', 'fiskerejser', 'Pakkeliste til fiskerejsen', 'Glem ikke fangstnettet derhjemme. Her er vores pakkeliste til fiskerejsen med papirer, grej, tøj og udstyr til båden.',
   $md$Der er ikke noget værre end at stå ved vandet og opdage, at fangstnettet ligger derhjemme. På en fiskerejse kan du ikke bare køre hjem efter det, og i udlandet er det ikke sikkert, at der er en grejbutik i nærheden.

Her er vores pakkeliste til fiskerejsen. Brug den som tjekliste, og tilpas den efter, hvor du skal hen, og hvad du skal fiske efter.

> [!fakta]
> **De fem ting, du ikke må glemme**
> - Fiskekort og fiskebevis (gerne på telefonen)
> - Pas og rejseforsikring
> - Målebånd
> - Krogløser og tang
> - Flydevest, hvis du skal i båd

## Papirer og praktisk

- **Pas eller id-kort.** Tjek hvad der kræves i det land, du rejser til.
- **Fiskekort og fiskebevis.** Køb dem online hjemmefra, når det er muligt, og gem dem på telefonen. Skal du til Tyskland, skal du have et tysk fiskebevis, og skal du til Spanien, skal du have regionens licens.
- **Rejseforsikring.** Tjek at den dækker aktiviteter på vand, og at dit grej er dækket.
- **Det blå EU-sygesikringskort,** hvis du rejser i EU.
- **Eksportdokumentation,** hvis du skal tage fisk med hjem fra Norge. Den får du af fiskecampen.
- **Desinfektionsattest** til grejet, hvis du skal til Island.
- **Kopi af reglerne** for det område, du fisker i: mindstemål, fredningstider og fangstbegrænsninger.

## Pakkeliste til fiskerejsen: fiskegrej

- **Stænger i et stangrør.** Tag en ekstra stang med, hvis der er plads. En knækket stang skal ikke ødelægge turen.
- **Hjul med ekstra spoler,** så du hurtigt kan skifte line.
- **Line og forfang.** Mere end du tror, du får brug for, og forfang tilpasset arterne.
- **Agn og kunstagn.** Tag de favoritter med, du ved fanger, og køb resten på stedet efter de lokales råd.
- **Kroge, svirvler og lod** i en lille kasse.
- **Krogløser og tang.** En lang krogløser er et must til gedder og maller.
- **Fangstnet.** Stort nok til de fisk, du håber at fange.
- **Målebånd.** Mange lande har både mindstemål og maksimalmål.
- **Kniv og skærebræt** til at rense fisk.
- **Waders og vadestøvler,** hvis du skal vade. Læs vores [guide til waders](/fiskeskole/fiskegrej/waders-guide).

> [!tip]
> Lav en lille reparationspakke med tape, superlim, ekstra stangring og et lille værktøj. Den fylder intet og redder mange ture.

## Tøj

Vejret ved vandet er ofte koldere og vådere end inde i landet, især på havet og ved fjordene. Klæd dig på i lag:

- **Inderlag** af uld eller funktionsmateriale, der holder dig varm, også når det er fugtigt.
- **Mellemlag** af fleece eller uld.
- **Vind- og vandtæt yderlag.** Jakke og bukser, gerne regntøj beregnet til båd.
- **Hue, buff og handsker.** Også om sommeren på havet.
- **Ekstra sokker.** Tørre fødder gør hele forskellen.
- **Solbriller med polarisering.** De beskytter øjnene mod kroge og sol, og du kan se ned i vandet.
- **Solhat og solcreme.** Solen er stærk på vandet, også når det er køligt.

## I båden

- **Flydevest** til alle i båden. Den skal være på, ikke ligge i bunden af båden.
- **Vandtæt taske** til telefon, papirer og ekstra tøj.
- **Telefon i vandtæt etui** og en powerbank.
- **Kort over området** eller en app med søkort.
- **Ekkolod,** hvis båden ikke har et, og du er vant til at bruge et.

> [!advarsel]
> Tjek vejrudsigten hver morgen, og tag ikke ud, hvis det blæser op. Vejret ved fjordene og på de store søer skifter hurtigt, og bølgerne kan blive høje på kort tid.

## Til fangsten

- **Køletaske og køleelementer,** hvis du vil spise fisken.
- **Frysepose og tusch** til at mærke fileter med dato og art.
- **Kamera eller telefon** til billederne. Tag billedet, før du genudsætter fisken, og hold den over vandet.

## Når du flyver

- **Tjek flyselskabets regler** for stangrør, ekstra kufferter og vægt, inden du bestiller.
- **Pak knive, kroge og redskaber i den indcheckede bagage.** De må ikke med i håndbagagen.
- **Mærk stangrøret** med navn og telefonnummer.

## Del din tur

Når du kommer hjem, så del fangsterne på FiskoMan. Det hjælper andre lystfiskere med at finde gode steder, og du har et minde om turen.

## Mere om fiskerejser

Læs vores [guide til fiskerejser i Europa](/fiskeskole/fiskerejser/fiskerejser-guide) for rejsemål og gode råd til planlægningen, og find det rigtige grej i vores [guide til fiskegrej](/fiskeskole/fiskegrej/fiskegrej-guide).

## Ofte stillede spørgsmål

### Hvad må jeg ikke glemme på fiskerejsen?

Fiskekort og fiskebevis, pas, rejseforsikring, målebånd, krogløser og flydevest, hvis du skal i båd. Det er de ting, der er sværest at skaffe på stedet.

### Må jeg have fiskegrej med i flyet?

Ja, men knive, kroge og redskaber skal i den indcheckede bagage. Tjek flyselskabets regler for stangrør og ekstra bagage, før du bestiller.

### Hvilket tøj skal jeg have med på fisketur?

Klæd dig på i lag med uld inderst, fleece i midten og et vind- og vandtæt yderlag. Husk hue, handsker og ekstra sokker, også om sommeren på havet.$md$,
   array['pakkeliste','fiskerejse','grej']::text[], 'begynder', false, 'published', '2027-01-19T06:00:00Z'::timestamptz,
   'Pakkeliste til fiskerejsen: Det skal du huske', 'Pakkeliste til fiskerejsen: fiskekort og papirer, fiskegrej, tøj i lag, sikkerhed i båden og gode råd, når du flyver med grejet.', 'pakkeliste til fiskerejsen', 'Fiskegrej pakket klar til rejsen med stangrør, hjul, flydevest og regntøj',
   (select id from public.profiles where username = 'mickogilvie'))
on conflict (slug) do update set
  category = excluded.category, title = excluded.title, teaser = excluded.teaser, body = excluded.body,
  tags = excluded.tags, level = excluded.level, is_pillar = excluded.is_pillar,
  seo_title = excluded.seo_title, seo_description = excluded.seo_description,
  focus_keyword = excluded.focus_keyword, cover_alt = coalesce(public.articles.cover_alt, excluded.cover_alt);

insert into public.articles
  (slug, category, title, teaser, body, tags, level, is_pillar, status, published_at, seo_title, seo_description, focus_keyword, cover_alt, author_id)
values
  ('havfiskeri-i-norge', 'fiskerejser', 'Havfiskeri i Norge – torsk, sej og hellefisk fra båd', 'Torsk, sej og hellefisk i dybt vand tæt på land. Her er guiden til havfiskeri i Norge: hvor, hvornår, hvordan, og regler du skal kende.',
   $md$Havfiskeri i Norge fra båd er for mange danske lystfiskere den ultimative fisketur. Dybt vand tæt på land, store stimer af torsk og sej, og chancen for en hellefisk, der kan veje mere end dig selv. Her får du en guide til, hvor du skal tage hen, hvornår, og hvordan du fisker.

> [!fakta]
> **Kort fortalt**
> - Du fisker gratis i havet, men kun med håndredskaber som stang og pilk.
> - Torsk, sej, lange, brosme, makrel og hellefisk er de typiske fangster.
> - Nordnorge har de største fisk. Syd- og Vestnorge er nemmere at nå.
> - Tjek eksportkvoten, hvis du vil tage fisk med hjem.

## Hvad kan du fange?

- **Torsk:** Den klassiske norske havfisk. Findes langs hele kysten, og i nord kan de blive meget store.
- **Sej:** Stærk og hurtig. Jager ofte i store stimer og giver en hård kamp på let grej.
- **Lange og brosme:** Står dybt over hård bund og vrag. Fiskes med bundrig eller tung pilk.
- **Makrel:** Om sommeren i store stimer tæt på land. Sjov fisk for børn og begyndere.
- **Hellefisk (kveite):** Drømmefisken for mange. Den kan blive over 100 kg, men bestanden er under pres, og der er strenge regler. Læs mere nedenfor.

## Hvor er det bedste havfiskeri i Norge?

### Syd- og Vestnorge

Kysten fra Kristiansand til Bergen og videre nordpå er nemmest at nå fra Danmark med færgen. Her er der mange fiskecamps med både, og fiskeriet er godt efter torsk, sej, lange og makrel. Fiskene er generelt mindre end i nord, men turen er kortere, og der er mere ly i fjordene.

### Midtnorge

Området omkring Trondheim, Hitra og Frøya er kendt for godt fiskeri efter sej, torsk og hellefisk. Det er en god mellemvej mellem rejsetid og fiskestørrelse.

### Nordnorge

Lofoten, Vesterålen, Senja og kysten omkring Tromsø har det mest legendariske havfiskeri i Europa. Her kan du fange torsk på over 20 kg, store sej og hellefisk. Til gengæld er rejsen lang, og vejret kan være barsk. Mange flyver til Bodø, Evenes eller Tromsø og lejer bil derfra.

## Hvornår skal du tage af sted?

- **Vinter og forår (januar til april):** Skreitiden i Nordnorge. Skrei er den store torsk, der vandrer fra Barentshavet til Lofoten for at gyde. Det er nu, de største torsk fanges. Husk, at hellefisken er fredet nord for 62. breddegrad i en stor del af denne periode.
- **Sommer (juni til august):** Lyse nætter og roligt vejr. Godt fiskeri efter sej, makrel og hellefisk, og den bedste tid til familieture.
- **Efterår (september og oktober):** Ofte godt fiskeri efter torsk og sej, men vejret bliver mere ustabilt.

## Sådan fisker du

### Pilk

Pilken er det klassiske norske agn. Lad den synke til bunden, træk den op med et ryk, og lad den falde igen. Torsken tager ofte, mens pilken falder. Brug en pilk, der er tung nok til at nå bunden trods strøm og drift. På dybt vand og i strøm skal der ofte 200 til 400 gram til.

### Gummifisk og jigs

Store gummifisk på jighoved fanger både torsk, sej og hellefisk. De er ofte bedre end pilk, når fisken er sky. Fisk dem tæt på bunden med rolige løft.

### Bundrig

Til lange og brosme på dybt vand er et bundrig med agn som sild eller makrel det mest effektive. Fisken står ofte tæt ved vrag og stenet bund, så regn med at miste noget grej.

> [!tip]
> Brug et ekkolod til at finde kanter, bjerge under vandet og stimer. De bedste pladser er ofte der, hvor bunden ændrer sig.

## Regler, du skal kende

Som turist må du kun fiske med håndredskaber: stang, pilk og håndline. Mindstemålene i Norge er ikke de samme som i Danmark, og de er forskellige nord og syd for 62. breddegrad. Tag et målebånd med i båden, og tjek de gældende regler hos Fiskeridirektoratet.

### Hellefisk

Hellefisken er en langsomt voksende art, og bestanden nord for 62. breddegrad er under hårdt pres. Den er fredet om vinteren og foråret, i 2026 frem til 20. april, og myndighederne har strammet reglerne for både erhvervs- og fritidsfiskeri. Mange lystfiskere vælger at genudsætte alle hellefisk, især de store hunner.

### At tage fisk med hjem

Fra 2026 må du højst tage 15 kg fisk med ud af Norge pr. person over 12 år, og fra 2027 kun 10 kg. Fisken skal være fanget via en registreret turistfiskevirksomhed. Læs hele gennemgangen i [Fiskeri i Norge – nye regler og eksportkvote](/fiskeskole/fiskerejser/fiskeri-i-norge-regler).

## Sikkerhed på havet

Vejret langs den norske kyst kan skifte på minutter, og vandet er koldt hele året. Følg disse råd:

1. Brug altid flydevest i båden.
2. Tjek vejrudsigten, før du tager ud, og hold øje med vinden hele dagen.
3. Fortæl campen eller nogen i land, hvor du sejler hen, og hvornår du er tilbage.
4. Sejl ikke længere ud, end båden og dit eget niveau kan klare.
5. Hav en telefon i vandtæt etui med, og kend nødnummeret 112.

> [!advarsel]
> Hvert år sker der ulykker med turister i små både ved den norske kyst. Tag ikke chancer med vejret. Fisken er der også i morgen.

## Mere om fiskerejser og havfiskeri

Læs vores [guide til fiskerejser i Europa](/fiskeskole/fiskerejser/fiskerejser-guide), find det rette grej i vores [guide til havfiskeri](/fiskeskole/havfiskeri/havfiskeri-guide), og husk [pakkelisten til fiskerejsen](/fiskeskole/fiskerejser/pakkeliste-til-fiskerejsen).

## Ofte stillede spørgsmål

### Skal jeg have fiskekort til havfiskeri i Norge?

Nej. Fiskeri i havet er gratis, men som turist må du kun bruge håndredskaber som stang, pilk og håndline.

### Hvor er det bedste havfiskeri i Norge?

Nordnorge med Lofoten, Vesterålen og Senja har de største fisk. Syd- og Vestnorge er nemmere at nå fra Danmark og har godt fiskeri efter torsk, sej, lange og makrel.

### Hvornår er skreitiden i Lofoten?

Skreitiden er fra januar til april, hvor den store torsk vandrer til Lofoten for at gyde. Det er her, de største torsk fanges.

### Må jeg fange hellefisk i Norge?

Ja, men hellefisken er fredet nord for 62. breddegrad om vinteren og foråret, i 2026 frem til 20. april. Mange lystfiskere vælger at genudsætte alle hellefisk, især de store hunner.$md$,
   array['norge','havfiskeri','torsk','hellefisk']::text[], 'begynder', false, 'published', '2027-01-22T06:00:00Z'::timestamptz,
   'Havfiskeri i Norge: Torsk, sej og hellefisk fra båd', 'Guide til havfiskeri i Norge fra båd: de bedste områder, skreitiden, pilk og gummifisk, regler for hellefisk og sikkerhed på havet.', 'havfiskeri i norge', 'Lystfisker holder en stor torsk i en båd ud for Lofoten',
   (select id from public.profiles where username = 'mickogilvie'))
on conflict (slug) do update set
  category = excluded.category, title = excluded.title, teaser = excluded.teaser, body = excluded.body,
  tags = excluded.tags, level = excluded.level, is_pillar = excluded.is_pillar,
  seo_title = excluded.seo_title, seo_description = excluded.seo_description,
  focus_keyword = excluded.focus_keyword, cover_alt = coalesce(public.articles.cover_alt, excluded.cover_alt);
