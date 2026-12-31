<?php
// pragma: allowlist secret

use App\Http\Controllers\Api\Billing\BillingGrowMonthlyCheckoutController;
use App\Http\Controllers\Api\Billing\BillingGrowMonthlyConsentController;
use App\Http\Controllers\Api\Billing\BillingPayPalCaptureOrderController;
use App\Http\Controllers\Api\Billing\BillingProMonthlyCheckoutController;
use App\Http\Controllers\Api\Billing\BillingProMonthlyConsentController;
use App\Http\Controllers\Api\Billing\BillingSandboxCatalogController;
use App\Http\Controllers\Api\Billing\BillingSuiteSlotCheckoutController;
use App\Http\Controllers\Api\Billing\BillingSuiteSlotConsentController;
use App\Http\Controllers\Api\Billing\PayPalLiveWebhookController;
use App\Http\Controllers\Api\Billing\PayPalSandboxWebhookController;
use App\Http\Controllers\Api\Auth\ForgotPasswordController;
use App\Http\Controllers\Api\Auth\LoginController;
use App\Http\Controllers\Api\Auth\LogoutController;
use App\Http\Controllers\Api\Auth\RegisterController;
use App\Http\Controllers\Api\Auth\ResendVerificationController;
use App\Http\Controllers\Api\Auth\ResetPasswordController;
use App\Http\Controllers\Api\Auth\VerifyEmailController;
use App\Http\Controllers\Api\AiRouting\AiRoutingCallbackController;
use App\Http\Controllers\Api\AiRouting\AiRoutingJobController;
use App\Http\Controllers\Api\AiRouting\UserSubdomainController;
use App\Http\Controllers\Api\CheckSubdomainController;
use App\Http\Controllers\Api\Commerce\CommerceMerchantController;
use App\Http\Controllers\Api\Commerce\CommercePublicStorefrontController;
use App\Http\Controllers\Api\Commerce\CommerceWebhookController;
use App\Http\Controllers\Api\Commerce\SuiteSlotController;
use App\Http\Controllers\Api\StayLoka\StayLokaMerchantController;
use App\Http\Controllers\Api\StayLoka\StayLokaPublicController;
use App\Http\Controllers\Api\StayLoka\StayLokaWebhookController;
use App\Http\Controllers\Api\ServisLoka\ServisLokaMerchantController;
use App\Http\Controllers\Api\ServisLoka\ServisLokaPublicController;
use App\Http\Controllers\Api\ServisLoka\ServisLokaWebhookController;
use App\Http\Controllers\Api\AutoPro\AutoProMerchantController;
use App\Http\Controllers\Api\AutoPro\AutoProPublicController;
use App\Http\Controllers\Api\DatabaseHosting\TenantDatabaseController;
use App\Http\Controllers\Api\Domains\CustomDomainDeliveryController;
use App\Http\Controllers\Api\Domains\TenantDomainController;
use App\Http\Controllers\Api\CustomerMediaUploadController;
use App\Http\Controllers\Api\MediaLibraryController;
use App\Http\Controllers\Api\ContactController;
use App\Http\Controllers\Api\DesignCallbackController;
use App\Http\Controllers\Api\DesignGenerationController;
use App\Http\Controllers\Api\HealthController;
use App\Http\Controllers\Api\PublicMarketingPricingController;
use App\Http\Controllers\Api\PublicPromotionsController;
use App\Http\Controllers\Api\IndexProjectsController;
use App\Http\Controllers\Api\InquiryController;
use App\Http\Controllers\Api\OnboardingController;
use App\Http\Controllers\Api\IndexProjectReleasesController;
use App\Http\Controllers\Api\ProjectLifecycleController;
use App\Http\Controllers\Api\ProjectPublicationController;
use App\Http\Controllers\Api\RollbackProjectPublicationController;
use App\Http\Controllers\Api\UnpublishProjectController;
use App\Http\Controllers\Api\GenerationPreviewController;
use App\Http\Controllers\Api\PublishGenerationController;
use App\Http\Controllers\Api\RenderGenerationController;
use App\Http\Controllers\Api\SiteReleasePublicController;
use App\Http\Controllers\Api\ShowGenerationController;
use App\Http\Controllers\Api\ShowGenerationGrapesDraftController;
use App\Http\Controllers\Api\StoreGenerationGrapesDraftController;
use App\Http\Controllers\Api\ShowProjectController;
use App\Http\Controllers\Api\StoreProjectController;
use App\Http\Controllers\Api\UpdateProjectProfileController;
use App\Http\Controllers\Api\SupportEmailInboundWebhookController;
use App\Http\Controllers\Api\SupportTicketsController;
use App\Http\Controllers\Api\TenantHostingUsageController;
use App\Http\Controllers\Api\TenantProfileController;
use App\Http\Middleware\AuthenticateDesignCallback;
use App\Http\Middleware\LimitContactRequests;
use App\Http\Middleware\RejectOversizedDesignCallback;
use Illuminate\Support\Facades\Route;

Route::get('/health', HealthController::class);

Route::get('/public/marketing-pricing', PublicMarketingPricingController::class)
    ->middleware('throttle:120,1');
