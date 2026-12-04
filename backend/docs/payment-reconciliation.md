# Payment reconciliation

`PaymentAttempt` and `PaymentReconciliation` are visible read-only in Django admin. A `requesting`, `unknown`, `verifying`, or `verify_unknown` attempt can prevent another payment from starting. Do not retry an uncertain payment request merely because it timed out.

Inspect an attempt without changing it:

```sh
python manage.py reconcile_payment ATTEMPT_ID
```

Only after independently checking the gateway and ensuring the original worker is no longer processing the attempt, an operator can record one of these decisions:

- `retry-verification`: change a stranded `verifying` attempt with an authority to `verify_unknown`. A later `OK` callback can retry verification of the **same** authority. No gateway request is sent by this command.
- `request-not-created`: change an `unknown` attempt without an authority to `failed`, but only if the gateway has established that no transaction was created. This permits a new payment request. If that cannot be established, leave the attempt unchanged and investigate with the gateway.

For example:

```sh
python manage.py reconcile_payment ATTEMPT_ID --action retry-verification --operator OPERATOR --evidence 'Describe gateway findings and how the stopped worker was verified' --confirm-investigation
```

The decision, operator, evidence and status transition are recorded in the database. The command cannot resolve paid orders or orders marked for payment review; investigate those separately, including any possibility that multiple attempts were paid. It does not automatically clear the review flag or refund transactions.
