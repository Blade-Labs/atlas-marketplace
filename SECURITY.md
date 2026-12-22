# Private reports

Keep untrusted code out of the publisher. Report a suspected leak, vulnerability, rights dispute or unexpected write through an approved private Blade Labs maintainer channel. During this local pilot use the repository owner's existing private contact. Before public submissions, enable private vulnerability reporting and name the triage owner and backup.

Include app ID, version, host, release digest, expected and actual behavior, and a minimal fictional reproduction. Never include a real account record or secret.

The website is static and has no accounts. Answers and saved files stay in the user's browser. The search engine settings do not hide it: anyone with the address can open a published build, so never publish anything that has to stay private. An app runs in a frame on the site's own origin. That is a boundary for reviewed templates and not a sandbox, so a way for listing text to run as code is a serious report.

Freeze affected releases and approvals, investigate the exact revision and follow docs/CI.md. Restore distribution only after independent verification. Never run candidate scripts or install a suggested skill to reproduce a report.
