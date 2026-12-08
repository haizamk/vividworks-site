<?php

namespace Tests\Unit;

use App\Support\DesignAgent\DesignAgentSyncPayloadHasher;
use App\Support\DesignAgent\DesignAgentSyncSuccess;
use stdClass;
use Tests\TestCase;

class DesignAgentSyncPayloadHasherTest extends TestCase
{
    public function test_equivalent_objects_with_different_property_order_hash_identically(): void
    {
        $sitespecA = $this->sitespecWithKeys(['site', 'design', 'pages', 'schema_version']);
        $sitespecB = $this->sitespecWithKeys(['schema_version', 'pages', 'design', 'site']);

        $metadataA = (object) ['prompt_version' => 'v1.1.0', 'usage' => (object) ['tokens' => 12]];
        $metadataB = (object) ['usage' => (object) ['tokens' => 12], 'prompt_version' => 'v1.1.0'];

        $hashA = DesignAgentSyncPayloadHasher::hash(new DesignAgentSyncSuccess('p', 'r', 'free', $sitespecA, [], $metadataA));
        $hashB = DesignAgentSyncPayloadHasher::hash(new DesignAgentSyncSuccess('p', 'r', 'free', $sitespecB, [], $metadataB));

        $this->assertSame($hashA, $hashB);
        $this->assertSame(64, strlen($hashA));
    }

    public function test_list_element_order_is_preserved_for_hash(): void
    {
        $allowA = ['img-a', 'img-b'];
        $allowB = ['img-b', 'img-a'];

        $sitespec = $this->sitespecWithKeys(['schema_version', 'site', 'design', 'pages']);
        $metadata = (object) ['prompt_version' => 'v1.1.0'];

        $hashA = DesignAgentSyncPayloadHasher::hash(new DesignAgentSyncSuccess('p', 'r', 'free', $sitespec, $allowA, $metadata));
        $hashB = DesignAgentSyncPayloadHasher::hash(new DesignAgentSyncSuccess('p', 'r', 'free', $sitespec, $allowB, $metadata));

        $this->assertNotSame($hashA, $hashB);
    }

    /**
     * @param  list<string>  $order
     */
    private function sitespecWithKeys(array $order): stdClass
    {
        $parts = [
            'schema_version' => '1.1',
            'site' => (object) ['name' => 'Kedai', 'language' => 'ms', 'category' => 'retail'],
            'design' => (object) [
                'recommended_template_id' => 'minimal-clean',
                'selected_template_id' => 'minimal-clean',
                'selection_source' => 'ai',
                'theme_source' => 'ai',
                'theme' => (object) ['primary_color' => '#112233', 'font_token' => 'sans-modern'],
            ],
            'pages' => [(object) [
                'title' => 'Utama',
                'slug' => 'home',
                'sections' => [(object) ['id' => 'hero-1', 'type' => 'hero', 'heading' => 'Hi']],
            ]],
        ];

        $ordered = new stdClass;
        foreach ($order as $key) {
            $ordered->{$key} = $parts[$key];
        }

        return $ordered;
    }
}