Route::get('/public/promotions/active', [PublicPromotionsController::class, 'active'])
    ->middleware('throttle:120,1');
Route::get('/public/custom-domains/caddy-ask', [CustomDomainDeliveryController::class, 'caddyAsk'])
    ->middleware('throttle:240,1');
Route::get('/public/custom-domains/serve/{path?}', [CustomDomainDeliveryController::class, 'serve'])
    ->where('path', '.*')
    ->middleware('throttle:300,1');

Route::get('/site-releases/{releaseId}', [SiteReleasePublicController::class, 'meta'])
    ->where('releaseId', '[0-9a-f-]{36}')
    ->middleware('throttle:120,1');
Route::get('/site-releases/{releaseId}/{filePath}', [SiteReleasePublicController::class, 'file'])
    ->where('releaseId', '[0-9a-f-]{36}')
    ->where('filePath', '.+')
    ->middleware('throttle:240,1');

Route::post('/register', RegisterController::class)->middleware(['identity.email', 'throttle:6,1']);
Route::post('/login', LoginController::class)->middleware(['identity.email', 'throttle:6,1']);
Route::post('/forgot-password', ForgotPasswordController::class)->middleware(['identity.email', 'throttle:6,1']);
Route::post('/reset-password', ResetPasswordController::class)->middleware(['identity.email', 'throttle:6,1']);
Route::get('/email/verify/{id}/{hash}', VerifyEmailController::class)
    ->middleware(['signed', 'throttle:6,1'])
    ->name('verification.verify');

