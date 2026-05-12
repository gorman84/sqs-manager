# SQS Manager

A lightweight React + Vite app for managing Amazon SQS queues.

## Features
- List all queues in a region
- Search queues with partial matching
- Sort A–Z / Z–A
- Filter by: All / Has Messages / DLQ Only
- Peek messages (non-destructive)
- Replay dead letter queues to source queue
- Purge queues

## Getting Started

```bash
npm install
npm run dev
```

Then open http://localhost:5173

## IAM Permissions Required

```json
{
  "Effect": "Allow",
  "Action": [
    "sqs:ListQueues",
    "sqs:GetQueueAttributes",
    "sqs:ReceiveMessage",
    "sqs:SendMessage",
    "sqs:DeleteMessage",
    "sqs:PurgeQueue"
  ],
  "Resource": "*"
}
```
