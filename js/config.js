// Event settings. Everything a new event needs to change lives here or in the Google Sheet.
// This file is public: never put a fleet layout in it.
const EVENT = {
  name: "LoanSharks Fleet Royale",
  tagline: "Three fleets. One ocean. Last fleet afloat wins.",
  // Shown on the Articles of War page. Leave a value as "TBD" until it's decided.
  details: {
    dates: "TBD",
    buyIn: "TBD",
    prizes: "TBD",
    submissions: "Post every drop or completion in the event Discord channel, with the Wise Old Man passphrase visible in the screenshot.",
    orders: "Admirals post their fleet's firing orders (target fleet and square) in the event Discord channel. Shots are resolved in the order they're logged.",
  },

  // Published Google Sheet links: File > Share > Publish to web, then copy the
  // "Web page" link for each tab. Leave them blank to show the built-in sample battle.
  sheets: {
    fleets: "",
    bounties: "",
    report: "",
  },
  refreshSeconds: 60,

  // Fleet colours, in the order the fleets appear on the sheet's Fleets tab.
  colours: ["#e0533d", "#3fb4c9", "#e9c046", "#9b6fd6"],

  // The ships every fleet places. Names and lengths must match the sheet's Fleet tabs.
  ships: [
    { name: "Pirate ship", length: 5, image: "assets/images/pirate-ship.png" },
    { name: "Charter ship", length: 4, image: "assets/images/charter-ship.png" },
    { name: "Sloop", length: 3, image: "assets/images/sloop.png" },
    { name: "Skiff", length: 3, image: "assets/images/skiff.png" },
    { name: "Raft", length: 2, image: "assets/images/raft.png" },
  ],
  gridSize: 10,
};
