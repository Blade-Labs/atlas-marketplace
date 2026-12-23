// What went wrong, in plain words.

const WORDS = {
  rate_limited:
    "You have reached a limit in Claude for now. Your work is kept. Try again later.",
  session_expired: "Sign in to Claude again, then try once more.",
  refused: "Claude would not do this one. Change the words and try again.",
  not_granted:
    "This app needs your permission to use Claude. Reload the page to be asked again.",
  sampling_disabled: "Claude is not available in this account.",
};

export const wasStopped = (error) => error?.code === "cancelled";

export const inPlainWords = (error) =>
  WORDS[error?.code] || "Something went wrong on the way. Try again.";