Route::middleware(['auth:sanctum', 'account.active'])->group(function (): void {
    Route::post('/logout', LogoutController::class);
    Route::post('/email/verification-notification', ResendVerificationController::class)
        ->middleware('throttle:6,1');
    Route::post('/onboarding', OnboardingController::class)
        ->middleware(['verified', 'throttle:30,1,onboarding']);
    Route::middleware(['tenant.operational'])->group(function (): void {
    Route::get('/tenant', TenantProfileController::class)
        ->middleware(['verified', 'throttle:60,1']);
    Route::get('/tenant/hosting-usage', TenantHostingUsageController::class)
        ->middleware(['verified', 'throttle:60,1']);
    Route::get('/subdomains/check', CheckSubdomainController::class)
        ->middleware(['verified', 'throttle:60,1']);
    Route::post('/projects', StoreProjectController::class)
        ->middleware(['verified', 'throttle:20,1,project-create']);
    Route::get('/projects', IndexProjectsController::class)
        ->middleware(['verified', 'throttle:60,1']);
    Route::get('/projects/{projectId}', ShowProjectController::class)
        ->middleware(['verified', 'throttle:60,1'])
        ->where('projectId', '[A-Za-z0-9_]+');
    Route::put('/projects/{projectId}/profile', UpdateProjectProfileController::class)
        ->middleware(['verified', 'throttle:30,1'])
        ->where('projectId', '[A-Za-z0-9_]+');
    Route::get('/projects/{projectId}/publication', [ProjectPublicationController::class, 'show'])
        ->middleware(['verified', 'throttle:60,1'])
        ->where('projectId', '[A-Za-z0-9_]+');
    Route::put('/projects/{projectId}/publication', [ProjectPublicationController::class, 'update'])
        ->middleware(['verified', 'throttle:12,1'])
        ->where('projectId', '[A-Za-z0-9_]+');
    Route::get('/projects/{projectId}/releases', IndexProjectReleasesController::class)
        ->middleware(['verified', 'throttle:60,1'])
        ->where('projectId', '[A-Za-z0-9_]+');
    Route::post('/projects/{projectId}/publication/rollback', RollbackProjectPublicationController::class)
        ->middleware(['verified', 'throttle:12,1'])
        ->where('projectId', '[A-Za-z0-9_]+');
    Route::post('/projects/{projectId}/publication/unpublish', UnpublishProjectController::class)
        ->middleware(['verified', 'throttle:12,1'])
        ->where('projectId', '[A-Za-z0-9_]+');
    Route::put('/projects/{projectId}/rename', [ProjectLifecycleController::class, 'rename'])
        ->middleware(['verified', 'throttle:30,1'])
        ->where('projectId', '[A-Za-z0-9_]+');
    Route::delete('/projects/{projectId}', [ProjectLifecycleController::class, 'trash'])
        ->middleware(['verified', 'throttle:20,1'])
        ->where('projectId', '[A-Za-z0-9_]+');
    Route::post('/projects/{projectId}/restore', [ProjectLifecycleController::class, 'restore'])
        ->middleware(['verified', 'throttle:20,1'])
        ->where('projectId', '[A-Za-z0-9_]+');
    Route::delete('/projects/{projectId}/force', [ProjectLifecycleController::class, 'forceDestroy'])
        ->middleware(['verified', 'throttle:12,1'])
        ->where('projectId', '[A-Za-z0-9_]+');
    Route::get('/generations/{generationId}', ShowGenerationController::class)
        ->middleware(['verified', 'throttle:60,1'])
        ->where('generationId', '[0-9a-f-]{36}');
    Route::post('/generations/{generationId}/render', RenderGenerationController::class)
        ->middleware(['verified', 'throttle:30,1,gen-render'])
        ->where('generationId', '[0-9a-f-]{36}');
    Route::get('/generations/{generationId}/grapes-draft', ShowGenerationGrapesDraftController::class)
        ->middleware(['verified', 'throttle:60,1'])
        ->where('generationId', '[0-9a-f-]{36}');
    Route::put('/generations/{generationId}/grapes-draft', StoreGenerationGrapesDraftController::class)
        ->middleware(['verified', 'throttle:24,1'])
        ->where('generationId', '[0-9a-f-]{36}');
    Route::post('/generations/{generationId}/publish', PublishGenerationController::class)
        ->middleware(['verified', 'throttle:12,1'])
        ->where('generationId', '[0-9a-f-]{36}');
    Route::get('/generations/{generationId}/preview', [GenerationPreviewController::class, 'meta'])
        ->middleware(['verified', 'throttle:60,1'])
        ->where('generationId', '[0-9a-f-]{36}');
    Route::get('/generations/{generationId}/preview/{filePath}', [GenerationPreviewController::class, 'file'])
        ->middleware(['verified', 'throttle:120,1'])
        ->where('generationId', '[0-9a-f-]{36}')
        ->where('filePath', '.+');
    Route::post('/ai/design-generations', DesignGenerationController::class)
        ->middleware(['verified', 'throttle:20,1,design-gen']);
    Route::post('/ai-routing/websites', [AiRoutingJobController::class, 'createWebsite'])
        ->middleware(['verified', 'throttle:20,1,ai-websites']);
    Route::get('/ai-routing/quota', [AiRoutingJobController::class, 'quota'])
        ->middleware(['verified', 'throttle:60,1']);
    Route::post('/ai-routing/websites/{projectId}/edits', [AiRoutingJobController::class, 'editWebsite'])
        ->middleware(['verified', 'throttle:20,1,ai-edits']);
    Route::post('/ai-routing/images', [AiRoutingJobController::class, 'generateImage'])
        ->middleware(['verified', 'throttle:30,1,ai-images']);
    Route::get('/ai-routing/jobs/{jobId}', [AiRoutingJobController::class, 'showJob'])
        ->middleware(['verified', 'throttle:60,1'])
        ->whereUuid('jobId');
    Route::post('/ai-routing/subdomains/validate', [UserSubdomainController::class, 'validateSubdomain'])
        ->middleware(['verified', 'throttle:60,1']);
    Route::get('/billing/grow-monthly/consent', BillingGrowMonthlyConsentController::class)
        ->middleware(['verified', 'throttle:30,1']);
    Route::post('/billing/grow-monthly/checkout', BillingGrowMonthlyCheckoutController::class)
        ->middleware(['verified', 'throttle:20,1']);
    Route::get('/billing/pro-monthly/consent', BillingProMonthlyConsentController::class)
        ->middleware(['verified', 'throttle:30,1']);
    Route::post('/billing/pro-monthly/checkout', BillingProMonthlyCheckoutController::class)
        ->middleware(['verified', 'throttle:20,1']);
    Route::post('/billing/paypal/capture-order', BillingPayPalCaptureOrderController::class)
        ->middleware(['verified', 'throttle:20,1']);
    Route::get('/billing/suite-slot/consent', BillingSuiteSlotConsentController::class)
        ->middleware(['verified', 'throttle:30,1']);
    Route::post('/billing/suite-slot/checkout', BillingSuiteSlotCheckoutController::class)
        ->middleware(['verified', 'throttle:20,1']);
    Route::get('/suite/slots', [SuiteSlotController::class, 'show'])
        ->middleware(['verified', 'throttle:60,1']);
    Route::get('/domains/overview', [TenantDomainController::class, 'overview'])
        ->middleware(['verified', 'throttle:60,1']);
    Route::post('/domains/custom', [TenantDomainController::class, 'storeCustomDomain'])
        ->middleware(['verified', 'throttle:20,1']);
    Route::put('/domains/custom/{id}', [TenantDomainController::class, 'updateCustomDomain'])
        ->middleware(['verified', 'throttle:30,1'])
        ->whereUuid('id');
    Route::post('/domains/custom/{id}/verify', [TenantDomainController::class, 'verifyCustomDomain'])
        ->middleware(['verified', 'throttle:20,1'])
        ->whereUuid('id');
    Route::delete('/domains/custom/{id}', [TenantDomainController::class, 'destroyCustomDomain'])
        ->middleware(['verified', 'throttle:20,1'])
        ->whereUuid('id');
    Route::get('/media-library', [MediaLibraryController::class, 'index'])
        ->middleware(['verified', 'throttle:60,1']);
    Route::get('/media-library/quota', [MediaLibraryController::class, 'quota'])
        ->middleware(['verified', 'throttle:60,1']);
    Route::post('/media-library/generate', [MediaLibraryController::class, 'generate'])
        ->middleware(['verified', 'throttle:10,1']);
    Route::get('/media/uploads', [CustomerMediaUploadController::class, 'index'])
        ->middleware(['verified', 'throttle:60,1']);
    Route::post('/media/upload', [CustomerMediaUploadController::class, 'store'])
        ->middleware(['verified', 'throttle:30,1,media-upload']);
    Route::post('/media/video-links', [CustomerMediaUploadController::class, 'storeVideoLink'])
        ->middleware(['verified', 'throttle:30,1']);
    Route::put('/media/{id}', [CustomerMediaUploadController::class, 'update'])
        ->middleware(['verified', 'throttle:30,1'])
        ->where('id', '[0-9a-fA-F-]+');
    Route::delete('/media/{id}', [CustomerMediaUploadController::class, 'destroy'])
        ->middleware(['verified', 'throttle:30,1'])
        ->where('id', '[0-9a-fA-F-]+');
    Route::get('/support/tickets', [SupportTicketsController::class, 'index'])
        ->middleware(['verified', 'throttle:60,1']);
    Route::post('/support/tickets', [SupportTicketsController::class, 'store'])
        ->middleware(['verified', 'throttle:12,1']);
    Route::get('/support/tickets/{id}', [SupportTicketsController::class, 'show'])
        ->middleware(['verified', 'throttle:60,1']);
    Route::post('/support/tickets/{id}/reply', [SupportTicketsController::class, 'reply'])
        ->middleware(['verified', 'throttle:20,1']);
    Route::get('/databases', [TenantDatabaseController::class, 'index'])
        ->middleware(['verified', 'throttle:60,1,gdh-read']);
    Route::post('/databases', [TenantDatabaseController::class, 'store'])
        ->middleware(['verified', 'throttle:20,1,gdh-write']);
    Route::get('/databases/{instanceId}', [TenantDatabaseController::class, 'show'])
        ->middleware(['verified', 'throttle:60,1,gdh-read'])
        ->whereUuid('instanceId');
    Route::post('/databases/{instanceId}/credentials/rotate', [TenantDatabaseController::class, 'rotateCredentials'])
        ->middleware(['verified', 'throttle:12,1,gdh-write'])
        ->whereUuid('instanceId');
    Route::delete('/databases/{instanceId}', [TenantDatabaseController::class, 'destroy'])
        ->middleware(['verified', 'throttle:12,1,gdh-write'])
        ->whereUuid('instanceId');
    Route::get('/commerce/status', [CommerceMerchantController::class, 'status'])
        ->middleware(['verified', 'throttle:60,1']);
    Route::get('/commerce/{projectId}/store', [CommerceMerchantController::class, 'showStore'])
        ->middleware(['verified', 'throttle:60,1'])
        ->where('projectId', '[A-Za-z0-9_]+');
    Route::put('/commerce/{projectId}/store', [CommerceMerchantController::class, 'updateStore'])
        ->middleware(['verified', 'throttle:20,1'])
        ->where('projectId', '[A-Za-z0-9_]+');
    Route::post('/commerce/{projectId}/publish', [CommerceMerchantController::class, 'publishStore'])
        ->middleware(['verified', 'throttle:12,1'])
        ->where('projectId', '[A-Za-z0-9_]+');
    Route::get('/commerce/{projectId}/categories', [CommerceMerchantController::class, 'indexCategories'])
        ->middleware(['verified', 'throttle:60,1'])
        ->where('projectId', '[A-Za-z0-9_]+');
    Route::post('/commerce/{projectId}/categories', [CommerceMerchantController::class, 'storeCategory'])
        ->middleware(['verified', 'throttle:20,1'])
        ->where('projectId', '[A-Za-z0-9_]+');
    Route::put('/commerce/{projectId}/categories/{categoryId}', [CommerceMerchantController::class, 'updateCategory'])
        ->middleware(['verified', 'throttle:20,1'])
        ->where(['projectId' => '[A-Za-z0-9_]+', 'categoryId' => '[0-9a-f-]{36}']);
    Route::delete('/commerce/{projectId}/categories/{categoryId}', [CommerceMerchantController::class, 'destroyCategory'])
        ->middleware(['verified', 'throttle:20,1'])
        ->where(['projectId' => '[A-Za-z0-9_]+', 'categoryId' => '[0-9a-f-]{36}']);
    Route::get('/commerce/{projectId}/products', [CommerceMerchantController::class, 'indexProducts'])
        ->middleware(['verified', 'throttle:60,1'])
        ->where('projectId', '[A-Za-z0-9_]+');
    Route::post('/commerce/{projectId}/products', [CommerceMerchantController::class, 'storeProduct'])
        ->middleware(['verified', 'throttle:30,1'])
        ->where('projectId', '[A-Za-z0-9_]+');
    Route::put('/commerce/{projectId}/products/{productId}', [CommerceMerchantController::class, 'updateProduct'])
        ->middleware(['verified', 'throttle:30,1'])
        ->where(['projectId' => '[A-Za-z0-9_]+', 'productId' => '[0-9a-f-]{36}']);
    Route::delete('/commerce/{projectId}/products/{productId}', [CommerceMerchantController::class, 'destroyProduct'])
        ->middleware(['verified', 'throttle:20,1'])
        ->where(['projectId' => '[A-Za-z0-9_]+', 'productId' => '[0-9a-f-]{36}']);
    Route::get('/commerce/{projectId}/coupons', [CommerceMerchantController::class, 'indexCoupons'])
        ->middleware(['verified', 'throttle:60,1'])
        ->where('projectId', '[A-Za-z0-9_]+');
    Route::post('/commerce/{projectId}/coupons', [CommerceMerchantController::class, 'storeCoupon'])
        ->middleware(['verified', 'throttle:20,1'])
        ->where('projectId', '[A-Za-z0-9_]+');
    Route::put('/commerce/{projectId}/coupons/{couponId}', [CommerceMerchantController::class, 'updateCoupon'])
        ->middleware(['verified', 'throttle:20,1'])
        ->where(['projectId' => '[A-Za-z0-9_]+', 'couponId' => '[0-9a-f-]{36}']);
    Route::delete('/commerce/{projectId}/coupons/{couponId}', [CommerceMerchantController::class, 'destroyCoupon'])
        ->middleware(['verified', 'throttle:20,1'])
        ->where(['projectId' => '[A-Za-z0-9_]+', 'couponId' => '[0-9a-f-]{36}']);
    Route::get('/commerce/{projectId}/orders', [CommerceMerchantController::class, 'indexOrders'])
        ->middleware(['verified', 'throttle:60,1'])
        ->where('projectId', '[A-Za-z0-9_]+');
    Route::put('/commerce/{projectId}/orders/{orderId}', [CommerceMerchantController::class, 'updateOrder'])
        ->middleware(['verified', 'throttle:30,1'])
        ->where(['projectId' => '[A-Za-z0-9_]+', 'orderId' => '[0-9a-f-]{36}']);
    Route::get('/commerce/{projectId}/customers', [CommerceMerchantController::class, 'indexCustomers'])
        ->middleware(['verified', 'throttle:60,1'])
        ->where('projectId', '[A-Za-z0-9_]+');
    Route::get('/commerce/{projectId}/customers/export', [CommerceMerchantController::class, 'exportCustomersCsv'])
        ->middleware(['verified', 'throttle:12,1'])
        ->where('projectId', '[A-Za-z0-9_]+');

    // GOSME Suite — StayLoka v1.0 (Homestay & Chalet Booking)
    Route::get('/stayloka/{projectId}/property', [StayLokaMerchantController::class, 'showProperty'])
        ->middleware(['verified', 'throttle:60,1'])
        ->where('projectId', '[A-Za-z0-9_]+');
    Route::put('/stayloka/{projectId}/property', [StayLokaMerchantController::class, 'updateProperty'])
        ->middleware(['verified', 'throttle:20,1'])
        ->where('projectId', '[A-Za-z0-9_]+');
    Route::post('/stayloka/{projectId}/publish', [StayLokaMerchantController::class, 'publishProperty'])
        ->middleware(['verified', 'throttle:12,1'])
        ->where('projectId', '[A-Za-z0-9_]+');
    Route::get('/stayloka/{projectId}/units', [StayLokaMerchantController::class, 'indexUnits'])
        ->middleware(['verified', 'throttle:60,1'])
        ->where('projectId', '[A-Za-z0-9_]+');
    Route::post('/stayloka/{projectId}/units', [StayLokaMerchantController::class, 'storeUnit'])
        ->middleware(['verified', 'throttle:20,1'])
        ->where('projectId', '[A-Za-z0-9_]+');
    Route::put('/stayloka/{projectId}/units/{unitId}', [StayLokaMerchantController::class, 'updateUnit'])
        ->middleware(['verified', 'throttle:20,1'])
        ->where(['projectId' => '[A-Za-z0-9_]+', 'unitId' => '[0-9a-f-]{36}']);
    Route::delete('/stayloka/{projectId}/units/{unitId}', [StayLokaMerchantController::class, 'destroyUnit'])
        ->middleware(['verified', 'throttle:20,1'])
        ->where(['projectId' => '[A-Za-z0-9_]+', 'unitId' => '[0-9a-f-]{36}']);
    Route::post('/stayloka/{projectId}/units/{unitId}/seasonal-rates', [StayLokaMerchantController::class, 'storeSeasonalRate'])
        ->middleware(['verified', 'throttle:20,1'])
        ->where(['projectId' => '[A-Za-z0-9_]+', 'unitId' => '[0-9a-f-]{36}']);
    Route::delete('/stayloka/{projectId}/seasonal-rates/{rateId}', [StayLokaMerchantController::class, 'destroySeasonalRate'])
        ->middleware(['verified', 'throttle:20,1'])
        ->where(['projectId' => '[A-Za-z0-9_]+', 'rateId' => '[0-9a-f-]{36}']);
    Route::post('/stayloka/{projectId}/units/{unitId}/block-dates', [StayLokaMerchantController::class, 'blockDates'])
        ->middleware(['verified', 'throttle:20,1'])
        ->where(['projectId' => '[A-Za-z0-9_]+', 'unitId' => '[0-9a-f-]{36}']);
    Route::delete('/stayloka/{projectId}/units/{unitId}/block-dates/{date}', [StayLokaMerchantController::class, 'unblockDate'])
        ->middleware(['verified', 'throttle:20,1'])
        ->where(['projectId' => '[A-Za-z0-9_]+', 'unitId' => '[0-9a-f-]{36}', 'date' => '\d{4}-\d{2}-\d{2}']);
    Route::get('/stayloka/{projectId}/bookings', [StayLokaMerchantController::class, 'indexBookings'])
        ->middleware(['verified', 'throttle:60,1'])
        ->where('projectId', '[A-Za-z0-9_]+');
    Route::put('/stayloka/{projectId}/bookings/{bookingId}', [StayLokaMerchantController::class, 'updateBooking'])
        ->middleware(['verified', 'throttle:30,1'])
        ->where(['projectId' => '[A-Za-z0-9_]+', 'bookingId' => '[0-9a-f-]{36}']);

    // GOSME Suite — ServisLoka v1.0 (Aircond & Pembaikan)
    Route::get('/servisloka/{projectId}/business', [ServisLokaMerchantController::class, 'showBusiness'])
        ->middleware(['verified', 'throttle:60,1'])
        ->where('projectId', '[A-Za-z0-9_]+');
    Route::put('/servisloka/{projectId}/business', [ServisLokaMerchantController::class, 'updateBusiness'])
        ->middleware(['verified', 'throttle:20,1'])
        ->where('projectId', '[A-Za-z0-9_]+');
    Route::post('/servisloka/{projectId}/publish', [ServisLokaMerchantController::class, 'publishBusiness'])
        ->middleware(['verified', 'throttle:12,1'])
        ->where('projectId', '[A-Za-z0-9_]+');
    Route::get('/servisloka/{projectId}/packages', [ServisLokaMerchantController::class, 'indexPackages'])
        ->middleware(['verified', 'throttle:60,1'])
        ->where('projectId', '[A-Za-z0-9_]+');
    Route::post('/servisloka/{projectId}/packages', [ServisLokaMerchantController::class, 'storePackage'])
        ->middleware(['verified', 'throttle:20,1'])
        ->where('projectId', '[A-Za-z0-9_]+');
    Route::put('/servisloka/{projectId}/packages/{packageId}', [ServisLokaMerchantController::class, 'updatePackage'])
        ->middleware(['verified', 'throttle:20,1'])
        ->where(['projectId' => '[A-Za-z0-9_]+', 'packageId' => '[0-9a-f-]{36}']);
    Route::delete('/servisloka/{projectId}/packages/{packageId}', [ServisLokaMerchantController::class, 'destroyPackage'])
        ->middleware(['verified', 'throttle:20,1'])
        ->where(['projectId' => '[A-Za-z0-9_]+', 'packageId' => '[0-9a-f-]{36}']);
    Route::get('/servisloka/{projectId}/slots', [ServisLokaMerchantController::class, 'indexSlots'])
        ->middleware(['verified', 'throttle:60,1'])
        ->where('projectId', '[A-Za-z0-9_]+');
    Route::post('/servisloka/{projectId}/slots', [ServisLokaMerchantController::class, 'storeSlot'])
        ->middleware(['verified', 'throttle:20,1'])
        ->where('projectId', '[A-Za-z0-9_]+');
    Route::put('/servisloka/{projectId}/slots/{slotId}', [ServisLokaMerchantController::class, 'updateSlot'])
        ->middleware(['verified', 'throttle:20,1'])
        ->where(['projectId' => '[A-Za-z0-9_]+', 'slotId' => '[0-9a-f-]{36}']);
    Route::post('/servisloka/{projectId}/blocked-dates', [ServisLokaMerchantController::class, 'blockDate'])
        ->middleware(['verified', 'throttle:20,1'])
        ->where('projectId', '[A-Za-z0-9_]+');
    Route::delete('/servisloka/{projectId}/blocked-dates/{date}', [ServisLokaMerchantController::class, 'unblockDate'])
        ->middleware(['verified', 'throttle:20,1'])
        ->where(['projectId' => '[A-Za-z0-9_]+', 'date' => '\d{4}-\d{2}-\d{2}']);
    Route::get('/servisloka/{projectId}/bookings', [ServisLokaMerchantController::class, 'indexBookings'])
        ->middleware(['verified', 'throttle:60,1'])
        ->where('projectId', '[A-Za-z0-9_]+');
    Route::put('/servisloka/{projectId}/bookings/{bookingId}/status', [ServisLokaMerchantController::class, 'updateBookingStatus'])
        ->middleware(['verified', 'throttle:30,1'])
        ->where(['projectId' => '[A-Za-z0-9_]+', 'bookingId' => '[0-9a-f-]{36}']);
    Route::put('/servisloka/{projectId}/bookings/{bookingId}/quote', [ServisLokaMerchantController::class, 'upsertQuote'])
        ->middleware(['verified', 'throttle:20,1'])
        ->where(['projectId' => '[A-Za-z0-9_]+', 'bookingId' => '[0-9a-f-]{36}']);
    Route::get('/servisloka/{projectId}/whatsapp-logs', [ServisLokaMerchantController::class, 'indexWhatsAppLogs'])
        ->middleware(['verified', 'throttle:60,1'])
        ->where('projectId', '[A-Za-z0-9_]+');

    // GOSME Suite — AutoPro Garage v1.0 (Car Service & Repair)
    Route::get('/autopro/{projectId}/workshop', [AutoProMerchantController::class, 'showWorkshop'])
        ->middleware(['verified', 'throttle:60,1'])
        ->where('projectId', '[A-Za-z0-9_]+');
    Route::put('/autopro/{projectId}/workshop', [AutoProMerchantController::class, 'updateWorkshop'])
        ->middleware(['verified', 'throttle:20,1'])
        ->where('projectId', '[A-Za-z0-9_]+');
    Route::post('/autopro/{projectId}/publish', [AutoProMerchantController::class, 'publishWorkshop'])
        ->middleware(['verified', 'throttle:12,1'])
        ->where('projectId', '[A-Za-z0-9_]+');
    Route::get('/autopro/{projectId}/catalog', [AutoProMerchantController::class, 'indexCatalog'])
        ->middleware(['verified', 'throttle:60,1'])
        ->where('projectId', '[A-Za-z0-9_]+');
    Route::post('/autopro/{projectId}/packages', [AutoProMerchantController::class, 'storePackage'])
        ->middleware(['verified', 'throttle:20,1'])
        ->where('projectId', '[A-Za-z0-9_]+');
    Route::delete('/autopro/{projectId}/packages/{packageId}', [AutoProMerchantController::class, 'destroyPackage'])
        ->middleware(['verified', 'throttle:20,1'])
        ->where(['projectId' => '[A-Za-z0-9_]+', 'packageId' => '[0-9a-f-]{36}']);
    Route::put('/autopro/{projectId}/slots/{slotId}', [AutoProMerchantController::class, 'updateSlot'])
        ->middleware(['verified', 'throttle:20,1'])
        ->where(['projectId' => '[A-Za-z0-9_]+', 'slotId' => '[0-9a-f-]{36}']);
    Route::post('/autopro/{projectId}/blocked-dates', [AutoProMerchantController::class, 'blockDate'])
        ->middleware(['verified', 'throttle:20,1'])
        ->where('projectId', '[A-Za-z0-9_]+');
    Route::delete('/autopro/{projectId}/blocked-dates/{date}', [AutoProMerchantController::class, 'unblockDate'])
        ->middleware(['verified', 'throttle:20,1'])
        ->where(['projectId' => '[A-Za-z0-9_]+', 'date' => '\d{4}-\d{2}-\d{2}']);
    Route::get('/autopro/{projectId}/resources', [AutoProMerchantController::class, 'indexWorkshopResources'])
        ->middleware(['verified', 'throttle:60,1'])
        ->where('projectId', '[A-Za-z0-9_]+');
    Route::post('/autopro/{projectId}/mechanics', [AutoProMerchantController::class, 'storeMechanic'])
        ->middleware(['verified', 'throttle:20,1'])
        ->where('projectId', '[A-Za-z0-9_]+');
    Route::post('/autopro/{projectId}/bays', [AutoProMerchantController::class, 'storeBay'])
        ->middleware(['verified', 'throttle:20,1'])
        ->where('projectId', '[A-Za-z0-9_]+');
    Route::get('/autopro/{projectId}/customers', [AutoProMerchantController::class, 'indexCustomers'])
        ->middleware(['verified', 'throttle:60,1'])
        ->where('projectId', '[A-Za-z0-9_]+');
    Route::get('/autopro/{projectId}/jobs', [AutoProMerchantController::class, 'indexJobs'])
        ->middleware(['verified', 'throttle:60,1'])
        ->where('projectId', '[A-Za-z0-9_]+');
    Route::put('/autopro/{projectId}/jobs/{jobId}', [AutoProMerchantController::class, 'updateJob'])
        ->middleware(['verified', 'throttle:30,1'])
        ->where(['projectId' => '[A-Za-z0-9_]+', 'jobId' => '[0-9a-f-]{36}']);
    Route::post('/autopro/{projectId}/jobs/{jobId}/quotations', [AutoProMerchantController::class, 'createQuotation'])
        ->middleware(['verified', 'throttle:20,1'])
        ->where(['projectId' => '[A-Za-z0-9_]+', 'jobId' => '[0-9a-f-]{36}']);
    Route::get('/autopro/{projectId}/notification-logs', [AutoProMerchantController::class, 'indexNotificationLogs'])
        ->middleware(['verified', 'throttle:60,1'])
        ->where('projectId', '[A-Za-z0-9_]+');
    });
});

