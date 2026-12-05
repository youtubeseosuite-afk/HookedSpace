-- supabase/045_vinter_og_fiskevejr_artikler.sql
-- NY FIL. 8 artikler: vinterfiskeri og artikler koblet til Fiskevejr. Planlagt til kl. 7 dansk tid:
--   7/12: Havørred om vinteren, Vinterfluer til havørred, Vintertøj til lystfiskeri
--   10/12: Put and take om vinteren
--   14/12: Vandstand og havørred, Strøm og fiskeri, Pålandsvind eller fralandsvind
--   17/12: Lufttryk og fiskeri
-- Artiklerne linker til hinanden, så de udgives i grupper (ingen links til artikler, der ikke er ude endnu).
-- Billeder (forside og billede i teksten) tilføjes bagefter i admin. Kør igen for at opdatere teksterne.
-- Kør hele filen i Supabase → SQL Editor.

insert into public.articles
  (slug, category, title, teaser, body, tags, level, is_pillar, status, published_at, seo_title, seo_description, focus_keyword, author_id)
values
  ('havoerred-om-vinteren', 'havoerredfiskeri', 'Havørred om vinteren – hvor og hvordan i koldt vand', 'Havørred om vinteren kræver tålmodighed. Her er pladserne, tidspunkterne og grejet, der virker, når vandet er koldt, og reglerne for farvede fisk.',
   $md$Havørred om vinteren er noget for de vedholdende. Vandet er koldt, dagene er korte, og fiskene står ikke de samme steder som om foråret. Til gengæld har du ofte kysten for dig selv, og de blanke fisk, du fanger i januar og februar, er nogle af årets flotteste.

Her er det, du skal vide for at fange havørred om vinteren: hvor fiskene står, hvornår du skal fiske, og hvilket grej der virker i koldt vand.

> [!fakta]
> **Kort om vinterfiskeriet**
> - Farvede havørreder er fredet i saltvand fra 16. november til 15. januar. Ved Bornholm gælder 16. september til 28. februar. Fanger du en farvet fisk, skal den genudsættes.
> - Mindstemålet for havørred er 40 cm.
> - Fisk langsomt og dybt, når vandet er under 4 grader.
> - Søg mod lunt vand: fjorde, nor og bugter med brakvand.

## Hvorfor er havørred om vinteren anderledes?

Havørreden er vekselvarm. Når vandet bliver koldt, går fiskens stofskifte ned, og den bruger mindre energi på at jage. Den bevæger sig langsommere og følger ikke et blink, der kører hurtigt forbi.

Samtidig trækker mange havørreder ind i fjordene og mod åerne om vinteren. Nogle er gydefisk på vej op eller ned ad åerne. Andre er de unge, blanke fisk, der overvintrer i det lidt mindre salte vand, hvor der er føde.

Det betyder to ting for dig: Du skal finde de steder, hvor fiskene samler sig, og du skal fiske roligere end resten af året.

## Hvor står havørreden om vinteren?

Om vinteren er det vigtigere end ellers at vælge den rigtige plads.

- **Inderst i fjorde og bugter.** Brakvand fryser ved en lavere temperatur end ferskvand og er ofte lidt lunere end åben kyst. Fiskene søger derhen.
- **Nor og lavvandede vige med mudderbund.** Mørk bund varmes hurtigere op af solen, og her kan du finde fisk, der jager småfisk og rejer på dage med sol.
- **Ved udløb fra varmeværker og rensningsanlæg.** Lidt varmere vand kan holde på både føde og fisk. Tjek altid, om der er fredningsbælte.
- **Dybere vand tæt på land.** På kolde dage står fiskene ofte ude ved kanten af det dybe vand og trækker først ind på det lave, når solen har varmet lidt.

Husk at der er fredningsbælter omkring de fleste å-udløb. Her må du ikke fiske, og om vinteren er bælterne ekstra vigtige, fordi gydefiskene trækker ind og ud. Du kan se bælterne på Fiskeristyrelsens kort.

## Hvornår skal du fiske?

Om sommeren er tusmørket bedst. Om vinteren er det ofte midt på dagen. Fra cirka klokken 10 til 15 er vandet lunest, og fiskene er mest aktive.

Kig efter dage, hvor:

- Det har været stabilt vejr i et par dage.
- Vinden er svag til jævn, så vandet ikke bliver grumset.
- Solen har skinnet på det lave vand nogle timer.

Kulde lige efter en storm er sjældent godt. Kraftig frost og is i kanten betyder, at vandet på det lave er meget koldt, og så står fiskene dybere.

Brug [Fiskevejr](/vejr) til at tjekke vind, vandtemperatur og vandstand på din kyst, før du kører.

## Grej og agn til havørred om vinteren

Du kan bruge dit almindelige kystgrej, men skru ned for tempoet.

### Blink og spinnere

Vælg et blink, der kan køres langsomt uden at gå i bunden. Lette, brede blink på 10 til 18 gram flagrer godt, selv ved lavt tempo. Kast, lad blinket synke et par sekunder, og spin roligt ind med små stop. Mange vinterfisk tager i stoppet. Læs mere i guiden til [blink til havørred](/fiskeskole/havoerredfiskeri/blink-til-havoerred).

### Flue

Fluefiskeri er stærkt om vinteren, fordi du kan fiske meget langsomt. Brug en synkeline eller en intermediate-line og små rejeimitationer eller børsteorm i mørke farver. Se vores artikel om [vinterfluer til havørred](/fiskeskole/fluefiskeri/vinterfluer-til-havoerred).

### Bombarda med flue

En bombarda med en flue bagved er et godt kompromis, hvis du ikke fisker med fluestang. Du kan kaste langt og alligevel fiske flue langsomt i vandoverfladen.

## Påklædning og sikkerhed

Kold er ikke det samme som farlig, men vinterfiskeri kræver mere omtanke.

- Klæd dig på i lag, og hav altid tørt tøj i bilen. Se vores guide til [vintertøj til lystfiskeri](/fiskeskole/fiskegrej/vintertoej-til-lystfiskeri).
- Brug waders med godt greb. Sten med alger og is er glatte.
- Gå aldrig ud på is på havet eller i fjorde.
- Fortæl nogen, hvor du fisker, og hvornår du er hjemme.

## Kom videre

Vil du have hele overblikket over kystfiskeriet året rundt, så læs vores [guide til havørredfiskeri](/fiskeskole/havoerredfiskeri/havoerredfiskeri). Den dækker også foråret, hvor fiskeriet for alvor går i gang igen. Læs også om [havørred om foråret](/fiskeskole/havoerredfiskeri/havoerred-om-foraaret).

## Ofte stillede spørgsmål

### Må man fiske havørred om vinteren?

Ja. Du må fiske efter havørred hele året i saltvand, men farvede havørreder er fredet fra 16. november til 15. januar. Fanger du en farvet fisk i den periode, skal den genudsættes forsigtigt. Blanke fisk over 40 cm må du gerne tage med.

### Hvad er en farvet havørred?

En farvet havørred er en gydemoden fisk. Den er mørk eller brunlig, ofte med røde prikker, og hannen får en tydelig krog på underkæben. En blank havørred er sølvblank med sorte prikker og er ikke klar til at gyde.

### Hvilken vandtemperatur er bedst til havørred om vinteren?

Havørreden kan fanges i vand helt ned til 1 til 2 grader, men den er mest aktiv, når vandet er over 4 grader. Derfor er de lune timer midt på dagen og de lunere fjorde ofte bedst.

### Hvor dybt skal jeg fiske?

Start på 1 til 3 meter vand, og lad blinket eller fluen synke, før du spinner ind. På meget kolde dage kan fiskene stå på 3 til 5 meter vand lige uden for det lave.$md$,
   array['havørred','vinterfiskeri','kystfiskeri']::text[], 'oevet', false, 'published', '2026-12-07T06:00:00Z'::timestamptz,
   'Havørred om vinteren: Pladser, grej og regler', 'Fang havørred om vinteren: hvor fiskene står i koldt vand, hvornår du skal fiske, grej og fluer, og fredningen af farvede havørreder.', 'havørred om vinteren',
   (select id from public.profiles where username = 'mickogilvie'))
