const data = require("./data");

const categoryMap = {};
const guideMap = {};
const strategyMap = {};
const triageMap = {};

data.categories.forEach((item) => {
  categoryMap[item.id] = item;
});
data.guides.forEach((item) => {
  guideMap[item.id] = item;
});
(data.strategies || []).forEach((item) => {
  strategyMap[item.id] = item;
});
(data.triage || []).forEach((item) => {
  triageMap[item.id] = item;
});

function scoreText(needle, fields) {
  const haystack = fields.join(" ").toLowerCase();
  let score = 0;
  if (fields[0] && fields[0].toLowerCase().indexOf(needle) >= 0) score += 5;
  if (haystack.indexOf(needle) >= 0) score += 1;
  needle.split(/\s+/).forEach((part) => {
    if (part && haystack.indexOf(part) >= 0) score += 1;
  });
  return score;
}

function guideSearchFields(guide) {
  const category = categoryMap[guide.category] || { name: "" };
  return [guide.title, guide.summary, category.name]
    .concat(guide.aliases || [])
    .concat(guide.diagnose || [])
    .concat(guide.tools || [])
    .concat(guide.safety || [])
    .concat(guide.stopIf || [])
    .concat((guide.steps || []).reduce((list, step) => list.concat([step.title, step.detail]), []));
}

function searchGuides(query) {
  const needle = String(query || "").trim().toLowerCase();
  if (!needle) return [];
  return data.guides
    .map((guide) => {
      const aliases = guide.aliases || [];
      let score = scoreText(needle, guideSearchFields(guide));
      if (aliases.some((alias) => alias.toLowerCase().indexOf(needle) >= 0)) score += 4;
      return { guide, score };
    })
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score)
    .map((item) => item.guide);
}

function searchStrategies(query) {
  const needle = String(query || "").trim().toLowerCase();
  if (!needle) return [];
  return (data.strategies || [])
    .map((plan) => ({
      plan,
      score: scoreText(needle, [plan.title, plan.when]
        .concat(plan.aliases || [])
        .concat(plan.order || [])
        .concat(plan.avoid || [])
        .concat((plan.guides || []).map((id) => guideMap[id] && guideMap[id].title).filter(Boolean)))
    }))
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score)
    .map((item) => item.plan);
}

function decorateGuide(guide, store) {
  const category = categoryMap[guide.category] || { name: "" };
  const done = store.doneSteps(guide.id).filter((index) => index >= 0 && index < guide.steps.length).length;
  return {
    id: guide.id,
    title: guide.title,
    summary: guide.summary,
    categoryName: category.name,
    difficulty: guide.difficulty,
    minutes: guide.minutes,
    done,
    total: guide.steps.length,
    fixed: store.readList(store.KEYS.fixed).indexOf(guide.id) >= 0
  };
}

module.exports = {
  data,
  categoryMap,
  guideMap,
  strategyMap,
  triageMap,
  searchGuides,
  searchStrategies,
  decorateGuide
};
