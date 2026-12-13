// Coordinates refer to unscaled CSS pixels on the public source. The camera
// and capture check share these anchors. Keep the original pixels local.
export const figures = {
  loss: {
    source: "kaplan", width: 1390, height: 599, selector: "figure", indexes: [0, 1],
    anchors: {
      fable: [581,408,"Fable 5.2: 0.237"], astra: [1299,428,"GPT-6.2 Astra: 0.761"],
      claude: [595,459,"Nov 2026: 0.225"], openai: [1299,472,"Unreleased model: 0.732"],
    },
  },
  index: {
    source: "kaplan", width: 922, height: 735, selector: "figure", indexes: [2],
    anchors: {
      fable: [756,170,"Fable 5.2: 179.4"], astra: [784,185,"GPT-6.2 Astra: 176.4"],
      mythos: [670,227,"Mythos Preview: 168.0"], last: [780,135,"Nov 2026: 186.3"],
    },
  },
  scatter: {
    source: "kaplan", width: 1390, height: 600, selector: "figure", indexes: [3,4],
    anchors: {
      gpt: [890,414,"GPT-4o: 127.3"], one: [890,342,"o1: 142.5"],
      four: [956,369,"GPT-4.5: 136.8"], three: [895,312,"o3: 148.8"],
    },
  },
  epoch: {
    source: "epoch", width: 1416, height: 1043, selector: "table", indexes: [0],
    anchors: {
      astra: [547,80,"GPT-6.2 Astra OpenAI Nov. 17, 2026"],
      fable: [1044,80,"Claude Fable 5.2 Anthropic Nov. 9, 2026"],
      total: [708,207,"ECI score Best score 172 171 169 172"],
      game: [708,352,"SpireClimb Best score 51% 41% 34% 15%"],
      code: [708,927,"MirrorCode Best score 99% 68% 60% 99%"],
    },
  },
  // METR publishes OpenAI's figure with a light background and a shaded
  // interval. These are image coordinates normalized to a 912 px width.
  openai: {
    source: "metr", width: 912, height: 758.784, pixels: [6000,4992],
    url: "https://metr.org/assets/images/pretraining-loss-acceleration/logloss_openai_overlay_full.png",
    sha256: "203b4fe32efc2e6ca4c387b84769df6f58d0ec515a7c4f1d05cb236a51be2554",
    anchors: { twins: [499,381], astra: [722,534], internal: [722,565] },
  },
} as const;
export type Figure = keyof typeof figures;
