# Engineering workflow

Use short-lived branches from main and pull requests. Keep changes small. Run formatting, lint, tests and build before merging.

Repository administrators should protect main against direct pushes, force pushes and deletion; require passing CI and independent review when a second maintainer is available. Enable secret scanning, push protection and CodeQL. Keep CI token permissions minimal and pin third-party actions to reviewed immutable commit SHAs.

Use isolated staging and production databases, buckets and secrets. Validate authentication ingress, ownership checks and migrations in staging. Require an explicit production release decision and document rollback steps. Never deploy an unverified authentication change.

Track dependencies against main after the existing feature branch has been integrated. Review major upgrades separately.

This workflow is a baseline, not a claim of financial regulatory compliance.