on conflict (slug) do update set
  category = excluded.category, title = excluded.title, teaser = excluded.teaser, body = excluded.body,
  tags = excluded.tags, level = excluded.level, seo_title = excluded.seo_title,
  seo_description = excluded.seo_description, focus_keyword = excluded.focus_keyword;

insert into public.articles
  (slug, category, title, teaser, body, tags, level, is_pillar, status, published_at, seo_title, seo_description, focus_keyword, author_id)
values
  ('put-and-take-om-vinteren', 'put-and-take', 'Put and take om vinteren – agn og teknik i koldt vand', 'Regnbueørreden bider også om vinteren. Her er agnen, pladserne og teknikken, der virker i put and take, når vandet er koldt.',
   $md$Put and take om vinteren kan være overraskende godt. Mange søer sætter fisk ud hele vinteren, der er færre mennesker ved vandet, og regnbueørreden har det fint i koldt vand. Men fiskene opfører sig anderledes end om sommeren, og den agn, der virkede i juli, er ikke altid den bedste i januar.

Her er guiden til put and take om vinteren: hvor fiskene står, hvilken agn der virker, og hvordan du fisker, når vandet er koldt.

> [!fakta]
> **Kort om vinterfiskeri i put and take**
> - Regnbueørreden er aktiv helt ned til 2 til 3 grader i vandet.
> - Fisk langsomt og tættere på bunden.
> - Spørg ved søen, hvornår der sidst er sat fisk ud.
> - Tjek om søen har åbent hele vinteren, og om der er is.

## Sådan opfører fiskene sig om vinteren

Regnbueørreden er en koldtvandsfisk, så den holder ikke op med at æde om vinteren. Men den bevæger sig mindre, og den jagter ikke så langt efter føden.

Om sommeren står fiskene ofte højt i vandet. Om vinteren søger de ned, hvor vandet er mest stabilt. I mange søer er det ved de dybeste steder eller langs kanter, hvor bunden falder.

Nyudsatte fisk er en undtagelse. De står ofte samlet og kan være ret aktive de første dage. Derfor kan det betale sig at spørge ved søen, hvornår der sidst er sat fisk ud.

## Agn til put and take om vinteren

### Powerbait og deg

Powerbait er stadig et sikkert valg om vinteren. Brug den på en flydende rig, så agnen svæver 30 til 60 cm over bunden. Om vinteren virker mere afdæmpede farver ofte bedre end skarpe neonfarver, men prøv dig frem. Læs mere i guiden til [powerbait til put and take](/fiskeskole/put-and-take/powerbait-til-put-and-take).

### Rejer og orm

Naturlig agn som rejer, majs og regnorm virker også om vinteren. Fiskene har tid til at undersøge agnen, og her kan duft og smag gøre forskellen.

### Spinnere og små blink

Kunstagn skal køres langsomt. Små spinnere på 2 til 5 gram, der kan køres lige over bunden, er gode. Lad dem synke helt ned, og spin så roligt ind.

### Bombarda og flue

Med en bombarda kan du fiske en flue langsomt og langt ude. Om vinteren er synkende bombardaer gode, fordi du kan få fluen ned, hvor fiskene står. Små nymfer og mørke fluer som Montana eller Woolly Bugger virker godt. Se vores artikel om [bombarda til put and take](/fiskeskole/put-and-take/bombarda-til-put-and-take).

## Hvor i søen skal du fiske?

- **Det dybe vand.** Find de dybeste steder. Spørg gerne personalet, hvor søen er dybest.
- **Kanter og skrænter.** Hvor bunden falder fra lavt til dybt, står fiskene ofte og venter på føde.
- **Solsiden.** På solrige dage varmes det lave vand på nordbredden, der vender mod syd, hurtigst. Det kan trække fiskene ind.
- **Ved indløb.** Hvis søen har tilløb af kildevand, kan vandet her være lunere end resten af søen.

## Teknik: langsomt og tålmodigt

Det vigtigste om vinteren er tempo. Fisk langsommere, end du tror er nødvendigt.

- Lad agnen ligge længere tid, før du flytter den.
- Brug tynd line og små kroge. Fiskene er mere forsigtige i klart, koldt vand.
- Hold øje med flådet eller linen. Hug om vinteren er ofte forsigtige, og fisken slipper hurtigt agnen igen.
- Flyt dig, hvis der ikke sker noget i en halv time. En plads med fisk er bedre end en plads med læ.

## Praktiske råd om put and take om vinteren

- **Åbningstider.** Mange søer har kortere åbningstider om vinteren. Tjek søens side, før du kører.
- **Is.** Gå aldrig ud på isen, heller ikke hvis den ser tyk ud. Søen er ikke en skøjtebane.
- **Kolde hænder.** Tag handsker uden fingerspidser med, og en termokande med noget varmt.
- **Fiskekort.** I put and take køber du fiskekort til søen. Det statslige fisketegn skal du ikke bruge i en put and take-sø.

Vil du finde en sø i nærheden, så se listen over [put and take-søer på FiskoMan](/virksomheder?type=put_take).

## Kom videre

Er du ny i put and take, så start med vores [put and take-guide](/fiskeskole/put-and-take/put-and-take-guide). Den gennemgår grej, regler og de mest brugte metoder året rundt.

## Ofte stillede spørgsmål

### Kan man fange fisk i put and take om vinteren?

Ja. Regnbueørreden er aktiv i koldt vand, og mange søer sætter fisk ud hele vinteren. Fiskene står bare dybere og tager agnen mere forsigtigt end om sommeren.

### Hvilken agn er bedst i put and take om vinteren?

Powerbait på en flydende rig og naturlig agn som rejer er sikre valg. Med kunstagn og flue skal du fiske langsomt og tæt ved bunden.

### Hvad gør jeg, hvis søen er frosset?

Så er det slut for den dag. Gå aldrig ud på isen. Nogle søer holder et område isfrit, men tjek altid med søen, før du kører.

### Skal jeg have fisketegn i put and take?

Nej. I en put and take-sø køber du fiskekort til søen, og det er nok. Skal du fiske på kysten eller i åer og søer uden for put and take, skal du have fisketegn, hvis du er mellem 18 og 65 år.$md$,
   array['put and take','vinterfiskeri','regnbueørred']::text[], 'begynder', false, 'published', '2026-12-10T06:00:00Z'::timestamptz,
   'Put and take om vinteren: Agn og teknik i koldt vand', 'Put and take om vinteren: hvor fiskene står, den bedste agn i koldt vand, powerbait, bombarda og flue, og gode råd om is og åbningstider.', 'put and take om vinteren',
   (select id from public.profiles where username = 'mickogilvie'))
