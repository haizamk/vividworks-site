import { workflow, node, trigger } from '@n8n/workflow-sdk';

const schedule = trigger({
  type: 'n8n-nodes-base.scheduleTrigger',
  version: 1.4,
  config: {
    name: 'Daily 08:00 UTC',
    parameters: {
      rule: {
        interval: [
          {
            field: 'cronExpression',
            expression: '0 8 * * *',
          },
        ],
      },
    },
  },
});

const httpEdge = node({
  type: 'n8n-nodes-base.httpRequest',
  version: 4.5,
  config: {
    name: 'GET staging demo edge',
    parameters: {
      method: 'GET',
      url: 'https://demo-spae2e-demo.gosme.my/',
      options: {
        timeout: 20000,
        response: {
          responseFormat: 'text',
        },
      },
    },
  },
});

const ok = node({
  type: 'n8n-nodes-base.set',
  version: 3.4,
  config: {
    name: 'Edge OK',
    parameters: {
      mode: 'manual',
      includeOtherFields: true,
      assignments: {
        assignments: [
          {
            id: 'watchStatus',
            name: 'watchStatus',
            value: 'ok',
            type: 'string',
          },
        ],
      },
    },
  },
});

export default workflow('gosme-edge-delivery-watch', 'GOSME - Edge Delivery Watch')
  .add(schedule)
  .to(httpEdge)
  .to(ok);