// All customer-facing text, in English and Danish.
// Danish to be checked by a Danish colleague.

import {
  type ChecklistId,
  type MachineLocation,
  type MissingKey,
  type NextStepId,
  type PhotoId,
} from "../lib/data";

const en = {
  title: "Installation prep",
  greeting: "Thank you for choosing Unicontrol",
  loading: "Loading…",
  step: "Step {step} of {total}",
  langEn: "EN",
  langDa: "DA",
  language: "Language",
  linkState: {
    invalid: {
      title: "This link does not work",
      text: "Check that you opened the whole link. If it still does not work, contact the person who sent it to you.",
    },
    expired: {
      title: "This link has expired",
      text: "Contact the person who sent it to you and ask for a new link.",
    },
    revoked: {
      title: "This link is no longer active",
      text: "Contact the person who sent it to you if you still need to send information.",
    },
    submitted: {
      title: "Thank you, we have your answers",
      text: "The answers for this order have already been sent. Contact us if something has changed.",
    },
  },
  back: "Back",
  next: "Next",
  send: "Send",
  sending: "Sending…",
  sendFailed: "Could not send. Check your connection and try again.",
  stillMissing: "Please fill in:",
  saveState: { saving: "Saving…", saved: "Saved", failed: "Not saved – check your connection" },

  // Step 1
  headline: "Save a day on your installation",
  introCustomer:
    "A few answers and photos help the technician bring the right parts, so your machine is back at work sooner.",
  introDealer:
    "A few answers and photos help the technician bring the right parts, so your workshop is free sooner.",
  machineTitle: "Your machine",
  machineLede: "Check what we already know and fill in the rest.",
  tagKnown: "Please check",
  tagMissing: "Missing",
  brand: "Brand",
  model: "Model",
  operatingWeight: "Operating weight (tonnes)",
  weightHint: "For example 9.1",
  year: "Year",
  yearHint: "For example 2019",
  acOnRoof: "AC unit on the cab roof",
  tiltrotatorBrand: "Tiltrotator brand",
  oldSystem: "Old machine-control system fitted",
  chooseOne: "Choose one",
  other: "Other – write it",
  otherPlaceholder: "Write the name",
  yes: "Yes",
  no: "No",
  notSure: "Not sure",

  // Step 2
  photosTitle: "Photos of your machine",
  photosLede: "Take one photo for each item. If a photo is not good, take it again.",
  takePhoto: "Take photo",
  retake: "Retake",
  statusDone: "Done",
  statusTodo: "To do",
  statusUploading: "Uploading…",
  statusFailed: "Not uploaded",
  tryAgain: "Try again",
  photoAlt: "Photo: {title}",
  becauseCatD6: "Added because the machine is a Cat D6",
  markHint:
    "Optional, for a better measurement: print the measuring mark and tape it flat on the side of the boom before you take this photo.",
  markLink: "Measuring mark (PDF)",
  // The email staff send with the link (copied in the staff portal; we send no email ourselves).
  email: [
    "Hello,",
    "",
    "Thank you for choosing Unicontrol. Before we come to install, we would like to know a bit more about the machine, so the installation can be done in one day.",
    "",
    "Open the link on your phone and answer the questions. It takes about 10 minutes, and you take a few photos of the machine:",
    "{url}",
    "",
    "If you can, print the attached measuring mark (A4, at 100%) and tape it on the side of the boom before you take the photo of the left side. Then we can measure the boom and stick and bring the right cables.",
    "",
    "The link works for 30 days. Feel free to share it with the machine's driver.",
    "",
    "Kind regards",
  ].join("\n"),
  // The printable measuring mark (public/measuring-mark.pdf, made by `npm run mark:pdf`).
  mark: {
    title: "Measuring mark",
    steps: [
      "Print this page on A4 at 100% (actual size), not \"fit to page\".",
      "Lower the bucket to the ground with the arm stretched forward.",
      "Tape the mark flat on the left side of the boom, about halfway along, with one edge along the boom.",
      "Take the left-side photo from straight to the side, about 10 m away.",
    ],
    check: "This line should be exactly 10 cm on paper. If it is not, print again at 100%.",
  },
  photosText: {
    "rotation-sensor": {
      title: "Tiltrotator rotation sensor",
      tip: "Show where the cable comes out of the tiltrotator.",
    },
    "side-left": {
      title: "Whole machine, left side",
      tip: "Stand straight to the side, about 10 m away. Put the bucket on the ground with the arm stretched forward, so the whole machine and arm fit. We measure the boom and stick on this photo.",
    },
    "side-right": {
      title: "Whole machine, right side",
      tip: "Step back so the whole machine fits.",
    },
    "cab-roof": {
      title: "Cab roof, from above",
      tip: "Show the roof and railing, with any AC unit, beacon or lights. It shows where the antennas can go: roof, railing or mast. Only take it from a safe spot.",
    },
    "swing-joint": {
      title: "Boom foot and swing joint",
      tip: "Take it from the side. This is where the boom and swing sensors go.",
    },
    "tiltrotator-plate": {
      title: "Tiltrotator type plate",
      tip: "Get close, so make, model and serial number can be read. Engcon needs the serial number.",
    },
    "power-point": {
      title: "Power point",
      tip: "Show the fuse box or a power socket. It tells us if the machine is 12 or 24 V and where to take power from.",
    },
    "d6-connector": {
      title: "Connector under the armrest",
      tip: "Show the connector under the armrest, with the cover off if it has one.",
    },
  } satisfies Record<PhotoId, { title: string; tip: string }>,

  // Step 3
  installTitle: "Installation",
  machineLocation: "Where is the machine during installation?",
  locations: {
    YARD: "Our yard",
    SITE: "On a site",
    DEALER: "At a dealer",
  } satisfies Record<MachineLocation, string>,
  installationWeek: "Preferred installation week",
  weekValue: "Week {week}, {year}",
  contactTitle: "Who meets the technician?",
  contactName: "First name",
  contactPhone: "Phone number",
  beforeVisit: "Before the visit",
  checklistHint: "Tick what is ready. You can also come back to this closer to the day.",
  checks: {
    battery: "Battery charged",
    fuel: "Fuel tank filled",
    cab: "Cab cleared of tools and loose items",
    parked: "Machine parked on firm ground, easy to reach",
  } satisfies Record<ChecklistId, string>,

  // Step 4
  summaryTitle: "Check and send",
  summaryLede: "Look through your answers. Go back to change anything.",
  machine: "Machine",
  photos: "Photos",
  photosTaken: "{taken} of {total} photos taken",
  installation: "Installation",
  checklist: "Checklist",
  checkedCount: "{checked} of {total} ready",
  notAnswered: "Not answered",
  filledByTitle: "Who filled in the form?",
  filledByHint: "So we know who to ask if something is unclear.",
  filledByName: "Your first name",

  // After sending
  thanks: "Thanks, that's everything we need.",
  whatNext: "What happens next",
  nextSteps: {
    kit: "We prepare the kit for your machine",
    briefing: "Your technician gets a briefing for this machine",
    date: "We confirm the installation date with you",
  } satisfies Record<NextStepId, string>,
  feedback: "Tell us what you think",

  // Why a step cannot go on yet
  missing: {
    brand: "Brand",
    model: "Model",
    operatingWeight: "Operating weight, for example 9.1",
    year: "Year, for example 2019",
    acOnRoof: "AC unit on the cab roof",
    tiltrotatorBrand: "Tiltrotator brand",
    oldSystem: "Old machine-control system",
    photos: "All photos",
    machineLocation: "Where the machine is",
    installationWeek: "Installation week",
    contactName: "First name of the person who meets the technician",
    contactPhone: "Phone number, at least 8 digits",
    filledBy: "Your first name (who filled in the form)",
  } satisfies Record<MissingKey, string>,

  // Camera
  takeItLikeThis: "Take it like this",
  examplePhoto: "Example photo",
  exampleComing: "Example photo coming",
  exampleAlt: "Example for {title}",
  cancel: "Cancel",
  chooseInstead: "Choose a photo instead",
  cameraBlocked: "The camera could not open.",
  usePhoto: "Use photo",
  shutter: "Take photo: {title}",
  justTaken: "Photo just taken",
};