on conflict (slug) do update set
  category = excluded.category, title = excluded.title, teaser = excluded.teaser, body = excluded.body,
  tags = excluded.tags, level = excluded.level, seo_title = excluded.seo_title,
  seo_description = excluded.seo_description, focus_keyword = excluded.focus_keyword;

insert into public.articles
  (slug, category, title, teaser, body, tags, level, is_pillar, status, published_at, seo_title, seo_description, focus_keyword, author_id)
values
  ('vinterfluer-til-havoerred', 'fluefiskeri', 'Vinterfluer til havørred – de bedste fluer i koldt vand', 'Om vinteren skal fluen fiskes langsomt og stadig leve. Her er de bedste vinterfluer til havørred, linen og teknikken.',
   $md$Vinterfluer til havørred skal gøre én ting godt: fiske langsomt i koldt vand og stadig se levende ud. Om vinteren jager havørreden ikke så hidsigt som om foråret, og en flue, der bevæger sig selv ved lavt tempo, fanger flere fisk end en stiv flue, der skal trækkes hurtigt.

Her er de fluer, der virker om vinteren, hvordan du fisker dem, og hvilken line du skal bruge.

> [!fakta]
> **Kort om vinterfluer**
> - Brug bløde materialer som marabou, kaninhår og arktisk ræv, der bevæger sig ved lavt tempo.
> - Mørke farver og naturlige rejefarver er stærke om vinteren.
> - Fisk med intermediate- eller synkeline, så fluen kommer ned.
> - Husk at farvede havørreder er fredet fra 16. november til 15. januar.

## Hvad gør en god vinterflue?

En vinterflue skal kunne fiskes meget langsomt. Det kræver materialer, der lever i vandet, selv når du næsten står stille.

- **Bløde materialer.** Marabou, kaninhår og arktisk ræv bølger og ånder i vandet. Selv et lille træk får fluen til at leve.
- **Lidt vægt.** En kobberhals, en lille tungsten-perle eller et par omgange bly på krogen hjælper fluen ned, hvor fiskene står.
- **Moderat størrelse.** Krog 6 til 10 er et godt udgangspunkt. Om vinteren er føden mindre, og fiskene er mindre aggressive.

## De bedste vinterfluer til havørred

### Børsteorm

Børsteormen sværmer især om foråret, men den findes i bunden hele året og er en vigtig vinterføde. En brun, olivengrøn eller rødbrun børsteorm med marabouhale og lidt glitter er en klassiker. Fisk den langsomt nær bunden.

### Rejeimitationer

Rejer og tanglopper er føde for havørreden året rundt. Om vinteren virker naturlige farver som grå, brun og lys oliven. Rejefluer med lange følehorn af bukhale eller syntetiske fibre er gode, fordi de bevæger sig ved selv det mindste træk.

### Små streamere i mørke farver

En lille sort eller mørkegrøn streamer kan provokere hug, også når fiskene er sløve. Marabou-streamere med lidt glitter er gode på grå dage med lavt lys.

### Pink og orange fluer

Pink og orange fluer er populære i koldt vand. Ingen ved præcist hvorfor, men mange erfarne kystfiskere sværger til dem fra december til marts. Prøv en lille pink kaninflue eller en orange rejeflue, når de naturlige farver ikke virker.

## Line og forfang til vinterfluer

Den rigtige line er lige så vigtig som fluen.

- **Intermediate-line.** Den synker langsomt og holder fluen lidt under overfladen. Det er et godt valg på 1 til 2 meter vand.
- **Synkeline (S2 til S3).** Når vandet er meget koldt, og fiskene står dybere, skal fluen længere ned.
- **Forfang.** Brug et fluorocarbonforfang på 0,25 til 0,30 mm og 2,5 til 3 meter langt. Fluorocarbon synker og er svært at se i klart vintervand.

Er du ny i fluefiskeri, så start med vores [guide til fluefiskeri](/fiskeskole/fluefiskeri/fluefiskeri-guide), der forklarer grej og kast.

## Sådan fisker du vinterfluer

Fisk langsomt. Når du tror, du indtager langsomt, så sænk tempoet lidt mere.

1. Kast skråt ud, og lad fluen synke 5 til 10 sekunder.
2. Indtag med korte, rolige træk på 10 til 20 cm med pauser imellem.
3. Lad pauserne være lange. Mange hug kommer, mens fluen synker eller står stille.
4. Afslut med et par hurtige træk ind på det lave. Det kan udløse hug fra en fisk, der har fulgt efter.

Vælg pladser, hvor fiskene søger hen om vinteren: lune fjorde, nor med mørk bund og bugter med brakvand. Læs mere i vores artikel om [havørred om vinteren](/fiskeskole/havoerredfiskeri/havoerred-om-vinteren). Har du ikke fluerne i forvejen, så se vores [kystfluer til havørred](/fiskeskole/fluefiskeri/kystfluer-til-havoerred).

## Vejret og vinterfluer

Fluefiskeri om vinteren afhænger meget af vind og vand. Kraftig vind gør det svært at kaste og fiske langsomt, og grumset vand efter storm giver sjældent fisk. Kig efter dage med svag til jævn vind og stabilt vejr. Tjek vind og vandtemperatur på [Fiskevejr](/vejr), før du tager af sted.

## Ofte stillede spørgsmål

### Hvilken farve flue er bedst til havørred om vinteren?

Mørke farver som sort, brun og oliven er stærke om vinteren, især på grå dage. Pink og orange virker også godt i koldt vand. Prøv både en naturlig og en lys farve, og skift, hvis der ikke sker noget.

### Hvilken line skal jeg bruge til vinterfluer?

En intermediate-line er et godt udgangspunkt. Når vandet er under 4 grader, og fiskene står dybere, er en synkeline i klasse S2 eller S3 bedre.

### Hvor langsomt skal jeg fiske fluen om vinteren?

Meget langsomt. Brug korte træk på 10 til 20 cm og lange pauser. Om vinteren kommer mange hug, mens fluen synker eller står stille.

### Kan jeg binde vinterfluer selv?

Ja. Vinterfluer er ofte simple og bundet med få materialer som marabou, kaninhår og lidt glitter. De er gode fluer at starte med, hvis du vil lære at binde.$md$,
   array['flue','havørred','vinterfiskeri']::text[], 'oevet', false, 'published', '2026-12-07T06:00:00Z'::timestamptz,
   'Vinterfluer til havørred: De bedste fluer i koldt vand', 'De bedste vinterfluer til havørred: børsteorm, rejer, små streamere og pink fluer. Plus line, forfang og sådan fisker du langsomt i koldt vand.', 'vinterfluer',
   (select id from public.profiles where username = 'mickogilvie'))
