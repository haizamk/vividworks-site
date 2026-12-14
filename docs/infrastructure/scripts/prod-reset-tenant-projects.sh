#!/usr/bin/env bash
# Delete all projects (and dependent rows) for a production tenant. Keeps user/tenant/membership.
# Usage: TENANT_RESET_EMAIL=owner@example.com ./prod-reset-tenant-projects.sh
set -euo pipefail

EMAIL="${TENANT_RESET_EMAIL:?set TENANT_RESET_EMAIL}"
VW_SITE="$(cd "$(dirname "$0")/../../.." && pwd)"
VM_KEY="$(mktemp)"
trap 'rm -f "$VM_KEY"' EXIT
SSH_KEY="${CURSOR_VM100_SSH_KEY:?}" "$VW_SITE/.github/scripts/write-ssh-key.sh" "$VM_KEY"

EMAIL_LC=$(printf '%s' "$EMAIL" | tr '[:upper:]' '[:lower:]')

ssh -i "$VM_KEY" -o BatchMode=yes "${CURSOR_VM100_SSH_USER}@${CURSOR_VM100_SSH_HOST}" \
  "docker exec \$(docker ps -q -f name=vividworks-laravel-production | head -1) php artisan tinker --execute=\"
use Illuminate\\\\Support\\\\Facades\\\\DB;
\\\$user=App\\\\Models\\\\User::whereRaw('lower(email)=?', ['${EMAIL_LC}'])->first();
if (!\\\$user) { throw new RuntimeException('user not found'); }
\\\$tenantIds=DB::table('tenant_memberships')->where('user_id', \\\$user->id)->pluck('tenant_id');
\\\$deleted=[];
foreach (\\\$tenantIds as \\\$tenantId) {
  foreach (DB::table('projects')->where('tenant_id', \\\$tenantId)->get(['id','project_id','display_name']) as \\\$proj) {
    \\\$pid=\\\$proj->project_id;
    \\\$uuid=\\\$proj->id;
    \\\$deleted[]=['project_id'=>\\\$pid,'display_name'=>\\\$proj->display_name];
    DB::transaction(function () use (\\\$pid, \\\$uuid) {
      DB::table('site_publications')->where('project_id', \\\$pid)->delete();
      DB::table('site_releases')->where('project_id', \\\$pid)->delete();
      foreach (DB::table('generations')->where('project_id', \\\$pid)->pluck('id') as \\\$gid) {
        DB::table('generations')->where('id', \\\$gid)->update(['current_attempt_id' => null]);
        \\\$attemptIds=DB::table('generation_attempts')->where('generation_id', \\\$gid)->pluck('id');
        if (\\\$attemptIds->isNotEmpty()) {
          DB::table('generation_outbox')->whereIn('attempt_id', \\\$attemptIds)->delete();
        }
        DB::table('generation_attempts')->where('generation_id', \\\$gid)->delete();
        DB::table('generation_contexts')->where('generation_id', \\\$gid)->delete();
        DB::table('generations')->where('id', \\\$gid)->delete();
      }
      DB::table('project_profiles')->where('project_id', \\\$uuid)->delete();
      DB::table('projects')->where('id', \\\$uuid)->delete();
    });
  }
}
echo json_encode(['email'=>'${EMAIL_LC}','deleted'=>\\\$deleted,'projects_remaining'=>DB::table('projects')->whereIn('tenant_id', \\\$tenantIds)->count()], JSON_PRETTY_PRINT);
\""