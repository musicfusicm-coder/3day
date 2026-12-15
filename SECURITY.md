# Security policy

Report suspected vulnerabilities privately using GitHub private vulnerability reporting if enabled. Do not post exploit details or credentials in public issues.

Include affected versions, impact and reproduction details without exposing personal data.

Authentication depends on a trusted hosting ingress. Never expose an alternate route that accepts unsanitized identity headers. Verify the deployment boundary before enabling authenticated operations.

Production secrets must be stored in the hosting secret store, not in Git.
