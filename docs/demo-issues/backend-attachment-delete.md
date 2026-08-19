# Any project member can delete other people's task attachments

**Steps to reproduce:**
1. As a user with only read access to a project (shared with "can view" permission),
   open a task in that project that has an attachment.
2. Call `DELETE /api/v1/tasks/{taskId}/attachments/{attachmentId}` (or use the UI's
   delete-attachment action if it's exposed to read-only viewers).

**Expected:** The request is rejected — read-only viewers should not be able to
delete attachments.

**Actual:** The delete succeeds. A user with view-only access can permanently
delete file attachments on a task they can't otherwise modify.

**Impact:** Any shared/public project with read-only collaborators is exposed to
unauthorized data loss.
