/* Was 5.0 neu macht: Frühstück und Hauptgericht statt drei Mahlzeiten, Reste vom
   Vortag, Essensregeln zum Selberpflegen, Protein aus einer Lebensmitteltabelle,
   aktive Zeit ohne Ofen und Saison je Gemüse. */
load("tests/harness.js");

function frisch() {
  A.S = A.leer();
  A.cfg = { db: "", hid: "", leser: "" };
  A.queue = []; A.planWoche = 0;
  A.S.eigene = {}; A.S.plan = {};
  A.S.regeln = JSON.parse(JSON.stringify(A.REGELN_STD));
  Object.keys(elemente).forEach(k => delete elemente[k]);
}
function testrezept(id, p, z, extra) {
  return Object.assign({ id, n: "Test " + id, k: "veg", typ: "haupt", ma: ["a"], m: A.ALL,
    min: 30, p, bl: 0, nut: [], why: "Test", z: z || [["Möhren", 100, "g", "og"]], s: ["Kochen."], src: "eigen" }, extra || {});
}

gruppe("Hauptgericht für vier, Reste am nächsten Tag");
t("Vier Portionen für zwei: zwei bleiben für morgen", () => {
  frisch();
  A.S.eigene.t1 = testrezept("t1", 30);
  A.S.plan = { "w0-0-a": { r: "t1", p: 4 } };
  const rest = A.restVon(0, 1);
  wahr(rest, "Dienstag erbt vom Montag");
  gleich(rest.r.id, "t1"); gleich(rest.port, 2);
  gleich(A.restVon(0, 0), null, "Montag hat ohne Vorwoche nichts");
});
t("Zwei Portionen für zwei lassen nichts übrig", () => {
  frisch();
  A.S.eigene.t1 = testrezept("t1", 30);
  A.S.plan = { "w0-2-a": { r: "t1", p: 2 } };
  gleich(A.restVon(0, 3), null);
});
t("Sonntag kocht für den Montag der nächsten Woche", () => {
  frisch();
  A.S.eigene.t1 = testrezept("t1", 30);
  A.S.plan = { "w0-6-a": { r: "t1", p: 4 } };
  wahr(A.restVon(1, 0), "Montag in Woche 1 erbt vom Sonntag in Woche 0");
});
t("Nach dem Abschluss bleibt der Sonntagsrest erhalten", () => {
  frisch();
  A.S.eigene.t1 = testrezept("t1", 30);
  A.S.plan = { "w0-6-a": { r: "t1", p: 4 } };
  A.abschlussAus = {};
  A.wocheAbschliessenJetzt();
  gleich(A.S.plan["w0-6-a"], undefined, "der Plan ist leer");
  const rest = A.restVon(0, 0);
  wahr(rest && rest.r.id === "t1", "Montag isst den Rest vom Sonntag");
});
t("Neu eingeplante Hauptgerichte bekommen vier, Frühstücke zwei Portionen", () => {
  frisch();
  gleich(A.portionVorgabe("a"), 4);
  gleich(A.portionVorgabe("f"), 2);
  A.S.portionHaupt = 6; A.S.portionStd = 3;
  gleich(A.portionVorgabe("a"), 6); gleich(A.portionVorgabe("f"), 3);
});
t("Die Einkaufsliste rechnet mit vier Portionen, Reste kaufen nichts nach", () => {
  frisch();
  A.S.eigene.t1 = testrezept("t1", 30, [["Möhren", 100, "g", "og"]]);
  A.S.plan = { "w0-0-a": { r: "t1", p: 4 } };
  A.listeBauen();
  const m = Object.values(A.S.liste).find(x => x.n === "Möhren");
  gleich(m && m.q, 400, "vier Portionen, keine fünfte für den Rest");
});
t("Ein Mittagsfeld aus alten Daten rückt aufs Hauptgericht", () => {
  frisch();
  A.S.eigene.t1 = testrezept("t1", 30);
  A.S.eigene.t2 = testrezept("t2", 30);
  A.S.plan = { "w0-1-m": { r: "t1", p: 2 }, "w0-2-m": { r: "t1", p: 2 }, "w0-2-a": { r: "t2", p: 2 } };
  A.migrieren();
  gleich(A.S.plan["w0-1-a"].r, "t1", "freies Hauptgericht wird belegt");
  gleich(A.S.plan["w0-2-a"].r, "t2", "ein belegtes bleibt");
  wahr(!A.S.plan["w0-1-m"] && !A.S.plan["w0-2-m"], "Mittagsfelder sind weg");
  wahr(A.S.weg["plan__w0-2-m"], "mit Grabstein, damit das andere Handy es nicht zurückholt");
});