Route::prefix('public/autopro/{slug}')->where(['slug' => '[a-z0-9-]{2,63}'])->group(function (): void {
    Route::get('/', [AutoProPublicController::class, 'showWorkshop'])->middleware('throttle:120,1');
    Route::get('/availability', [AutoProPublicController::class, 'availability'])->middleware('throttle:120,1');
    Route::post('/damage-photos', [AutoProPublicController::class, 'uploadDamagePhoto'])->middleware('throttle:10,1');
    Route::post('/bookings', [AutoProPublicController::class, 'createBooking'])->middleware('throttle:20,1');
    Route::post('/lookup', [AutoProPublicController::class, 'lookup'])->middleware('throttle:20,1');
    Route::get('/tracking/{token}', [AutoProPublicController::class, 'showTracking'])->middleware('throttle:60,1');
    Route::post('/tracking/{token}/quote-decision', [AutoProPublicController::class, 'decideQuote'])->middleware('throttle:20,1');
});

Route::prefix('public/servisloka/{slug}')->where(['slug' => '[a-z0-9-]{2,63}'])->group(function (): void {
    Route::get('/', [ServisLokaPublicController::class, 'showBusiness'])->middleware('throttle:120,1');
    Route::get('/availability', [ServisLokaPublicController::class, 'availability'])->middleware('throttle:120,1');
    Route::post('/damage-photos', [ServisLokaPublicController::class, 'uploadDamagePhoto'])->middleware('throttle:10,1');
    Route::post('/bookings', [ServisLokaPublicController::class, 'createBooking'])->middleware('throttle:20,1');
    Route::post('/lookup', [ServisLokaPublicController::class, 'lookup'])->middleware('throttle:20,1');
    Route::get('/tracking/{token}', [ServisLokaPublicController::class, 'showTracking'])->middleware('throttle:60,1');
    Route::post('/tracking/{token}/quote-decision', [ServisLokaPublicController::class, 'decideQuote'])->middleware('throttle:20,1');
});

