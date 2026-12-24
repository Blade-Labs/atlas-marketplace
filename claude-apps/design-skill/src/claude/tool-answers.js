// Reads what connectors answer. A small answer comes as data, a large one as a file inside it.

/** All the text of an answer. */
export const textOf = (answer) =>
  (answer?.content || [])
    .filter((block) => block.type === "text")
    .map((block) => block.text)
    .join("\n") || (typeof answer?.payload === "string" ? answer.payload : "");

/** The data of an answer, wherever it stands. */
export function dataOf(answer) {
  const found = [];
  for (const block of answer?.content || []) {
    try {
      if (block.resource?.blob) {
        found.unshift(
          JSON.parse(
            new TextDecoder().decode(bytesFromBase64(block.resource.blob)),
          ),
        );
      } else if (block.resource?.text)
        found.unshift(JSON.parse(block.resource.text));
      else if (block.type === "text") found.push(JSON.parse(block.text));
    } catch {
      // Not data. Another block may be.
    }
  }
  for (const value of [answer?.structuredContent, answer?.payload]) {
    if (value && typeof value === "object" && !value.preview) found.push(value);
  }
  const data = found.find((value) => value && typeof value === "object") || {};
  return data.data && !Array.isArray(data.data) ? data.data : data;
}

const bytesFromBase64 = (text) =>
  Uint8Array.from(atob(text), (character) => character.charCodeAt(0));

/** A data address as a file, or null if it is none. */
export function blobFromDataUrl(url) {
  const [, head, isBase64, body] =
    /^data:([^,]*?)(;base64)?,([\s\S]*)$/.exec(url || "") || [];
  if (body === undefined) return null;
  const type = head.split(";")[0] || "image/png";
  try {
    if (isBase64)
      return new Blob([bytesFromBase64(body.replace(/\s/g, ""))], { type });
    return new Blob(
      [/%[0-9a-f]{2}/i.test(body) ? decodeURIComponent(body) : body],
      { type },
    );
  } catch {
    return null;
  }
}

/** A picture written as text somewhere in an answer. */
export const pictureInText = (text) =>
  blobFromDataUrl(
    /data:image\/[\w.+-]+;base64,[A-Za-z0-9+/=\s]+/.exec(text)?.[0],
  );