gruppe("Protein je Person und Tag");
t("Frühstück, Rest vom Vortag und Hauptgericht zählen zusammen", () => {
  frisch();
  A.S.eigene.f1 = testrezept("f1", 20, null, { typ: "fruehstueck", ma: ["f"] });
  A.S.eigene.t1 = testrezept("t1", 30);
  A.S.eigene.t2 = testrezept("t2", 25);
  A.S.plan = { "w0-0-a": { r: "t1", p: 4 }, "w0-1-f": { r: "f1", p: 2 }, "w0-1-a": { r: "t2", p: 4 } };
  gleich(A.proteinTag(0, 0), 30, "Montag: nur das Hauptgericht");
  gleich(A.proteinTag(0, 1), 75, "Dienstag: 20 + 30 Rest + 25");
});
t("Wer weniger kocht, als mitessen, isst anteilig", () => {
  frisch();
  A.S.eigene.t1 = testrezept("t1", 30);
  A.S.plan = { "w0-0-a": { r: "t1", p: 3 } };
  gleich(A.proteinTag(0, 1), 15, "eine Restportion für zwei");
});
t("Das Proteinziel kommt aus den Regeln", () => {
  frisch();
  gleich(A.proteinZiel(), 70);
  A.S.regeln.r_protein.min = 80;
  gleich(A.proteinZiel(), 80);
  A.S.regeln.r_protein.an = false;
  gleich(A.proteinZiel(), 0, "abgeschaltet heißt kein Ziel");
});

