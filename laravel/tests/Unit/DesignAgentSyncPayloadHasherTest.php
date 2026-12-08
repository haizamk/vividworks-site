<?php

namespace Tests\Unit;

use App\Support\DesignAgent\DesignAgentSyncPayloadHasher;
use App\Support\DesignAgent\DesignAgentSyncSuccess;
use ReflectionMethod;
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

    public function test_sequential_numeric_object_properties_stay_a_json_object(): void
    {
        $first = json_decode('{"0":"alpha","1":"beta"}', false, 512, JSON_THROW_ON_ERROR);
        $second = new stdClass;
        $second->{'1'} = 'beta';
        $second->{'0'} = 'alpha';

        $canonical = $this->canonicalJson($first);

        $this->assertSame('{"0":"alpha","1":"beta"}', $canonical);
        $this->assertSame($canonical, $this->canonicalJson($second));
        $this->assertInstanceOf(stdClass::class, json_decode($canonical, false, 512, JSON_THROW_ON_ERROR));
        $this->assertSame('{"1":"beta","0":"alpha"}', json_encode($second, JSON_THROW_ON_ERROR));

        $sitespec = $this->sitespecWithKeys(['schema_version', 'site', 'design', 'pages']);
        $hashA = DesignAgentSyncPayloadHasher::hash(new DesignAgentSyncSuccess('p', 'r', 'free', $sitespec, [], $first));
        $hashB = DesignAgentSyncPayloadHasher::hash(new DesignAgentSyncSuccess('p', 'r', 'free', $sitespec, [], $second));

        $this->assertSame($hashA, $hashB);
        $this->assertSame($hashA, DesignAgentSyncPayloadHasher::hash(new DesignAgentSyncSuccess('p', 'r', 'free', $sitespec, [], $first)));
        $this->assertSame(64, strlen($hashA));
    }

    public function test_nested_normalization_preserves_object_and_array_types(): void
    {
        $nested = json_decode(
            '{"meta":{"z":1,"a":{"1":"beta","0":"alpha"}},"items":[{"id":"b"},{"id":"a"}],"tags":["b","a"]}',
            false,
            512,
            JSON_THROW_ON_ERROR,
        );
        $reorderedObject = json_decode(
            '{"tags":["b","a"],"items":[{"id":"b"},{"id":"a"}],"meta":{"a":{"0":"alpha","1":"beta"},"z":1}}',
            false,
            512,
            JSON_THROW_ON_ERROR,
        );
        $reorderedList = json_decode(
            '{"meta":{"a":{"0":"alpha","1":"beta"},"z":1},"items":[{"id":"a"},{"id":"b"}],"tags":["b","a"]}',
            false,
            512,
            JSON_THROW_ON_ERROR,
        );

        $canonical = '{"items":[{"id":"b"},{"id":"a"}],"meta":{"a":{"0":"alpha","1":"beta"},"z":1},"tags":["b","a"]}';

        $this->assertSame($canonical, $this->canonicalJson($nested));
        $this->assertSame($canonical, $this->canonicalJson($reorderedObject));
        $this->assertNotSame($canonical, $this->canonicalJson($reorderedList));

        $decoded = json_decode($canonical, false, 512, JSON_THROW_ON_ERROR);
        $this->assertInstanceOf(stdClass::class, $decoded);
        $this->assertInstanceOf(stdClass::class, $decoded->meta);
        $this->assertInstanceOf(stdClass::class, $decoded->meta->a);
        $this->assertIsArray($decoded->items);
        $this->assertIsArray($decoded->tags);
        $this->assertSame('b', $decoded->items[0]->id);
        $this->assertSame('a', $decoded->items[1]->id);
        $this->assertSame(['b', 'a'], $decoded->tags);

        $metadata = (object) ['prompt_version' => 'v1.1.0'];
        $hashNested = DesignAgentSyncPayloadHasher::hash(new DesignAgentSyncSuccess('p', 'r', 'free', $nested, [], $metadata));
        $hashReorderedObject = DesignAgentSyncPayloadHasher::hash(new DesignAgentSyncSuccess('p', 'r', 'free', $reorderedObject, [], $metadata));
        $hashReorderedList = DesignAgentSyncPayloadHasher::hash(new DesignAgentSyncSuccess('p', 'r', 'free', $reorderedList, [], $metadata));

        $this->assertSame($hashNested, $hashReorderedObject);
        $this->assertNotSame($hashNested, $hashReorderedList);
    }

    private function canonicalJson(mixed $value): string
    {
        $normalize = new ReflectionMethod(DesignAgentSyncPayloadHasher::class, 'normalize');
        $json = json_encode($normalize->invoke(null, $value), JSON_THROW_ON_ERROR);

        $this->assertIsString($json);

        return $json;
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
