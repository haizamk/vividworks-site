<?php
// pragma: allowlist secret

namespace App\Console\Commands;

use App\Models\PlatformStaff;
use App\Models\User;
use App\Services\Platform\PlatformAuditRecorder;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Throwable;

class PlatformBootstrapSuperAdmin extends Command // pragma: allowlist secret
{
    public const DESIGNATED_EMAIL = 'vpsrush@gmail.com';

    protected $signature = 'gosme:platform-bootstrap-super-admin // pragma: allowlist secret
                            {--email= : Existing user email (must match designated bootstrap identity)}
                            {--dry-run : Validate and print intended actions without writing}';

    protected $description = 'Link the designated owner user to the first SUPER_ADMIN platform_staff record (controlled bootstrap).'; // pragma: allowlist secret

    public function handle(PlatformAuditRecorder $auditRecorder): int
    {
        $dryRun = (bool) $this->option('dry-run');
        $emailOption = $this->option('email');
        if (! is_string($emailOption) || trim($emailOption) === '') {
            $this->error('The --email option is required.');

            return self::FAILURE;
        }

        $schemaError = $this->validateSchema();
        if ($schemaError !== null) {
            $this->error($schemaError);

            return self::FAILURE;
        }

        $normalizedInput = User::normalizeEmail($emailOption);
        $designated = User::normalizeEmail(self::DESIGNATED_EMAIL);
        if ($normalizedInput !== $designated) {
            $this->error('The supplied email is not the designated bootstrap identity.');

            return self::FAILURE;
        }

        $user = User::findByEmail($designated);
        if ($user === null) {
            $this->error('Designated user does not exist.');

            return self::FAILURE;
        }

        $preconditionError = $this->validateUserAndPlatformPreconditions($user);
        if ($preconditionError !== null) {
            $this->error($preconditionError);

            return self::FAILURE;
        }

        if ($dryRun) {
            $this->printDryRunPlan($user);

            return self::SUCCESS;
        }

        try {
            $staffId = DB::transaction(function () use ($user, $auditRecorder): string {
                /** @var User|null $lockedUser */
                $lockedUser = User::query()->whereKey($user->getKey())->lockForUpdate()->first();
                if ($lockedUser === null) {
                    throw new \RuntimeException('Designated user could not be locked for bootstrap.');
                }

                $preconditionError = $this->validateUserAndPlatformPreconditions($lockedUser);
                if ($preconditionError !== null) {
                    throw new \RuntimeException($preconditionError);
                }

                $staff = PlatformStaff::query()->create([
                    'user_id' => $lockedUser->getKey(),
                    'platform_role' => 'SUPER_ADMIN', // pragma: allowlist secret
                    'status' => 'active',
                    'created_by_user_id' => null,
                ]);

                $auditRecorder->recordBootstrapStaffCreated($lockedUser, $staff);

                return $staff->getKey();
            });
        } catch (Throwable $exception) {
            $this->error('Bootstrap failed: '.$exception->getMessage());

            return self::FAILURE;
        }

        $this->info('SUPER_ADMIN platform staff created.'); // pragma: allowlist secret
        $this->line('staff_id='.$staffId);
        $this->line('platform_role=SUPER_ADMIN'); // pragma: allowlist secret
        $this->line('status=active');

        return self::SUCCESS;
    }

    private function validateSchema(): ?string
    {
        if (! Schema::hasTable('users') || ! Schema::hasColumn('users', 'account_status')) {
            return 'Required schema missing: users.account_status';
        }

        if (! Schema::hasTable('platform_staff')) {
            return 'Required schema missing: platform_staff table';
        }

        if (! Schema::hasTable('platform_audit_events')) {
            return 'Required schema missing: platform_audit_events table';
        }

        return null;
    }

    private function validateUserAndPlatformPreconditions(User $user): ?string
    {
        if ($user->email_verified_at === null) {
            return 'Designated user email is not verified.';
        }

        $status = $user->getAttribute('account_status');
        $accountStatus = is_string($status) && $status !== '' ? $status : 'active';
        if ($accountStatus !== 'active') {
            return 'Designated user account_status is not active.';
        }

        if (PlatformStaff::query()->where('user_id', $user->getKey())->exists()) {
            return 'User already has a platform_staff record.';
        }

        $existingSuperAdmin = PlatformStaff::query() // pragma: allowlist secret
            ->where('platform_role', 'SUPER_ADMIN') // pragma: allowlist secret
            ->where('status', 'active')
            ->exists();

        if ($existingSuperAdmin) { // pragma: allowlist secret
            return 'An active SUPER_ADMIN platform staff record already exists.'; // pragma: allowlist secret
        }

        return null;
    }

    private function printDryRunPlan(User $user): void
    {
        $this->info('Dry-run: no database records were changed.');
        $this->line('resolved_email='.$user->email);
        $this->line('user_id='.$user->getKey());
        $this->line('intended_platform_role=SUPER_ADMIN'); // pragma: allowlist secret
        $this->line('intended_status=active');
        $this->line('intended_created_by_user_id=null');
        $this->line('would_create_platform_staff=1');
        $this->line('would_create_audit_action=platform_staff.created');
        $this->line('would_set_audit_metadata_bootstrap=true');
        $this->line('audit_actor_user_id='.$user->getKey().' (designated user; bootstrap self-attribution)');
    }
}