on conflict (slug) do update set
  category = excluded.category, title = excluded.title, teaser = excluded.teaser, body = excluded.body,
  tags = excluded.tags, level = excluded.level, seo_title = excluded.seo_title,
  seo_description = excluded.seo_description, focus_keyword = excluded.focus_keyword;

insert into public.articles
  (slug, category, title, teaser, body, tags, level, is_pillar, status, published_at, seo_title, seo_description, focus_keyword, author_id)
values
  ('vintertoej-til-lystfiskeri', 'fiskegrej', 'Vintertøj til lystfiskeri – sådan holder du varmen', 'Det rigtige tøj afgør, om du holder fire timer eller én. Her er guiden til lag, waders, handsker og sikkerhed, når du fisker om vinteren.',
   $md$Vintertøj til lystfiskeri afgør, om du kan blive ved vandet i fire timer eller må give op efter en. Kulden kommer ikke kun fra luften. Når du står i vand på 3 grader, og vinden blæser ind fra havet, mister kroppen varme hurtigt. Det rigtige tøj handler mindre om tykkelse og mere om lag, fugt og læ.

Her er guiden til at klæde dig rigtigt på til vinterfiskeri, fra inderst til yderst.

> [!fakta]
> **Kort om vintertøj til lystfiskeri**
> - Klæd dig på i tre lag: et lag mod huden, et varmt mellemlag og en skal mod vind og vand.
> - Undgå bomuld inderst. Det holder på fugten og gør dig kold.
> - Hænder, fødder og hoved mister mest varme. Prioritér dem.
> - Tag altid et sæt tørt tøj med i bilen.

## Lagprincippet: vintertøj til lystfiskeri i tre lag

Tre tynde lag holder bedre på varmen end én tyk jakke. Luften mellem lagene isolerer, og du kan tage et lag af, når du går, og tage det på igen, når du står stille.

### Inderlag: uld mod huden

Det inderste lag skal transportere fugt væk fra huden. Merinould er det bedste valg. Det varmer, selv når det er fugtigt, og lugter ikke efter en lang dag. Syntetisk undertøj tørrer hurtigt og er et billigere alternativ.

Undgå bomuld. En t-shirt i bomuld bliver våd af sved, når du går langs kysten, og så bliver du kold, så snart du står stille.

### Mellemlag: fleece eller uld

Mellemlaget er det, der holder varmen. En fleecetrøje, en tyk uldsweater eller en let dunjakke er gode valg. Til wadefiskeri er en fleecebuks under waderne vigtig. Den skal være tynd nok til, at du kan bevæge dig, men varm nok til at holde kulden fra vandet ude.

### Yderlag: vind og vand

Yderlaget skal holde vind og regn ude og samtidig lade fugten slippe ud. En wadingjakke er kort, så den ikke hænger i vandet, og har ofte en hætte, der passer over en hue. Til fiskeri fra båd eller mole er en længere jakke eller en flydedragt bedre.

## Waders om vinteren

Om vinteren står du ofte i vand på 2 til 5 grader. Waderne er derfor en stor del af dit vintertøj.

- **Åndbare waders** er de mest brugte. De er ikke varme i sig selv, så det er det, du har under dem, der afgør, om du fryser.
- **Neoprenwaders** isolerer bedre og er gode, hvis du står stille i lang tid, fx i put and take eller ved en mole.
- **Sokker.** Brug et par tynde sokker inderst og et par tykke uldsokker udenpå. Sørg for, at støvlerne ikke bliver for stramme. Stramme støvler stopper blodet og giver kolde fødder.

Læs mere i vores [guide til waders](/fiskeskole/fiskegrej/waders-guide).

## Hænder, hoved og hals

### Handsker

Du skal kunne mærke linen og binde knuder, så tykke vanter er sjældent en løsning. Brug i stedet:

- **Handsker uden fingerspidser** i uld eller neopren til selve fiskeriet.
- **Et par varme vanter** i lommen til pauser og turen tilbage til bilen.
- **Håndvarmere** i lommen. De er billige og gør en stor forskel.

### Hue og halsedisse

En stor del af kroppens varme forsvinder gennem hoved og hals. En uldhue og en halsedisse i fleece eller merino er små ting, der gør meget.

## Sikkerhed om vinteren

Kulde gør det farligere at falde i vandet.

- Brug et vadebælte stramt om livet, så waderne ikke fyldes med vand, hvis du falder.
- Brug en selvoppustelig redningsvest, når du fisker fra båd, og gerne også fra glatte sten og moler.
- Hav altid tørt tøj, et håndklæde og noget varmt at drikke i bilen.
- Fortæl nogen, hvor du fisker, og hvornår du er hjemme.

## Pak efter vejret

Tjek vind, temperatur og nedbør, før du tager af sted. Med [Fiskevejr](/vejr) kan du se vinden og vandtemperaturen på din kyst time for time. Ti meter i sekundet og 2 grader føles meget koldere end vindstille og 2 grader.

Vil du have overblikket over alt grejet, så læs vores [guide til fiskegrej](/fiskeskole/fiskegrej/fiskegrej-guide). Skal du på kysten efter blanke fisk, så læs også om [havørred om vinteren](/fiskeskole/havoerredfiskeri/havoerred-om-vinteren).

## Ofte stillede spørgsmål

### Hvad skal jeg have på under waders om vinteren?

Uldundertøj inderst og en fleecebuks udenpå. På fødderne et par tynde sokker og et par tykke uldsokker. Undgå bomuld, og sørg for, at støvlerne ikke bliver for stramme.

### Er neoprenwaders bedre end åndbare waders om vinteren?

Neoprenwaders er varmere, hvis du står stille i lang tid. Åndbare waders er bedre, hvis du går meget, fordi du sveder mindre. Med varmt tøj under kan du sagtens bruge åndbare waders hele vinteren.

### Hvordan holder jeg hænderne varme, når jeg fisker?

Brug handsker uden fingerspidser til fiskeriet og varme vanter i pauserne. Håndvarmere i lommen hjælper meget. Tør hænderne, hver gang du har haft dem i vandet.

### Hvorfor er bomuld dårligt til vinterfiskeri?

Bomuld suger fugt og tørrer langsomt. Når du har gået og svedt, og står stille bagefter, bliver det våde bomuld koldt mod huden. Uld og syntetiske materialer varmer, selv når de er fugtige.$md$,
   array['tøj','waders','vinterfiskeri']::text[], 'begynder', false, 'published', '2026-12-07T06:00:00Z'::timestamptz,
   'Vintertøj til lystfiskeri: Sådan holder du varmen', 'Vintertøj til lystfiskeri: lagprincippet med uld og fleece, varmt under waders, handsker du kan fiske med, og sikkerhed i koldt vand.', 'vintertøj til lystfiskeri',
   (select id from public.profiles where username = 'mickogilvie'))