gruppe("Lebensmitteltabelle");
t("Varianten aus Rezepten werden gefunden", () => {
  frisch();
  gleich(A.lmFinden("Kichererbsen (Dose)").p, 7);
  gleich(A.lmFinden("Blattspinat (TK)").sorte, "spinat");
  gleich(A.lmFinden("Bio-Rispentomaten").sorte, "tomate", "über das Wortende");
  gleich(A.lmFinden("Hähnchenbrustfilet").g, "fleisch");
  gleich(A.lmFinden("Zahnbürste"), null, "Unbekanntes bleibt unbekannt");
});
t("Die alten Ausreißer sind behoben", () => {
  frisch();
  wahr(A.proteinJe100("Granatapfelkerne") < 3, "Granatapfel ist kein Grana Padano");
  wahr(A.proteinJe100("Sojaschnetzel") > 40, "Sojaschnetzel sind getrocknet sehr proteinreich");
  wahr(A.proteinJe100("Frischkäse") < 10);
  wahr(A.proteinJe100("Sesamöl") === 0, "Öl hat kein Protein");
});
t("Stück und Dose haben ihr echtes Gewicht", () => {
  frisch();
  gleich(A.zutatGramm("Eier", 2, "Stk"), 120);
  gleich(A.zutatGramm("Thunfisch (Dose)", 1, "Dose"), 150);
  gleich(A.zutatGramm("Falafel", 4, "Stk"), 80);
});
t("Jede Zutat der mitgelieferten Rezepte hat einen Wert", () => {
  frisch();
  const fehlt = new Set();
  A.REZEPTE.forEach(r => (r.z || []).forEach(([n, , e]) => { if (!A.lmFinden(n) && !["Prise", "Msp"].includes(e)) fehlt.add(n); }));
  gleich([...fehlt], []);
});
t("Ein eigener Wert gilt sofort und rechnet die Rezepte neu", () => {
  frisch();
  const r = A.REZEPTE.find(x => A.typVon(x) === "haupt" && x.z.some(z => (A.lmFinden(z[0]) || {}).key === "räuchertofu"));
  wahr(r, "kein Hauptgericht mit Räuchertofu gefunden");
  A.rezeptWerteAuffrischen();
  const vorher = r.p;
  A.mut("lebensmittel/räuchertofu", { n: "Räuchertofu", p: 30, g: "huelse" }, false);
  A.rezeptWerteAuffrischen();
  wahr(r.p > vorher, "von " + vorher + " auf " + r.p);
  A.mut("lebensmittel/räuchertofu", null, false);
  A.rezeptWerteAuffrischen();
  gleich(r.p, vorher, "zurück auf den Tabellenwert");
});
t("Unbekannte Zutaten werden abgefragt", () => {
  frisch();
  A.S.eigene.t1 = testrezept("t1", 0, [["Yuzu-Kosho", 1, "TL", "gw"], ["Salz", 1, "Prise", "gw"]]);
  const u = A.lmUnbekannt();
  wahr(u.some(x => x.n === "Yuzu-Kosho"), "fehlt in der Abfrage");
  wahr(!u.some(x => x.n === "Salz"), "Prisen fragt niemand ab");
  A.lmSpeichern(u.find(x => x.n === "Yuzu-Kosho").key, "2,5", "", "Yuzu-Kosho");
  gleich(A.lmFinden("Yuzu-Kosho").p, 2.5, "Komma wird verstanden");
  wahr(!A.lmUnbekannt().some(x => x.n === "Yuzu-Kosho"));
});
t("Mitgelieferte Hauptgerichte rechnen ihr Protein aus den Zutaten", () => {
  frisch();
  A.rezeptWerteAuffrischen();
  const r = A.REZEPTE.find(x => x.id === "l5");
  gleich(r.p, A.proteinSchaetzen(r.z));
  const snack = A.REZEPTE.find(x => A.typVon(x) === "snack");
  gleich(snack.p, snack.pListe, "Snacks behalten ihren Wert");
});

gruppe("Aktive Zeit");
t("Ofenminuten zählen nicht mit", () => {
  gleich(A.aktivMin({ min: 35, s: ["Tomaten in eine Form geben.", "Bei 200 °C 25 Minuten backen."] }), 10);
  gleich(A.aktivMin({ min: 40, s: ["Gemüse 20 Minuten backen.", "Lachs dazulegen, weitere 12–14 Minuten backen."] }), 5, "Spanne nimmt den Höchstwert");
});
t("Pfanne und Parallelzeiten werden nicht abgezogen", () => {
  gleich(A.aktivMin({ min: 20, s: ["In der Pfanne 5 Minuten backen."] }), 20);
  gleich(A.ofenMinuten(["Kürbis bei 200 °C 25 Minuten backen, Zwiebel nach 10 Minuten zugeben."]), 25);
});
t("Eine eingetragene aktive Zeit gewinnt", () => {
  gleich(A.aktivMin({ min: 60, akt: 15, s: [] }), 15);
});

gruppe("Saison");
t("Spargel im Oktober kostet Punkte, Kürbis bringt welche", () => {
  wahr(A.saisonPunkte({ z: [["Grüner Spargel", 100, "g"]] }, 10) < 0);
  wahr(A.saisonPunkte({ z: [["Hokkaidokürbis", 200, "g"]] }, 10) > 0);
  gleich(A.saisonPunkte({ z: [["Erbsen (TK)", 100, "g"]] }, 1), 0, "Tiefkühlware hat keine Saison");
});

