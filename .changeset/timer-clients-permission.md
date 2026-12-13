---
'@ever-teams/atoms': patch
'@ever-teams/embed': patch
---

The timer's client picker reads the organization's clients only for a role that holds `ORG_CONTACT_VIEW`, once the person's permissions are read: anyone else gets an empty client list, with no request and no error notice. A clients read the API refuses (403) also leaves the list empty, without a notice; other failures still show theirs.