on conflict (slug) do update set
  category = excluded.category, title = excluded.title, teaser = excluded.teaser, body = excluded.body,
  tags = excluded.tags, level = excluded.level, seo_title = excluded.seo_title,
  seo_description = excluded.seo_description, focus_keyword = excluded.focus_keyword;

insert into public.articles
  (slug, category, title, teaser, body, tags, level, is_pillar, status, published_at, seo_title, seo_description, focus_keyword, author_id)
values
  ('vandstand-og-havoerred', 'havoerredfiskeri', 'Vandstand og havørred – hvornår er det bedst at fiske?', 'Vinden kan flytte vandstanden en halv meter i de danske farvande. Her er, hvad høj- og lavvande betyder for havørreden, og hvordan du vælger plads.',
   $md$Vandstand og havørred hænger tættere sammen, end mange tror. I Danmark er tidevandet lille de fleste steder, men vinden kan presse vandet en halv meter eller mere op eller ned. Det ændrer, hvor fiskene står, hvor langt du kan vade ud, og hvor fødedyrene er.

Her er det, du skal vide om vandstand og havørred, og hvordan du bruger det, når du vælger plads.

> [!fakta]
> **Kort om vandstand**
> - Vandstand måles i forhold til normal middelvandstand. +30 cm er højvande, -30 cm er lavvande.
> - I de indre danske farvande styrer vinden vandstanden mere end tidevandet.
> - Langvarig østenvind kan give højvande i den sydlige del af de danske farvande, fx ved Sydfyn og Lolland. Vestenvind kan give lavvande samme sted.
> - Højvande og stigende vand er ofte godt for havørred.

## Hvad bestemmer vandstanden i Danmark?

Ved Vestkysten og i Vadehavet er der tidevand, og vandet stiger og falder op mod to meter. I resten af landet er tidevandet kun 10 til 40 cm. Her er det især vind og lufttryk, der flytter vandet.

- **Vind.** Langvarig vind fra én retning presser vandet sammen i den ene ende af et farvand. Kraftig østenvind presser vandet mod de sydlige danske farvande og kan give højvande ved fx Sydfyn og Lolland. Vestenvind kan give lavvande de samme steder.
- **Lufttryk.** Lavtryk løfter havoverfladen. Groft sagt giver 1 hPa lavere lufttryk cirka 1 cm højere vandstand.
- **Strøm gennem bælterne.** Når vandet skal ind i eller ud af Østersøen, løber det gennem bælterne og Øresund. Det giver strøm, som også betyder meget for fiskeriet. Læs mere i artiklen om [strøm og fiskeri](/fiskeskole/havfiskeri/stroem-og-fiskeri).

## Vandstand og havørred: hvad betyder det for fiskeriet?

### Højvande

Når vandet står højt, kommer der vand ind over områder, der ellers er tørre eller meget lave. Tang, sten og sand, som har ligget tørt, bliver oversvømmet, og rejer, tanglopper og børsteorm bliver tilgængelige. Havørreden følger med ind på det lave for at æde.

Højvande er derfor ofte godt, især på kyster med stenrev og blæretang tæt på land. Du kan fiske tættere på land og behøver ikke vade så langt ud.

### Lavvande

Ved lavvande trækker fiskene længere ud. Det lave vand bliver for lavt og for varmt eller for koldt, og fødedyrene gemmer sig. Til gengæld kan du vade længere ud og nå revler og kanter, du normalt ikke kan nå.

Lavvande er en god tid til at lære en plads at kende. Se, hvor stenene ligger, hvor der er huller, og hvor bunden falder. Det er de steder, fiskene står, når vandet kommer tilbage.

### Stigende og faldende vand

Mange erfarne kystfiskere mener, at skiftet er vigtigere end selve vandstanden. Når vandet begynder at stige efter en periode med lavvande, kommer fiskene ind og jager. Faldende vand kan også være godt, fordi fødedyr skylles ud fra det lave.

Det værste er ofte helt stillestående vand i mange timer, hvor intet bevæger sig.

## Sådan bruger du vandstanden, når du vælger plads

1. **Tjek prognosen.** På [Fiskevejr](/vejr) kan du se vandstanden time for time for din kyst fem dage frem.
2. **Vælg pladsen efter vandstanden.** Ved højvande er kyster med lavt vand og tang tæt på land gode. Ved lavvande skal du vælge pladser, hvor dybt vand ligger tæt på, fx pynter og stejle kyster.
3. **Ram skiftet.** Planlæg at være ved vandet, når vandet begynder at stige eller falde.
4. **Pas på ved vadning.** Vandet kan stige hurtigt, når vinden vender. Hold øje med, at du kan komme tilbage til land.

## Vandstand og vind hænger sammen

Det er sjældent vandstanden alene, der afgør fiskeriet. Vind fra land eller ind mod land ændrer bølger, grumsethed og temperatur. Læs om [pålandsvind og fralandsvind](/fiskeskole/havoerredfiskeri/paalandsvind-eller-fralandsvind), og hvordan du kombinerer vind og vandstand.

Vil du have hele overblikket over kystfiskeriet, så læs vores [guide til havørredfiskeri](/fiskeskole/havoerredfiskeri/havoerredfiskeri).

## Ofte stillede spørgsmål

### Er højvande eller lavvande bedst til havørred?

Højvande er ofte bedst, fordi fiskene følger føden ind på det lave. Men skiftet, når vandet begynder at stige eller falde, er mindst lige så vigtigt. Helt stillestående vand i mange timer er sjældent godt.

### Hvordan finder jeg vandstanden for min kyst?

Brug [Fiskevejr](/vejr) på FiskoMan. Her kan du se vandstanden time for time fra DMI's prognose for 29 kyster og fjorde. DMI har også målinger fra vandstandsstationer langs kysten.

### Har Danmark tidevand?

Ja, men det er kun stort ved Vestkysten og i Vadehavet. I de indre farvande er tidevandet 10 til 40 cm, og her betyder vind og lufttryk mere for vandstanden.

### Hvad betyder minus i vandstanden?

Minus betyder, at vandet står lavere end normal middelvandstand. -40 cm betyder, at vandet står 40 cm lavere end normalt.$md$,
   array['havørred','vandstand','kystfiskeri','fiskevejr']::text[], 'begynder', false, 'published', '2026-12-14T06:00:00Z'::timestamptz,
   'Vandstand og havørred: Hvornår er det bedst at fiske?', 'Sådan påvirker vandstanden havørreden: højvande, lavvande og skiftet mellem dem, hvad vind og lufttryk betyder, og hvordan du vælger plads.', 'vandstand og havørred',
   (select id from public.profiles where username = 'mickogilvie'))