Route::post('/webhooks/servisloka/toyyibpay/{businessId}', [ServisLokaWebhookController::class, 'toyyibpay'])
    ->whereUuid('businessId')
    ->middleware('throttle:120,1');
Route::post('/webhooks/servisloka/billplz/{businessId}', [ServisLokaWebhookController::class, 'billplz'])
    ->whereUuid('businessId')
    ->middleware('throttle:120,1');

Route::prefix('public/stayloka/{slug}')->where(['slug' => '[a-z0-9-]{2,63}'])->group(function (): void {
    Route::get('/', [StayLokaPublicController::class, 'showProperty'])->middleware('throttle:120,1');
    Route::get('/units/{unitId}/availability', [StayLokaPublicController::class, 'unitAvailability'])
        ->whereUuid('unitId')
        ->middleware('throttle:120,1');
    Route::post('/quote', [StayLokaPublicController::class, 'quote'])->middleware('throttle:60,1');
    Route::post('/bookings', [StayLokaPublicController::class, 'createBooking'])->middleware('throttle:20,1');
    Route::post('/lookup', [StayLokaPublicController::class, 'lookup'])->middleware('throttle:20,1');
    Route::get('/bookings/{token}', [StayLokaPublicController::class, 'showBooking'])->middleware('throttle:60,1');
    Route::post('/bookings/{token}/retry-payment', [StayLokaPublicController::class, 'retryPayment'])->middleware('throttle:20,1');
});