gruppe("Essensregeln");
t("Eine Zutatenregel zählt Gerichte, nicht Tage", () => {
  frisch();
  A.S.eigene.t1 = testrezept("t1", 30, [["Lachsfilet", 125, "g", "ff"]], { k: "fisch" });
  A.S.plan = { "w0-0-a": { r: "t1", p: 4 } };
  const lachs = A.regelnPruefen(0).find(x => x.regel.id === "r_lachs");
  gleich(lachs.ist, 1); wahr(lachs.ok);
});
t("Der Vorschlag erfüllt die Standardregeln", () => {
  for (let i = 0; i < 20; i++) {
    frisch();
    A.S.sammlung = Object.fromEntries(A.REZEPTE.map(r => [r.id, Date.now()]));
    A.autoWoche();
    const verletzt = A.regelnPruefen(0).filter(x => !x.ok && x.regel.typ !== "vielfalt").map(x => x.text);
    gleich(verletzt, [], "Durchlauf " + i);
  }
});
t("Eine neue Nie-Regel hält ein Gericht aus dem Vorschlag", () => {
  frisch();
  A.S.regeln.r_nudeln = { n: "Keine Nudeln", typ: "nie", wert: "nudeln, spaghetti, pasta", an: true, pos: 9 };
  for (let i = 0; i < 10; i++) {
    A.S.plan = {};
    A.autoWoche();
    const mit = A.slots(0).map(k => A.S.plan[k] && A.R(A.S.plan[k].r)).filter(r => r && A.regelTrifft(A.S.regeln.r_nudeln, r));
    gleich(mit.map(r => r.n), [], "Durchlauf " + i);
  }
});
t("Eine Höchstregel gilt auch, wenn keine Mindestzahl dabei ist", () => {
  frisch();
  A.S.regeln.r_lachs.an = false; A.S.regeln.r_haehnchen.an = false;
  A.S.regeln.r_fisch.min = 0; A.S.regeln.r_fisch.max = 1;
  for (let i = 0; i < 10; i++) {
    A.S.plan = {};
    A.autoWoche();
    wahr(A.regelZaehlen(A.S.regeln.r_fisch, 0) <= 1, "Durchlauf " + i);
  }
});
t("Ohne gespeicherte Regeln gelten die mitgelieferten", () => {
  frisch();
  A.S.regeln = {};
  gleich(A.regeln().length, Object.keys(A.REGELN_STD).length);
});
t("Regeln lassen sich anlegen, ändern und löschen", () => {
  frisch();
  A.regelBearbeiten(null);
  document.getElementById("rgn").value = "Brokkoli";
  document.getElementById("rgw").value = "brokkoli";
  document.getElementById("rgmin").value = "2";
  document.getElementById("rgmax").value = "0";
  A.regelSpeichern();
  const neu = A.regeln().find(r => r.n === "Brokkoli");
  wahr(neu, "angelegt"); gleich(neu.min, 2); gleich(neu.typ, "zutat");
  A.regelSchalten(neu.id, false);
  wahr(!A.regelnAn().some(r => r.id === neu.id), "ausgeschaltet");
  A.regelLoeschen(neu.id);
  wahr(!A.regeln().some(r => r.id === neu.id), "gelöscht");
  wahr(A.S.regeln[neu.id].weg, "über „weg“, nicht über einen Grabstein");
});
t("Die mitgelieferten Regeln werden nur einmal angelegt", () => {
  frisch();
  A.S.regeln = {};
  A.migrieren();
  gleich(Object.keys(A.S.regeln).length, Object.keys(A.REGELN_STD).length);
  gleich(A.S.regeln.r_lachs.ts, 1, "mit altem Zeitstempel, damit echte Änderungen gewinnen");
  A.S.regeln.r_lachs = { ...A.S.regeln.r_lachs, weg: true };
  A.migrieren();
  wahr(A.S.regeln.r_lachs.weg, "eine gelöschte Standardregel kommt nicht zurück");
});