on conflict (slug) do update set
  category = excluded.category, title = excluded.title, teaser = excluded.teaser, body = excluded.body,
  tags = excluded.tags, level = excluded.level, seo_title = excluded.seo_title,
  seo_description = excluded.seo_description, focus_keyword = excluded.focus_keyword;

insert into public.articles
  (slug, category, title, teaser, body, tags, level, is_pillar, status, published_at, seo_title, seo_description, focus_keyword, author_id)
values
  ('stroem-og-fiskeri', 'havfiskeri', 'Strøm og fiskeri – sådan læser du strømmen på kysten', 'Strømmen fører føde med sig og samler fiskene. Her lærer du at læse strømmen på kysten og fiske rigtigt i den.',
   $md$Strøm og fiskeri er tæt forbundet. Strømmen fører føde med sig, den samler småfisk på bestemte steder, og den bestemmer, hvordan dit agn bevæger sig i vandet. På kysten, ved moler og i bælterne er strømmen ofte det, der gør forskellen på en god og en tom dag.

Her er guiden til strøm og fiskeri: hvad strøm er i de danske farvande, hvordan du læser den, og hvordan du fisker i den.

> [!fakta]
> **Kort om strøm**
> - Strøm måles i cm/s. 10 til 30 cm/s er mærkbar strøm, over 50 cm/s er kraftig strøm.
> - I de danske farvande skyldes strømmen mest vind og vandstand, ikke tidevand.
> - Fisk står ofte i læ af strømmen og venter på, at føden kommer til dem.
> - Kast skråt op mod strømmen, så agnet driver naturligt.

## Hvad skaber strøm i de danske farvande?

Ved Vestkysten skaber tidevandet strøm, der skifter retning flere gange i døgnet. I de indre farvande er det især vind og vandstand, der flytter vandet.

Når vandstanden i Kattegat og i Østersøen er forskellig, løber vandet gennem bælterne og Øresund for at udligne forskellen. Det giver kraftig strøm i fx Lillebælt, Storebælt og Øresund. Strømmen kan løbe den samme vej i mange timer eller dage og skifter, når vinden vender.

Langs kysten skaber vinden også en strøm langs land. Den kan være svag, men nok til at trække fluen eller blinket med sig.

## Strøm og fiskeri: hvorfor er strøm godt?

- **Føde.** Strømmen fører rejer, tanglopper, småfisk og plankton med sig. Rovfisk som havørred, hornfisk, torsk og makrel følger føden.
- **Ilt.** Strømmende vand er iltrigt, og fiskene er mere aktive.
- **Samlingssteder.** Strømmen samler føden ved pynter, revler, huller og moler. Her står fiskene og venter.

Stillestående vand uden strøm giver ofte et træg fiskeri, fordi føden ligger stille, og fiskene er spredt.

## Sådan læser du strømmen

Du kan ofte se strømmen på overfladen, hvis du ved, hvad du skal kigge efter.

- **Strømlæ og strømkanter.** Der hvor hurtigt vand møder roligt vand, opstår en kant. Den ses som en linje med skum, tang eller blankere vand. Fisk står ofte langs kanten.
- **Hvirvler bag pynter og sten.** Bag en pynt, en mole eller en stor sten danner strømmen en hvirvel med roligt vand. Her venter fiskene på føde, der skylles forbi.
- **Revler og huller.** Over en revle løber strømmen hurtigere. I hullet bagved står fiskene i læ.

Du kan også se strømmens retning og styrke på [Fiskevejr](/vejr). Her viser en pil, hvor strømmen løber hen, og tallet viser styrken time for time.

## Sådan fisker du i strøm

### Kast skråt op mod strømmen

Kast skråt op mod strømmen, og lad agnet drive med, mens du spinner ind. Så bevæger blinket eller fluen sig naturligt, ligesom føden gør. Kaster du lige med strømmen, kommer agnet hurtigt ind og ser unaturligt ud.

### Brug mere vægt

I kraftig strøm skal agnet være tungere for at komme ned. Skift til et tungere blink, en tungere pilk eller en synkeline. Fisker du med flåd eller bundrig, så brug mere bly.

### Fisk kanterne

Placer agnet, så det driver langs strømkanten eller ind i læet bag en pynt. Det er her, fiskene står.

## Strøm, vandstand og vind

Strøm, vandstand og vind hænger sammen. Kraftig vind fra én retning giver både ændret vandstand og strøm. Læs mere om [vandstand og havørred](/fiskeskole/havoerredfiskeri/vandstand-og-havoerred) og om [pålandsvind og fralandsvind](/fiskeskole/havoerredfiskeri/paalandsvind-eller-fralandsvind).

Strøm er også vigtig i havfiskeri fra båd og mole. Se vores [guide til havfiskeri](/fiskeskole/havfiskeri/havfiskeri-guide) for arter og metoder.

## Ofte stillede spørgsmål

### Er kraftig strøm godt eller dårligt for fiskeriet?

Mærkbar strøm på 10 til 40 cm/s er ofte godt, fordi den fører føde med sig. Meget kraftig strøm kan gøre det svært at fiske, fordi agnet ikke kommer ned. Så skal du finde læ bag pynter og moler.

### Hvordan ser jeg strømmen på kysten?

Kig efter linjer med skum eller tang på overfladen, hvirvler bag pynter og sten og steder, hvor vandet ser blankere ud. Du kan også se strømmens retning og styrke på Fiskevejr.

### Hvad betyder cm/s?

Det er strømmens fart, centimeter pr. sekund. 50 cm/s svarer til knap 2 km/t, eller cirka en knob.

### Skifter strømmen i Danmark med tidevandet?

Ved Vestkysten og i Vadehavet, ja. I de indre farvande styres strømmen mest af vind og vandstand, og den kan løbe samme vej i mange timer.$md$,
   array['strøm','kystfiskeri','havfiskeri','fiskevejr']::text[], 'begynder', false, 'published', '2026-12-14T06:00:00Z'::timestamptz,
   'Strøm og fiskeri: Sådan læser du strømmen på kysten', 'Strøm og fiskeri i de danske farvande: hvad skaber strømmen, hvorfor er den god, hvordan du læser strømkanter og læ, og sådan fisker du i strøm.', 'strøm og fiskeri',
   (select id from public.profiles where username = 'mickogilvie'))
