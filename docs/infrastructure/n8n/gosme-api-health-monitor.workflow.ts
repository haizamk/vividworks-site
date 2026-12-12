import {
  workflow,
  node,
  trigger,
  ifElse,
  expr,
} from '@n8n/workflow-sdk';

const schedule = trigger({
  type: 'n8n-nodes-base.scheduleTrigger',
  version: 1.4,
  config: {
    name: 'Every 5 minutes',
    parameters: {
      rule: {
        interval: [{ field: 'minutes', minutesInterval: 5 }],
      },
    },
  },
});

const httpProd = node({
  type: 'n8n-nodes-base.httpRequest',
  version: 4.5,
  config: {
    name: 'GET prod api health',
    parameters: {
      method: 'GET',
      url: 'https://api.vividworks.my/api/health',
      options: {
        timeout: 15000,
        response: {
          neverError: true,
          responseFormat: 'json',
        },
      },
    },
  },
});

const tagProd = node({
  type: 'n8n-nodes-base.set',
  version: 3.4,
  config: {
    name: 'Tag prod response',
    parameters: {
      mode: 'manual',
      includeOtherFields: false,
      assignments: {
        assignments: [
          {
            id: 'prodOk',
            name: 'prodOk',
            value: expr('{{ $json.ok === true }}'),
            type: 'boolean',
          },
          {
            id: 'prodStorage',
            name: 'prodStorage',
            value: expr('{{ $json.storage }}'),
            type: 'string',
          },
        ],
      },
    },
  },
});

const httpStaging = node({
  type: 'n8n-nodes-base.httpRequest',
  version: 4.5,
  config: {
    name: 'GET staging api health',
    parameters: {
      method: 'GET',
      url: 'https://api-staging.vividworks.my/api/health',
      options: {
        timeout: 15000,
        response: {
          neverError: true,
          responseFormat: 'json',
        },
      },
    },
  },
});

const summarize = node({
  type: 'n8n-nodes-base.set',
  version: 3.4,
  config: {
    name: 'Summarize health',
    parameters: {
      mode: 'manual',
      includeOtherFields: false,
      assignments: {
        assignments: [
          {
            id: 'prodOk',
            name: 'prodOk',
            value: expr('{{ $("Tag prod response").item.json.prodOk }}'),
            type: 'boolean',
          },
          {
            id: 'stgOk',
            name: 'stgOk',
            value: expr('{{ $json.ok === true }}'),
            type: 'boolean',
          },
          {
            id: 'unhealthy',
            name: 'unhealthy',
            value: expr('{{ !$("Tag prod response").item.json.prodOk || $json.ok !== true }}'),
            type: 'boolean',
          },
          {
            id: 'summary',
            name: 'summary',
            value: expr('{{ !$("Tag prod response").item.json.prodOk || $json.ok !== true ? "GOSME API health failure" : "GOSME API health OK" }}'),
            type: 'string',
          },
        ],
      },
    },
  },
});

const healthGate = ifElse({
  version: 2.3,
  config: {
    name: 'Unhealthy?',
    parameters: {
      conditions: {
        options: {
          caseSensitive: true,
          leftValue: '',
          typeValidation: 'strict',
          version: 2,
        },
        combinator: 'and',
        conditions: [
          {
            leftValue: expr('{{ $json.unhealthy }}'),
            rightValue: true,
            operator: { type: 'boolean', operation: 'equals' },
          },
        ],
      },
    },
  },
});

const alertFail = node({
  type: 'n8n-nodes-base.stopAndError',
  version: 1,
  config: {
    name: 'Alert — API unhealthy',
    parameters: {
      errorType: 'errorMessage',
      errorMessage: expr('{{ $json.summary }} (prod ok={{ $json.prodOk }}, staging ok={{ $json.stgOk }})'),
    },
  },
});

const healthyOk = node({
  type: 'n8n-nodes-base.set',
  version: 3.4,
  config: {
    name: 'Healthy — no action',
    parameters: {
      mode: 'manual',
      includeOtherFields: true,
      assignments: {
        assignments: [
          {
            id: 'monitorStatus',
            name: 'monitorStatus',
            value: 'ok',
            type: 'string',
          },
        ],
      },
    },
  },
});

export default workflow('gosme-api-health-monitor', 'GOSME - API Health Monitor')
  .add(schedule)
  .to(httpProd)
  .to(tagProd)
  .to(httpStaging)
  .to(summarize)
  .to(healthGate)
  .add(healthGate.onTrue(alertFail))
  .add(healthGate.onFalse(healthyOk));