<?php
// pragma: allowlist secret

use App\Http\Controllers\Api\Platform\Admin\PlatformAdminLoginController; // pragma: allowlist secret
use App\Http\Controllers\Api\Platform\Admin\PlatformAdminLogoutController; // pragma: allowlist secret
use App\Http\Controllers\Api\Platform\Admin\PlatformAdminMeController; // pragma: allowlist secret
use App\Http\Controllers\Api\Platform\Admin\PlatformAdminOverviewController; // pragma: allowlist secret
use App\Http\Controllers\Api\Platform\Admin\PlatformAdminProjectsController; // pragma: allowlist secret
use App\Http\Controllers\Api\Platform\Admin\PlatformAdminSearchController; // pragma: allowlist secret
use App\Http\Controllers\Api\Platform\Admin\PlatformAdminTenantsController; // pragma: allowlist secret
use App\Http\Controllers\Api\Platform\Admin\PlatformAdminUsersController; // pragma: allowlist secret
use App\Http\Controllers\Api\Platform\Admin\PlatformAdminAccountingController;
use App\Http\Controllers\Api\Platform\Admin\PlatformAdminAiRoutingController;
use App\Http\Controllers\Api\Platform\Admin\PlatformAdminPromotionsController;
use App\Http\Controllers\Api\Platform\Admin\PlatformAdminTicketsController;
use App\Http\Controllers\Api\Platform\Admin\PlatformAuditEventsController; // pragma: allowlist secret
use App\Http\Controllers\Api\Platform\Admin\PlatformAdminBillingController; // pragma: allowlist secret
use App\Http\Controllers\Api\Platform\Admin\PlatformAdminInquiriesController; // pragma: allowlist secret
use App\Http\Controllers\Api\Platform\Admin\PlatformAdminSubscriptionsController; // pragma: allowlist secret
use App\Http\Controllers\Api\Platform\Admin\PlatformStaffController; // pragma: allowlist secret
use Illuminate\Support\Facades\Route;

