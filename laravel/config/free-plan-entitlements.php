<?php

/**
 * OD-3 owner-approved quotas for plan_code "free" (Starter RM0).
 *
 * @see docs/governance/GOSME-OD-3-FREE-PLAN-QUOTAS-2026-12-14.md
 *
 * ENT-FREE-1 enforcement must read these values (not hard-coded duplicates).
 */
return [

    'plan_code' => 'free',

    'design_generation' => [
        'max_per_tenant' => 1,
        'period' => 'lifetime_on_free_plan',
    ],

    'page_count' => [
        'min' => 1,
        'max' => 3,
    ],

    'ai_edit' => [
        'enforced' => false,
        'deferred_to' => 'ENT-EDIT-1',
        'marketing_planned_max' => 2,
    ],

];