gruppe("Rezeptkarten und Bilder");
t("Mitgelieferte Rezepte und Ideen nehmen ihr Bild aus dem Repo", () => {
  frisch();
  gleich(A.bildJetzt(A.REZEPTE[0]), "bilder/" + A.REZEPTE[0].id + ".jpg");
  gleich(A.bildJetzt(A.IDEEN[0]), "bilder/" + A.IDEEN[0].id + ".jpg");
});
t("Eigene Rezepte warten auf ein erzeugtes Bild und bekommen dann es sofort", () => {
  frisch();
  A.S.eigene.t1 = testrezept("t1", 20);
  const r = A.R("t1");
  gleich(A.bildJetzt(r), null, "noch nicht erzeugt");
  wahr(A.bildHtml(r).includes('data-bildwart="t1"'), "Platzhalter wartet");
  const url = A.bildGenUrl(r);
  wahr(url.startsWith("https://image.pollinations.ai/prompt/"), "kostenloser Generator");
  wahr(url.includes("seed=" + A.bildSeed("t1")), "fester Seed, damit das Bild gleich bleibt");
  A.bildOkMerken(url);
  gleich(A.bildJetzt(r), url);
});
t("Eine eigene Bildadresse gewinnt, ein neues Bild ändert den Seed", () => {
  frisch();
  A.S.eigene.t1 = testrezept("t1", 20);
  A.mut("bilder/t1", { u: "https://example.org/a.jpg" }, false);
  gleich(A.bildJetzt(A.R("t1")), "https://example.org/a.jpg");
  A.mut("bilder/t1", null, false);
  const vorher = A.bildGenUrl(A.R("t1"));
  A.bildNeu("t1");
  wahr(A.bildGenUrl(A.R("t1")) !== vorher, "anderer Seed");
  const b = A.REZEPTE[0].id;
  A.bildNeu(b);
  wahr(A.bildJetzt(A.REZEPTE[0]) !== "bilder/" + b + ".jpg", "auch ein mitgeliefertes Rezept lässt sich neu bebildern");
});
t("Die Karte zeigt Bild, Name, Protein und aktive Zeit", () => {
  frisch();
  const r = A.REZEPTE.find(x => x.id === "v3");
  const html = A.karteHtml(r, "");
  wahr(html.includes("bilder/v3.jpg"), "Bild");
  wahr(html.includes(r.n), "Name");
  wahr(html.includes("<b>" + r.p + " g</b> Protein"), "Protein");
  wahr(html.includes("<b>" + A.aktivMin(r) + "</b> Min"), "aktive Zeit");
});

