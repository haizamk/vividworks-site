## Summary

<!-- What changed and why -->

## Testing

- [ ] `npm test` (marketing)
- [ ] `npm run test:platform-staff-spa` (staff SPA Vitest)
- [ ] Laravel platform + legacy contract CI (or local `./vendor/bin/phpunit` as appropriate)

## Platform audit (K4)

If this PR adds or exposes new `platform_audit_events.action` values to SUPPORT-visible APIs:

- [ ] Updated `PlatformAuditFilter::supportAllowlist()` when SUPPORT should see the action
- [ ] Extended `PlatformAuditFilterTest` / `PlatformAuditEventsApiTest`

See `docs/audits/GOSME-PHASE-K-K4-SUPPORT-AUDIT-ALLOWLIST-GUIDANCE-v1.0.md`.

## Gates

- [ ] No staging/production migration, bootstrap, or legacy token retirement unless explicitly authorized