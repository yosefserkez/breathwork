export interface Source {
  title: string
  publisher: string
  url: string
}

/** Every health claim in the app points to one of these. */
export const sources = {
  nccih: {
    title: "Relaxation Techniques: What You Need To Know",
    publisher: "US National Center for Complementary and Integrative Health",
    url: "https://www.nccih.nih.gov/health/relaxation-techniques-what-you-need-to-know",
  },
  nhs: {
    title: "Breathing exercises for stress",
    publisher: "NHS, UK",
    url: "https://www.nhs.uk/mental-health/self-help/guides-tools-and-activities/breathing-exercises-for-stress/",
  },
  metaAnalysis: {
    title: "Effect of breathwork on stress and mental health: a meta-analysis of randomised-controlled trials",
    publisher: "Scientific Reports, 2023",
    url: "https://doi.org/10.1038/s41598-022-27247-y",
  },
  laborde: {
    title: "Effects of voluntary slow breathing on heart rate and heart rate variability: a systematic review and meta-analysis",
    publisher: "Neuroscience & Biobehavioral Reviews, 2022",
    url: "https://doi.org/10.1016/j.neubiorev.2022.104711",
  },
  balban: {
    title: "Brief structured respiration practices enhance mood and reduce physiological arousal",
    publisher: "Cell Reports Medicine, 2023",
    url: "https://doi.org/10.1016/j.xcrm.2022.100895",
  },
  boxReview: {
    title: "Systematic review of randomised controlled trials evaluating box breathing",
    publisher: "Applied Psychophysiology and Biofeedback, 2026",
    url: "https://doi.org/10.1007/s10484-026-09812-7",
  },
  comparison: {
    title: "Comparing the effects of square, 4-7-8, and 6 breaths-per-minute breathing conditions",
    publisher: "Applied Psychophysiology and Biofeedback, 2025",
    url: "https://doi.org/10.1007/s10484-025-09688-z",
  },
  coherentTrial: {
    title: "Effect of coherent breathing on mental health and wellbeing: a randomised placebo-controlled trial",
    publisher: "Scientific Reports, 2023",
    url: "https://doi.org/10.1038/s41598-023-49279-8",
  },
  nostrilReview: {
    title: "Effectiveness of alternative nostril breathing on blood pressure: a systematic review and meta-analysis",
    publisher: "Complementary Medicine Research, 2024",
    url: "https://doi.org/10.1159/000539707",
  },
  beeReview: {
    title: "Effects of Bhramari Pranayama on health: a systematic review",
    publisher: "Journal of Traditional and Complementary Medicine, 2018",
    url: "https://doi.org/10.1016/j.jtcme.2017.02.003",
  },
  fastReview: {
    title: "High ventilation breathwork practices: an overview of their effects, mechanisms, and considerations",
    publisher: "Neuroscience & Biobehavioral Reviews, 2023",
    url: "https://doi.org/10.1016/j.neubiorev.2023.105453",
  },
  fastTrial: {
    title: "Effects of brief remote high ventilation breathwork with retention: a randomised placebo-controlled trial",
    publisher: "Scientific Reports, 2024",
    url: "https://doi.org/10.1038/s41598-024-64254-7",
  },
  wimHofSafety: {
    title: "Safety warnings",
    publisher: "Wim Hof Method",
    url: "https://wimhofmethod.com/safety-warnings",
  },
  blackout: {
    title: "Fatal and nonfatal drowning outcomes related to dangerous underwater breath-holding behaviors",
    publisher: "CDC Morbidity and Mortality Weekly Report, 2015",
    url: "https://pubmed.ncbi.nlm.nih.gov/25996093/",
  },
  kapalabhatiCase: {
    title: "Kapalabhati pranayama: breath of fire or cause of pneumothorax? A case report",
    publisher: "Chest, 2004",
    url: "https://doi.org/10.1378/chest.125.5.1951",
  },
} satisfies Record<string, Source>

export type SourceId = keyof typeof sources
