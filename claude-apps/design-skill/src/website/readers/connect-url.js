/** Opens Claude's own window for adding a connector, already filled in. */
export const connectUrl = (name, url) =>
  `https://claude.ai/customize/connectors?modal=add-custom-connector&connectorName=${name}&connectorUrl=${encodeURIComponent(url)}`;
