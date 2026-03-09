function getProperty(page, propertyName) {
  return page.properties?.[propertyName] ?? null;
}

export function getPlainText(value) {
  if (!value) return "";

  if (value.type === "title") {
    return (value.title ?? []).map((part) => part.plain_text ?? "").join("").trim();
  }

  if (value.type === "rich_text") {
    return (value.rich_text ?? []).map((part) => part.plain_text ?? "").join("").trim();
  }

  if (value.type === "url") {
    return value.url ?? "";
  }

  if (value.type === "number") {
    return value.number == null ? "" : String(value.number);
  }

  if (value.type === "select") {
    return value.select?.name ?? "";
  }

  if (value.type === "multi_select") {
    return (value.multi_select ?? []).map((item) => item.name).join(", ");
  }

  if (value.type === "formula") {
    const formula = value.formula;
    if (!formula) return "";
    if (formula.type === "string") return formula.string ?? "";
    if (formula.type === "number") return formula.number == null ? "" : String(formula.number);
    if (formula.type === "boolean") return formula.boolean ? "true" : "false";
    if (formula.type === "date") return formula.date?.start ?? "";
  }

  return "";
}

export function getDateStart(page, propertyName) {
  const property = getProperty(page, propertyName);
  if (!property) return null;
  if (property.type === "date") return property.date?.start ?? null;
  if (property.type === "formula" && property.formula?.type === "date") {
    return property.formula.date?.start ?? null;
  }
  return null;
}

export function getTitleText(page, propertyName) {
  return getPlainText(getProperty(page, propertyName));
}

export function getRichTextText(page, propertyName) {
  return getPlainText(getProperty(page, propertyName));
}

export function buildTitleProperty(content) {
  return {
    title: [
      {
        type: "text",
        text: {
          content: content || "Untitled",
        },
      },
    ],
  };
}

export function buildRichTextProperty(content) {
  return {
    rich_text: content
      ? [
          {
            type: "text",
            text: {
              content,
            },
          },
        ]
      : [],
  };
}

export function buildDateProperty(start) {
  return {
    date: start
      ? {
          start,
        }
      : null,
  };
}

export function buildUrlProperty(url) {
  return {
    url: url || null,
  };
}