Route::post('/webhooks/stayloka/toyyibpay/{propertyId}', [StayLokaWebhookController::class, 'toyyibpay'])
    ->whereUuid('propertyId')
    ->middleware('throttle:120,1');
Route::post('/webhooks/stayloka/billplz/{propertyId}', [StayLokaWebhookController::class, 'billplz'])
    ->whereUuid('propertyId')
    ->middleware('throttle:120,1');

Route::prefix('public/stores/{slug}')->where(['slug' => '[a-z0-9-]{2,63}'])->group(function (): void {
    Route::get('/', [CommercePublicStorefrontController::class, 'showStore'])->middleware('throttle:120,1');
    Route::post('/coupons/validate', [CommercePublicStorefrontController::class, 'validateCoupon'])->middleware('throttle:60,1');
    Route::post('/orders', [CommercePublicStorefrontController::class, 'createOrder'])->middleware('throttle:30,1');
    Route::post('/orders/lookup', [CommercePublicStorefrontController::class, 'lookupOrder'])->middleware('throttle:20,1');
    Route::get('/orders/{trackingToken}', [CommercePublicStorefrontController::class, 'showOrder'])->middleware('throttle:60,1');
    Route::post('/orders/{trackingToken}/retry-payment', [CommercePublicStorefrontController::class, 'retryPayment'])->middleware('throttle:20,1');
});

