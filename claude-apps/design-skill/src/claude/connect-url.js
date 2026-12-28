/** Opens Claude's own window for adding a connector, already filled in. */
export function connectUrl(connectorName, connectorUrl) {
  const query = new URLSearchParams({
    modal: "add-custom-connector",
    connectorName,
    connectorUrl,
  });
  return `https://claude.ai/customize/connectors?${query.toString().replaceAll("+", "%20")}`;
}
