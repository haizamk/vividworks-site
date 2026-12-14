import { workflow, node, trigger, expr } from '@n8n/workflow-sdk';

const webhook = trigger({
  type: 'n8n-nodes-base.webhook',
  version: 2.2,
  config: {
    name: 'Alert notify',
    parameters: {
      path: 'gosme-alert-notify',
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
    name: 'Prepare email',
    parameters: {
      mode: 'manual',
      includeOtherFields: true,
      assignments: {
        assignments: [
          {
            id: 'subject',
            name: 'subject',
            value: 'GOSME ops alert',
            type: 'string',
          },
          {
            id: 'text',
            name: 'text',
            value: expr('{{ $json.body?.text || $json.text || JSON.stringify($json) }}'),
            type: 'string',
          },
        ],
      },
    },
  },
});

// Credential in n8n: gmailOAuth2 (e.g. n8n-GOSME-Gmail-OAuth).
const gmail = node({
  type: 'n8n-nodes-base.gmail',
  version: 2.2,
  config: {
    name: 'Send Gmail',
    parameters: {
      resource: 'message',
      operation: 'send',
      sendTo: 'vpsrush@gmail.com',
      subject: expr('{{ $json.subject }}'),
      message: expr('{{ $json.text }}'),
      options: {},
    },
  },
});

const record = node({
  type: 'n8n-nodes-base.stopAndError',
  version: 1,
  config: {
    name: 'Record for history',
    parameters: {
      errorType: 'errorMessage',
      errorMessage: expr(
        '{{ "GOSME alert notify sent: " + $("Prepare email").first().json.text + " (gmail id " + $json.id + ")" }}',
      ),
    },
  },
});

export default workflow('gosme-alert-notify', 'GOSME - Alert Notify (email)')
  .add(webhook)
  .to(format)
  .to(gmail)
  .to(record);