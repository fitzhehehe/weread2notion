const KEYS = {
  saved: "xiuyixia.saved",
  recent: "xiuyixia.recent",
  queries: "xiuyixia.queries",
  steps: "xiuyixia.steps",
  tools: "xiuyixia.tools",
  fixed: "xiuyixia.fixed",
  text: "xiuyixia.text"
};

function readValue(key) {
  try {
    const value = wx.getStorageSync(key);
    return value === "" || value == null ? null : value;
  } catch (error) {
    return null;
  }
}

function writeValue(key, value) {
  try {
    wx.setStorageSync(key, value);
  } catch (error) {
    return;
  }
}

function removeValue(key) {
  try {
    wx.removeStorageSync(key);
  } catch (error) {
    return;
  }
}

function readList(key) {
  const value = readValue(key);
  if (Array.isArray(value)) return value;
  if (typeof value === "string") {
    try {
      const parsed = JSON.parse(value);
      return Array.isArray(parsed) ? parsed : [];
    } catch (error) {
      return [];
    }
  }
  return [];
}

function writeList(key, value) {
  writeValue(key, value);
}

function readMap(key) {
  const value = readValue(key);
  if (value && typeof value === "object" && !Array.isArray(value)) return value;
  if (typeof value === "string") {
    try {
      const parsed = JSON.parse(value);
      return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : {};
    } catch (error) {
      return {};
    }
  }
  return {};
}

function rememberRecent(id) {
  writeList(KEYS.recent, [id].concat(readList(KEYS.recent).filter((item) => item !== id)).slice(0, 8));
}

function rememberQuery(query) {
  writeList(KEYS.queries, [query].concat(readList(KEYS.queries).filter((item) => item !== query)).slice(0, 6));
}

function toggleInList(key, id) {
  const current = readList(key);
  const next = current.indexOf(id) >= 0 ? current.filter((item) => item !== id) : [id].concat(current);
  writeList(key, next);
  return next.indexOf(id) >= 0;
}

function doneSteps(id) {
  const current = readMap(KEYS.steps)[id];
  return Array.isArray(current) ? current : [];
}

function writeDoneSteps(id, indexes) {
  const all = readMap(KEYS.steps);
  all[id] = indexes;
  writeValue(KEYS.steps, all);
}

function checkedTools(id) {
  const current = readMap(KEYS.tools)[id];
  return Array.isArray(current) ? current : [];
}

function writeCheckedTools(id, names) {
  const all = readMap(KEYS.tools);
  all[id] = names;
  writeValue(KEYS.tools, all);
}

function isLarge() {
  return readValue(KEYS.text) === "large";
}

function setLarge(large) {
  if (large) writeValue(KEYS.text, "large");
  else removeValue(KEYS.text);
  const app = getApp();
  if (app) app.globalData.large = large;
}

module.exports = {
  KEYS,
  readList,
  writeList,
  rememberRecent,
  rememberQuery,
  toggleSaved(id) {
    return toggleInList(KEYS.saved, id);
  },
  toggleFixed(id) {
    return toggleInList(KEYS.fixed, id);
  },
  doneSteps,
  writeDoneSteps,
  checkedTools,
  writeCheckedTools,
  isLarge,
  setLarge
};
