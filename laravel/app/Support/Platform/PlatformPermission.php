<?php
// pragma: allowlist secret

namespace App\Support\Platform;

enum PlatformPermission: string
{
    case StaffManage = 'staff.manage';
    case StaffView = 'staff.view';
    case UsersView = 'users.view';
    case UsersManage = 'users.manage';
    case TenantsView = 'tenants.view';
    case TenantsManage = 'tenants.manage';
    case ProjectsView = 'projects.view';
    case ProjectsManage = 'projects.manage';
    case SubscriptionsView = 'subscriptions.view';
    case SubscriptionsManage = 'subscriptions.manage';
    case PaymentTransactionsView = 'payment_transactions.view';
    case PaymentTransactionsMutate = 'payment_transactions.mutate';
    case BillingCatalogSandboxWrite = 'billing.catalog.sandbox.write';
    case BillingCatalogLiveWrite = 'billing.catalog.live.write';
    case BillingWebhooksView = 'billing.webhooks.view';
    case BillingWebhooksReplay = 'billing.webhooks.replay';
    case InquiriesView = 'inquiries.view';
    case InquiriesExport = 'inquiries.export';
    case AuditFull = 'audit.full';
    case AuditSupportFiltered = 'audit.support_filtered';
    case SystemHealthView = 'system.health.view';
    case PromotionsView = 'promotions.view';
    case PromotionsManage = 'promotions.manage';
    case AccountingView = 'accounting.view';
    case TicketsView = 'tickets.view';
    case TicketsManage = 'tickets.manage';

    public static function tryFromName(string $name): ?self
    {
        return self::tryFrom($name);
    }
}