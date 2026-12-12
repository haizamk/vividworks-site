import { workflow, node, trigger, expr } from '@n8n/workflow-sdk';

const errorTrigger = trigger({
  type: 'n8n-nodes-base.errorTrigger',
  version: 1,
  config: {
    name: 'On workflow error',
    parameters: {},
  },
});

const format = node({
  type: 'n8n-nodes-base.set',
  version: 3.4,
  config: {
    name: 'Format error',
    parameters: {
      mode: 'manual',
      includeOtherFields: true,
      assignments: {
        assignments: [
          {
            id: 'summary',
            name: 'summary',
            value: expr('{{ "Failed workflow: " + ($json.workflow?.name || "unknown") + " — " + ($json.execution?.error?.message || "error") }}'),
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
    name: 'Escalate',
    parameters: {
      errorType: 'errorMessage',
      errorMessage: expr('{{ $json.summary }}'),
    },
  },
});

export default workflow('gosme-api-health-error-handler', 'GOSME - API Health Error Handler')
  .add(errorTrigger)
  .to(format)
  .to(fail);