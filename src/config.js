import { PageSizes } from "pdf-lib";

const defaultGap = 18;
const defaultPageSizeName = "Letter";
const defaultPagesPerSheet = 4;

function safeLocalStorageGet(key, defaultValue) {
  try {
    return localStorage.getItem(key) ?? defaultValue;
  } catch {
    // ignore error, assume permission denied or feature not present
    return defaultValue;
  }
}
function safeLocalStorageSet(key, value) {
  try {
    localStorage.setItem(key, value);
  } catch {
    // ignore error, assume permission denied or feature not present
  }
}

function getQueryParameters() {
  return window.location.search
    ? new URLSearchParams(window.location.search)
    : undefined;
}

function getQueryParameter(key, defaultValue) {
  return getQueryParameters()?.get(key) ?? defaultValue;
}

export function getConfig(key, defaultValue) {
  return getQueryParameter(key) ?? safeLocalStorageGet(key) ?? defaultValue;
}

export function setConfig(key, value) {
  safeLocalStorageSet(key, value);
}

function createGetParsedInt(key, defaultValue, isValid) {
  return () => {
    const value = getConfig(key, defaultValue);

    let parsed;
    if (typeof value === "string") {
      parsed = parseInt(value, "10");
    } else if (typeof value === "number") {
      parsed = value;
    }

    return Number.isFinite(parsed) && isValid(parsed) ? parsed : defaultValue;
  };
}

export function getPageSize() {
  let pageSizeName = getConfig("pageSizeName", defaultPageSizeName);

  if (!PageSizes[pageSizeName]) {
    console.error(
      `unsupported page size name ${pageSizeName}, defaulting to ${defaultPageSizeName}`,
    );
    pageSizeName = defaultPageSizeName;
  }

  const [width, height] = PageSizes[pageSizeName];

  return {
    height,
    pageSize: PageSizes[pageSizeName],
    width,
  };
}

export const getGap = createGetParsedInt("gap", defaultGap, (value) => value >= 0);
export const getPagesPerSheet = createGetParsedInt(
  "pagesPerSheet",
  defaultPagesPerSheet,
  (value) => value >= 1,
);