gruppe("Woche planen: der Assistent");
function assistentBisWischen(eintrag) {
  frisch();
  A.S.sammlung = Object.fromEntries(A.REZEPTE.map(r => [r.id, Date.now()]));
  A.wocheAssistent();
  if (eintrag) { document.getElementById("kneu").value = eintrag; A.kuehlDazu(); }
  A.ass.schritt = 2;
  A.lustSchalten("pasta");
  document.getElementById("fokus").value = "";
  A.assVorschlagen();
}
t("Kühlschrank-Einträge werden mit Menge gespeichert", () => {
  assistentBisWischen("300 g Brokkoli");
  const k = A.kuehlListe();
  gleich(k.length, 1); gleich(k[0].n, "Brokkoli"); gleich(k[0].q, 300); gleich(k[0].e, "g");
});
t("Was den Kühlschrank verwertet, bekommt Vorrang", () => {
  let mit = 0, ohne = 0;
  for (let i = 0; i < 12; i++) {
    assistentBisWischen("300 g Brokkoli");
    mit += A.wochenGerichte(0, A.ass.vorschlag.plan).filter(x => A.kuehlTreffer(x.r).length).length;
    frisch(); A.S.sammlung = Object.fromEntries(A.REZEPTE.map(r => [r.id, Date.now()]));
    ohne += A.wochenGerichte(0, A.wocheVorschlagen().plan).filter(x => (x.r.z || []).some(z => /brokkoli/i.test(z[0]))).length;
  }
  wahr(mit > ohne, "mit Kühlschrank " + mit + ", ohne " + ohne);
});
t("Sieben Hauptgerichte stehen zum Wischen an", () => {
  assistentBisWischen();
  gleich(A.ass.schritt, 3);
  gleich(A.ass.reihe.length, 7);
});
t("Ablehnen bringt einen Ersatz, der Abgelehnte kommt nicht wieder", () => {
  assistentBisWischen();
  const k = A.ass.reihe[0], alt = A.ass.vorschlag.plan[k].r;
  A.assNein();
  const neu = A.ass.vorschlag.plan[k] && A.ass.vorschlag.plan[k].r;
  wahr(neu && neu !== alt, "Ersatz für denselben Tag");
  wahr(!Object.values(A.ass.vorschlag.plan).some(e => e && e.r === alt), "nirgends in der Woche");
});
t("Angenommenes bleibt, auch wenn später abgelehnt wird", () => {
  assistentBisWischen();
  const k0 = A.ass.reihe[0], r0 = A.ass.vorschlag.plan[k0].r;
  A.assJa();
  A.assNein(); A.assNein();
  gleich(A.ass.vorschlag.plan[k0].r, r0);
});
t("Am Ende steht die Woche im Plan, die Regeln halten", () => {
  for (let lauf = 0; lauf < 6; lauf++) {
    assistentBisWischen();
    let schutz = 0;
    while (A.ass.schritt === 3 && schutz++ < 40) (schutz % 3 ? A.assJa : A.assNein)();
    gleich(A.ass.schritt, 4, "Frühstück erreicht");
    const fr = A.slots(0).find(k => A.slotMahl(k) === "f"), alt = A.ass.vorschlag.plan[fr].r;
    A.assFrTausch(fr);
    wahr(A.ass.vorschlag.plan[fr].r !== alt, "Frühstück getauscht");
    A.assFertig();
    gleich(A.ass.schritt, 5);
    gleich(A.slots(0).filter(k => A.S.plan[k]).length, 14, "alle Felder belegt");
    const verletzt = A.regelnPruefen(0).filter(x => !x.ok && x.regel.typ !== "vielfalt").map(x => x.text);
    gleich(verletzt, [], "Lauf " + lauf);
    wahr(A.assFertig_().includes("Eure Woche steht"), "Abschlussbild");
  }
});
t("Abbrechen lässt den Plan, wie er war", () => {
  assistentBisWischen();
  A.assJa(); A.assJa();
  gleich(Object.keys(A.S.plan).filter(k => k.startsWith("w0-")).length, 0);
});

gruppe("Kühlschrank und Einkaufsliste");
t("Die Kühlschrankmenge geht von der Liste ab", () => {
  frisch();
  A.S.eigene.t1 = testrezept("t1", 30, [["Brokkoli", 150, "g", "og"], ["Feta", 50, "g", "kr"]]);
  A.S.plan = { "w0-0-a": { r: "t1", p: 4 } };
  A.mut("kuehlschrank/k1", { n: "Brokkoli", q: 200, e: "g" }, false);
  A.mut("kuehlschrank/k2", { n: "Feta", q: 0, e: "" }, false);
  A.listeBauen();
  const b = Object.values(A.S.liste).find(x => x.n === "Brokkoli");
  gleich(b && b.q, 400, "600 g Bedarf minus 200 g im Kühlschrank");
  wahr(!Object.values(A.S.liste).some(x => x.n === "Feta"), "ohne Menge gilt es als ganz da");
  gleich(A.S.listeInfo.ausKuehlschrank, 2);
});
t("Stück im Kühlschrank werden über Gramm verrechnet", () => {
  frisch();
  A.S.eigene.t1 = testrezept("t1", 30, [["Zucchini", 200, "g", "og"]]);
  A.S.plan = { "w0-0-a": { r: "t1", p: 4 } };
  A.mut("kuehlschrank/k1", { n: "Zucchini", q: 2, e: "Stk" }, false);
  A.listeBauen();
  const z = Object.values(A.S.liste).find(x => x.n === "Zucchini");
  gleich(z && z.q, 300, "800 g Bedarf minus 2 Zucchini à 250 g");
});