Route::post('/webhooks/commerce/toyyibpay/{storeId}', [CommerceWebhookController::class, 'toyyibpay'])
    ->whereUuid('storeId')
    ->middleware('throttle:120,1');
Route::post('/webhooks/commerce/billplz/{storeId}', [CommerceWebhookController::class, 'billplz'])
    ->whereUuid('storeId')
    ->middleware('throttle:120,1');

Route::post('/webhooks/support-email/inbound', SupportEmailInboundWebhookController::class)
    ->middleware('throttle:120,1');

Route::post('/webhooks/paypal/sandbox', PayPalSandboxWebhookController::class)
    ->middleware('throttle:120,1');
Route::post('/webhooks/paypal/live', PayPalLiveWebhookController::class)
    ->middleware('throttle:120,1');

Route::put('/billing/sandbox-catalog/grow-monthly', [BillingSandboxCatalogController::class, 'upsertGrowMonthly'])
    ->middleware('throttle:12,1');
Route::post('/contact', ContactController::class)->middleware(LimitContactRequests::class);
Route::get('/inquiries', InquiryController::class);
Route::post('/ai/design-callback', DesignCallbackController::class)->middleware([
    AuthenticateDesignCallback::class,
    RejectOversizedDesignCallback::class,
]);
Route::post('/internal/n8n/callback', AiRoutingCallbackController::class)->middleware([
    'vividai.hmac',
]);
