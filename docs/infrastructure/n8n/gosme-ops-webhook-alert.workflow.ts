import { workflow, node, trigger, expr } from '@n8n/workflow-sdk';

const webhook = trigger({
  type: 'n8n-nodes-base.webhook',
  version: 2.2,
  config: {
    name: 'GOSME ops alert',
    parameters: {
      path: 'gosme-ops-alert',
      httpMethod: 'POST',
      responseMode: 'onReceived',
      options: {},
    },
  },
});

const format = node({
  type: 'n8n-nodes-base.set',
  version: 3.4,
  config: {
    name: 'Format alert',
    parameters: {
      mode: 'manual',
      includeOtherFields: true,
      assignments: {
        assignments: [
          {
            id: 'alertText',
            name: 'alertText',
            value: expr('{{ $json.body?.text || $json.text || JSON.stringify($json) }}'),
            type: 'string',
          },
        ],
      },
    },
  },
});

const fail = node({
  type: 'n8n-nodes-base.stopAndError',
  version: 1,
  config: {
    name: 'Record alert',
    parameters: {
      errorType: 'errorMessage',
      errorMessage: expr('{{ "GOSME ops webhook: " + $json.alertText }}'),
    },
  },
});

export default workflow('gosme-ops-webhook-alert', 'GOSME - Ops Webhook Alert')
  .add(webhook)
  .to(format)
  .to(fail);