gruppe("Wochen-Serie");
t("Der Abschluss merkt sich die Bilanz, die Serie zählt erfüllte Wochen", () => {
  frisch();
  A.S.bilanz = { "2026-40": { ok: false }, "2026-41": { ok: true }, "2026-42": { ok: true } };
  gleich(A.wochenSerie(), 2);
  A.S.sammlung = Object.fromEntries(A.REZEPTE.map(r => [r.id, Date.now()]));
  A.autoWoche();
  A.abschlussAus = {};
  A.wocheAbschliessenJetzt();
  const b = A.S.bilanz[A.wocheSchluessel(0)];
  wahr(b, "Bilanz geschrieben");
  wahr(b.protein > 0 && b.von > 0, "mit Kennzahlen");
});

gruppe("Rezept fotografieren");
t("Erkannte Rezepte landen in der Sammlung, das erste öffnet sich zum Gegenlesen", () => {
  frisch();
  A.fotoErgebnis({ rezepte: [
    { n: "Linsensuppe", port: 4, akt: 15, min: 40, typ: "haupt", z: ["200 g rote Linsen", "1 Möhre"], s: ["Kochen."] },
    { n: "Porridge", typ: "fruehstueck", z: ["50 g Haferflocken"] }] });
  const l = Object.values(A.S.eigene).map(r => A.rezeptNorm(r));
  gleich(l.length, 2);
  const suppe = l.find(r => r.n === "Linsensuppe");
  gleich(suppe.z[0][1], 50, "auf eine Portion heruntergerechnet");
  gleich(suppe.akt, 15, "aktive Zeit aus dem Foto");
  wahr(suppe.pAuto, "Protein rechnet die Tabelle");
  wahr(A.S.sammlung[suppe.id], "in der Sammlung");
  wahr(A.nf && A.nf.n === "Linsensuppe", "Formular offen");
});
t("Gegenlesen und Speichern behält, was das Foto mitgebracht hat", () => {
  frisch();
  A.fotoErgebnis({ rezepte: [{ n: "Kürbissuppe", akt: 20, m: [9, 10, 11], nut: ["eisen"], z: ["500 g Kürbis"] }] });
  A.nfSpeichern();
  const r = Object.values(A.S.eigene)[0];
  gleich(r.akt, 20); gleich(r.m, [9, 10, 11]); gleich(r.nut, ["eisen"]);
});
t("Fehler werden verständlich gemeldet, ohne etwas anzulegen", () => {
  frisch();
  A.fotoErgebnis({ fehler: "Im Worker ist noch kein GEMINI_KEY hinterlegt." });
  gleich(Object.keys(A.S.eigene).length, 0);
  A.fotoErgebnis({ rezepte: [{ z: ["1 Ei"] }] });
  gleich(Object.keys(A.S.eigene).length, 0, "ohne Namen kein Rezept");
});

gruppe("Ansichten");
t("Woche, Regeln, Lebensmittel und Portionen zeichnen sich", () => {
  frisch();
  A.autoWoche();
  A.tagOffen = { "w0-1": true };
  const html = A.vWoche();
  wahr(html.includes("Reste"), "Restezeile fehlt");
  wahr(html.includes("regelchip"), "Regelstand fehlt");
  ["regeln", "lebensmittel", "portionen"].forEach(b => { A.mehrBlatt = b; wahr(A.MEHR_BLATT[b]().length > 100, b); });
});

bilanz();