on conflict (slug) do update set
  category = excluded.category, title = excluded.title, teaser = excluded.teaser, body = excluded.body,
  tags = excluded.tags, level = excluded.level, seo_title = excluded.seo_title,
  seo_description = excluded.seo_description, focus_keyword = excluded.focus_keyword;

insert into public.articles
  (slug, category, title, teaser, body, tags, level, is_pillar, status, published_at, seo_title, seo_description, focus_keyword, author_id)
values
  ('paalandsvind-eller-fralandsvind', 'havoerredfiskeri', 'Pålandsvind eller fralandsvind – vind og kystfiskeri', 'Vinden kan gøre den samme kyst perfekt den ene dag og død den næste. Her er forskellen på pålandsvind, fralandsvind og sidevind for kystfiskeren.',
   $md$Pålandsvind eller fralandsvind? Det er et af de første spørgsmål, en kystfisker stiller, når vejrudsigten kommer. Vinden bestemmer, hvor bølgerne slår ind, hvor grumset vandet er, og hvor føden samler sig. Den samme kyst kan være perfekt den ene dag og helt død den næste, bare fordi vinden har drejet.

Her er det, du skal vide om pålandsvind, fralandsvind og sidevind, og hvordan du vælger plads efter vinden.

> [!fakta]
> **Kort om vind og kystfiskeri**
> - Pålandsvind blæser fra havet ind mod land. Fralandsvind blæser fra land ud over vandet.
> - Let til jævn pålandsvind er ofte godt for havørred.
> - Fralandsvind giver roligt, klart vand og lette kast.
> - Sidevind langs kysten er et godt kompromis.

## Hvad er pålandsvind?

Pålandsvind blæser fra havet ind mod kysten. Den skaber bølger, der slår ind på stranden, og hvirvler bunden op.

**Fordele:**

- Bølgerne river rejer, tanglopper og børsteorm løs fra tang og sten. Havørreden kommer ind for at æde.
- Lidt uro og grumset vand gør fiskene mindre sky. De tør gå tættere på land.
- Overfladevandet presses ind mod kysten og kan bringe lunere vand med sig om foråret.

**Ulemper:**

- Det er svært at kaste lige ind i vinden, især med flue.
- Kraftig pålandsvind gør vandet så grumset, at fiskene ikke kan se agnet.
- Tang og drivgods kan gøre fiskeriet umuligt.

Let til jævn pålandsvind på 3 til 7 m/s regnes af mange som det bedste vejr til havørred.

## Hvad er fralandsvind?

Fralandsvind blæser fra land ud over vandet. Vandet tæt på land bliver roligt og klart.

**Fordele:**

- Lette, lange kast. Fluen og blinket går langt med vinden i ryggen.
- Klart vand, så du kan se bunden, sten og tangbælter.
- Behageligt at stå i, fordi vinden kommer bagfra.

**Ulemper:**

- Klart, roligt vand gør fiskene sky. De holder sig ofte længere ude.
- Fralandsvind kan presse det varme overfladevand ud og trække koldt bundvand ind mod kysten. Om foråret kan det gøre vandet koldere.

Fralandsvind er ofte bedst i tusmørke og om natten, hvor fiskene alligevel går tættere på land.

## Sidevind: pålandsvind eller fralandsvind på skrå

Når vinden blæser skråt eller langs kysten, får du lidt af begge dele. Der er bevægelse i vandet, men det er ikke for grumset, og du kan kaste med vinden fra siden. Sidevind skaber også en strøm langs kysten, som fører føde med sig. Læs mere om [strøm og fiskeri](/fiskeskole/havfiskeri/stroem-og-fiskeri).

Mange gode kystfiskere vælger netop den kyst, hvor vinden kommer skråt ind.

## Sådan vælger du plads efter vinden

1. **Tjek vindretning og styrke.** På [Fiskevejr](/vejr) kan du se vinden time for time for din kyst. Pilen viser, hvor vinden blæser hen.
2. **Kig på kortet.** Find ud af, hvilken vej kysten vender. En kyst, der vender mod vest, får pålandsvind, når det blæser fra vest.
3. **Vælg efter styrken.** Er det let vind, så vælg pålandsvind. Er det hård vind, så vælg en kyst med sidevind eller fralandsvind, så du kan fiske.
4. **Tænk i dagen før.** Har det blæst hårdt ind mod en kyst i flere dage, er vandet ofte grumset. Vælg en anden kyst, eller vent en dag.

Vind ændrer også vandstanden. Se artiklen om [vandstand og havørred](/fiskeskole/havoerredfiskeri/vandstand-og-havoerred).

## Pålandsvind eller fralandsvind om vinteren?

Om vinteren er vandet koldt, og fiskene er mindre aktive. Her er rolig vind ofte bedst, så vandet ikke bliver grumset og koldt. Let pålandsvind eller sidevind på lune fjordkyster er et godt valg. Læs mere i vores artikel om [havørred om vinteren](/fiskeskole/havoerredfiskeri/havoerred-om-vinteren), og få hele overblikket i [guiden til havørredfiskeri](/fiskeskole/havoerredfiskeri/havoerredfiskeri).

## Ofte stillede spørgsmål

### Er pålandsvind eller fralandsvind bedst til havørred?

Let til jævn pålandsvind er oftest bedst, fordi bølgerne river føde løs, og fiskene går tættere på land. Fralandsvind giver klart vand og kan være godt i tusmørke og om natten.

### Hvor meget vind er for meget til kystfiskeri?

Over 10 til 12 m/s er det svært at fiske på de fleste kyster, især ind i vinden. Vælg i stedet en kyst i læ eller med vinden fra siden.

### Hvad er sidevind?

Sidevind blæser skråt ind mod eller langs kysten. Den giver lidt bevægelse i vandet uden at gøre det for grumset, og du kan kaste med vinden fra siden.

### Hvordan ved jeg, om det er pålandsvind?

Se, hvilken vej kysten vender, og sammenlign med vindretningen. Blæser vinden fra havet ind mod din kyst, er det pålandsvind.$md$,
   array['vind','havørred','kystfiskeri','fiskevejr']::text[], 'begynder', false, 'published', '2026-12-14T06:00:00Z'::timestamptz,
   'Pålandsvind eller fralandsvind? Vind og kystfiskeri', 'Pålandsvind, fralandsvind eller sidevind? Sådan påvirker vinden kystfiskeriet efter havørred, og sådan vælger du den rigtige kyst efter vinden.', 'pålandsvind',
   (select id from public.profiles where username = 'mickogilvie'))
