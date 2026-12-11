// Event settings. Everything a new event needs to change lives here or in the Google Sheet.
// This file is public: never put a pirate layout in it.
const EVENT = {
  name: "LoanSharks Pirate Hunt",
  tagline: "Every fleet hunts its own pirates. First to sink them all wins.",
  // Shown on the Hunter's Code page. Leave a value as "TBD" until it's decided.
  details: {
    dates: "TBD",
    buyIn: "TBD",
    prizes: "TBD",
    submissions: "Post every drop or completion in the event Discord channel, with the Wise Old Man passphrase visible in the screenshot.",
    orders: "Admirals post their fleet's firing orders (one square per shot) in the event Discord channel. Shots are resolved in the order they're logged.",
  },

  // Published Google Sheet links: File > Share > Publish to web, then copy the
  // link for each tab ("Web page" or "Comma-separated values" both work). Leave them blank to show the sample hunt.
  sheets: {
    fleets: "https://docs.google.com/spreadsheets/d/e/2PACX-1vTj-Raz5TmrQb_gXu1GhckmaN-vjknQfF-EaLkXcAxypAshShKGwQcsGhHe9Yl5Jd_pwuMfD0cQDGqd/pubhtml?gid=590386108&single=true",
    bounties: "https://docs.google.com/spreadsheets/d/e/2PACX-1vTj-Raz5TmrQb_gXu1GhckmaN-vjknQfF-EaLkXcAxypAshShKGwQcsGhHe9Yl5Jd_pwuMfD0cQDGqd/pubhtml?gid=1298742667&single=true",
    report: "https://docs.google.com/spreadsheets/d/e/2PACX-1vTj-Raz5TmrQb_gXu1GhckmaN-vjknQfF-EaLkXcAxypAshShKGwQcsGhHe9Yl5Jd_pwuMfD0cQDGqd/pubhtml?gid=1411783626&single=true",
  },
  refreshSeconds: 60,

  // Admiral's Deck: lets each Admiral fire from the site with their fleet's passphrase.
  // Paste the Web app URL of sheet-template/fire-endpoint.gs here (it ends in /exec).
  // Blank: the Deck shows only while the site runs the sample hunt, so you can try it.
  fireUrl: "https://script.google.com/macros/s/AKfycbwNvIMSxkl31Uj34pKjFfopi8jMBPPDgAkD7BbNmDZWfrUnsQ7hHkvqHSvrdAldoFRbcg/exec",

  // Fleet colours, in the order the fleets appear on the sheet's Fleets tab.
  // The sheet holds up to 8 fleets; the site shows every fleet named on its Fleets tab.
  colours: ["#e0533d", "#3fb4c9", "#e9c046", "#9b6fd6", "#5fbf6a", "#e48bc0", "#f08a3c", "#c9c2b0"],

  // The pirate ships every fleet hunts. Names and lengths must match the sheet's Pirates tabs and deal_pirates.py.
  ships: [
    { name: "Pirate ship", length: 5, image: "assets/images/pirate-ship.png" },
    { name: "Charter ship", length: 4, image: "assets/images/charter-ship.png" },
    { name: "Sloop", length: 3, image: "assets/images/sloop.png" },
    { name: "Skiff", length: 3, image: "assets/images/skiff.png" },
    { name: "Raft", length: 2, image: "assets/images/raft.png" },
  ],
  gridSize: 10,
};
