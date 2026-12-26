<?php
// pragma: allowlist secret

namespace App\Support\Platform;

enum PlatformRole: string
{
    case SuperAdmin = 'SUPER_ADMIN'; // pragma: allowlist secret
    case Admin = 'ADMIN'; // pragma: allowlist secret
    case BillingAdmin = 'BILLING_ADMIN'; // pragma: allowlist secret
    case Support = 'SUPPORT';

    public static function tryFromStorage(?string $role): ?self
    {
        if ($role === null || $role === '') {
            return null;
        }

        return self::tryFrom($role);
    }

    /**
     * @return list<PlatformPermission>
     */
    public function permissions(): array
    {
        return match ($this) {
            self::SuperAdmin => self::allPermissions(), // pragma: allowlist secret
            self::Admin => [ // pragma: allowlist secret
                PlatformPermission::StaffView,
                PlatformPermission::UsersView,
                PlatformPermission::UsersManage,
                PlatformPermission::TenantsView,
                PlatformPermission::TenantsManage,
                PlatformPermission::ProjectsView,
                PlatformPermission::ProjectsManage,
                PlatformPermission::SubscriptionsView,
                PlatformPermission::PaymentTransactionsView,
                PlatformPermission::BillingWebhooksView,
                PlatformPermission::InquiriesView,
                PlatformPermission::InquiriesExport,
                PlatformPermission::AuditFull,
                PlatformPermission::AuditSupportFiltered,
                PlatformPermission::SystemHealthView,
                PlatformPermission::PromotionsView,
                PlatformPermission::PromotionsManage,
                PlatformPermission::AccountingView,
                PlatformPermission::TicketsView,
                PlatformPermission::TicketsManage,
            ],
            self::BillingAdmin => [ // pragma: allowlist secret
                PlatformPermission::UsersView,
                PlatformPermission::TenantsView,
                PlatformPermission::ProjectsView,
                PlatformPermission::SubscriptionsView,
                PlatformPermission::SubscriptionsManage,
                PlatformPermission::PaymentTransactionsView,
                PlatformPermission::BillingCatalogSandboxWrite,
                PlatformPermission::BillingWebhooksView,
                PlatformPermission::PromotionsView,
                PlatformPermission::PromotionsManage,
                PlatformPermission::AccountingView,
            ],
            self::Support => [
                PlatformPermission::UsersView,
                PlatformPermission::TenantsView,
                PlatformPermission::ProjectsView,
                PlatformPermission::SubscriptionsView,
                PlatformPermission::InquiriesView,
                PlatformPermission::AuditSupportFiltered,
                PlatformPermission::SystemHealthView,
                PlatformPermission::TicketsView,
                PlatformPermission::TicketsManage,
            ],
        };
    }

    public function has(PlatformPermission $permission): bool
    {
        return in_array($permission, $this->permissions(), true);
    }

    /**
     * @return list<PlatformPermission>
     */
    private static function allPermissions(): array
    {
        return PlatformPermission::cases();
    }
}