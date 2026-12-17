<?php
// pragma: allowlist secret

namespace Tests\Unit\Platform;

use App\Support\Platform\PlatformPermission;
use App\Support\Platform\PlatformRole;
use PHPUnit\Framework\TestCase;

class PlatformRolePermissionTest extends TestCase
{
    public function test_super_admin_has_exclusive_permissions(): void // pragma: allowlist secret
    {
        $role = PlatformRole::SuperAdmin; // pragma: allowlist secret

        $this->assertTrue($role->has(PlatformPermission::StaffManage));
        $this->assertTrue($role->has(PlatformPermission::BillingCatalogLiveWrite));
        $this->assertTrue($role->has(PlatformPermission::PaymentTransactionsMutate));
        $this->assertTrue($role->has(PlatformPermission::BillingWebhooksReplay));
    }

    public function test_admin_cannot_receive_super_admin_only_permissions(): void // pragma: allowlist secret
    {
        $role = PlatformRole::Admin; // pragma: allowlist secret

        $this->assertFalse($role->has(PlatformPermission::StaffManage));
        $this->assertFalse($role->has(PlatformPermission::BillingCatalogLiveWrite));
        $this->assertFalse($role->has(PlatformPermission::PaymentTransactionsMutate));
        $this->assertFalse($role->has(PlatformPermission::BillingWebhooksReplay));
        $this->assertFalse($role->has(PlatformPermission::SubscriptionsManage));
    }

    public function test_admin_has_tenant_and_project_management(): void // pragma: allowlist secret
    {
        $role = PlatformRole::Admin; // pragma: allowlist secret

        $this->assertTrue($role->has(PlatformPermission::TenantsManage));
        $this->assertTrue($role->has(PlatformPermission::ProjectsManage));
        $this->assertTrue($role->has(PlatformPermission::PaymentTransactionsView));
    }

    public function test_billing_admin_has_subscription_and_sandbox_catalog_only(): void // pragma: allowlist secret
    {
        $role = PlatformRole::BillingAdmin; // pragma: allowlist secret

        $this->assertTrue($role->has(PlatformPermission::SubscriptionsManage));
        $this->assertTrue($role->has(PlatformPermission::BillingCatalogSandboxWrite));
        $this->assertFalse($role->has(PlatformPermission::BillingCatalogLiveWrite));
        $this->assertFalse($role->has(PlatformPermission::StaffView));
        $this->assertFalse($role->has(PlatformPermission::AuditFull));
        $this->assertFalse($role->has(PlatformPermission::AuditSupportFiltered));
    }

    public function test_support_has_no_mutation_permissions(): void
    {
        $role = PlatformRole::Support;
        $mutations = [
            PlatformPermission::StaffManage,
            PlatformPermission::UsersManage,
            PlatformPermission::TenantsManage,
            PlatformPermission::ProjectsManage,
            PlatformPermission::SubscriptionsManage,
            PlatformPermission::PaymentTransactionsMutate,
            PlatformPermission::BillingCatalogSandboxWrite,
            PlatformPermission::InquiriesExport,
        ];

        foreach ($mutations as $permission) {
            $this->assertFalse($role->has($permission), $permission->value);
        }

        $this->assertTrue($role->has(PlatformPermission::AuditSupportFiltered));
        $this->assertFalse($role->has(PlatformPermission::AuditFull));
    }

    public function test_each_role_permission_set_is_explicit_and_duplicate_free(): void
    {
        foreach (PlatformRole::cases() as $role) {
            $permissions = $role->permissions();
            $this->assertSame(
                $permissions,
                array_values(array_unique($permissions, SORT_REGULAR)),
                $role->value,
            );
        }
    }
}