const da: typeof en = {
  title: "Klargøring til montering",
  greeting: "Tak fordi I valgte Unicontrol",
  loading: "Indlæser…",
  step: "Trin {step} af {total}",
  langEn: "EN",
  langDa: "DA",
  language: "Sprog",
  linkState: {
    invalid: {
      title: "Linket virker ikke",
      text: "Tjek at du har åbnet hele linket. Virker det stadig ikke, så kontakt den person, der sendte det til dig.",
    },
    expired: {
      title: "Linket er udløbet",
      text: "Kontakt den person, der sendte det til dig, og bed om et nyt link.",
    },
    revoked: {
      title: "Linket er ikke længere aktivt",
      text: "Kontakt den person, der sendte det til dig, hvis du stadig skal sende oplysninger.",
    },
    submitted: {
      title: "Tak, vi har modtaget jeres svar",
      text: "Svarene til denne ordre er allerede sendt. Kontakt os, hvis noget har ændret sig.",
    },
  },
  back: "Tilbage",
  next: "Næste",
  send: "Send",
  sending: "Sender…",
  sendFailed: "Kunne ikke sende. Tjek forbindelsen og prøv igen.",
  stillMissing: "Udfyld venligst:",
  saveState: { saving: "Gemmer…", saved: "Gemt", failed: "Ikke gemt – tjek forbindelsen" },

  headline: "Spar en dag på monteringen",
  introCustomer:
    "Et par svar og billeder hjælper teknikeren med at tage de rigtige dele med, så maskinen hurtigere kommer i arbejde igen.",
  introDealer:
    "Et par svar og billeder hjælper teknikeren med at tage de rigtige dele med, så værkstedet hurtigere bliver frit.",
  machineTitle: "Jeres maskine",
  machineLede: "Tjek det, vi allerede ved, og udfyld resten.",
  tagKnown: "Tjek venligst",
  tagMissing: "Mangler",
  brand: "Mærke",
  model: "Model",
  operatingWeight: "Driftsvægt (ton)",
  weightHint: "For eksempel 9,1",
  year: "Årgang",
  yearHint: "For eksempel 2019",
  acOnRoof: "Aircondition på taget af førerhuset",
  tiltrotatorBrand: "Mærke på tiltrotatoren",
  oldSystem: "Der sidder et gammelt maskinstyringssystem",
  chooseOne: "Vælg en",
  other: "Andet – skriv det",
  otherPlaceholder: "Skriv navnet",
  yes: "Ja",
  no: "Nej",
  notSure: "Ved ikke",

  photosTitle: "Billeder af maskinen",
  photosLede: "Tag ét billede til hvert punkt. Er et billede ikke godt, så tag det om.",
  takePhoto: "Tag billede",
  retake: "Tag om",
  statusDone: "Færdig",
  statusUploading: "Uploader…",
  statusFailed: "Ikke uploadet",
  tryAgain: "Prøv igen",
  statusTodo: "Mangler",
  photoAlt: "Billede: {title}",
  becauseCatD6: "Med, fordi maskinen er en Cat D6",
  markHint:
    "Valgfrit, for en bedre opmåling: print opmålingsmærket og tape det fladt på siden af bommen, før I tager billedet.",
  markLink: "Opmålingsmærke (PDF)",
  email: [
    "Hej,",
    "",
    "Tak fordi I valgte Unicontrol. Inden vi kommer ud og monterer, vil vi gerne vide lidt mere om maskinen, så monteringen kan klares på én dag.",
    "",
    "Åbn linket på telefonen og besvar spørgsmålene. Det tager cirka 10 minutter, og I skal tage et par billeder af maskinen:",
    "{url}",
    "",
    "Print gerne det vedhæftede opmålingsmærke (A4, i 100 %) og tape det på siden af bommen, før I tager billedet af venstre side. Så kan vi måle bom og stik og have de rigtige kabler med.",
    "",
    "Linket virker i 30 dage. Del det gerne med føreren af maskinen.",
    "",
    "Venlig hilsen",
  ].join("\n"),
  mark: {
    title: "Opmålingsmærke",
    steps: [
      "Print siden på A4 i 100 % (faktisk størrelse), ikke \"tilpas til side\".",
      "Sænk skovlen til jorden med armen strakt frem.",
      "Tape mærket fladt på venstre side af bommen, cirka midt på, med den ene kant langs bommen.",
      "Tag billedet af venstre side lige fra siden, cirka 10 m væk.",
    ],
    check: "Stregen her skal være præcis 10 cm på papiret. Hvis ikke, så print igen i 100 %.",
  },
  photosText: {
    "rotation-sensor": {
      title: "Rotationssensor på tiltrotatoren",
      tip: "Vis, hvor kablet kommer ud af tiltrotatoren.",
    },
    "side-left": {
      title: "Hele maskinen, venstre side",
      tip: "Stil jer lige ud for siden, cirka 10 m væk. Sæt skovlen på jorden med armen strakt frem, så hele maskinen og armen er med. Vi måler bom og stik på dette billede.",
    },
    "side-right": {
      title: "Hele maskinen, højre side",
      tip: "Gå så langt tilbage, at hele maskinen er med.",
    },
    "cab-roof": {
      title: "Førerhusets tag, oppefra",
      tip: "Vis taget og rækværket med eventuel aircondition, rotorblink eller lygter. Så kan vi se, hvor antennerne kan sidde: på taget, rækværket eller en mast. Tag kun billedet et sikkert sted fra.",
    },
    "swing-joint": {
      title: "Bommens fod og svingled",
      tip: "Tag det fra siden. Her skal bom- og svingsensorerne sidde.",
    },
    "tiltrotator-plate": {
      title: "Tiltrotatorens typeskilt",
      tip: "Gå tæt på, så mærke, model og serienummer kan læses. Engcon skal bruge serienummeret.",
    },
    "power-point": {
      title: "Strømudtag",
      tip: "Vis sikringsboksen eller en stikkontakt. Så kan vi se, om maskinen kører 12 eller 24 V, og hvor strømmen kan tages fra.",
    },
    "d6-connector": {
      title: "Stik under armlænet",
      tip: "Vis stikket under armlænet, uden dæksel, hvis der er et.",
    },
  },

  installTitle: "Montering",
  machineLocation: "Hvor står maskinen under monteringen?",
  locations: {
    YARD: "På vores plads",
    SITE: "Ude på en byggeplads",
    DEALER: "Hos en forhandler",
  },
  installationWeek: "Ønsket uge til montering",
  weekValue: "Uge {week}, {year}",
  contactTitle: "Hvem tager imod teknikeren?",
  contactName: "Fornavn",
  contactPhone: "Telefonnummer",
  beforeVisit: "Inden besøget",
  checklistHint: "Sæt kryds ved det, der er klar. I kan også vende tilbage til det tættere på dagen.",
  checks: {
    battery: "Batteriet er ladet",
    fuel: "Tanken er fyldt",
    cab: "Førerhuset er ryddet for værktøj og løse ting",
    parked: "Maskinen står på fast underlag og er nem at komme til",
  },

  summaryTitle: "Tjek og send",
  summaryLede: "Se jeres svar igennem. Gå tilbage, hvis noget skal ændres.",
  machine: "Maskine",
  photos: "Billeder",
  photosTaken: "{taken} af {total} billeder taget",
  installation: "Montering",
  checklist: "Tjekliste",
  checkedCount: "{checked} af {total} klar",
  notAnswered: "Ikke udfyldt",
  filledByTitle: "Hvem har udfyldt formularen?",
  filledByHint: "Så vi ved, hvem vi kan spørge, hvis noget er uklart.",
  filledByName: "Dit fornavn",

  thanks: "Tak, det var det, vi skulle bruge.",
  whatNext: "Det næste, der sker",
  nextSteps: {
    kit: "Vi gør sættet klar til jeres maskine",
    briefing: "Teknikeren får en briefing om den her maskine",
    date: "Vi bekræfter monteringsdatoen med jer",
  },
  feedback: "Fortæl os, hvad I synes",

  missing: {
    brand: "Mærke",
    model: "Model",
    operatingWeight: "Driftsvægt, for eksempel 9,1",
    year: "Årgang, for eksempel 2019",
    acOnRoof: "Aircondition på taget",
    tiltrotatorBrand: "Mærke på tiltrotatoren",
    oldSystem: "Gammelt maskinstyringssystem",
    photos: "Alle billeder",
    machineLocation: "Hvor maskinen står",
    installationWeek: "Uge til montering",
    contactName: "Fornavn på den, der tager imod teknikeren",
    contactPhone: "Telefonnummer, mindst 8 cifre",
    filledBy: "Dit fornavn (hvem der har udfyldt formularen)",
  },

  takeItLikeThis: "Tag det sådan her",
  examplePhoto: "Eksempelbillede",
  exampleComing: "Eksempelbillede kommer",
  exampleAlt: "Eksempel på {title}",
  cancel: "Annuller",
  chooseInstead: "Vælg et billede i stedet",
  cameraBlocked: "Kameraet kunne ikke åbnes.",
  usePhoto: "Brug billedet",
  shutter: "Tag billede: {title}",
  justTaken: "Billedet, du lige har taget",
};

export type Copy = typeof en;
export type Locale = "da" | "en";

export function copyFor(lang: Locale): Copy {
  return lang === "da" ? da : en;
}

export function fill(
  template: string,
  values: Record<string, string | number>,
): string {
  return template.replace(/\{(\w+)\}/g, (_, key: string) =>
    String(values[key] ?? ""),
  );
}

export function initialLang(search: string): Locale {
  const param = new URLSearchParams(search).get("lang");
  if (param === "da" || param === "en") return param;
  return "da";
}