on conflict (slug) do update set
  category = excluded.category, title = excluded.title, teaser = excluded.teaser, body = excluded.body,
  tags = excluded.tags, level = excluded.level, seo_title = excluded.seo_title,
  seo_description = excluded.seo_description, focus_keyword = excluded.focus_keyword;

insert into public.articles
  (slug, category, title, teaser, body, tags, level, is_pillar, status, published_at, seo_title, seo_description, focus_keyword, author_id)
values
  ('lufttryk-og-fiskeri', 'havfiskeri', 'Lufttryk og fiskeri – myte eller fakta?', 'Bider fiskene bedre, når lufttrykket falder? Her er, hvad vi ved om lufttryk og fiskeri, og hvordan du bruger det, når du planlægger turen.',
   $md$Lufttryk og fiskeri er et emne, lystfiskere har diskuteret i generationer. Nogle sværger til faldende tryk før et vejromslag. Andre siger, at det er ren overtro. Sandheden ligger et sted midt imellem: Lufttrykket påvirker fiskene, men ofte mere gennem det vejr, der følger med, end gennem selve trykket.

Her er det, vi ved om lufttryk og fiskeri, og hvordan du kan bruge det, når du planlægger en tur.

> [!fakta]
> **Kort om lufttryk**
> - Normalt lufttryk ved havoverfladen er cirka 1013 hPa.
> - Lavtryk under 1000 hPa giver ofte vind og regn. Højtryk over 1025 hPa giver ofte roligt, klart vejr.
> - Mange lystfiskere oplever godt fiskeri, når trykket falder før et vejromslag.
> - Stabilt vejr i flere dage er ofte bedre end hurtige skift.

## Hvordan kan fisk mærke lufttrykket?

Fisk med svømmeblære kan mærke ændringer i trykket. Svømmeblæren er fyldt med luft, og når trykket ændrer sig, ændrer blæren størrelse en smule. Fisken skal justere for at holde sig i samme dybde.

Men ændringen er lille. Når en fisk svømmer en meter op eller ned i vandet, ændrer trykket sig mere, end når lufttrykket falder 20 hPa. Derfor tror mange forskere, at fiskene reagerer mere på det, der følger med trykket: vind, lys, temperatur og strøm.

## Lufttryk og fiskeri: hvad siger erfaringen?

### Faldende tryk

Når et lavtryk nærmer sig, falder trykket. Mange lystfiskere oplever, at fiskene bider godt i timerne før et vejromslag. En forklaring kan være, at himlen bliver overskyet, lyset bliver dæmpet, og vinden tager til. Det gør fiskene mindre sky.

### Lavt og stabilt tryk

Lavt tryk betyder ofte blæsende og regnfuldt vejr. For havørred på kysten kan det være godt, hvis vinden ikke er for kraftig. I søer og put and take kan grå, blæsende dage også være gode.

### Stigende tryk efter en storm

Efter en storm stiger trykket, og vejret klarer op. Ofte er det koldt, klart og vindstille. Mange oplever, at fiskeriet er trægt det første døgn efter et vejrskifte, især i klart vand.

### Højt og stabilt tryk

Højtryk giver ofte sol og stille vejr. Om sommeren kan det betyde varmt vand og sky fisk midt på dagen, men godt fiskeri i tusmørket. Om vinteren kan højtryk give frost og koldt vand.

## Lufttryk og vandstand

Lufttrykket påvirker også havet direkte. Ved lavtryk løfter havoverfladen sig, og ved højtryk presses den ned. Groft sagt giver 1 hPa lavere tryk cirka 1 cm højere vandstand. Et dybt lavtryk kan altså give flere decimeter højere vand, især sammen med kraftig vind. Læs mere om [vandstand og havørred](/fiskeskole/havoerredfiskeri/vandstand-og-havoerred).

## Sådan bruger du lufttrykket

Brug lufttrykket som en del af billedet, ikke som den eneste grund til at tage af sted.

1. **Se på tendensen.** Det er ændringen, der betyder noget. Falder trykket, er et vejromslag på vej.
2. **Kombinér med vind og vand.** Faldende tryk og let pålandsvind på en kyst er ofte et godt tegn. Læs om [pålandsvind og fralandsvind](/fiskeskole/havoerredfiskeri/paalandsvind-eller-fralandsvind).
3. **Undgå det første klare døgn efter en storm,** hvis du kan vælge.
4. **Tjek prognosen.** På [Fiskevejr](/vejr) kan du se lufttrykket, og om det stiger, falder eller er stabilt. Fiskescoren på siden tager også lufttrykket med.

Vil du lære mere om fiskeri i havet og fra kysten, så læs vores [guide til havfiskeri](/fiskeskole/havfiskeri/havfiskeri-guide).

## Ofte stillede spørgsmål

### Bider fisk bedre ved lavt eller højt lufttryk?

Mange oplever bedst fiskeri, når trykket falder før et vejromslag. Det er sandsynligvis det overskyede vejr og den tiltagende vind, der gør fiskene mindre sky. Højt og stabilt tryk giver ofte klart vand og mere sky fisk midt på dagen.

### Er det en myte, at lufttryk påvirker fiskeriet?

Ikke helt. Fisk kan mærke trykændringer, men effekten er lille. Det er mest det vejr, der følger med trykket, som påvirker fiskene.

### Hvad er normalt lufttryk?

Cirka 1013 hPa ved havoverfladen. Under 1000 hPa er lavtryk, og over 1025 hPa er højtryk.

### Hvor kan jeg se lufttrykket for min fiskeplads?

På [Fiskevejr](/vejr) kan du se lufttrykket time for time og om det stiger eller falder, for 29 kyster og fjorde i Danmark.$md$,
   array['lufttryk','fiskevejr','havfiskeri']::text[], 'begynder', false, 'published', '2026-12-17T06:00:00Z'::timestamptz,
   'Lufttryk og fiskeri: Myte eller fakta?', 'Lufttryk og fiskeri: kan fisk mærke trykket, hvad sker der ved faldende og stigende tryk, og hvordan du bruger lufttrykket når du planlægger.', 'lufttryk og fiskeri',
   (select id from public.profiles where username = 'mickogilvie'))
on conflict (slug) do update set
  category = excluded.category, title = excluded.title, teaser = excluded.teaser, body = excluded.body,
  tags = excluded.tags, level = excluded.level, seo_title = excluded.seo_title,
  seo_description = excluded.seo_description, focus_keyword = excluded.focus_keyword;