Route::prefix('platform/admin') // pragma: allowlist secret
    ->name('platform.admin.') // pragma: allowlist secret
    ->middleware(['platform.admin.enabled']) // pragma: allowlist secret
    ->group(function (): void {
        Route::post('/login', PlatformAdminLoginController::class) // pragma: allowlist secret
            ->middleware(['identity.email', 'throttle:platform-admin-login']) // pragma: allowlist secret
            ->name('login');

        Route::middleware(['auth:sanctum', 'account.active', 'platform.staff', 'throttle:platform-admin'])->group(function (): void { // pragma: allowlist secret
            Route::post('/logout', PlatformAdminLogoutController::class)->name('logout'); // pragma: allowlist secret
            Route::get('/me', PlatformAdminMeController::class)->name('me'); // pragma: allowlist secret
            Route::get('/overview', PlatformAdminOverviewController::class)->name('overview'); // pragma: allowlist secret
            Route::get('/search', PlatformAdminSearchController::class)->name('search'); // pragma: allowlist secret

            Route::get('/staff', [PlatformStaffController::class, 'index'])
                ->middleware('platform.permission:staff.view')
                ->name('staff.index');

            Route::post('/staff', [PlatformStaffController::class, 'store'])
                ->middleware('platform.permission:staff.manage')
                ->name('staff.store');

            Route::get('/staff/{staffId}', [PlatformStaffController::class, 'show'])
                ->middleware('platform.permission:staff.view')
                ->whereUuid('staffId')
                ->name('staff.show');

            Route::patch('/staff/{staffId}', [PlatformStaffController::class, 'update'])
                ->middleware('platform.permission:staff.manage')
                ->whereUuid('staffId')
                ->name('staff.update');

            Route::put('/staff/{staffId}/permissions', [PlatformStaffController::class, 'updatePermissions'])
                ->middleware('platform.permission:staff.manage')
                ->whereUuid('staffId')
                ->name('staff.permissions.update');

            Route::post('/staff/{staffId}/deactivate', [PlatformStaffController::class, 'deactivate'])
                ->middleware('platform.permission:staff.manage')
                ->whereUuid('staffId')
                ->name('staff.deactivate');

            Route::post('/staff/{staffId}/reactivate', [PlatformStaffController::class, 'reactivate'])
                ->middleware('platform.permission:staff.manage')
                ->whereUuid('staffId')
                ->name('staff.reactivate');

            Route::delete('/staff/{staffId}', [PlatformStaffController::class, 'destroy'])
                ->middleware('platform.permission:staff.manage')
                ->whereUuid('staffId')
                ->name('staff.destroy');

            Route::get('/users', [PlatformAdminUsersController::class, 'index']) // pragma: allowlist secret
                ->middleware('platform.permission:users.view')
                ->name('users.index');

            Route::post('/users', [PlatformAdminUsersController::class, 'store']) // pragma: allowlist secret
                ->middleware('platform.permission:users.manage')
                ->name('users.store');

            Route::get('/users/{userId}', [PlatformAdminUsersController::class, 'show']) // pragma: allowlist secret
                ->middleware('platform.permission:users.view')
                ->whereUuid('userId')
                ->name('users.show');

            Route::patch('/users/{userId}', [PlatformAdminUsersController::class, 'update']) // pragma: allowlist secret
                ->middleware('platform.permission:users.manage')
                ->whereUuid('userId')
                ->name('users.update');

            Route::delete('/users/{userId}', [PlatformAdminUsersController::class, 'destroy']) // pragma: allowlist secret
                ->middleware('platform.permission:users.manage')
                ->whereUuid('userId')
                ->name('users.destroy');

            Route::post('/users/{userId}/suspend', [PlatformAdminUsersController::class, 'suspend']) // pragma: allowlist secret
                ->middleware('platform.permission:users.manage')
                ->whereUuid('userId')
                ->name('users.suspend');

            Route::post('/users/{userId}/unsuspend', [PlatformAdminUsersController::class, 'unsuspend']) // pragma: allowlist secret
                ->middleware('platform.permission:users.manage')
                ->whereUuid('userId')
                ->name('users.unsuspend');

            Route::get('/tenants', [PlatformAdminTenantsController::class, 'index']) // pragma: allowlist secret
                ->middleware('platform.permission:tenants.view')
                ->name('tenants.index');

            Route::post('/tenants', [PlatformAdminTenantsController::class, 'store']) // pragma: allowlist secret
                ->middleware('platform.permission:tenants.manage')
                ->name('tenants.store');

            Route::get('/tenants/{tenantId}', [PlatformAdminTenantsController::class, 'show']) // pragma: allowlist secret
                ->middleware('platform.permission:tenants.view')
                ->whereUuid('tenantId')
                ->name('tenants.show');

            Route::get('/tenants/{tenantId}/memberships', [PlatformAdminTenantsController::class, 'memberships']) // pragma: allowlist secret
                ->middleware('platform.permission:tenants.view')
                ->whereUuid('tenantId')
                ->name('tenants.memberships');

            Route::patch('/tenants/{tenantId}', [PlatformAdminTenantsController::class, 'update']) // pragma: allowlist secret
                ->middleware('platform.permission:tenants.manage')
                ->whereUuid('tenantId')
                ->name('tenants.update');

            Route::delete('/tenants/{tenantId}', [PlatformAdminTenantsController::class, 'destroy']) // pragma: allowlist secret
                ->middleware('platform.permission:tenants.manage')
                ->whereUuid('tenantId')
                ->name('tenants.destroy');

            Route::get('/tenants/{tenantId}/projects', [PlatformAdminTenantsController::class, 'projects']) // pragma: allowlist secret
                ->middleware('platform.permission:projects.view')
                ->whereUuid('tenantId')
                ->name('tenants.projects.index');

            Route::get('/projects', [PlatformAdminProjectsController::class, 'index']) // pragma: allowlist secret
                ->middleware('platform.permission:projects.view')
                ->name('projects.index');

            Route::get('/projects/{projectId}', [PlatformAdminProjectsController::class, 'show']) // pragma: allowlist secret
                ->middleware('platform.permission:projects.view')
                ->where('projectId', '[A-Za-z0-9_]+')
                ->name('projects.show');

            Route::post('/tenants/{tenantId}/projects', [PlatformAdminProjectsController::class, 'store']) // pragma: allowlist secret
                ->middleware('platform.permission:projects.manage')
                ->whereUuid('tenantId')
                ->name('tenants.projects.store');

            Route::patch('/projects/{projectId}', [PlatformAdminProjectsController::class, 'update']) // pragma: allowlist secret
                ->middleware('platform.permission:projects.manage')
                ->where('projectId', '[A-Za-z0-9_]+')
                ->name('projects.update');

            Route::post('/projects/{projectId}/publish', [PlatformAdminProjectsController::class, 'publish']) // pragma: allowlist secret
                ->middleware('platform.permission:projects.manage')
                ->where('projectId', '[A-Za-z0-9_]+')
                ->name('projects.publish');

            Route::post('/projects/{projectId}/unpublish', [PlatformAdminProjectsController::class, 'unpublish']) // pragma: allowlist secret
                ->middleware('platform.permission:projects.manage')
                ->where('projectId', '[A-Za-z0-9_]+')
                ->name('projects.unpublish');

            Route::delete('/projects/{projectId}', [PlatformAdminProjectsController::class, 'destroy']) // pragma: allowlist secret
                ->middleware('platform.permission:projects.manage')
                ->where('projectId', '[A-Za-z0-9_]+')
                ->name('projects.destroy');

            
            Route::get('/tenants/{tenantId}/subscriptions', [PlatformAdminSubscriptionsController::class, 'index']) // pragma: allowlist secret
                ->middleware('platform.permission:subscriptions.view')
                ->whereUuid('tenantId')
                ->name('tenants.subscriptions.index');

            Route::post('/tenants/{tenantId}/subscriptions/adjust', [PlatformAdminSubscriptionsController::class, 'adjust']) // pragma: allowlist secret
                ->middleware('platform.permission:subscriptions.manage')
                ->whereUuid('tenantId')
                ->name('tenants.subscriptions.adjust');

            Route::get('/billing/checkout-sessions', [PlatformAdminBillingController::class, 'checkoutSessions']) // pragma: allowlist secret
                ->middleware('platform.permission:payment_transactions.view')
                ->name('billing.checkout-sessions.index');

            Route::get('/billing/webhook-events', [PlatformAdminBillingController::class, 'webhookEvents']) // pragma: allowlist secret
                ->middleware('platform.permission:billing.webhooks.view')
                ->name('billing.webhook-events.index');

            Route::post('/billing/webhook-events/{id}/replay', [PlatformAdminBillingController::class, 'replayWebhook']) // pragma: allowlist secret
                ->middleware('platform.permission:billing.webhooks.replay')
                ->whereUuid('id')
                ->name('billing.webhook-events.replay');

            Route::get('/billing/catalog/plans', [PlatformAdminBillingController::class, 'showPlanCatalog']) // pragma: allowlist secret
                ->middleware('platform.permission:subscriptions.view')
                ->name('billing.catalog.plans.index');

            Route::put('/billing/catalog/plans/{planCode}', [PlatformAdminBillingController::class, 'updatePlanCatalog']) // pragma: allowlist secret
                ->where('planCode', '[a-z0-9_]+')
                ->name('billing.catalog.plans.upsert');

            Route::put('/billing/sandbox-catalog/grow-monthly', [PlatformAdminBillingController::class, 'upsertSandboxGrowMonthly']) // pragma: allowlist secret
                ->middleware('platform.permission:billing.catalog.sandbox.write')
                ->name('billing.sandbox-catalog.grow-monthly');

            Route::put('/billing/live-catalog/grow-monthly', [PlatformAdminBillingController::class, 'upsertLiveGrowMonthly']) // pragma: allowlist secret
                ->middleware('platform.permission:billing.catalog.live.write')
                ->name('billing.live-catalog.grow-monthly');

            Route::get('/payment-transactions', [PlatformAdminBillingController::class, 'paymentTransactions']) // pragma: allowlist secret
                ->middleware('platform.permission:payment_transactions.view')
                ->name('payment-transactions.index');

            Route::get('/inquiries', [PlatformAdminInquiriesController::class, 'index']) // pragma: allowlist secret
                ->middleware('platform.permission:inquiries.view')
                ->name('inquiries.index');

            Route::get('/inquiries/export', [PlatformAdminInquiriesController::class, 'export']) // pragma: allowlist secret
                ->middleware('platform.permission:inquiries.export')
                ->name('inquiries.export');

            Route::get('/inquiries/{inquiryId}', [PlatformAdminInquiriesController::class, 'show']) // pragma: allowlist secret
                ->middleware('platform.permission:inquiries.view')
                ->name('inquiries.show');

            Route::get('/audit-events', [PlatformAuditEventsController::class, 'index'])
                ->middleware('platform.permission:audit.full')
                ->name('audit-events.index');

            Route::get('/audit-events/support', [PlatformAuditEventsController::class, 'support'])
                ->middleware('platform.permission:audit.support_filtered')
                ->name('audit-events.support');

            Route::get('/audit-events/support/{eventId}', [PlatformAuditEventsController::class, 'supportShow'])
                ->middleware('platform.permission:audit.support_filtered')
                ->whereUuid('eventId')
                ->name('audit-events.support.show');

            Route::get('/audit-events/{eventId}', [PlatformAuditEventsController::class, 'show'])
                ->middleware('platform.permission:audit.full')
                ->whereUuid('eventId')
                ->name('audit-events.show');

            Route::get('/promotions', [PlatformAdminPromotionsController::class, 'index'])
                ->middleware('platform.permission:promotions.view')
                ->name('promotions.index');
            Route::post('/promotions', [PlatformAdminPromotionsController::class, 'store'])
                ->middleware('platform.permission:promotions.manage')
                ->name('promotions.store');
            Route::patch('/promotions/{id}', [PlatformAdminPromotionsController::class, 'update'])
                ->middleware('platform.permission:promotions.manage')
                ->name('promotions.update');
            Route::delete('/promotions/{id}', [PlatformAdminPromotionsController::class, 'destroy'])
                ->middleware('platform.permission:promotions.manage')
                ->name('promotions.destroy');

            Route::get('/accounting/summary', [PlatformAdminAccountingController::class, 'summary'])
                ->middleware('platform.permission:accounting.view')
                ->name('accounting.summary');

            Route::get('/tickets', [PlatformAdminTicketsController::class, 'index'])
                ->middleware('platform.permission:tickets.view')
                ->name('tickets.index');
            Route::get('/tickets/{id}', [PlatformAdminTicketsController::class, 'show'])
                ->middleware('platform.permission:tickets.view')
                ->name('tickets.show');
            Route::post('/tickets/{id}/reply', [PlatformAdminTicketsController::class, 'reply'])
                ->middleware('platform.permission:tickets.manage')
                ->name('tickets.reply');
            Route::patch('/tickets/{id}/status', [PlatformAdminTicketsController::class, 'updateStatus'])
                ->middleware('platform.permission:tickets.manage')
                ->name('tickets.status');

            Route::get('/ai-routing/configs', [PlatformAdminAiRoutingController::class, 'indexConfigs'])
                ->name('ai-routing.configs.index');
            Route::patch('/ai-routing/configs/{configId}', [PlatformAdminAiRoutingController::class, 'updateConfig'])
                ->whereNumber('configId')
                ->name('ai-routing.configs.update');
            Route::get('/ai-routing/plans', [PlatformAdminAiRoutingController::class, 'indexPlans'])
                ->name('ai-routing.plans.index');
            Route::patch('/ai-routing/plans/{planCode}', [PlatformAdminAiRoutingController::class, 'updatePlan'])
                ->where('planCode', '[a-z0-9_]+')
                ->name('ai-routing.plans.update');
            Route::get('/ai-routing/attempts', [PlatformAdminAiRoutingController::class, 'indexAttempts'])
                ->name('ai-routing.attempts.index');
            Route::get('/ai-routing/audit-logs', [PlatformAdminAiRoutingController::class, 'indexAuditLogs'])
                ->name('ai-routing.audit-logs.index');

            Route::get('/databases/servers', [\App\Http\Controllers\Api\Platform\Admin\PlatformAdminDatabaseHostingController::class, 'indexServers'])
                ->name('databases.servers.index');
            Route::post('/databases/servers', [\App\Http\Controllers\Api\Platform\Admin\PlatformAdminDatabaseHostingController::class, 'storeServer'])
                ->name('databases.servers.store');
            Route::post('/databases/servers/{serverId}/health-check', [\App\Http\Controllers\Api\Platform\Admin\PlatformAdminDatabaseHostingController::class, 'healthCheckServer'])
                ->whereUuid('serverId')
                ->name('databases.servers.health-check');
            Route::get('/databases/instances', [\App\Http\Controllers\Api\Platform\Admin\PlatformAdminDatabaseHostingController::class, 'indexInstances'])
                ->name('databases.instances.index');
            Route::post('/databases/instances/{instanceId}/suspend', [\App\Http\Controllers\Api\Platform\Admin\PlatformAdminDatabaseHostingController::class, 'suspendInstance'])
                ->whereUuid('instanceId')
                ->name('databases.instances.suspend');
            Route::post('/databases/instances/{instanceId}/restore', [\App\Http\Controllers\Api\Platform\Admin\PlatformAdminDatabaseHostingController::class, 'restoreInstance'])
                ->whereUuid('instanceId')
                ->name('databases.instances.restore');
            Route::put('/databases/quotas/{tenantId}', [\App\Http\Controllers\Api\Platform\Admin\PlatformAdminDatabaseHostingController::class, 'updateTenantQuota'])
                ->whereUuid('tenantId')
                ->name('databases.quotas.update');
            Route::get('/databases/backups', [\App\Http\Controllers\Api\Platform\Admin\PlatformAdminDatabaseHostingController::class, 'indexBackups'])
                ->name('databases.backups.index');
            Route::get('/databases/operations', [\App\Http\Controllers\Api\Platform\Admin\PlatformAdminDatabaseHostingController::class, 'indexOperations'])
                ->name('databases.operations.index');
        });
    });