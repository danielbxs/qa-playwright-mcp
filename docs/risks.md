# Risk Assessment

| Priority | Risk | Likelihood / Impact | Why it matters | Acceptance criteria | Test cases |
| --- | --- | --- | --- | --- | --- |
| 1 | Two active bookings for one slot | High / High | Two customers could both receive confirmation for the same appointment. | AC-08 | TC-08-01, TC-AI-02 |
| 2 | Access to another customer's booking | Medium / High | A customer could see or cancel an appointment they do not own. | AC-09, AC-10 | TC-10-01, TC-10-02 |
| 3 | Wrong cancellation cutoff | Medium / High | A late cancellation could free a slot too close to its start time. | AC-11 to AC-13 | TC-11-01, TC-12-01, TC-13-01 |
| 4 | Invalid account data | Medium / Medium | Invalid or duplicate accounts could prevent customers from managing appointments. | AC-02 to AC-05 | TC-02-01, TC-03-01 to TC-03-03, TC-05-01 |
